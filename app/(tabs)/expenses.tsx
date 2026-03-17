import { View, Text, ScrollView, ActivityIndicator, RefreshControl, TouchableOpacity, Alert, TextInput, Modal, FlatList } from 'react-native';
import { AlertCircle, FileText, ArrowDownLeft, Coffee, ShoppingCart, Car, Home as HomeIcon, Wallet, CreditCard, Search, X, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../lib/supabase';
import { ensureProfile } from '../lib/profile';
import { getDeviceId } from '../lib/device';
import { formatMoney, getInrFxRate } from '../lib/currency';

interface Expense {
  id: string;
  amount: number;
  merchant: string | null;
  category_id: string | null;
  date: string;
  is_manual: boolean;
  created_at: string;
  categories?: {
    name: string;
    icon: string | null;
    color_hex: string | null;
  } | null;
}

const CATEGORY_MAPPING: Record<string, any> = {
  Food: Coffee,
  Shopping: ShoppingCart,
  Transport: Car,
  Housing: HomeIcon,
  Essentials: Wallet,
  Bills: CreditCard,
};

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [currency, setCurrency] = useState<string>('INR');
  const [inrFxRate, setInrFxRate] = useState<number | null>(null);
  const { category, expenseId } = useLocalSearchParams<{ category?: string; expenseId?: string }>();
  const [searchQuery, setSearchQuery] = useState(category || '');
  const [selectedExpense, setSelectedExpense] = useState<any>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [sortMode, setSortMode] = useState<'recent' | 'category'>('recent');
  const [selectedMonth, setSelectedMonth] = useState<Date | null>(null);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const PAGE_SIZE = 30;
  const [pendingOpenExpenseId, setPendingOpenExpenseId] = useState<string | null>(
    typeof expenseId === 'string' && expenseId.length > 0 ? expenseId : null
  );

  const getSelectedMonthRangeUtc = (d: Date | null) => {
    if (!d) return null;
    const year = d.getFullYear();
    const month = d.getMonth();
    const start = new Date(Date.UTC(year, month, 1, 0, 0, 0));
    const end = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0));
    return { start, end };
  };

  const allCategories = Array.from(
    new Set(expenses.map((e) => e.categories?.name).filter(Boolean) as string[])
  ).sort();

  const getMonthLabel = (date: Date | null) => {
    if (!date) return 'All time';
    return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  };

  const changeMonth = (direction: 'prev' | 'next') => {
    setSelectedMonth((current) => {
      const base = current ?? new Date();
      const newDate = new Date(base);
      newDate.setDate(1);
      newDate.setMonth(base.getMonth() + (direction === 'prev' ? -1 : 1));
      return newDate;
    });
  };

  const filteredExpenses = expenses
    .filter(exp => {
      const matchesSearch =
        (exp.merchant?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (exp.categories?.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        exp.amount.toString().includes(searchQuery);

      if (!selectedMonth) return matchesSearch;

      const d = new Date(exp.date);
      return (
        matchesSearch &&
        d.getMonth() === selectedMonth.getMonth() &&
        d.getFullYear() === selectedMonth.getFullYear()
      );
    })
    .sort((a, b) => {
      if (sortMode === 'recent') {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      const catA = (a.categories?.name || 'Uncategorized').toLowerCase();
      const catB = (b.categories?.name || 'Uncategorized').toLowerCase();
      if (catA === catB) {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      return catA.localeCompare(catB);
    });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (category) {
      setSearchQuery(category);
    }
  }, [category]);

  // When user changes month, fetch that month's expenses from DB (server-side),
  // so the list reflects the selected month instead of filtering only the currently loaded page.
  useEffect(() => {
    if (!profileId) return;
    // Clear current list so we don't show mixed months while fetching.
    setHasMore(true);
    setExpenses([]);
    setError(null);
    setLoading(true);
    void loadExpenses(profileId, { reset: true }).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth, profileId]);

  useEffect(() => {
    if (typeof expenseId === 'string' && expenseId.length > 0) {
      setPendingOpenExpenseId(expenseId);
    }
  }, [expenseId]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const profile = await ensureProfile();
      setProfileId(profile.id);
      setCurrency(profile.currency || 'INR');
      const rate = await getInrFxRate(profile.currency || 'INR');
      setInrFxRate(rate);
      await loadExpenses(profile.id, { reset: true });
    } catch (err: any) {
      setError(err.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  const loadExpenses = async (pId: string, opts?: { reset?: boolean }) => {
    const reset = !!opts?.reset;
    const dId = await getDeviceId();
    const start = reset ? 0 : expenses.length;
    const end = start + PAGE_SIZE - 1;

    const range = getSelectedMonthRangeUtc(selectedMonth);

    let query = supabase
      .from('expenses')
      .select(
        `
        *,
        categories (
          name,
          icon,
          color_hex
        )
      `
      )
      .eq('profile_id', pId)
      .or(`device_id.eq.${dId},is_manual.eq.true`)
      .order('date', { ascending: false });

    if (range) {
      query = query.gte('date', range.start.toISOString()).lt('date', range.end.toISOString());
    }

    const { data, error: fetchError } = await query.range(start, end);

    if (fetchError) throw fetchError;

    const page = (data || []) as Expense[];
    setExpenses((prev) => (reset ? page : [...prev, ...page]));
    setHasMore(page.length === PAGE_SIZE);
  };

  const fetchExpenseById = async (id: string): Promise<Expense | null> => {
    const dId = await getDeviceId();
    const { data, error: fetchError } = await supabase
      .from('expenses')
      .select(
        `
        *,
        categories (
          name,
          icon,
          color_hex
        )
      `
      )
      .eq('id', id)
      .or(`device_id.eq.${dId},is_manual.eq.true`)
      .maybeSingle();

    if (fetchError) throw fetchError;
    return (data as Expense) ?? null;
  };

  const openExpenseDetail = async (id: string) => {
    // Prefer currently loaded item (fast), otherwise fetch it.
    const local = expenses.find((e) => e.id === id);
    if (local) {
      setSelectedExpense(local);
      setShowDetailModal(true);
      return;
    }
    try {
      setLoadingMore(true);
      const fetched = await fetchExpenseById(id);
      if (fetched) {
        setSelectedExpense(fetched);
        setShowDetailModal(true);
      } else {
        Alert.alert('Not found', 'That expense could not be loaded.');
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load expense details.');
    } finally {
      setLoadingMore(false);
    }
  };

  const loadMore = async () => {
    if (!profileId) return;
    if (loading || refreshing || loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      await loadExpenses(profileId, { reset: false });
    } catch (e: any) {
      // Keep the already loaded list usable; just stop pagination.
      setHasMore(false);
      console.warn('Failed to load more expenses:', e?.message || e);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!pendingOpenExpenseId) return;
    // Wait until initial load is done enough to show UI; then open the detail.
    if (loading) return;
    const id = pendingOpenExpenseId;
    setPendingOpenExpenseId(null);
    void openExpenseDetail(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingOpenExpenseId, loading]);

  const onRefresh = async () => {
    setRefreshing(true);
    if (profileId) {
      await loadExpenses(profileId, { reset: true });
    } else {
      await loadData();
    }
    setRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    
    return date.toLocaleDateString('en-IN', { 
      day: 'numeric', 
      month: 'short',
      year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
    });
  };

  if (error && expenses.length === 0) {
    return (
      <View className="flex-1 bg-dark-bg items-center justify-center px-8">
        <View className="bg-red-500/10 p-6 rounded-full mb-6">
          <AlertCircle size={48} color="#ef4444" />
        </View>
        <Text className="text-white text-xl font-bold text-center">Connection Error</Text>
        <Text className="text-zinc-500 mt-2 text-center leading-5">{error}</Text>
        <TouchableOpacity 
          onPress={loadData}
          className="mt-8 bg-zinc-800 px-8 py-3 rounded-full"
        >
          <Text className="text-white font-bold tracking-tight">Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-dark-bg">
      <View className="px-6 pt-16 pb-6 border-b border-dark-border">
        <Text className="text-white text-3xl font-black">History</Text>
        <View className="flex-row items-center bg-dark-card border border-dark-border rounded-2xl px-4 mt-4">
          <Search size={20} color="#3f3f46" />
          <TextInput
            className="flex-1 text-white py-3 ml-2 font-medium"
            placeholder="Search merchants, categories..."
            placeholderTextColor="#3f3f46"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Filters row: sort + month */}
        <View className="flex-row items-center justify-between mt-4">
          <View className="flex-row bg-zinc-900 rounded-full p-1 border border-dark-border">
            <TouchableOpacity
              onPress={() => setSortMode('recent')}
              className={`px-4 py-1.5 rounded-full ${sortMode === 'recent' ? 'bg-neon-primary' : ''}`}
              activeOpacity={0.8}
            >
              <Text
                className={`text-xs font-black uppercase tracking-[1px] ${
                  sortMode === 'recent' ? 'text-black' : 'text-zinc-500'
                }`}
              >
                Recent
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSortMode('category')}
              className={`px-4 py-1.5 rounded-full ${sortMode === 'category' ? 'bg-neon-primary' : ''}`}
              activeOpacity={0.8}
            >
              <Text
                className={`text-xs font-black uppercase tracking-[1px] ${
                  sortMode === 'category' ? 'text-black' : 'text-zinc-500'
                }`}
              >
                Category
              </Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => changeMonth('prev')}
              className="p-2 mr-1 rounded-full bg-zinc-900 border border-dark-border"
              activeOpacity={0.7}
            >
              <ChevronLeft size={16} color="#a1a1aa" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowMonthPicker(true)}
              className="flex-row items-center px-3 py-1.5 rounded-full bg-zinc-900 border border-dark-border"
              activeOpacity={0.8}
            >
              <Text className="text-xs font-bold text-zinc-300 mr-2">
                {getMonthLabel(selectedMonth)}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => changeMonth('next')}
              className="p-2 ml-1 rounded-full bg-zinc-900 border border-dark-border"
              activeOpacity={0.7}
            >
              <ChevronRight size={16} color="#a1a1aa" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <FlatList
        data={filteredExpenses}
        keyExtractor={(item) => item.id}
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />}
        onEndReachedThreshold={0.6}
        onEndReached={loadMore}
        renderItem={({ item: expense }) => {
          const Icon = CATEGORY_MAPPING[expense.categories?.name || ''] || ArrowDownLeft;
          return (
            <View className="px-6">
              <TouchableOpacity
                onPress={() => void openExpenseDetail(expense.id)}
                className="bg-dark-card border border-dark-border rounded-4xl p-6 mb-4 flex-row items-center"
                activeOpacity={0.7}
              >
                <View className="bg-zinc-800/80 p-5 rounded-3xl mr-5">
                  <Icon size={22} color="#fff" />
                </View>

                <View className="flex-1">
                  <Text className="text-white font-bold text-lg mb-1" numberOfLines={1}>
                    {expense.merchant?.includes('@')
                      ? expense.categories?.name || 'General Expense'
                      : expense.merchant || expense.categories?.name || 'General Expense'}
                  </Text>
                  <View className="flex-row items-center">
                    <View className="bg-zinc-800/50 px-3 py-1 rounded-full mr-3">
                      <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-widest leading-none">
                        {expense.categories?.name || 'Uncategorized'}
                      </Text>
                    </View>
                    <Text className="text-zinc-600 text-[11px] font-bold">{formatDate(expense.date)}</Text>
                  </View>
                </View>

                <View className="items-end">
                  <Text className="text-white font-black text-2xl tracking-tighter">
                    {formatMoney(expense.amount, currency, inrFxRate, 0)}
                  </Text>
                  {expense.is_manual && (
                    <View className="bg-neon-primary/10 px-2 py-0.5 rounded-full mt-1.5">
                      <Text className="text-neon-primary text-[8px] font-black uppercase">manual</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            </View>
          );
        }}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-10 pt-20">
            <View className="bg-zinc-800/50 p-10 rounded-full mb-6">
              <FileText size={64} color="#3f3f46" />
            </View>
            <Text className="text-white text-xl font-bold text-center">{searchQuery ? 'No matches' : 'Deserted here'}</Text>
            <Text className="text-zinc-500 text-sm mt-2 text-center leading-5">
              {searchQuery ? 'Try searching for something else.' : 'Start tracking by adding your first expense manually.'}
            </Text>
            {loading && (
              <View className="mt-6 items-center">
                <ActivityIndicator color="#10b981" />
                <Text className="text-zinc-600 text-xs mt-2 font-bold uppercase tracking-widest">Loading…</Text>
              </View>
            )}
          </View>
        }
        ListFooterComponent={
          <View className="px-6 pb-6">
            {(loadingMore || (loading && expenses.length > 0)) && (
              <View className="items-center py-6">
                <ActivityIndicator color="#10b981" />
                <Text className="text-zinc-600 text-xs mt-2 font-bold uppercase tracking-widest">Loading more…</Text>
              </View>
            )}
            {!hasMore && expenses.length > 0 && (
              <Text className="text-zinc-700 text-[10px] text-center font-black uppercase tracking-widest py-6">
                End of history
              </Text>
            )}
          </View>
        }
      />

      {/* Detail Modal */}
      <Modal
        visible={showDetailModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View className="flex-1 bg-black/90 items-center justify-center p-8">
          <View className="bg-dark-card w-full rounded-[48px] p-10 border border-zinc-800 shadow-2xl relative overflow-hidden">
            <View className="absolute top-0 left-0 right-0 h-40 bg-zinc-900/40 -z-10" />
            
            <View className="flex-row items-center justify-between mb-10">
              <View className="bg-neon-primary/10 p-4 rounded-[28px] border border-neon-primary/20">
                <Sparkles size={24} color="#10b981" />
              </View>
              <TouchableOpacity 
                onPress={() => setShowDetailModal(false)}
                className="bg-zinc-800 p-4 rounded-full border border-zinc-700"
              >
                <X size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {selectedExpense && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="items-center mb-10">
                  <View className="bg-zinc-800 p-8 rounded-[40px] mb-6 shadow-2xl shadow-black/40 border border-zinc-700">
                    {(() => {
                      const Icon = CATEGORY_MAPPING[selectedExpense.categories?.name || ''] || ArrowDownLeft;
                      return <Icon size={48} color="#10b981" />;
                    })()}
                  </View>
                  <Text className="text-zinc-500 text-[10px] font-black uppercase tracking-[4px] mb-2 leading-tight">
                    Transaction Amount
                  </Text>
                  <Text className="text-white text-6xl font-black tracking-tighter">
                    {formatMoney(selectedExpense.amount, currency, inrFxRate, 0)}
                  </Text>
                </View>

                <View className="gap-6">
                  <View className="bg-zinc-900/60 p-6 rounded-3xl border border-zinc-800">
                    <Text className="text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-3 italic">Verified Merchant</Text>
                    <Text className="text-white text-xl font-bold leading-tight">
                      {selectedExpense.merchant || 'General Store'}
                    </Text>
                    <Text className="text-zinc-500 text-xs mt-1 font-medium italic opacity-60">
                      Auto-verified via AI categorization
                    </Text>
                  </View>

                  <View className="flex-row gap-4">
                    <View className="flex-1 bg-zinc-900/60 p-6 rounded-3xl border border-zinc-800">
                      <Text className="text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-2 italic">Category</Text>
                      <Text className="text-white font-black text-lg">
                        {selectedExpense.categories?.name || 'General'}
                      </Text>
                    </View>
                    <View className="flex-1 bg-zinc-900/60 p-6 rounded-3xl border border-zinc-800">
                      <Text className="text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-2 italic">Date</Text>
                      <Text className="text-white font-black text-lg">
                        {formatDate(selectedExpense.date)}
                      </Text>
                    </View>
                  </View>

                  {selectedExpense.raw_sms_text && (
                    <View className="bg-zinc-900/60 p-6 rounded-3xl border border-zinc-800">
                      <Text className="text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-3 italic">Original SMS Data</Text>
                      <Text className="text-zinc-400 text-[11px] leading-5 font-medium italic">
                        "{selectedExpense.raw_sms_text}"
                      </Text>
                    </View>
                  )}
                </View>

                <TouchableOpacity 
                  onPress={() => setShowDetailModal(false)}
                  className="bg-neon-primary p-7 rounded-[32px] mt-12 items-center shadow-xl shadow-emerald-500/20"
                >
                  <Text className="text-black font-black uppercase text-sm tracking-[2px] italic">Close Details</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Month picker modal - quick jump */}
      <Modal
        visible={showMonthPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMonthPicker(false)}
      >
        <View className="flex-1 bg-black/80 items-center justify-center p-8">
          <View className="bg-dark-card w-full rounded-3xl p-6 border border-dark-border">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-white font-black text-lg">Filter by month</Text>
              <TouchableOpacity onPress={() => setShowMonthPicker(false)}>
                <X size={20} color="#a1a1aa" />
              </TouchableOpacity>
            </View>
            <ScrollView className="max-h-80">
              <TouchableOpacity
                onPress={() => {
                  setSelectedMonth(null);
                  setShowMonthPicker(false);
                }}
                className="py-3 border-b border-zinc-800"
              >
                <Text className="text-zinc-300 font-medium">All time</Text>
              </TouchableOpacity>
              {Array.from({ length: 12 }).map((_, idx) => {
                const base = selectedMonth ?? new Date();
                const candidate = new Date(base);
                candidate.setDate(1);
                candidate.setMonth(base.getMonth() - idx);
                const key = `${candidate.getFullYear()}-${candidate.getMonth()}`;
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => {
                      setSelectedMonth(candidate);
                      setShowMonthPicker(false);
                    }}
                    className="py-3 border-b border-zinc-800"
                  >
                    <Text className="text-zinc-300 font-medium">
                      {candidate.toLocaleDateString('en-IN', {
                        month: 'long',
                        year: 'numeric',
                      })}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

