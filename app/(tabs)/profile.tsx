import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Modal, TextInput, Alert, Image, Switch } from 'react-native';
import { User, Shield, CreditCard, Bell, ChevronRight, Monitor, LogOut, Settings, X, Check, Camera, Globe } from 'lucide-react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ensureProfile } from '../lib/profile';
import { getDeviceId } from '../lib/device';
import { supabase } from '../lib/supabase';
import { getInrFxRate, setInrFxRate } from '../lib/currency';

interface Profile {
  id: string;
  device_id: string;
  full_name: string | null;
  profession: string | null;
  avatar_url: string | null;
  currency: string;
  created_at: string;
}

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState<string>('');
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newProfession, setNewProfession] = useState('');
  const [saving, setSaving] = useState(false);
  const [isCurrencyModalVisible, setIsCurrencyModalVisible] = useState(false);
  const [isFxModalVisible, setIsFxModalVisible] = useState(false);
  const [pendingCurrency, setPendingCurrency] = useState<string>('INR');
  const [fxRateInput, setFxRateInput] = useState('');
  const [isNotifModalVisible, setIsNotifModalVisible] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Welcome to SpendSense', desc: 'Your personalized financial tracker is ready.', time: 'Just now' },
    { id: 2, title: 'Tips', desc: 'Add categories to your expenses for better insights.', time: '1h ago' }
  ]);

  const CURRENCIES = [
    { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    { code: 'USD', symbol: '$', name: 'US Dollar' },
    { code: 'EUR', symbol: '€', name: 'Euro' },
    { code: 'GBP', symbol: '£', name: 'British Pound' },
  ];

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const id = await getDeviceId();
      setDeviceId(id);
      const profileData = await ensureProfile();
      setProfile(profileData as Profile);
      setNewName(profileData.full_name || '');
      setNewProfession(profileData.profession || '');
      setPendingCurrency((profileData as any).currency || 'INR');
      const savedRate = await getInrFxRate((profileData as any).currency || 'INR');
      setFxRateInput(savedRate ? String(savedRate) : '');
    } catch (err: any) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateName = async () => {
    if (!newName.trim() || !profile) return;
    
    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ 
          full_name: newName.trim(),
          profession: newProfession.trim()
        })
        .eq('id', profile.id);

      if (updateError) throw updateError;
      
      setProfile({ ...profile, full_name: newName.trim(), profession: newProfession.trim() });
      setIsEditModalVisible(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCurrency = async (code: string) => {
    if (!profile) return;
    try {
      // If switching away from INR, ask for FX rate (1 INR = ? selected currency)
      if (code !== 'INR') {
        setPendingCurrency(code);
        const savedRate = await getInrFxRate(code);
        setFxRateInput(savedRate ? String(savedRate) : '');
        setIsFxModalVisible(true);
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .update({ currency: code })
        .eq('id', profile.id);
      if (error) throw error;
      setProfile({ ...profile, currency: code });
      setIsCurrencyModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  const handleSaveFxAndCurrency = async () => {
    if (!profile) return;
    const rate = Number((fxRateInput || '').trim());
    if (!Number.isFinite(rate) || rate <= 0) {
      Alert.alert('Invalid rate', `Enter a valid FX rate for 1 INR in ${pendingCurrency}.\nExample: 1 INR = 0.012 USD`);
      return;
    }

    try {
      await setInrFxRate(pendingCurrency, rate);

      const { error } = await supabase
        .from('profiles')
        .update({ currency: pendingCurrency })
        .eq('id', profile.id);
      if (error) throw error;

      setProfile({ ...profile, currency: pendingCurrency });
      setIsFxModalVisible(false);
      setIsCurrencyModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save currency settings');
    }
  };

  const handleImagePick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need camera roll permissions to upload a photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets[0].uri && profile) {
      const uri = result.assets[0].uri;
      setSaving(true);
      try {
        // In a real app, you'd upload to Supabase Storage first.
        // For this prototype, we'll store the local URI to simulate it.
        const { error } = await supabase
          .from('profiles')
          .update({ avatar_url: uri })
          .eq('id', profile.id);
        
        if (error) throw error;
        setProfile({ ...profile, avatar_url: uri });
        Alert.alert('Success', 'Profile photo updated!');
      } catch (err: any) {
        Alert.alert('Error', err.message);
      } finally {
        setSaving(false);
      }
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
    setIsNotifModalVisible(false);
  };

  const handleWipeData = () => {
    Alert.alert(
      'Reset Profile',
      'This will clear your identity and restart the setup process. Your expenses will be preserved.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset', 
          style: 'destructive',
          onPress: async () => {
            try {
              // Clearing the name in Supabase for this device for testing purposes or just redirecting
              const { error } = await supabase
                .from('profiles')
                .update({ full_name: null })
                .eq('id', profile?.id);
              
              if (error) throw error;
              Alert.alert('Reset Successful', 'App will now restart.');
              // Force navigation to setup
              router.replace('/setup');
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View className="flex-1 bg-dark-bg items-center justify-center">
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-dark-bg">
      <View className="px-6 pt-16 pb-8">
        <View className="flex-row items-center justify-between mb-8">
          <Text className="text-white text-3xl font-black">Account</Text>
          <TouchableOpacity 
            onPress={() => setIsEditModalVisible(true)}
            className="bg-dark-card p-3 rounded-2xl border border-dark-border"
          >
            <Settings size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* User Identity */}
        <TouchableOpacity 
          activeOpacity={0.8}
          onPress={handleImagePick}
          className="items-center mb-10"
        >
          <View className="relative">
            <View className="bg-zinc-800 rounded-4xl border border-dark-border overflow-hidden w-32 h-32 items-center justify-center">
              {profile?.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} className="w-full h-full" />
              ) : (
                <User size={64} color="#10b981" />
              )}
            </View>
            <View className="absolute -bottom-2 -right-2 bg-neon-primary p-2 rounded-2xl">
              <Camera size={16} color="#000" strokeWidth={3} />
            </View>
          </View>
          <Text className="text-white text-2xl font-black mt-6">
            {profile?.full_name || 'Incognito User'}
          </Text>
          {profile?.profession && (
            <Text className="text-neon-primary font-bold text-sm mt-1">
              {profile.profession}
            </Text>
          )}
          <Text className="text-zinc-500 font-bold uppercase tracking-widest text-[10px] mt-1">
            Tap to change photo
          </Text>
        </TouchableOpacity>

        {/* Action Menu */}
        <View className="gap-4">
          <Text className="text-zinc-500 text-xs font-black uppercase tracking-widest ml-1">Settings</Text>
          
          <TouchableOpacity 
            onPress={() => setIsCurrencyModalVisible(true)}
            className="bg-dark-card border border-dark-border rounded-3xl p-5 flex-row items-center"
          >
            <View className="bg-blue-500/10 p-3 rounded-2xl mr-4">
              <CreditCard size={20} color="#3b82f6" />
            </View>
            <View className="flex-1">
              <Text className="text-white font-bold">Default Currency</Text>
              <Text className="text-zinc-500 text-xs font-medium mt-0.5">{profile?.currency || 'INR'} ({CURRENCIES.find(c => c.code === profile?.currency)?.name || 'Indian Rupee'})</Text>
            </View>
            <ChevronRight size={20} color="#3f3f46" />
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => setIsNotifModalVisible(true)}
            className="bg-dark-card border border-dark-border rounded-3xl p-5 flex-row items-center"
          >
            <View className="bg-emerald-500/10 p-3 rounded-2xl mr-4">
              <Bell size={20} color="#10b981" />
            </View>
            <View className="flex-1">
              <Text className="text-white font-bold">Notifications</Text>
              <Text className="text-zinc-500 text-xs font-medium mt-0.5">{notificationsEnabled ? 'Enabled • All transactions' : 'Muted'}</Text>
            </View>
            <Switch 
              value={notificationsEnabled} 
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: '#27272a', true: '#10b981' }}
              thumbColor="#fff"
            />
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => Alert.alert('Device Info', `Secure ID: ${deviceId}`)}
            className="bg-dark-card border border-dark-border rounded-3xl p-5 flex-row items-center"
          >
            <View className="bg-orange-500/10 p-3 rounded-2xl mr-4">
              <Monitor size={20} color="#f97316" />
            </View>
            <View className="flex-1">
              <Text className="text-white font-bold">Privacy & Security</Text>
              <Text className="text-zinc-500 text-xs font-medium mt-0.5" numberOfLines={1}>Encrypted • {deviceId}</Text>
            </View>
            <ChevronRight size={20} color="#3f3f46" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          onPress={handleWipeData}
          className="mt-12 bg-red-500/10 border border-red-500/20 rounded-3xl p-5 flex-row items-center justify-center"
        >
          <LogOut size={20} color="#ef4444" className="mr-3" />
          <Text className="text-red-500 font-black uppercase text-sm tracking-widest">Reset</Text>
        </TouchableOpacity>
        
        <View className="mt-12 mb-8">
          <Text className="text-zinc-600 text-[10px] text-center font-bold uppercase">
            SpendSense v1.0.0 • Verified Profile
          </Text>
        </View>
      </View>

      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-dark-bg rounded-t-4xl p-8 border-t border-dark-border">
            <View className="flex-row items-center justify-between mb-8">
              <Text className="text-white text-2xl font-black">Edit Profile</Text>
              <TouchableOpacity 
                onPress={() => setIsEditModalVisible(false)}
                className="bg-zinc-800 p-2 rounded-full"
              >
                <X size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <View className="mb-6">
              <Text className="text-zinc-500 text-xs font-black uppercase tracking-widest ml-1 mb-3">Display Name</Text>
              <TextInput
                className="bg-dark-card border border-dark-border rounded-3xl p-6 text-white text-xl font-bold"
                placeholder="Enter your name"
                placeholderTextColor="#3f3f46"
                value={newName}
                onChangeText={setNewName}
              />
            </View>

            <View className="mb-10">
              <Text className="text-zinc-500 text-xs font-black uppercase tracking-widest ml-1 mb-3">Profession</Text>
              <TextInput
                className="bg-dark-card border border-dark-border rounded-3xl p-6 text-white text-xl font-bold"
                placeholder="Enter your profession"
                placeholderTextColor="#3f3f46"
                value={newProfession}
                onChangeText={setNewProfession}
              />
            </View>

            <TouchableOpacity
              onPress={handleUpdateName}
              disabled={saving || !newName.trim()}
              className="bg-neon-primary p-6 rounded-3xl flex-row items-center justify-center"
            >
              {saving ? (
                <ActivityIndicator color="#000" />
              ) : (
                <>
                  <Check size={20} color="#000" className="mr-2" />
                  <Text className="text-black font-black uppercase text-sm tracking-widest italic">Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={isCurrencyModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsCurrencyModalVisible(false)}
      >
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-dark-bg rounded-t-5xl p-8 border-t border-dark-border">
            <View className="flex-row items-center justify-between mb-8">
              <Text className="text-white text-2xl font-black">Select Currency</Text>
              <TouchableOpacity onPress={() => setIsCurrencyModalVisible(false)} className="bg-zinc-800 p-2 rounded-full">
                <X size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            <View className="gap-3">
              {CURRENCIES.map((curr) => (
                <TouchableOpacity
                  key={curr.code}
                  onPress={() => handleUpdateCurrency(curr.code)}
                  className={`flex-row items-center p-5 rounded-3xl border ${
                    profile?.currency === curr.code ? 'bg-neon-primary/10 border-neon-primary' : 'bg-dark-card border-dark-border'
                  }`}
                >
                  <Text className={`text-xl font-black mr-4 ${profile?.currency === curr.code ? 'text-neon-primary' : 'text-zinc-500'}`}>{curr.symbol}</Text>
                  <Text className={`font-bold flex-1 ${profile?.currency === curr.code ? 'text-white' : 'text-zinc-400'}`}>{curr.name}</Text>
                  {profile?.currency === curr.code && <Check size={18} color="#10b981" />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* FX rate modal (manual conversion) */}
      <Modal
        visible={isFxModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsFxModalVisible(false)}
      >
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-dark-bg rounded-t-5xl p-8 border-t border-dark-border">
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-white text-2xl font-black">Set FX rate</Text>
              <TouchableOpacity onPress={() => setIsFxModalVisible(false)} className="bg-zinc-800 p-2 rounded-full">
                <X size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <Text className="text-zinc-500 font-bold mb-3">
              1 INR = ? {pendingCurrency}
            </Text>
            <TextInput
              className="bg-dark-card border border-dark-border rounded-3xl p-5 text-white text-lg font-bold mb-6"
              placeholder={`Example: ${pendingCurrency === 'USD' ? '0.012' : '0.01'}`}
              placeholderTextColor="#3f3f46"
              value={fxRateInput}
              onChangeText={setFxRateInput}
              keyboardType="decimal-pad"
            />

            <TouchableOpacity
              onPress={handleSaveFxAndCurrency}
              className="bg-neon-primary p-6 rounded-3xl items-center"
            >
              <Text className="text-black font-black uppercase text-sm tracking-widest italic">Save</Text>
            </TouchableOpacity>

            <Text className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest mt-4">
              Note: amounts are stored in INR; this only changes display.
            </Text>
          </View>
        </View>
      </Modal>

      <Modal
        visible={isNotifModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsNotifModalVisible(false)}
      >
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-dark-bg h-3/4 rounded-t-5xl p-8 border-t border-dark-border">
            <View className="flex-row items-center justify-between mb-8">
              <Text className="text-white text-3xl font-black">Notice Hub</Text>
              <TouchableOpacity onPress={() => setIsNotifModalVisible(false)} className="bg-zinc-800 p-2 rounded-full">
                <X size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {notifications.length === 0 ? (
                <View className="items-center justify-center py-20">
                  <Bell size={48} color="#27272a" />
                  <Text className="text-zinc-600 mt-4 font-bold">Inbox clear</Text>
                </View>
              ) : (
                notifications.map((n) => (
                  <View key={n.id} className="bg-dark-card border border-dark-border rounded-3xl p-5 mb-4">
                    <Text className="text-white font-bold text-lg mb-1">{n.title}</Text>
                    <Text className="text-zinc-500 font-medium leading-5">{n.desc}</Text>
                    <Text className="text-zinc-700 text-[10px] font-black uppercase mt-3">{n.time}</Text>
                  </View>
                ))
              )}
            </ScrollView>
            <TouchableOpacity onPress={clearNotifications} className="bg-zinc-800 p-5 rounded-3xl mt-6 items-center">
              <Text className="text-white font-black uppercase text-xs tracking-widest">Clear Hub</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

