// contexts/AuthContext.tsx
// Fetches profile on every session change so name always loads correctly
// Sends welcome notifications after profile is confirmed

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { NotificationService } from '@/lib/notifications';
import type { User, Session } from '@supabase/supabase-js';

interface Profile {
  id:           string;
  name:         string;
  email:        string;
  mood_history: any[];
  push_token?:  string;
}

interface AuthContextValue {
  user:     User    | null;
  session:  Session | null;
  profile:  Profile | null;
  loading:  boolean;
  signOut:  () => Promise<void>;
  signUp:   (email: string, password: string, name: string) => Promise<any>;
  signIn:   (email: string, password: string) => Promise<any>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,    setUser]    = useState<User    | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Track whether this is a brand new signup vs returning login
  const isNewSignup = useRef(false);
  // Track last user id to detect login events vs session restores
  const lastUserId = useRef<string | null>(null);

  const fetchProfile = async (userId: string): Promise<Profile | null> => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (data) {
      setProfile(data);
      return data;
    } else {
      // Profile doesn't exist yet — create it
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const name = userData.user.user_metadata?.name
          || userData.user.user_metadata?.full_name
          || userData.user.email?.split('@')[0]
          || '';

        const { data: newProfile } = await supabase
          .from('profiles')
          .upsert(
            { id: userId, email: userData.user.email, name, mood_history: [] },
            { onConflict: 'id' }
          )
          .select()
          .single();

        if (newProfile) {
          setProfile(newProfile);
          return newProfile;
        }
      }
    }
    return null;
  };

  const refreshProfile = async () => {
    if (user?.id) await fetchProfile(user.id);
  };

  useEffect(() => {
    let mounted = true;

    // Safety net — if nothing resolves in 5 seconds, force stop loading
    const timeout = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 5000);

    // Get initial session
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        if (!mounted) return;
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          lastUserId.current = session.user.id;
          fetchProfile(session.user.id)
            .catch(() => {})
            .finally(() => {
              if (mounted) setLoading(false);
              clearTimeout(timeout);
            });
        } else {
          setLoading(false);
          clearTimeout(timeout);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
        clearTimeout(timeout);
      });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          try {
            const fetchedProfile = await fetchProfile(session.user.id);
            const firstName =
              fetchedProfile?.name?.split(' ')[0] ||
              session.user.user_metadata?.name?.split(' ')[0] ||
              'there';

            if (isNewSignup.current) {
              setTimeout(() => {
                try {
                  NotificationService.send(
                    `🎉 Welcome to MoodMarket, ${firstName}!`,
                    'Start by scanning your mood to get personalized recommendations.'
                  );
                } catch {}
                isNewSignup.current = false;
              }, 1500);
            } else if (
              event === 'SIGNED_IN' &&
              lastUserId.current !== session.user.id
            ) {
              setTimeout(() => {
                try {
                  NotificationService.send(
                    `👋 Welcome back, ${firstName}!`,
                    'Your personalized mood-based picks are ready.'
                  );
                } catch {}
              }, 1000);
            }

            lastUserId.current = session.user.id;
          } catch {
            // profile fetch failed — don't block loading
          }
        } else {
          setProfile(null);
          lastUserId.current = null;
        }

        if (mounted) setLoading(false);
      }
    );

    return () => {
      mounted = false;
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, name: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim(), full_name: name.trim() } },
    });
    if (error) throw error;

    // Upsert profile immediately so name is available right away
    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        email: email.trim(),
        name: name.trim(),
        mood_history: [],
      }, { onConflict: 'id' });

      // Flag so onAuthStateChange fires the signedUp notification
      isNewSignup.current = true;
    }

    return data;
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    lastUserId.current = null;
  };

  return (
    <AuthContext.Provider value={{
      user, session, profile, loading,
      signOut, signUp, signIn, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}