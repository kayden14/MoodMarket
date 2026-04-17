// lib/notifications.ts
//
// Safe for both Expo Go and development builds.
// In Expo Go: all notification calls are silently skipped (no crash).
// In a dev/production build: full push notification support.

import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// ── Lazy-load expo-notifications so it never crashes on import in Expo Go ─────
let ExpoNotifications: typeof import('expo-notifications') | null = null;

try {
  ExpoNotifications = require('expo-notifications');

  // Set up foreground handler only if the module loaded successfully
  ExpoNotifications?.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList:   true,
      shouldPlaySound:  true,
      shouldSetBadge:   true,
    }),
  });
} catch (err) {
  console.log('[Notifications] expo-notifications unavailable (Expo Go SDK 53+). Notifications disabled.');
}

export const NotificationService = {

  // ── Init: request permission + register push token ───────────────────────
  async init(userId?: string): Promise<string | null> {
    if (!ExpoNotifications) {
      console.log('[Notifications] Skipping init — module not available.');
      return null;
    }

    if (!Device.isDevice) {
      console.log('[Notifications] Simulator detected — skipping push token registration.');
      return null;
    }

    // Request permission
    try {
      const { status: existing } = await ExpoNotifications.getPermissionsAsync();
      let finalStatus = existing;

      if (existing !== 'granted') {
        const { status } = await ExpoNotifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('[Notifications] Permission not granted — skipping.');
        return null;
      }
    } catch (err) {
      console.log('[Notifications] Permission request failed:', err);
      return null;
    }

    // Set up Android notification channel
    if (Platform.OS === 'android') {
      try {
        await ExpoNotifications.setNotificationChannelAsync('default', {
          name: 'MoodMarket',
          importance: ExpoNotifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF7A8A',
        });
      } catch (err) {
        console.log('[Notifications] Android channel setup failed:', err);
      }
    }

    // Get push token
    let token: string | null = null;
    try {
      const projectId =
        Constants.expoConfig?.extra?.eas?.projectId ??
        (Constants as any).easConfig?.projectId;

      const result = await ExpoNotifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined
      );
      token = result.data;
      console.log('[Notifications] Push token registered:', token);
    } catch (err) {
      console.log('[Notifications] Push token unavailable (Expo Go or no projectId). Use a dev build for real push notifications.');
      return null;
    }

    // Save token to Supabase profile
    if (userId && token) {
      try {
        await supabase
          .from('profiles')
          .update({ push_token: token })
          .eq('id', userId);
      } catch (err) {
        console.log('[Notifications] Failed to save push token to Supabase:', err);
      }
    }

    return token;
  },

  // ── Send a local notification immediately ────────────────────────────────
  async send(title: string, body: string, data?: Record<string, any>) {
    if (!ExpoNotifications) return; // silently skip in Expo Go
    try {
      await ExpoNotifications.scheduleNotificationAsync({
        content: { title, body, data: data ?? {}, sound: true },
        trigger: null,
      });
    } catch (err) {
      console.log('[Notifications] Local notification failed:', err);
    }
  },

  // ── Helpers ───────────────────────────────────────────────────────────────

  async sendMoodProductsNotification(mood: string) {
    await this.send(
      '✨ New mood matches!',
      `New products match your ${mood} mood today. Check them out!`,
      { screen: '/(tabs)' }
    );
  },

  async sendOrderShippedNotification(orderId: string) {
    await this.send(
      '📦 Your order is on its way!',
      'Your MoodMarket order has been shipped and is heading to you.',
      { screen: '/(tabs)/profile', orderId }
    );
  },

  async sendOrderDeliveredNotification() {
    await this.send(
      '🎉 Order delivered!',
      'Your order has been delivered. Enjoy your mood-matched products!',
      { screen: '/(tabs)/profile' }
    );
  },

  async sendWishlistSaleNotification(productName: string) {
    await this.send(
      '🏷️ Wishlist item on sale!',
      `"${productName}" from your wishlist is now on sale!`,
      { screen: '/(tabs)/wishlist' }
    );
  },

  async sendWelcomeNotification(name: string) {
    await this.send(
      `Welcome to MoodMarket, ${name}! 🛍️`,
      'Scan your mood and get personalised product recommendations just for you.',
      { screen: '/camera' }
    );
  },

  async moodSelected(userId: string, mood: string, emoji: string) {
    await this.send(
      `${emoji} Mood set to ${mood}`,
      "We're finding products that match your vibe!",
      { mood }
    );
  },
};

// Backwards compat
export const Notify = NotificationService;