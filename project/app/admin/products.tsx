/**
 * app/admin/products.tsx
 * Admin — manage products (add, edit, delete)
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator, Platform, StatusBar,
  Alert, Modal, ScrollView, KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { Image } from 'expo-image';
import {
  ArrowLeft, Plus, Search, Edit3, Trash2,
  X, Save, Package,
} from 'lucide-react-native';

const PRIMARY = '#FF7A8A';
const BG      = '#0F172A';
const CARD    = '#1E293B';
const BORDER  = '#334155';
const TEXT    = '#F1F5F9';
const SUBTEXT = '#94A3B8';

interface Product {
  id:          string;
  name:        string;
  description: string;
  price:       number;
  image:       string;
  mood_tags:   string[];
  rating:      number;
}

const EMPTY: Omit<Product, 'id'> = {
  name: '', description: '', price: 0,
  image: '', mood_tags: [], rating: 4.5,
};

export default function AdminProductsScreen() {
  const router = useRouter();
  const [products,   setProducts]   = useState<Product[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [modalOpen,  setModalOpen]  = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<Omit<Product, 'id'>>(EMPTY);
  const [tagsInput, setTagsInput]   = useState('');

  const fetchProducts = useCallback(async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) console.error('[Admin Products] fetch error:', error.message);
    if (data) setProducts(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchProducts(); }, []);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditProduct(null);
    setForm(EMPTY);
    setTagsInput('');
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditProduct(product);
    setForm({
      name:        product.name,
      description: product.description,
      price:       product.price,
      image:       product.image,
      mood_tags:   product.mood_tags,
      rating:      product.rating,
    });
    setTagsInput(product.mood_tags.join(', '));
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim())        { Alert.alert('Error', 'Product name is required.');     return; }
    if (!form.description.trim()) { Alert.alert('Error', 'Description is required.');      return; }
    if (form.price <= 0)          { Alert.alert('Error', 'Price must be greater than 0.'); return; }

    setSaving(true);
    const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
    const payload = { ...form, mood_tags: tags };

    try {
      if (editProduct) {
        const { error } = await supabase.from('products').update(payload).eq('id', editProduct.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('products').insert(payload);
        if (error) throw error;
      }
      setModalOpen(false);
      fetchProducts();
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (product: Product) => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${product.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.from('products').delete().eq('id', product.id);
            if (error) { Alert.alert('Error', error.message); return; }
            fetchProducts();
          },
        },
      ]
    );
  };

  const renderProduct = ({ item }: { item: Product }) => (
    <View style={[pc.card, { backgroundColor: CARD, borderColor: BORDER }]}>
      <Image source={{ uri: item.image }} style={pc.image} contentFit="cover" />
      <View style={pc.info}>
        <Text style={pc.name} numberOfLines={1}>{item.name}</Text>
        <Text style={pc.price}>GH₵ {Number(item.price).toFixed(2)}</Text>
        <Text style={pc.tags} numberOfLines={1}>{item.mood_tags.join(', ')}</Text>
      </View>
      <View style={pc.actions}>
        <TouchableOpacity style={[pc.btn, { backgroundColor: '#1D4ED822' }]} onPress={() => openEdit(item)}>
          <Edit3 size={14} color="#60A5FA" strokeWidth={2} />
        </TouchableOpacity>
        <TouchableOpacity style={[pc.btn, { backgroundColor: '#7F1D1D22', marginTop: 6 }]} onPress={() => handleDelete(item)}>
          <Trash2 size={14} color="#F87171" strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </View>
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
          <Text style={s.headerTitle}>Products</Text>
        </View>
        <TouchableOpacity style={s.addBtn} onPress={openAdd}>
          <Plus size={18} color="#fff" strokeWidth={2.5} />
          <Text style={s.addBtnTxt}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={s.searchRow}>
        <Search size={16} color={SUBTEXT} style={{ marginRight: 8 }} />
        <TextInput
          style={s.searchInput}
          placeholder="Search products…"
          placeholderTextColor={SUBTEXT}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <Text style={s.count}>{filtered.length} products</Text>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={PRIMARY} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderProduct}
          contentContainerStyle={{ padding: 16, paddingTop: 4 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal visible={modalOpen} animationType="slide" presentationStyle="pageSheet">
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: BG }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={m.header}>
            <TouchableOpacity onPress={() => setModalOpen(false)}>
              <X size={22} color={TEXT} strokeWidth={2} />
            </TouchableOpacity>
            <Text style={m.title}>{editProduct ? 'Edit Product' : 'Add Product'}</Text>
            <TouchableOpacity style={[m.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
              {saving
                ? <ActivityIndicator size="small" color="#fff" />
                : <><Save size={14} color="#fff" /><Text style={m.saveTxt}>Save</Text></>
              }
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={m.scroll} keyboardShouldPersistTaps="handled">
            {[
              { label: 'Product Name *', value: form.name,  key: 'name',  placeholder: 'e.g. Rose Quartz Roller' },
              { label: 'Image URL *',    value: form.image, key: 'image', placeholder: 'https://images.unsplash.com/...' },
              { label: 'Price (GH₵) *',  value: String(form.price  === 0 ? '' : form.price),  key: 'price',  placeholder: '0.00', keyboard: 'numeric' },
              { label: 'Rating (0-5)',   value: String(form.rating === 0 ? '' : form.rating), key: 'rating', placeholder: '4.5',  keyboard: 'numeric' },
            ].map(field => (
              <View key={field.key} style={m.fieldWrap}>
                <Text style={m.label}>{field.label}</Text>
                <TextInput
                  style={m.input}
                  placeholder={field.placeholder}
                  placeholderTextColor={SUBTEXT}
                  value={field.value}
                  onChangeText={v =>
                    setForm(prev => ({
                      ...prev,
                      [field.key]: field.key === 'price' || field.key === 'rating'
                        ? parseFloat(v) || 0
                        : v,
                    }))
                  }
                  keyboardType={(field as any).keyboard ?? 'default'}
                />
              </View>
            ))}

            <View style={m.fieldWrap}>
              <Text style={m.label}>Description *</Text>
              <TextInput
                style={[m.input, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Product description…"
                placeholderTextColor={SUBTEXT}
                value={form.description}
                onChangeText={v => setForm(prev => ({ ...prev, description: v }))}
                multiline
              />
            </View>

            <View style={m.fieldWrap}>
              <Text style={m.label}>Mood Tags (comma separated)</Text>
              <TextInput
                style={m.input}
                placeholder="happy, calm, excited, self-care…"
                placeholderTextColor={SUBTEXT}
                value={tagsInput}
                onChangeText={setTagsInput}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const pc = StyleSheet.create({
  card:    { flexDirection: 'row', borderRadius: 14, padding: 12, marginBottom: 10, borderWidth: 1, gap: 12, alignItems: 'center' },
  image:   { width: 60, height: 60, borderRadius: 10 },
  info:    { flex: 1, gap: 3 },
  name:    { fontSize: 13, fontWeight: '700', color: TEXT },
  price:   { fontSize: 13, fontWeight: '800', color: PRIMARY },
  tags:    { fontSize: 11, color: SUBTEXT },
  actions: { gap: 0 },
  btn:     { width: 32, height: 32, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
});

const s = StyleSheet.create({
  header:      { paddingTop: Platform.OS === 'ios' ? 56 : 44, paddingBottom: 16, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: BORDER },
  backBtn:     { width: 36, height: 36, borderRadius: 18, backgroundColor: CARD, justifyContent: 'center', alignItems: 'center' },
  headerEye:   { fontSize: 9, fontWeight: '800', color: PRIMARY, letterSpacing: 3, marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: TEXT, letterSpacing: -0.5 },
  addBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: PRIMARY, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  addBtnTxt:   { fontSize: 13, fontWeight: '700', color: '#fff' },
  searchRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: CARD, margin: 16, marginBottom: 8, borderRadius: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: BORDER, height: 44 },
  searchInput: { flex: 1, fontSize: 14, color: TEXT },
  count:       { fontSize: 11, color: SUBTEXT, paddingHorizontal: 16, marginBottom: 4, fontWeight: '600' },
});

const m = StyleSheet.create({
  header:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Platform.OS === 'ios' ? 56 : 20, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: BORDER },
  title:    { fontSize: 17, fontWeight: '800', color: TEXT },
  saveBtn:  { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: PRIMARY, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  saveTxt:  { fontSize: 13, fontWeight: '700', color: '#fff' },
  scroll:   { padding: 20 },
  fieldWrap:{ marginBottom: 16 },
  label:    { fontSize: 11, fontWeight: '700', color: SUBTEXT, marginBottom: 6, letterSpacing: 0.5 },
  input:    { backgroundColor: CARD, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: TEXT, borderWidth: 1, borderColor: BORDER },
});