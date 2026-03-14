import { View, Text, ScrollView, ActivityIndicator, RefreshControl, TouchableOpacity, Alert, TextInput } from 'react-native';
import { AlertCircle, FileText, ChevronRight, ArrowDownLeft, Coffee, ShoppingCart, Car, Home as HomeIcon, Wallet, CreditCard, MoreHorizontal, Search } from 'lucide-react-native';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ensureProfile } from '../lib/profile';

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
  const [searchQuery, setSearchQuery] = useState('');

  const filteredExpenses = expenses.filter(exp => 
    (exp.merchant?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    (exp.categories?.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    exp.amount.toString().includes(searchQuery)
  );

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const profile = await ensureProfile();
      setProfileId(profile.id);
      await loadExpenses(profile.id);
    } catch (err: any) {
      setError(err.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  const loadExpenses = async (profileId: string) => {
    const { data, error: fetchError } = await supabase
      .from('expenses')
      .select(`
        *,
        categories (
          name,
          icon,
          color_hex
        )
      `)
      .eq('profile_id', profileId)
      .order('date', { ascending: false })
      .limit(100);

    if (fetchError) throw fetchError;
    setExpenses(data || []);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (profileId) {
      await loadExpenses(profileId);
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

  if (loading && expenses.length === 0) {
    return (
      <View className="flex-1 bg-dark-bg items-center justify-center">
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="text-zinc-500 mt-4 font-medium">Fetching history...</Text>
      </View>
    );
  }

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
      </View>

      {filteredExpenses.length === 0 ? (
        <View className="flex-1 items-center justify-center px-10">
          <View className="bg-zinc-800/50 p-10 rounded-full mb-6">
            <FileText size={64} color="#3f3f46" />
          </View>
          <Text className="text-white text-xl font-bold text-center">
            {searchQuery ? "No matches" : "Deserted here"}
          </Text>
          <Text className="text-zinc-500 text-sm mt-2 text-center leading-5">
            {searchQuery ? "Try searching for something else." : "Start tracking by adding your first expense manually."}
          </Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 120 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />
          }
        >
          <View className="px-6 pt-6">
            {filteredExpenses.map((expense) => {
              const Icon = CATEGORY_MAPPING[expense.categories?.name || ''] || ArrowDownLeft;
              return (
                <TouchableOpacity
                  key={expense.id}
                  onPress={() => Alert.alert('Transaction Details', `${expense.merchant || 'General Expense'}\nAmount: ₹${expense.amount.toFixed(2)}\nDate: ${formatDate(expense.date)}\nCategory: ${expense.categories?.name || 'Uncategorized'}`)}
                  className="bg-dark-card border border-dark-border rounded-3xl p-5 mb-4 flex-row items-center"
                  activeOpacity={0.7}
                >
                  <View className="bg-zinc-800/80 p-4 rounded-2xl mr-4">
                    <Icon size={20} color="#fff" />
                  </View>
                  
                  <View className="flex-1">
                    <Text className="text-white font-bold text-base" numberOfLines={1}>
                      {expense.merchant || 'General Expense'}
                    </Text>
                    <View className="flex-row items-center mt-0.5">
                      <Text className="text-zinc-500 text-xs font-bold uppercase tracking-widest">
                        {expense.categories?.name || 'Uncategorized'}
                      </Text>
                      <View className="w-1 h-1 bg-zinc-700 rounded-full mx-2" />
                      <Text className="text-zinc-500 text-xs font-medium">
                        {formatDate(expense.date)}
                      </Text>
                    </View>
                  </View>

                  <View className="items-end ml-4">
                    <Text className="text-white font-black text-lg">
                      ₹{expense.amount.toFixed(0)}
                    </Text>
                    {expense.is_manual && (
                      <View className="bg-neon-primary/10 px-2 py-0.5 rounded-full mt-1">
                        <Text className="text-neon-primary text-[10px] font-black uppercase">manual</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

