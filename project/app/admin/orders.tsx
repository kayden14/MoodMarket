/**
 * app/admin/orders.tsx
 * Admin — view and update order status
 * FIX: Added polling fallback (every 10s) in case realtime/RLS blocks live events.
 *      fetchOrders now always does a full DB pull so nothing is missed.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Platform, StatusBar, Modal,
  ScrollView, Alert, useColorScheme,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft, Package, CheckCircle, Truck,
  Clock, XCircle, X, MapPin, Phone, Sun, Moon, RefreshCw,
} from 'lucide-react-native';

const PRIMARY  = '#FF7A8A';
const STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
const POLL_MS  = 10_000; // fallback poll every 10 seconds

function useAdminTheme(isDark: boolean) {
  return {
    bg:      isDark ? '#0F172A' : '#F1F5F9',
    card:    isDark ? '#1E293B' : '#FFFFFF',
    border:  isDark ? '#334155' : '#E2E8F0',
    text:    isDark ? '#F1F5F9' : '#0F172A',
    subtext: isDark ? '#94A3B8' : '#64748B',
    tabBg:   isDark ? '#1E293B' : '#FFFFFF',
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

function StatusIcon({ status, size = 13 }: { status: string; size?: number }) {
  const color = statusColor(status);
  switch (status) {
    case 'paid':      return <CheckCircle size={size} color={color} strokeWidth={2} />;
    case 'shipped':   return <Truck       size={size} color={color} strokeWidth={2} />;
    case 'delivered': return <CheckCircle size={size} color={color} strokeWidth={2} />;
    case 'cancelled': return <XCircle     size={size} color={color} strokeWidth={2} />;
    default:          return <Clock       size={size} color={color} strokeWidth={2} />;
  }
}

export default function AdminOrdersScreen() {
  const router  = useRouter();
  const scheme  = useColorScheme();
  const [isDark, setIsDark] = useState(scheme === 'dark');
  const t       = useAdminTheme(isDark);

  const [orders,       setOrders]       = useState<any[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [selected,     setSelected]     = useState<any | null>(null);
  const [updating,     setUpdating]     = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [lastUpdated,  setLastUpdated]  = useState<Date>(new Date());
  const [realtimeOk,   setRealtimeOk]  = useState(false);

  // Keep a ref to selected so the realtime callback can update it without stale closure
  const selectedRef = useRef<any>(null);
  useEffect(() => { selectedRef.current = selected; }, [selected]);

  // ── Core fetch — always pulls everything from DB ─────────────────────────
  const fetchOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Admin Orders] fetch error:', error.message);
    } else if (data) {
      setOrders(data);

      // Keep detail modal in sync if it's open
      if (selectedRef.current) {
        const fresh = data.find((o: any) => o.id === selectedRef.current.id);
        if (fresh) setSelected(fresh);
      }
    }

    setLoading(false);
    setLastUpdated(new Date());
  }, []);

  // Initial load
  useEffect(() => { fetchOrders(); }, []);

  // ── Polling fallback — runs every 10 s regardless of realtime ────────────
  useEffect(() => {
    const timer = setInterval(() => {
      fetchOrders(true); // silent = no spinner
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  // ── Realtime subscription (best-effort on top of polling) ─────────────────
  useEffect(() => {
    const channel = supabase
      .channel('admin-orders-page')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          console.log('[Admin Orders] realtime event:', payload.eventType);
          // Always do a full refetch so we get complete row data
          // (realtime payloads can be partial when RLS filters columns)
          fetchOrders(true);
        }
      )
      .subscribe((status, err) => {
        console.log('[Admin Orders] realtime status:', status);
        setRealtimeOk(status === 'SUBSCRIBED');
        if (err) console.error('[Admin Orders] realtime error:', err);
      });

    return () => { supabase.removeChannel(channel); };
  }, [fetchOrders]);

  const filtered = filterStatus === 'all'
    ? orders
    : orders.filter(o => o.status === filterStatus);

  const countByStatus = (status: string) => orders.filter(o => o.status === status).length;

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    setUpdating(true);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);
      if (error) throw error;
      await fetchOrders(true);
      Alert.alert('Updated ✓', `Order status changed to "${newStatus}"`);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setUpdating(false);
    }
  };

  const renderOrder = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[oc.card, { backgroundColor: t.card, borderColor: t.border }]}
      onPress={() => setSelected(item)}
      activeOpacity={0.75}
    >
      <View style={oc.top}>
        <View style={oc.idWrap}>
          <Package size={14} color={PRIMARY} strokeWidth={2} />
          <Text style={[oc.id, { color: t.text }]}>#{item.id.slice(0, 8).toUpperCase()}</Text>
        </View>
        <View style={[oc.badge, { backgroundColor: statusColor(item.status) + '22' }]}>
          <StatusIcon status={item.status} />
          <Text style={[oc.badgeTxt, { color: statusColor(item.status) }]}>{item.status}</Text>
        </View>
      </View>
      <View style={oc.bottom}>
        <Text style={[oc.date, { color: t.subtext }]}>
          {new Date(item.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </Text>
        <Text style={[oc.price, { color: t.text }]}>GH₵ {Number(item.total_price).toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[s.header, { backgroundColor: t.card, borderBottomColor: t.border }]}>
        <TouchableOpacity style={[s.backBtn, { backgroundColor: t.bg }]} onPress={() => router.back()}>
          <ArrowLeft size={20} color={t.text} strokeWidth={2.2} />
        </TouchableOpacity>
        <View style={{ flex: 1, paddingHorizontal: 12 }}>
          <Text style={[s.headerEye, { color: PRIMARY }]}>ADMIN</Text>
          <Text style={[s.headerTitle, { color: t.text }]}>Orders</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={[s.iconBtn, { backgroundColor: t.bg, borderColor: t.border }]}
              onPress={() => setIsDark(!isDark)}
            >
              {isDark
                ? <Sun  size={15} color="#F59E0B" strokeWidth={2} />
                : <Moon size={15} color="#64748B" strokeWidth={2} />
              }
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.iconBtn, { backgroundColor: t.bg, borderColor: t.border }]}
              onPress={() => fetchOrders()}
            >
              <RefreshCw size={15} color={PRIMARY} strokeWidth={2} />
            </TouchableOpacity>
          </View>
          {/* 🟢 Live = realtime connected | 🟡 Polling = fallback active */}
          <Text style={[s.liveIndicator, { color: t.subtext }]}>
            {realtimeOk ? '🟢 Live' : '🟡 Polling'} · {lastUpdated.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>

      {/* Filter tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[s.tabs, { backgroundColor: t.card, borderBottomColor: t.border }]}
      >
        <TouchableOpacity
          style={[s.tab, { backgroundColor: filterStatus === 'all' ? PRIMARY : t.bg, borderColor: filterStatus === 'all' ? PRIMARY : t.border }]}
          onPress={() => setFilterStatus('all')}
        >
          <Text style={[s.tabTxt, { color: filterStatus === 'all' ? '#fff' : t.subtext }]}>
            All ({orders.length})
          </Text>
        </TouchableOpacity>
        {STATUSES.map(status => {
          const active = filterStatus === status;
          const count  = countByStatus(status);
          return (
            <TouchableOpacity
              key={status}
              style={[s.tab, { backgroundColor: active ? PRIMARY : t.bg, borderColor: active ? PRIMARY : t.border }]}
              onPress={() => setFilterStatus(status)}
            >
              <StatusIcon status={status} size={11} />
              <Text style={[s.tabTxt, { color: active ? '#fff' : t.subtext }]}>
                {status.charAt(0).toUpperCase() + status.slice(1)} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={PRIMARY} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderOrder}
          contentContainerStyle={{ padding: 16 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', padding: 40 }}>
              <Package size={40} color={t.subtext} strokeWidth={1.5} />
              <Text style={{ color: t.subtext, marginTop: 12, fontSize: 14 }}>No orders found</Text>
            </View>
          }
        />
      )}

      {/* Order Detail Modal */}
      <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet">
        {selected && (
          <View style={{ flex: 1, backgroundColor: t.bg }}>
            <View style={[m.header, { backgroundColor: t.card, borderBottomColor: t.border }]}>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <X size={22} color={t.text} strokeWidth={2} />
              </TouchableOpacity>
              <Text style={[m.title, { color: t.text }]}>#{selected.id.slice(0, 8).toUpperCase()}</Text>
              <View style={{ width: 22 }} />
            </View>

            <ScrollView contentContainerStyle={m.scroll}>

              {/* Current Status Banner */}
              <View style={[m.statusBanner, { backgroundColor: statusColor(selected.status) + '18', borderColor: statusColor(selected.status) + '44' }]}>
                <StatusIcon status={selected.status} size={22} />
                <View style={{ flex: 1 }}>
                  <Text style={[m.statusBannerLabel, { color: t.subtext }]}>CURRENT STATUS</Text>
                  <Text style={[m.statusBannerValue, { color: statusColor(selected.status) }]}>
                    {selected.status.charAt(0).toUpperCase() + selected.status.slice(1)}
                  </Text>
                </View>
              </View>

              {/* Update Status */}
              <Text style={[m.sectionLabel, { color: t.subtext }]}>UPDATE STATUS</Text>
              <View style={m.statusGrid}>
                {STATUSES.map(status => {
                  const active = selected.status === status;
                  return (
                    <TouchableOpacity
                      key={status}
                      style={[
                        m.statusBtn,
                        { backgroundColor: active ? statusColor(status) + '22' : t.card, borderColor: active ? statusColor(status) : t.border },
                        updating && { opacity: 0.5 },
                      ]}
                      onPress={() => handleUpdateStatus(selected.id, status)}
                      disabled={updating || active}
                    >
                      <StatusIcon status={status} size={13} />
                      <Text style={[m.statusBtnTxt, { color: active ? statusColor(status) : t.subtext }]}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Order Details */}
              <Text style={[m.sectionLabel, { color: t.subtext }]}>ORDER DETAILS</Text>
              <View style={[m.card, { backgroundColor: t.card, borderColor: t.border }]}>
                <View style={m.infoRow}>
                  <Text style={[m.infoLabel, { color: t.subtext }]}>Date</Text>
                  <Text style={[m.infoValue, { color: t.text }]}>
                    {new Date(selected.created_at).toLocaleString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric',
                      hour: '2-digit', minute: '2-digit',
                    })}
                  </Text>
                </View>
                <View style={[m.infoRow, { borderTopWidth: 1, borderTopColor: t.border, paddingTop: 10, marginTop: 6 }]}>
                  <Text style={[m.infoLabel, { color: t.subtext }]}>Total</Text>
                  <Text style={[m.infoValue, { color: PRIMARY, fontSize: 18, fontWeight: '900' }]}>
                    GH₵ {Number(selected.total_price).toFixed(2)}
                  </Text>
                </View>
                {selected.payment_method && (
                  <View style={[m.infoRow, { borderTopWidth: 1, borderTopColor: t.border, paddingTop: 10, marginTop: 6 }]}>
                    <Text style={[m.infoLabel, { color: t.subtext }]}>Payment</Text>
                    <Text style={[m.infoValue, { color: t.text }]}>
                      {selected.payment_method === 'card' ? 'Bank Card' : 'Mobile Money'}
                    </Text>
                  </View>
                )}
                {selected.payment_reference && (
                  <View style={[m.infoRow, { borderTopWidth: 1, borderTopColor: t.border, paddingTop: 10, marginTop: 6 }]}>
                    <Text style={[m.infoLabel, { color: t.subtext }]}>Reference</Text>
                    <Text style={[m.infoValue, { color: t.text, fontSize: 11 }]}>{selected.payment_reference}</Text>
                  </View>
                )}
              </View>

              {/* Items */}
              <Text style={[m.sectionLabel, { color: t.subtext }]}>ITEMS ORDERED</Text>
              <View style={[m.card, { backgroundColor: t.card, borderColor: t.border }]}>
                {(selected.products ?? []).map((item: any, i: number) => (
                  <View
                    key={i}
                    style={[m.itemRow, i < (selected.products?.length ?? 0) - 1 && { borderBottomWidth: 1, borderBottomColor: t.border }]}
                  >
                    <View style={[m.qtyBadge, { backgroundColor: PRIMARY + '22' }]}>
                      <Text style={[m.qtyTxt, { color: PRIMARY }]}>×{item.quantity}</Text>
                    </View>
                    <Text style={[m.itemName, { color: t.text }]} numberOfLines={2}>{item.name}</Text>
                    <Text style={[m.itemPrice, { color: PRIMARY }]}>GH₵{(item.price * item.quantity).toFixed(2)}</Text>
                  </View>
                ))}
                <View style={[m.totalRow, { borderTopColor: t.border }]}>
                  <Text style={[m.totalLabel, { color: t.text }]}>Total</Text>
                  <Text style={[m.totalValue, { color: PRIMARY }]}>GH₵ {Number(selected.total_price).toFixed(2)}</Text>
                </View>
              </View>

              {/* Delivery */}
              {(selected.delivery_address || selected.delivery_phone) && (
                <>
                  <Text style={[m.sectionLabel, { color: t.subtext }]}>DELIVERY DETAILS</Text>
                  <View style={[m.card, { backgroundColor: t.card, borderColor: t.border }]}>
                    {selected.delivery_address && (
                      <View style={m.infoRow}>
                        <MapPin size={14} color={t.subtext} strokeWidth={2} />
                        <Text style={[m.infoValue, { color: t.text, flex: 1 }]}>{selected.delivery_address}</Text>
                      </View>
                    )}
                    {selected.delivery_phone && (
                      <View style={[m.infoRow, selected.delivery_address && { borderTopWidth: 1, borderTopColor: t.border, paddingTop: 10, marginTop: 6 }]}>
                        <Phone size={14} color={t.subtext} strokeWidth={2} />
                        <Text style={[m.infoValue, { color: t.text }]}>{selected.delivery_phone}</Text>
                      </View>
                    )}
                  </View>
                </>
              )}

              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const oc = StyleSheet.create({
  card:    { borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1 },
  top:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  idWrap:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  id:      { fontSize: 13, fontWeight: '800' },
  badge:   { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  badgeTxt:{ fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  bottom:  { flexDirection: 'row', justifyContent: 'space-between' },
  date:    { fontSize: 12 },
  price:   { fontSize: 14, fontWeight: '800' },
});

const s = StyleSheet.create({
  header:        { paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: 16, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1 },
  backBtn:       { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  headerEye:     { fontSize: 9, fontWeight: '800', letterSpacing: 3, marginBottom: 2 },
  headerTitle:   { fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  iconBtn:       { width: 32, height: 32, borderRadius: 16, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  liveIndicator: { fontSize: 10, fontWeight: '600' },
  tabs:          { paddingHorizontal: 16, paddingVertical: 12, gap: 8, borderBottomWidth: 1 },
  tab:           { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  tabTxt:        { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
});

const m = StyleSheet.create({
  header:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Platform.OS === 'ios' ? 56 : 20, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title:             { fontSize: 16, fontWeight: '800' },
  scroll:            { padding: 16 },
  statusBanner:      { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 4 },
  statusBannerLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 1.5, marginBottom: 3 },
  statusBannerValue: { fontSize: 20, fontWeight: '900' },
  sectionLabel:      { fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 8, marginTop: 16 },
  statusGrid:        { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  statusBtn:         { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  statusBtnTxt:      { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  card:              { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 4 },
  infoRow:           { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoLabel:         { fontSize: 12, width: 72 },
  infoValue:         { fontSize: 13, fontWeight: '600', flex: 1 },
  itemRow:           { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  qtyBadge:          { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  qtyTxt:            { fontSize: 11, fontWeight: '800' },
  itemName:          { flex: 1, fontSize: 13, fontWeight: '600' },
  itemPrice:         { fontSize: 13, fontWeight: '800' },
  totalRow:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, marginTop: 8, borderTopWidth: 1 },
  totalLabel:        { fontSize: 14, fontWeight: '700' },
  totalValue:        { fontSize: 20, fontWeight: '900' },
});