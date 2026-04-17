/**
 * app/admin/index.tsx
 * Admin dashboard — realtime stats + light/dark mode
 * FIX: Realtime subscription now correctly refreshes recentOrders too.
 *      Added error logging + manual refresh on mount.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Platform, StatusBar, RefreshControl,
  useColorScheme,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import {
  Package, ShoppingBag, Users, DollarSign,
  LogOut, ChevronRight, CheckCircle, Clock, Truck, Sun, Moon,
} from 'lucide-react-native';

const PRIMARY = '#FF7A8A';

function useAdminTheme(isDark: boolean) {
  return {
    bg:          isDark ? '#0F172A' : '#F1F5F9',
    card:        isDark ? '#1E293B' : '#FFFFFF',
    border:      isDark ? '#334155' : '#E2E8F0',
    text:        isDark ? '#F1F5F9' : '#0F172A',
    subtext:     isDark ? '#94A3B8' : '#64748B',
    logoutBg:    isDark ? '#450A0A' : '#FEF2F2',
    logoutBorder:isDark ? '#7F1D1D' : '#FECACA',
  };
}

function statusColor(s: string) {
  switch (s) {
    case 'paid':      return '#38BDF8';
    case 'shipped':   return '#A78BFA';
    case 'delivered': return '#4ADE80';
    case 'cancelled': return '#F87171';
    default:          return '#94A3B8';
  }
}

function StatCard({ icon, label, value, color, isDark }: {
  icon: React.ReactNode; label: string; value: string; color: string; isDark: boolean;
}) {
  const t = useAdminTheme(isDark);
  return (
    <View style={[sc.card, { backgroundColor: t.card, borderColor: t.border }]}>
      <View style={[sc.iconWrap, { backgroundColor: color + '22' }]}>{icon}</View>
      <Text style={[sc.value, { color: t.text }]}>{value}</Text>
      <Text style={[sc.label, { color: t.subtext }]}>{label}</Text>
    </View>
  );
}
const sc = StyleSheet.create({
  card:     { flex: 1, borderRadius: 16, padding: 16, borderWidth: 1, minWidth: '47%', margin: 4 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  value:    { fontSize: 26, fontWeight: '900', letterSpacing: -0.8, marginBottom: 2 },
  label:    { fontSize: 12, fontWeight: '600' },
});

function NavItem({ icon, label, sub, onPress, color, isDark }: {
  icon: React.ReactNode; label: string; sub: string;
  onPress: () => void; color: string; isDark: boolean;
}) {
  const t = useAdminTheme(isDark);
  return (
    <TouchableOpacity
      style={[ni.row, { backgroundColor: t.card, borderColor: t.border }]}
      onPress={onPress} activeOpacity={0.75}
    >
      <View style={[ni.iconWrap, { backgroundColor: color + '22' }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={[ni.label, { color: t.text }]}>{label}</Text>
        <Text style={[ni.sub, { color: t.subtext }]}>{sub}</Text>
      </View>
      <ChevronRight size={16} color={t.subtext} strokeWidth={2} />
    </TouchableOpacity>
  );
}
const ni = StyleSheet.create({
  row:     { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, gap: 14 },
  iconWrap:{ width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  label:   { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  sub:     { fontSize: 12 },
});

export default function AdminDashboard() {
  const router = useRouter();
  const scheme = useColorScheme();
  const [isDark, setIsDark] = useState(scheme === 'dark');
  const t = useAdminTheme(isDark);

  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalProducts:   0,
    totalOrders:     0,
    totalUsers:      0,
    totalRevenue:    0,
    pendingOrders:   0,
    paidOrders:      0,
    shippedOrders:   0,
    deliveredOrders: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  // ── FIX: single fetch function that updates BOTH stats AND recentOrders ──
  const fetchStats = useCallback(async () => {
    try {
      const [
        { count: products, error: e1 },
        { count: orders,   error: e2 },
        { count: users,    error: e3 },
        { data: orderData, error: e4 },
        { data: recent,    error: e5 },
      ] = await Promise.all([
        supabase.from('products').select('*', { count: 'exact', head: true }),
        supabase.from('orders').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('orders').select('total_price, status'),
        supabase.from('orders')
          .select('id, total_price, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      // Log any errors so you can spot silent failures
      if (e1) console.error('[Admin] products count error:', e1.message);
      if (e2) console.error('[Admin] orders count error:', e2.message);
      if (e3) console.error('[Admin] users count error:', e3.message);
      if (e4) console.error('[Admin] orderData error:', e4.message);
      if (e5) console.error('[Admin] recentOrders error:', e5.message);

      const revenue   = orderData?.reduce((sum, o) => sum + Number(o.total_price), 0) ?? 0;
      const pending   = orderData?.filter(o => o.status === 'pending').length   ?? 0;
      const paid      = orderData?.filter(o => o.status === 'paid').length      ?? 0;
      const shipped   = orderData?.filter(o => o.status === 'shipped').length   ?? 0;
      const delivered = orderData?.filter(o => o.status === 'delivered').length ?? 0;

      setStats({
        totalProducts:   products ?? 0,
        totalOrders:     orders   ?? 0,
        totalUsers:      users    ?? 0,
        totalRevenue:    revenue,
        pendingOrders:   pending,
        paidOrders:      paid,
        shippedOrders:   shipped,
        deliveredOrders: delivered,
      });

      // FIX: always update recentOrders so new paid orders appear immediately
      setRecentOrders(recent ?? []);
    } catch (err) {
      console.error('[Admin] fetchStats exception:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, []);

  // ── FIX: unique channel name so it doesn't conflict with orders.tsx ──────
  useEffect(() => {
    const channel = supabase
      .channel('admin-dashboard-orders') // renamed — was conflicting
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          console.log('[Admin Dashboard] realtime event:', payload.eventType);
          // Refetch everything so stats + recentOrders both stay fresh
          fetchStats();
        }
      )
      .subscribe((status) => {
        console.log('[Admin Dashboard] realtime status:', status);
      });

    return () => { supabase.removeChannel(channel); };
  }, [fetchStats]);

  // Guard — redirect if not admin
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { router.replace('/admin/login' as any); return; }
      const { data: profile } = await supabase
        .from('profiles').select('is_admin').eq('id', data.user.id).single();
      if (!profile?.is_admin) router.replace('/admin/login' as any);
    });
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace('/admin/login' as any);
  };

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={PRIMARY} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[s.header, { backgroundColor: t.card, borderBottomColor: t.border }]}>
        <View>
          <Text style={[s.headerEye, { color: PRIMARY }]}>ADMIN PORTAL</Text>
          <Text style={[s.headerTitle, { color: t.text }]}>Dashboard</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TouchableOpacity
            style={[s.themeBtn, { backgroundColor: t.bg, borderColor: t.border }]}
            onPress={() => setIsDark(!isDark)}
          >
            {isDark
              ? <Sun  size={16} color="#F59E0B" strokeWidth={2} />
              : <Moon size={16} color="#64748B" strokeWidth={2} />
            }
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.logoutBtn, { backgroundColor: t.logoutBg, borderColor: t.logoutBorder }]}
            onPress={handleSignOut} activeOpacity={0.75}
          >
            <LogOut size={16} color="#F87171" strokeWidth={2} />
            <Text style={s.logoutTxt}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchStats(); }}
            tintColor={PRIMARY}
          />
        }
      >
        {/* Stats Grid */}
        <Text style={[s.sectionLabel, { color: t.subtext }]}>OVERVIEW</Text>
        <View style={s.statsGrid}>
          <StatCard icon={<Package     size={20} color="#38BDF8" />} label="Products" value={String(stats.totalProducts)}           color="#38BDF8" isDark={isDark} />
          <StatCard icon={<ShoppingBag size={20} color="#4ADE80" />} label="Orders"   value={String(stats.totalOrders)}             color="#4ADE80" isDark={isDark} />
          <StatCard icon={<Users       size={20} color="#A78BFA" />} label="Users"    value={String(stats.totalUsers)}              color="#A78BFA" isDark={isDark} />
          <StatCard icon={<DollarSign  size={20} color={PRIMARY} />} label="Revenue"  value={`GH₵${stats.totalRevenue.toFixed(0)}`} color={PRIMARY} isDark={isDark} />
        </View>

        {/* Order Status */}
        <Text style={[s.sectionLabel, { color: t.subtext }]}>ORDER STATUS</Text>
        <View style={[s.statusCard, { backgroundColor: t.card, borderColor: t.border }]}>
          {[
            { label: 'Pending',   value: stats.pendingOrders,   color: '#94A3B8', Icon: Clock       },
            { label: 'Paid',      value: stats.paidOrders,      color: '#38BDF8', Icon: CheckCircle },
            { label: 'Shipped',   value: stats.shippedOrders,   color: '#A78BFA', Icon: Truck       },
            { label: 'Delivered', value: stats.deliveredOrders, color: '#4ADE80', Icon: CheckCircle },
          ].map((item, i) => (
            <View
              key={i}
              style={[s.statusRow, i < 3 && { borderBottomWidth: 1, borderBottomColor: t.border }]}
            >
              <View style={[s.statusDot, { backgroundColor: item.color + '33' }]}>
                <item.Icon size={14} color={item.color} strokeWidth={2} />
              </View>
              <Text style={[s.statusLabel, { color: t.text }]}>{item.label}</Text>
              <Text style={[s.statusValue, { color: item.color }]}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Navigation */}
        <Text style={[s.sectionLabel, { color: t.subtext }]}>MANAGE</Text>
        <NavItem icon={<Package     size={20} color="#38BDF8" />} label="Products" sub="Add, edit and delete products"  color="#38BDF8" isDark={isDark} onPress={() => router.push('/admin/products' as any)} />
        <NavItem icon={<ShoppingBag size={20} color="#4ADE80" />} label="Orders"   sub="View and update order status"  color="#4ADE80" isDark={isDark} onPress={() => router.push('/admin/orders'   as any)} />
        <NavItem icon={<Users       size={20} color="#A78BFA" />} label="Users"    sub="View and manage user accounts" color="#A78BFA" isDark={isDark} onPress={() => router.push('/admin/users'    as any)} />

        {/* Recent Orders */}
        <Text style={[s.sectionLabel, { color: t.subtext }]}>RECENT ORDERS</Text>
        <View style={[s.recentCard, { backgroundColor: t.card, borderColor: t.border }]}>
          {recentOrders.length === 0 ? (
            <Text style={{ color: t.subtext, textAlign: 'center', padding: 16 }}>No orders yet</Text>
          ) : recentOrders.map((order, i) => (
            <TouchableOpacity
              key={order.id}
              style={[s.recentRow, i < recentOrders.length - 1 && { borderBottomWidth: 1, borderBottomColor: t.border }]}
              onPress={() => router.push('/admin/orders' as any)}
              activeOpacity={0.7}
            >
              <View style={{ flex: 1 }}>
                <Text style={[s.recentId, { color: t.text }]}>#{order.id.slice(0, 8).toUpperCase()}</Text>
                <Text style={[s.recentDate, { color: t.subtext }]}>
                  {new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Text style={[s.recentPrice, { color: t.text }]}>GH₵ {Number(order.total_price).toFixed(2)}</Text>
                <View style={[s.recentBadge, { backgroundColor: statusColor(order.status) + '22' }]}>
                  <Text style={[s.recentBadgeTxt, { color: statusColor(order.status) }]}>{order.status}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header:        { paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: 18, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: 1 },
  headerEye:     { fontSize: 10, fontWeight: '800', letterSpacing: 3, marginBottom: 2 },
  headerTitle:   { fontSize: 28, fontWeight: '900', letterSpacing: -0.8 },
  themeBtn:      { width: 36, height: 36, borderRadius: 18, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  logoutBtn:     { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1 },
  logoutTxt:     { fontSize: 12, fontWeight: '700', color: '#F87171' },
  scroll:        { padding: 16 },
  sectionLabel:  { fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 10, marginTop: 8 },
  statsGrid:     { flexDirection: 'row', flexWrap: 'wrap', margin: -4, marginBottom: 8 },
  statusCard:    { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 10 },
  statusRow:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  statusDot:     { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  statusLabel:   { flex: 1, fontSize: 14, fontWeight: '600' },
  statusValue:   { fontSize: 20, fontWeight: '900' },
  recentCard:    { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 10 },
  recentRow:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  recentId:      { fontSize: 13, fontWeight: '800', marginBottom: 3 },
  recentDate:    { fontSize: 11 },
  recentPrice:   { fontSize: 14, fontWeight: '800' },
  recentBadge:   { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  recentBadgeTxt:{ fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
});