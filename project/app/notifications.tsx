/**
 * app/notifications.tsx
 * Fully themed for light & dark mode via ThemeContext
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Platform, StatusBar, ScrollView,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import {
  ArrowLeft, Bell, ShoppingCart, Heart,
  Zap, Package, CheckCheck, Sparkles,
} from 'lucide-react-native';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AppNotification {
  id:         string;
  user_id:    string;
  type:       'mood' | 'order' | 'deal' | 'system';
  title:      string;
  body:       string;
  screen?:    string;
  read:       boolean;
  created_at: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff  = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins  < 1)  return 'Just now';
  if (mins  < 60) return `${mins} minute${mins > 1 ? 's' : ''} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function getIconConfig(type: string, isDark: boolean) {
  switch (type) {
    case 'mood':   return { Icon: Zap,         bg: isDark ? '#2D1820' : '#FFF0F2', color: '#FF7A8A' };
    case 'order':  return { Icon: ShoppingCart, bg: isDark ? '#0D1F2D' : '#EBF5FB', color: '#0A7EA4' };
    case 'deal':   return { Icon: Heart,        bg: isDark ? '#2D1820' : '#FFF0F2', color: '#FF7A8A' };
    case 'system': return { Icon: Sparkles,     bg: isDark ? '#1E1428' : '#F4ECF7', color: '#8E44AD' };
    default:       return { Icon: Bell,         bg: isDark ? '#222222' : '#F2F3F4', color: '#888888' };
  }
}

// ─── Notification Card ────────────────────────────────────────────────────────

function NotifCard({
  notif,
  onPress,
}: {
  notif:   AppNotification;
  onPress: (n: AppNotification) => void;
}) {
  const { theme, isDark } = useTheme();
  const { Icon, bg, color } = getIconConfig(notif.type, isDark);

  return (
    <TouchableOpacity
      style={[
        card.wrap,
        {
          backgroundColor: notif.read ? theme.card : (isDark ? '#1E1215' : '#FFFBFB'),
          borderColor:     notif.read ? theme.border : (isDark ? '#3D2030' : '#FFD6DE'),
        },
      ]}
      onPress={() => onPress(notif)}
      activeOpacity={0.75}
    >
      {/* Unread dot */}
      {!notif.read && (
        <View style={[card.dot, { backgroundColor: theme.primary }]} />
      )}

      {/* Icon */}
      <View style={[card.iconWrap, { backgroundColor: bg }]}>
        <Icon size={20} color={color} strokeWidth={2} />
      </View>

      {/* Text */}
      <View style={card.body}>
        <Text style={[
          card.title,
          { color: notif.read ? theme.textSecondary : theme.textPrimary },
          !notif.read && { fontWeight: '800' },
        ]}>
          {notif.title}
        </Text>
        <Text style={[card.desc, { color: theme.textSecondary }]} numberOfLines={2}>
          {notif.body}
        </Text>
        <Text style={[card.time, { color: theme.inactive }]}>
          {timeAgo(notif.created_at)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const card = StyleSheet.create({
  wrap: {
    borderRadius: 16, padding: 14, marginBottom: 10,
    flexDirection: 'row', gap: 12,
    borderWidth: 1, position: 'relative',
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6 },
      android: { elevation: 1 },
    }),
  },
  dot:      { position: 'absolute', top: 14, right: 14, width: 8, height: 8, borderRadius: 4 },
  iconWrap: { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  body:     { flex: 1, gap: 3 },
  title:    { fontSize: 14, fontWeight: '600' },
  desc:     { fontSize: 13, lineHeight: 18 },
  time:     { fontSize: 11, fontWeight: '500', marginTop: 2 },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { theme, isDark } = useTheme();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [markingAll,  setMarkingAll]  = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;
  const primary     = theme.primary;

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) { setLoading(false); return; }
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setNotifications(data as AppNotification[]);
    setLoading(false);
    setRefreshing(false);
  }, [user?.id]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  // ── Realtime ───────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        (payload) => setNotifications(prev => [payload.new as AppNotification, ...prev])
      )
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        (payload) => setNotifications(prev =>
          prev.map(n => n.id === payload.new.id ? payload.new as AppNotification : n)
        )
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  // ── Actions ────────────────────────────────────────────────────────────────

  const handleTap = async (notif: AppNotification) => {
    if (!notif.read) {
      await supabase.from('notifications').update({ read: true }).eq('id', notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
    }
    if (notif.screen) router.push(notif.screen as any);
  };

  const handleMarkAllRead = async () => {
    if (!user?.id || unreadCount === 0) return;
    setMarkingAll(true);
    await supabase.from('notifications').update({ read: true })
      .eq('user_id', user.id).eq('read', false);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setMarkingAll(false);
  };

  const todayNotifs    = notifications.filter(n => new Date(n.created_at).toDateString() === new Date().toDateString());
  const earlierNotifs  = notifications.filter(n => new Date(n.created_at).toDateString() !== new Date().toDateString());

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.card}
      />

      {/* ── Header ── */}
      <View style={[s.header, {
        backgroundColor: theme.card,
        borderBottomColor: theme.border,
      }]}>
        <TouchableOpacity
          style={[s.backBtn, {
            backgroundColor: theme.background,
            borderColor: theme.border,
          }]}
          onPress={() => router.back()}
        >
          <ArrowLeft size={22} color={theme.textPrimary} strokeWidth={2.2} />
        </TouchableOpacity>

        <View style={s.headerCenter}>
          <Text style={[s.headerEyebrow, { color: primary }]}>INBOX</Text>
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Notifications</Text>
        </View>

        <TouchableOpacity
          style={[
            s.markAllBtn,
            {
              backgroundColor: unreadCount > 0 && !markingAll
                ? (isDark ? '#2D1820' : '#FFF0F2')
                : theme.background,
              borderColor: unreadCount > 0 && !markingAll
                ? (isDark ? '#3D2030' : '#FFD6DE')
                : theme.border,
            },
          ]}
          onPress={handleMarkAllRead}
          disabled={unreadCount === 0 || markingAll}
        >
          {markingAll
            ? <ActivityIndicator size="small" color={primary} />
            : <CheckCheck size={16} color={unreadCount > 0 ? primary : theme.inactive} strokeWidth={2.5} />
          }
        </TouchableOpacity>
      </View>

      {/* ── Unread banner ── */}
      {unreadCount > 0 && (
        <View style={[s.unreadBanner, {
          backgroundColor: isDark ? '#2D1820' : '#FFF0F2',
          borderBottomColor: isDark ? '#3D2030' : '#FFD6DE',
        }]}>
          <View style={[s.unreadDot, { backgroundColor: primary }]} />
          <Text style={[s.unreadTxt, { color: primary }]}>
            {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
          </Text>
        </View>
      )}

      {/* ── Content ── */}
      {loading ? (
        <View style={s.centered}>
          <ActivityIndicator size="large" color={primary} />
          <Text style={[s.loadingTxt, { color: theme.textSecondary }]}>
            Loading notifications…
          </Text>
        </View>

      ) : !user ? (
        <View style={s.centered}>
          <Bell size={48} color={theme.inactive} strokeWidth={1.5} />
          <Text style={[s.emptyTitle, { color: theme.textPrimary }]}>
            Sign in to see notifications
          </Text>
        </View>

      ) : notifications.length === 0 ? (
        <View style={s.centered}>
          <View style={[s.emptyIcon, {
            backgroundColor: isDark ? '#2D1820' : '#FFF0F2',
            borderColor:     isDark ? '#3D2030' : '#FFD6DE',
          }]}>
            <Bell size={32} color={primary} strokeWidth={1.5} />
          </View>
          <Text style={[s.emptyTitle, { color: theme.textPrimary }]}>
            All caught up!
          </Text>
          <Text style={[s.emptySub, { color: theme.textSecondary }]}>
            You have no notifications yet. We'll let you know when something happens.
          </Text>
        </View>

      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchNotifications(); }}
              tintColor={primary}
            />
          }
        >
          {todayNotifs.length > 0 && (
            <>
              <Text style={[s.groupLabel, { color: theme.inactive }]}>TODAY</Text>
              {todayNotifs.map(n => (
                <NotifCard key={n.id} notif={n} onPress={handleTap} />
              ))}
            </>
          )}

          {earlierNotifs.length > 0 && (
            <>
              <Text style={[s.groupLabel, { color: theme.inactive }]}>EARLIER</Text>
              {earlierNotifs.map(n => (
                <NotifCard key={n.id} notif={n} onPress={handleTap} />
              ))}
            </>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

// ─── Styles (only structural — no colours) ───────────────────────────────────

const s = StyleSheet.create({
  header: {
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 16, paddingHorizontal: 20,
    borderBottomWidth: 1,
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    borderWidth: 1, justifyContent: 'center', alignItems: 'center',
  },
  headerCenter:  { flex: 1, paddingHorizontal: 12 },
  headerEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 3, marginBottom: 2 },
  headerTitle:   { fontSize: 26, fontWeight: '900', letterSpacing: -0.8 },
  markAllBtn:    { width: 40, height: 40, borderRadius: 20, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },

  unreadBanner:  { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1 },
  unreadDot:     { width: 7, height: 7, borderRadius: 4 },
  unreadTxt:     { fontSize: 12, fontWeight: '700' },

  list:          { padding: 16 },
  groupLabel:    { fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 10, marginTop: 4 },

  centered:      { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 36 },
  loadingTxt:    { fontSize: 14, marginTop: 12 },
  emptyIcon:     { width: 80, height: 80, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderWidth: 1 },
  emptyTitle:    { fontSize: 20, fontWeight: '800', marginBottom: 8, letterSpacing: -0.4 },
  emptySub:      { fontSize: 14, textAlign: 'center', lineHeight: 21 },
});