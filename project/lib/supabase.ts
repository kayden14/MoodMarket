// lib/supabase.ts
// Supabase client with AsyncStorage so sessions persist across app restarts

import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl  = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseKey  = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage:            AsyncStorage,   // ← persists session to device storage
    autoRefreshToken:   true,
    persistSession:     true,
    detectSessionInUrl: false,          // required for React Native
  },
});