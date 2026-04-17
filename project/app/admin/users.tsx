/**
 * app/admin/users.tsx
 * Admin — view and manage users
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Platform, StatusBar, TextInput,
  Alert, Modal, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft, Search, User, Shield, ShoppingBag,
  X, Calendar, Mail, Phone, Ban, CheckCircle,
} from 'lucide-react-native';

const PRIMARY = '#FF7A8A';
const BG      = '#0F172A';
const CARD    = '#1E293B';
const BORDER  = '#334155';
const TEXT    = '#F1F5F9';
const SUBTEXT = '#94A3B8';

interface Profile {
  id:           string;
  name:         string;
  email:        string;
  phone:        string | null;
  is_admin:     boolean;
  created_at:   string;
  mood_history: any[];
  push_token:   string | null;
}

export default function AdminUsersScreen() {
  const router = useRouter();
  const [users,         setUsers]         = useState<Profile[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState('');
  const [selected,      setSelected]      = useState<Profile | null>(null);
  const [userOrders,    setUserOrders]    = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const fetchUsers = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) console.error('[Admin Users] fetch error:', error.message);
    if (data) setUsers(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchUsers(); }, []);

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const openUser = async (user: Profile) => {
    setSelected(user);
    setLoadingOrders(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) console.error('[Admin Users] orders fetch error:', error.message);
    setUserOrders(data ?? []);
    setLoadingOrders(false);
  };

  const handleToggleAdmin = async (user: Profile) => {
    const action = user.is_admin ? 'remove admin from' : 'make admin';
    Alert.alert(
      'Confirm',
      `Are you sure you want to ${action} ${user.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            const { error } = await supabase
              .from('profiles')
              .update({ is_admin: !user.is_admin })
              .eq('id', user.id);
            if (error) { Alert.alert('Error', error.message); return; }
            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_admin: !u.is_admin } : u));
            if (selected?.id === user.id) setSelected(prev => prev ? { ...prev, is_admin: !prev.is_admin } : null);
            Alert.alert('Updated ✓', `${user.name} is ${!user.is_admin ? 'now an admin' : 'no longer an admin'}.`);
          },
        },
      ]
    );
  };

  const handleDeleteUser = (user: Profile) => {
    Alert.alert(
      'Delete User',
      `This will permanently delete ${user.name}'s profile and data. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.from('profiles').delete().eq('id', user.id);
            if (error) { Alert.alert('Error', error.message); return; }
            setUsers(prev => prev.filter(u => u.id !== user.id));
            setSelected(null);
            Alert.alert('Deleted', `${user.name}'s profile has been deleted.`);
          },
        },
      ]
    );
  };

  const totalSpend = (orders: any[]) =>
    orders.reduce((sum, o) => sum + Number(o.total_price), 0);

  const renderUser = ({ item }: { item: Profile }) => (
    <TouchableOpacity
      style={[uc.card, { backgroundColor: CARD, borderColor: BORDER }]}
      onPress={() => openUser(item)}
      activeOpacity={0.75}
    >
      <View style={[uc.avatar, { backgroundColor: item.is_admin ? PRIMARY + '33' : '#334155' }]}>
        <Text style={[uc.avatarTxt, { color: item.is_admin ? PRIMARY : SUBTEXT }]}>
          {item.name?.charAt(0)?.toUpperCase() ?? '?'}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={uc.name}>{item.name || 'Unknown'}</Text>
          {item.is_admin && (
            <View style={uc.adminBadge}>
              <Shield size={9} color={PRIMARY} strokeWidth={2.5} />
              <Text style={uc.adminBadgeTxt}>Admin</Text>
            </View>
          )}
        </View>
        <Text style={uc.email}>{item.email}</Text>
        <Text style={uc.date}>
          Joined {new Date(item.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={TEXT} strokeWidth={2.2} />
        </TouchableOpacity>
        <View style={{ flex: 1, paddingHorizontal: 12 }}>
          <Text style={s.headerEye}>ADMIN</Text>
          <Text style={s.headerTitle}>Users</Text>
        </View>
        <Text style={{ color: SUBTEXT, fontSize: 13, fontWeight: '600' }}>{filtered.length} users</Text>
      </View>

      {/* Search */}
      <View style={s.searchRow}>
        <Search size={16} color={SUBTEXT} style={{ marginRight: 8 }} />
        <TextInput
          style={s.searchInput}
          placeholder="Search by name or email…"
          placeholderTextColor={SUBTEXT}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={PRIMARY} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderUser}
          contentContainerStyle={{ padding: 16, paddingTop: 4 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', padding: 40 }}>
              <User size={40} color={SUBTEXT} strokeWidth={1.5} />
              <Text style={{ color: SUBTEXT, marginTop: 12, fontSize: 14 }}>No users found</Text>
            </View>
          }
        />
      )}

      {/* User Detail Modal */}
      <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet">
        {selected && (
          <View style={{ flex: 1, backgroundColor: BG }}>
            <View style={m.header}>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <X size={22} color={TEXT} strokeWidth={2} />
              </TouchableOpacity>
              <Text style={m.title}>User Profile</Text>
              <View style={{ width: 22 }} />
            </View>

            <ScrollView contentContainerStyle={m.scroll}>
              {/* Avatar & Name */}
              <View style={m.heroWrap}>
                <View style={[m.avatar, { backgroundColor: selected.is_admin ? PRIMARY + '33' : '#334155' }]}>
                  <Text style={[m.avatarTxt, { color: selected.is_admin ? PRIMARY : SUBTEXT }]}>
                    {selected.name?.charAt(0)?.toUpperCase() ?? '?'}
                  </Text>
                </View>
                <Text style={m.heroName}>{selected.name || 'Unknown'}</Text>
                <Text style={m.heroEmail}>{selected.email}</Text>
                {selected.is_admin && (
                  <View style={m.adminBadge}>
                    <Shield size={11} color={PRIMARY} strokeWidth={2} />
                    <Text style={m.adminBadgeTxt}>Administrator</Text>
                  </View>
                )}
              </View>

              {/* Info */}
              <Text style={m.sectionLabel}>ACCOUNT INFO</Text>
              <View style={[m.card, { backgroundColor: CARD, borderColor: BORDER }]}>
                <View style={m.infoRow}>
                  <Mail size={13} color={SUBTEXT} />
                  <Text style={m.infoTxt}>{selected.email}</Text>
                </View>
                {selected.phone && (
                  <View style={[m.infoRow, { borderTopWidth: 1, borderTopColor: BORDER, paddingTop: 10, marginTop: 6 }]}>
                    <Phone size={13} color={SUBTEXT} />
                    <Text style={m.infoTxt}>{selected.phone}</Text>
                  </View>
                )}
                <View style={[m.infoRow, { borderTopWidth: 1, borderTopColor: BORDER, paddingTop: 10, marginTop: 6 }]}>
                  <Calendar size={13} color={SUBTEXT} />
                  <Text style={m.infoTxt}>
                    Joined {new Date(selected.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </Text>
                </View>
              </View>

              {/* Stats */}
              <Text style={m.sectionLabel}>STATS</Text>
              <View style={m.statsRow}>
                <View style={[m.statCard, { backgroundColor: CARD, borderColor: BORDER }]}>
                  <Text style={m.statValue}>{userOrders.length}</Text>
                  <Text style={m.statLabel}>Orders</Text>
                </View>
                <View style={[m.statCard, { backgroundColor: CARD, borderColor: BORDER }]}>
                  <Text style={m.statValue}>GH₵{totalSpend(userOrders).toFixed(0)}</Text>
                  <Text style={m.statLabel}>Spent</Text>
                </View>
                <View style={[m.statCard, { backgroundColor: CARD, borderColor: BORDER }]}>
                  <Text style={m.statValue}>{selected.mood_history?.length ?? 0}</Text>
                  <Text style={m.statLabel}>Scans</Text>
                </View>
              </View>

              {/* Recent Orders */}
              {loadingOrders ? (
                <ActivityIndicator color={PRIMARY} style={{ marginVertical: 16 }} />
              ) : userOrders.length > 0 && (
                <>
                  <Text style={m.sectionLabel}>RECENT ORDERS</Text>
                  <View style={[m.card, { backgroundColor: CARD, borderColor: BORDER }]}>
                    {userOrders.slice(0, 5).map((order, i) => (
                      <View
                        key={order.id}
                        style={[m.orderRow, i < Math.min(userOrders.length, 5) - 1 && { borderBottomWidth: 1, borderBottomColor: BORDER }]}
                      >
                        <Text style={m.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
                        <Text style={[m.orderStatus, {
                          color: order.status === 'delivered' ? '#4ADE80'
                            : order.status === 'paid' ? '#38BDF8'
                            : SUBTEXT,
                        }]}>
                          {order.status}
                        </Text>
                        <Text style={m.orderPrice}>GH₵{Number(order.total_price).toFixed(2)}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {/* Actions */}
              <Text style={m.sectionLabel}>ACTIONS</Text>
              <TouchableOpacity
                style={[m.actionBtn, {
                  backgroundColor: selected.is_admin ? '#7F1D1D22' : '#1D4ED822',
                  borderColor:     selected.is_admin ? '#7F1D1D'   : '#1D4ED8',
                }]}
                onPress={() => handleToggleAdmin(selected)}
              >
                {selected.is_admin
                  ? <Ban    size={16} color="#F87171" strokeWidth={2} />
                  : <Shield size={16} color="#60A5FA" strokeWidth={2} />
                }
                <Text style={[m.actionBtnTxt, { color: selected.is_admin ? '#F87171' : '#60A5FA' }]}>
                  {selected.is_admin ? 'Remove Admin Access' : 'Grant Admin Access'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[m.actionBtn, { backgroundColor: '#7F1D1D22', borderColor: '#7F1D1D' }]}
                onPress={() => handleDeleteUser(selected)}
              >
                <Ban size={16} color="#F87171" strokeWidth={2} />
                <Text style={[m.actionBtnTxt, { color: '#F87171' }]}>Delete User Profile</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const uc = StyleSheet.create({
  card:         { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, gap: 12 },
  avatar:       { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  avatarTxt:    { fontSize: 18, fontWeight: '900' },
  name:         { fontSize: 14, fontWeight: '700', color: TEXT, marginBottom: 2 },
  email:        { fontSize: 12, color: SUBTEXT, marginBottom: 2 },
  date:         { fontSize: 11, color: SUBTEXT },
  adminBadge:   { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: PRIMARY + '22', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  adminBadgeTxt:{ fontSize: 9, fontWeight: '800', color: PRIMARY },
});

const s = StyleSheet.create({
  header:      { paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: 16, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: BORDER },
  backBtn:     { width: 36, height: 36, borderRadius: 18, backgroundColor: CARD, justifyContent: 'center', alignItems: 'center' },
  headerEye:   { fontSize: 9, fontWeight: '800', color: PRIMARY, letterSpacing: 3, marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: TEXT, letterSpacing: -0.5 },
  searchRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: CARD, margin: 16, marginBottom: 8, borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: BORDER, height: 44 },
  searchInput: { flex: 1, fontSize: 14, color: TEXT },
});

const m = StyleSheet.create({
  header:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Platform.OS === 'ios' ? 56 : 20, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: BORDER },
  title:        { fontSize: 16, fontWeight: '800', color: TEXT },
  scroll:       { padding: 16 },
  heroWrap:     { alignItems: 'center', paddingVertical: 24 },
  avatar:       { width: 72, height: 72, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarTxt:    { fontSize: 30, fontWeight: '900' },
  heroName:     { fontSize: 20, fontWeight: '900', color: TEXT, marginBottom: 4 },
  heroEmail:    { fontSize: 13, color: SUBTEXT, marginBottom: 8 },
  adminBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: PRIMARY + '22', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: PRIMARY + '44' },
  adminBadgeTxt:{ fontSize: 11, fontWeight: '800', color: PRIMARY },
  sectionLabel: { fontSize: 10, fontWeight: '800', color: SUBTEXT, letterSpacing: 2, marginBottom: 8, marginTop: 8 },
  card:         { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 4 },
  infoRow:      { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoTxt:      { fontSize: 13, color: TEXT, fontWeight: '500' },
  statsRow:     { flexDirection: 'row', gap: 10, marginBottom: 4 },
  statCard:     { flex: 1, borderRadius: 12, padding: 14, borderWidth: 1, alignItems: 'center' },
  statValue:    { fontSize: 20, fontWeight: '900', color: TEXT, letterSpacing: -0.5 },
  statLabel:    { fontSize: 11, color: SUBTEXT, marginTop: 2 },
  orderRow:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  orderId:      { flex: 1, fontSize: 12, fontWeight: '700', color: TEXT },
  orderStatus:  { fontSize: 11, fontWeight: '600', textTransform: 'capitalize', marginRight: 10 },
  orderPrice:   { fontSize: 13, fontWeight: '800', color: TEXT },
  actionBtn:    { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 10 },
  actionBtnTxt: { fontSize: 14, fontWeight: '700' },
});