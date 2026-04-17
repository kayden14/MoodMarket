/**
 * app/admin/login.tsx
 * Admin login — only users with is_admin = true can proceed
 */

import { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { Shield, Mail, Lock, Eye, EyeOff } from 'lucide-react-native';

const PRIMARY = '#FF7A8A';

export default function AdminLoginScreen() {
  const router = useRouter();
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [loading,      setLoading]      = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error,        setError]        = useState('');

  const handleLogin = async () => {
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    setError('');

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) throw authError;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', authData.user.id)
        .single();

      if (profileError) throw profileError;

      if (!profile?.is_admin) {
        await supabase.auth.signOut();
        setError('Access denied. You do not have admin privileges.');
        return;
      }

      router.replace('/admin' as any);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={s.inner}>
        {/* Logo */}
        <View style={s.logoWrap}>
          <View style={s.logoCircle}>
            <Shield size={32} color="#fff" strokeWidth={2} />
          </View>
          <Text style={s.logoTitle}>MoodMarket</Text>
          <Text style={s.logoSub}>Admin Portal</Text>
        </View>

        {/* Card */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Admin Sign In</Text>
          <Text style={s.cardSub}>Only authorised administrators can access this portal.</Text>

          {error ? (
            <View style={s.errorBox}>
              <Text style={s.errorTxt}>{error}</Text>
            </View>
          ) : null}

          {/* Email */}
          <View style={s.fieldWrap}>
            <Text style={s.label}>Email</Text>
            <View style={s.inputRow}>
              <Mail size={16} color="#9CA3AF" style={{ marginRight: 10 }} />
              <TextInput
                style={s.input}
                placeholder="admin@moodmarket.com"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Password */}
          <View style={s.fieldWrap}>
            <Text style={s.label}>Password</Text>
            <View style={s.inputRow}>
              <Lock size={16} color="#9CA3AF" style={{ marginRight: 10 }} />
              <TextInput
                style={s.input}
                placeholder="••••••••"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                {showPassword
                  ? <EyeOff size={16} color="#9CA3AF" />
                  : <Eye    size={16} color="#9CA3AF" />}
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[s.btn, loading && { opacity: 0.6 }]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.btnTxt}>Sign In to Admin Portal</Text>
            }
          </TouchableOpacity>
        </View>

        <Text style={s.footer}>MoodMarket Admin v1.0 · Restricted Access</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container:  { flex: 1, backgroundColor: '#0F172A' },
  inner:      { flex: 1, justifyContent: 'center', padding: 24 },
  logoWrap:   { alignItems: 'center', marginBottom: 32 },
  logoCircle: { width: 72, height: 72, borderRadius: 20, backgroundColor: PRIMARY, justifyContent: 'center', alignItems: 'center', marginBottom: 14,
                shadowColor: PRIMARY, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 10 },
  logoTitle:  { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.8 },
  logoSub:    { fontSize: 13, color: '#64748B', fontWeight: '600', marginTop: 4, letterSpacing: 1 },
  card:       { backgroundColor: '#1E293B', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: '#334155' },
  cardTitle:  { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 6 },
  cardSub:    { fontSize: 13, color: '#64748B', marginBottom: 20, lineHeight: 19 },
  errorBox:   { backgroundColor: '#450A0A', borderWidth: 1, borderColor: '#7F1D1D', borderRadius: 10, padding: 12, marginBottom: 16 },
  errorTxt:   { color: '#FCA5A5', fontSize: 13, fontWeight: '500' },
  fieldWrap:  { marginBottom: 14 },
  label:      { fontSize: 12, fontWeight: '700', color: '#94A3B8', marginBottom: 6, letterSpacing: 0.5 },
  inputRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0F172A', borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: '#334155', height: 50 },
  input:      { flex: 1, fontSize: 14, color: '#fff' },
  btn:        { backgroundColor: PRIMARY, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 8,
                shadowColor: PRIMARY, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  btnTxt:     { color: '#fff', fontSize: 15, fontWeight: '800' },
  footer:     { textAlign: 'center', color: '#334155', fontSize: 11, marginTop: 24 },
});