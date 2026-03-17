import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal, TextInput, Alert, RefreshControl, Dimensions, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { LayoutDashboard, List, User, Plus, X, Search, ArrowUpRight, ArrowDownLeft, Wallet, CreditCard, ShoppingCart, Coffee, Car, Home as HomeIcon, MoreHorizontal, Bell, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { ensureProfile } from '../lib/profile';
import { supabase } from '../lib/supabase';
import { parseSMS } from '../lib/sms-parser';
import { syncSMSExpenses } from '../lib/sms-service';

const { width } = Dimensions.get('window');

interface Expense {
  id: string;
  amount: number;
  merchant: string | null;
  category_id: string | null;
  date: string;
  categories?: {
    name: string;
    icon: string | null;
  } | null;
}

interface CategoryTotal {
  category_id: string | null;
  category_name: string | null;
  total: number;
}

const CATEGORY_ICONS: Record<string, any> = {
  Food: Coffee,
  Shopping: ShoppingCart,
  Transport: Car,
  Housing: HomeIcon,
  Essentials: Wallet,
  Bills: CreditCard,
};

export default function DashboardScreen() {
  const router = useRouter();
  const [profileStatus, setProfileStatus] = useState<'loading' | 'linked' | 'error'>('loading');
  const [totalSpent, setTotalSpent] = useState<number | null>(null);
  const [categoryTotals, setCategoryTotals] = useState<CategoryTotal[]>([]);
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTotals, setLoadingTotals] = useState(false);
  const [loadingCategoryTotals, setLoadingCategoryTotals] = useState(false);
  const [loadingRecent, setLoadingRecent] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState<string>('');
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newExpense, setNewExpense] = useState({
    amount: '',
    merchant: '',
    category_id: null as string | null,
  });
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Welcome to SpendSense', desc: 'Your personalized financial tracker is ready.', time: 'Just now' },
    { id: 2, title: 'Budget Alert', desc: 'You have reached 80% of your monthly budget.', time: '2h ago' },
    { id: 3, title: 'System Update', desc: 'Version 1.0.0 is now live with enhanced security.', time: 'Yesterday' }
  ]);
  const [isSmartSyncVisible, setIsSmartSyncVisible] = useState(false);
  const [pastedSMS, setPastedSMS] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  const clearNotifications = () => {
    setNotifications([]);
    setShowNotifications(false);
  };

  const handleSmsParse = (text: string) => {
    setPastedSMS(text);
    const parsed = parseSMS(text);
    if (parsed) {
      const category = categories.find(c => c.name.toLowerCase() === parsed.categoryName.toLowerCase());
      setNewExpense({
        ...newExpense,
        amount: parsed.amount,
        merchant: parsed.merchant,
        category_id: category ? category.id : newExpense.category_id
      });
      setIsSmartSyncVisible(false);
      setShowAddModal(true); // Open the manual modal with pre-filled data
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadingTotals(true);
      setLoadingCategoryTotals(true);
      setLoadingRecent(true);
      setLoadingCategories(true);
      const profile = await ensureProfile();
      setProfileId(profile.id);
      setProfileName(profile.full_name || 'User');
      setProfileAvatar(profile.avatar_url);
      setProfileStatus('linked');

      // Render immediately after profile is ready; load the rest progressively.
      setLoading(false);

      loadTotalSpent(profile.id).finally(() => setLoadingTotals(false));
      loadCategoryTotals(profile.id).finally(() => setLoadingCategoryTotals(false));
      loadRecentExpenses(profile.id).finally(() => setLoadingRecent(false));
      loadCategories().finally(() => setLoadingCategories(false));
      autoSync(profile.id);
    } catch (err: any) {
      setProfileStatus('error');
      console.error('Error loading data:', err);
      setLoading(false);
    } finally {
      // No-op: we intentionally stop blocking UI after profile load.
    }
  };

  const loadTotalSpent = async (profileId: string) => {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const { data, error } = await supabase
      .from('expenses')
      .select('amount')
      .eq('profile_id', profileId)
      .gte('date', startOfMonth.toISOString());

    if (error) {
      console.error('Error loading total spent:', error);
      return;
    }

    const total = data?.reduce((sum, exp) => sum + parseFloat(exp.amount.toString()), 0) || 0;
    setTotalSpent(total);
  };

  const loadCategoryTotals = async (profileId: string) => {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const { data, error } = await supabase
      .from('expenses')
      .select(`
        category_id,
        amount,
        categories (name)
      `)
      .eq('profile_id', profileId)
      .gte('date', startOfMonth.toISOString());

    if (error) {
      console.error('Error loading category totals:', error);
      return;
    }

    const categoryMap = new Map<string, { name: string; total: number }>();
    
    data?.forEach((exp: any) => {
      const catId = exp.category_id || 'uncategorized';
      const catName = exp.categories?.name || 'Uncategorized';
      const current = categoryMap.get(catId) || { name: catName, total: 0 };
      current.total += parseFloat(exp.amount.toString());
      categoryMap.set(catId, current);
    });

    const totals: CategoryTotal[] = Array.from(categoryMap.entries()).map(([id, data]) => ({
      category_id: id === 'uncategorized' ? null : id,
      category_name: data.name,
      total: data.total,
    }));

    setCategoryTotals(totals);
  };

  const loadRecentExpenses = async (profileId: string) => {
    const { data, error } = await supabase
      .from('expenses')
      .select(`
        *,
        categories (
          name,
          icon
        )
      `)
      .eq('profile_id', profileId)
      .order('date', { ascending: false })
      .limit(5);

    if (error) {
      console.error('Error loading recent expenses:', error);
      return;
    }

    setRecentExpenses(data || []);
  };

  const loadCategories = async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name')
      .order('name');

    if (error) {
      console.error('Error loading categories:', error);
      return;
    }

    setCategories(data || []);
  };

  const handleAddExpense = async () => {
    if (!profileId) {
      Alert.alert('Error', 'Profile not loaded');
      return;
    }

    const amount = parseFloat(newExpense.amount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    try {
      const { error } = await supabase
        .from('expenses')
        .insert({
          profile_id: profileId,
          amount: amount,
          merchant: newExpense.merchant || null,
          category_id: newExpense.category_id || null,
          is_manual: true,
          date: new Date().toISOString(),
        });

      if (error) throw error;
      
      setPastedSMS('');
      setNewExpense({ amount: '', merchant: '', category_id: null });
      setShowAddModal(false);
      await loadData();
      Alert.alert('Success', 'Expense added successfully');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add expense');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    }
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const autoSync = async (pId: string) => {
    try {
      setIsSyncing(true);
      const result: any = await syncSMSExpenses(pId);
      if (result.success && result.count > 0) {
        // Refresh data if new expenses were found
        await Promise.all([
          loadTotalSpent(pId),
          loadCategoryTotals(pId),
          loadRecentExpenses(pId)
        ]);
        Alert.alert('Smart Sync', `Found and added ${result.count} new expenses from your SMS!`);
      }
    } catch (e) {
      console.error("Auto sync failed", e);
    } finally {
      setIsSyncing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (profileId) {
      setLoadingTotals(true);
      setLoadingCategoryTotals(true);
      setLoadingRecent(true);
      await Promise.all([
        loadTotalSpent(profileId).finally(() => setLoadingTotals(false)),
        loadCategoryTotals(profileId).finally(() => setLoadingCategoryTotals(false)),
        loadRecentExpenses(profileId).finally(() => setLoadingRecent(false)),
      ]);
    } else {
      await loadData();
    }
    setRefreshing(false);
  };

  return (
    <View className="flex-1 bg-dark-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />
        }
      >
        {/* Profile & Search Bar Header */}
        <View className="px-6 pt-16 flex-row items-center justify-between">
          <TouchableOpacity 
            className="flex-1 flex-row items-center"
            onPress={() => router.push('/profile')}
          >
            <View className="mr-3">
              {profileAvatar ? (
                <Image source={{ uri: profileAvatar }} className="w-12 h-12 rounded-2xl" />
              ) : (
                <View className="bg-zinc-800 w-12 h-12 rounded-2xl items-center justify-center border border-dark-border">
                  <User size={24} color="#10b981" />
                </View>
              )}
            </View>
            <View>
              <Text className="text-zinc-600 text-[10px] font-black uppercase tracking-tighter">Welcome back,</Text>
              <View className="flex-row items-center">
                <Text className="text-white text-xl font-black">{profileName || '—'}</Text>
                {loading && <ActivityIndicator size="small" color="#10b981" className="ml-3" />}
              </View>
            </View>
          </TouchableOpacity>
          <View className="flex-row gap-3">
            <TouchableOpacity 
              onPress={() => profileId && autoSync(profileId)}
              disabled={isSyncing}
              className={`bg-neon-primary/10 border border-neon-primary/20 p-3 rounded-2xl ${isSyncing ? 'opacity-50' : ''}`}
            >
              <Sparkles size={22} color="#10b981" />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => router.push('/expenses')}
              className="bg-dark-card border border-dark-border p-3 rounded-2xl"
            >
              <Search size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => setShowNotifications(true)}
              className="bg-dark-card border border-dark-border p-3 rounded-2xl relative"
            >
              <Bell size={22} color="#fff" />
              {notifications.length > 0 && (
                <View className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full border-2 border-dark-bg" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Total Spent Hero Section */}
        <View className="px-6 mt-8">
          <LinearGradient
            colors={['#10b981', '#059669']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            className="rounded-4xl p-8 shadow-xl shadow-green-900/20"
          >
            <View className="flex-row justify-between items-start">
              <View>
                <Text className="text-white/80 text-sm font-medium mb-1">Monthly Spending</Text>
                <Text className="text-white text-4xl font-bold tracking-tight">
                  {loadingTotals || totalSpent === null ? '₹—' : `₹${totalSpent.toLocaleString('en-IN')}`}
                </Text>
              </View>
              <View className="bg-white/20 p-2 rounded-xl">
                <ArrowUpRight size={24} color="#fff" />
              </View>
            </View>
            <View className="mt-8 flex-row items-center">
              <View className="bg-white/10 px-3 py-1.5 rounded-full flex-row items-center">
                <View className="w-2 h-2 rounded-full bg-white mr-2" />
                <Text className="text-white/90 text-[12px] font-bold">LIVE UPDATES</Text>
              </View>
              <Text className="text-white/60 text-xs ml-3 font-medium">Budget: ₹30,000</Text>
            </View>
          </LinearGradient>
        </View>

        {/* Categories Section */}
        <View className="mt-10">
          <View className="px-6 flex-row justify-between items-center mb-5">
            <Text className="text-white text-xl font-bold">Categories</Text>
            <TouchableOpacity onPress={() => router.push('/expenses')}>
              <Text className="text-neon-primary font-semibold">See all</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pl-6">
            <View className="flex-row gap-4 pr-12">
              {loadingCategoryTotals && categoryTotals.length === 0 ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <View
                    key={`cat-skel-${idx}`}
                    className="bg-dark-card border border-dark-border rounded-3xl p-6 min-w-[150px] items-center opacity-60"
                  >
                    <View className="bg-zinc-800 p-4 rounded-2xl mb-4 w-14 h-14" />
                    <View className="bg-zinc-800/70 rounded-full h-4 w-24 mb-2" />
                    <View className="bg-zinc-800/50 rounded-full h-3 w-16" />
                  </View>
                ))
              ) : categoryTotals.length === 0 ? (
                <View className="bg-dark-card border border-dark-border rounded-3xl p-6 min-w-[220px]">
                  <Text className="text-zinc-400 font-medium">No category insights yet.</Text>
                  <Text className="text-zinc-600 text-xs mt-1 font-medium">Add a few expenses and we’ll summarize them here.</Text>
                </View>
              ) : (
                categoryTotals.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.category_name || ''] || MoreHorizontal;
                  const catName = cat.category_name || 'Uncategorized';
                  return (
                    <TouchableOpacity
                      key={cat.category_id || 'uncategorized'}
                      onPress={() => router.push(`/expenses?category=${encodeURIComponent(catName)}`)}
                      activeOpacity={0.75}
                      className="bg-dark-card border border-dark-border rounded-3xl p-6 min-w-[150px] items-center"
                    >
                      <View className="bg-zinc-800 p-4 rounded-2xl mb-4">
                        <Icon size={24} color="#10b981" />
                      </View>
                      <Text className="text-white font-bold text-base text-center">{catName}</Text>
                      <Text className="text-zinc-500 text-sm mt-1 font-medium">₹{cat.total.toLocaleString('en-IN')}</Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </ScrollView>
        </View>

        {/* Recent Activity */}
        <View className="px-6 mt-10">
          <View className="flex-row justify-between items-center mb-5">
            <Text className="text-white text-xl font-bold">Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push('/expenses')}>
              <Text className="text-zinc-500 font-medium">View all</Text>
            </TouchableOpacity>
          </View>
          
          {recentExpenses.length === 0 ? (
            <View className="bg-dark-card border border-dark-border rounded-3xl p-10 items-center justify-center">
              <View className="bg-zinc-800/50 p-6 rounded-full mb-4">
                <List size={32} color="#3f3f46" />
              </View>
              <Text className="text-zinc-400 font-medium text-center">
                {loadingRecent ? 'Loading recent activity…' : 'Your financial journey starts here'}
              </Text>
              <TouchableOpacity 
                onPress={() => setShowAddModal(true)}
                className="mt-4 bg-neon-primary/10 px-6 py-2 rounded-full"
              >
                <Text className="text-neon-primary font-bold">Add first expense</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="gap-4">
              {recentExpenses.map((expense) => {
                const Icon = CATEGORY_ICONS[expense.categories?.name || ''] || ArrowDownLeft;
                return (
                  <TouchableOpacity
                    key={expense.id}
                    onPress={() => router.push(`/expenses?expenseId=${encodeURIComponent(expense.id)}`)}
                    className="bg-dark-card border border-dark-border rounded-3xl p-5 flex-row items-center"
                    activeOpacity={0.7}
                  >
                    <View className="bg-zinc-800/80 p-4 rounded-2xl mr-4">
                      <Icon size={20} color="#fff" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-white font-bold text-base" numberOfLines={1}>
                        {expense.merchant || 'General Expense'}
                      </Text>
                      <Text className="text-zinc-500 text-sm font-medium mt-0.5">
                        {expense.categories?.name || 'Misc'} • {formatDate(expense.date)}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-white font-black text-lg">
                        -₹{expense.amount.toFixed(0)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Action Bar */}
      <View className="absolute bottom-28 left-0 right-0 items-center">
        <TouchableOpacity
          onPress={() => setShowAddModal(true)}
          className="bg-neon-primary rounded-full shadow-2xl shadow-emerald-500/40 flex-row items-center px-8 py-5"
          activeOpacity={0.9}
        >
          <Plus size={24} color="#000" strokeWidth={3} />
          <Text className="text-black font-black ml-3 text-lg lowercase">new expense</Text>
        </TouchableOpacity>
      </View>

      {/* Modal Overhaul */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView 
            contentContainerStyle={{ flexGrow: 1 }}
            className="bg-black/70"
            keyboardShouldPersistTaps="handled"
          >
            <View className="flex-1 justify-end">
              <View className="bg-dark-card rounded-t-[40px] p-8 pb-12 shadow-2xl">
              <View className="w-12 h-1.5 bg-zinc-800 rounded-full self-center mb-6" />
              
              <View className="flex-row items-center justify-between mb-8">
                <Text className="text-white text-3xl font-black">Manual Entry</Text>
                <TouchableOpacity 
                  onPress={() => setShowAddModal(false)}
                  className="bg-zinc-800/80 p-2 rounded-full"
                >
                  <X size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              <View className="flex-row gap-4 mb-6">
                <View className="flex-1">
                  <Text className="text-zinc-500 text-[10px] font-black ml-1 mb-2 uppercase tracking-widest">Amount</Text>
                  <View className="bg-dark-bg border border-dark-border rounded-3xl p-5 flex-row items-center">
                    <Text className="text-neon-primary text-xl font-black mr-2">₹</Text>
                    <TextInput
                      className="flex-1 text-white text-2xl font-black p-0"
                      placeholder="0"
                      placeholderTextColor="#27272a"
                      value={newExpense.amount}
                      onChangeText={(text) => setNewExpense({ ...newExpense, amount: text })}
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>
              </View>

              <View className="mb-6">
                <Text className="text-zinc-500 text-[10px] font-black ml-1 mb-2 uppercase tracking-widest">Where did you spend?</Text>
                <TextInput
                  className="bg-dark-bg border border-dark-border rounded-3xl p-6 text-white text-xl font-bold"
                  placeholder="Merchant name..."
                  placeholderTextColor="#27272a"
                  value={newExpense.merchant || ''}
                  onChangeText={(text) => setNewExpense({ ...newExpense, merchant: text })}
                />
              </View>

              {categories.length > 0 && (
                <View className="mb-8">
                  <Text className="text-zinc-500 text-[10px] font-black ml-1 mb-3 uppercase tracking-widest">Select Category</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View className="flex-row gap-2">
                      {categories.map((cat) => (
                        <TouchableOpacity
                          key={cat.id}
                          onPress={() => setNewExpense({ ...newExpense, category_id: cat.id })}
                          className={`px-5 py-3 rounded-2xl ${
                            newExpense.category_id === cat.id
                              ? 'bg-neon-primary'
                              : 'bg-dark-bg border border-dark-border'
                          }`}
                        >
                          <Text
                            className={`font-black uppercase text-[10px] tracking-tight ${
                              newExpense.category_id === cat.id ? 'text-black' : 'text-zinc-400'
                            }`}
                          >
                            {cat.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              )}

              <TouchableOpacity
                onPress={handleAddExpense}
                activeOpacity={0.8}
                className="bg-neon-primary rounded-4xl p-6 items-center shadow-xl shadow-emerald-500/20"
              >
                <Text className="text-black font-black text-lg uppercase italic tracking-widest">Log Transaction</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>

      {/* Notification Center */}
      <Modal
        visible={showNotifications}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNotifications(false)}
      >
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-dark-bg h-3/4 rounded-t-5xl p-8 border-t border-dark-border">
            <View className="flex-row items-center justify-between mb-8">
              <Text className="text-white text-3xl font-black">Notices</Text>
              <TouchableOpacity 
                onPress={() => setShowNotifications(false)}
                className="bg-zinc-800 p-2 rounded-full"
              >
                <X size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {notifications.length === 0 ? (
                <View className="items-center justify-center py-20">
                  <Bell size={48} color="#27272a" />
                  <Text className="text-zinc-600 mt-4 font-bold">No new notices</Text>
                </View>
              ) : (
                notifications.map((notif) => (
                  <View key={notif.id} className="bg-dark-card border border-dark-border rounded-3xl p-5 mb-4">
                    <View className="flex-row justify-between items-start mb-2">
                      <Text className="text-white font-bold text-lg">{notif.title}</Text>
                      <Text className="text-zinc-600 text-[10px] font-bold uppercase">{notif.time}</Text>
                    </View>
                    <Text className="text-zinc-500 font-medium leading-5">{notif.desc}</Text>
                  </View>
                ))
              )}
            </ScrollView>
            
            <TouchableOpacity 
              onPress={clearNotifications}
              className="bg-zinc-800 p-5 rounded-3xl mt-6 items-center"
            >
              <Text className="text-white font-black uppercase text-xs tracking-widest">Clear All</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Smart Sync Modal */}
      <Modal
        visible={isSmartSyncVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSmartSyncVisible(false)}
      >
        <View className="flex-1 bg-black/80 items-center justify-center p-6">
          <View className="bg-dark-card w-full rounded-[40px] p-8 border border-dark-border shadow-2xl">
            <View className="flex-row items-center justify-between mb-6">
              <View className="flex-row items-center">
                <View className="bg-neon-primary/20 p-2 rounded-xl mr-3">
                  <Sparkles size={20} color="#10b981" />
                </View>
                <Text className="text-white text-2xl font-black">Smart Sync</Text>
              </View>
              <TouchableOpacity onPress={() => setIsSmartSyncVisible(false)} className="bg-zinc-800 p-2 rounded-full">
                <X size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <Text className="text-zinc-500 text-sm font-medium mb-6 leading-5">
              Paste a transaction SMS from your bank to automatically extract details and categorize them.
            </Text>

            <View className="bg-dark-bg border border-zinc-800 rounded-3xl p-5 mb-8">
              <TextInput
                className="text-zinc-300 text-sm font-medium h-32"
                placeholder="Paste bank notification here... (e.g. HDFC Bank: ₹500 spent at Swiggy)"
                placeholderTextColor="#3f3f46"
                multiline
                textAlignVertical="top"
                value={pastedSMS}
                onChangeText={handleSmsParse}
              />
            </View>

            <View className="bg-zinc-900/50 p-6 rounded-3xl mb-8">
              <Text className="text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-2">Pro Tip</Text>
              <Text className="text-zinc-500 text-xs">
                The app automatically scans for amounts and merchants like Swiggy, Uber, Amazon, etc.
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setIsSmartSyncVisible(false)}
              className="bg-zinc-800 p-5 rounded-3xl items-center"
            >
              <Text className="text-white font-black uppercase text-xs tracking-widest">Maybe Later</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

