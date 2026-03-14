import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './lib/supabase';
import { ensureProfile } from './lib/profile';
import { User, ArrowRight, ArrowLeft, ShieldCheck, Briefcase, IndianRupee, Globe, Banknote, Camera } from 'lucide-react-native';

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
];

export default function SetupScreen() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    profession: '',
    currency: 'INR',
    avatar_url: null as string | null
  });
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const profile = await ensureProfile();
      // Initially, profession is not in the DB, so we'll need to handle that.
      if (profile.full_name && profile.profession) {
        router.replace('/(tabs)');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setChecking(false);
    }
  };

  const handleNext = () => {
    if (step < 4) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleComplete = async () => {
    if (!formData.name.trim()) return;
    
    setLoading(true);
    try {
      const profile = await ensureProfile();
      const { error } = await supabase
        .from('profiles')
        .update({ 
          full_name: formData.name.trim(),
          profession: formData.profession.trim(),
          currency: formData.currency,
          avatar_url: formData.avatar_url
        })
        .eq('id', profile.id);

      if (error) throw error;
      router.replace('/(tabs)');
    } catch (err: any) {
      console.error(err);
      if (err.message && err.message.includes('profession')) {
        alert("Wait! Before you can finish, you need to add the 'profession' column to your Supabase 'profiles' table. I'll explain how in the chat!");
      } else {
        alert(err.message || "Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setFormData({ ...formData, avatar_url: result.assets[0].uri });
    }
  };

  const renderStep = () => {
    switch(step) {
      case 1:
        return (
          <View key="step1" className="items-center">
            <Text className="text-zinc-400 text-xs font-black uppercase tracking-widest mb-6 w-full text-left">
              Express your vibe
            </Text>
            <TouchableOpacity 
              onPress={pickImage}
              className="w-32 h-32 rounded-4xl bg-zinc-900 border border-zinc-800 items-center justify-center overflow-hidden mb-8"
            >
              {formData.avatar_url ? (
                <Image source={{ uri: formData.avatar_url }} className="w-full h-full" />
              ) : (
                <Camera size={32} color="#3f3f46" />
              )}
            </TouchableOpacity>
            <Text className="text-zinc-500 text-center mb-4">Tap to upload a profile photo</Text>
          </View>
        );
      case 2:
        return (
          <View key="step2">
            <Text className="text-zinc-400 text-xs font-black uppercase tracking-widest mb-4 ml-1">
              What should we call you?
            </Text>
            <TextInput
              className="text-white text-2xl font-bold py-4 border-b border-zinc-800 mb-8"
              placeholder="Your name"
              placeholderTextColor="#3f3f46"
              value={formData.name}
              onChangeText={(val) => setFormData({...formData, name: val})}
              autoFocus
            />
          </View>
        );
      case 3:
        return (
          <View key="step3">
            <Text className="text-zinc-400 text-xs font-black uppercase tracking-widest mb-4 ml-1">
              What's your profession?
            </Text>
            <View className="flex-row items-center border-b border-zinc-800 mb-8">
              <Briefcase size={20} color="#10b981" className="mr-3" />
              <TextInput
                className="flex-1 text-white text-2xl font-bold py-4"
                placeholder="e.g. Developer"
                placeholderTextColor="#3f3f46"
                value={formData.profession}
                onChangeText={(val) => setFormData({...formData, profession: val})}
                autoFocus
              />
            </View>
          </View>
        );
      case 4:
        return (
          <View key="step4">
            <Text className="text-zinc-400 text-xs font-black uppercase tracking-widest mb-6 ml-1">
              Select your currency
            </Text>
            <View className="gap-3 mb-8">
              {CURRENCIES.map((curr) => (
                <TouchableOpacity
                  key={curr.code}
                  onPress={() => setFormData({...formData, currency: curr.code})}
                  className={`flex-row items-center p-5 rounded-3xl border ${
                    formData.currency === curr.code 
                      ? 'bg-neon-primary/10 border-neon-primary' 
                      : 'bg-zinc-900/50 border-zinc-800'
                  }`}
                >
                  <View className={`w-10 h-10 rounded-full items-center justify-center mr-4 ${
                    formData.currency === curr.code ? 'bg-neon-primary' : 'bg-zinc-800'
                  }`}>
                    <Text className={`font-black ${formData.currency === curr.code ? 'text-black' : 'text-zinc-400'}`}>
                      {curr.symbol}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className={`font-bold ${formData.currency === curr.code ? 'text-white' : 'text-zinc-500'}`}>
                      {curr.name}
                    </Text>
                    <Text className="text-zinc-600 text-xs">{curr.code}</Text>
                  </View>
                  {formData.currency === curr.code && (
                    <View className="bg-neon-primary w-2 h-2 rounded-full" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-dark-bg"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="flex-1">
        <View className="flex-1 px-8 pt-20 pb-12">
          <View className="flex-row items-center justify-between mb-12">
            {step > 1 ? (
              <TouchableOpacity onPress={handleBack} className="bg-zinc-900 p-3 rounded-2xl">
                <ArrowLeft size={20} color="#fff" />
              </TouchableOpacity>
            ) : <View className="w-11" />}
            
            <View className="flex-row gap-2">
              {[1, 2, 3, 4].map((i) => (
                <View 
                  key={i} 
                  className={`h-1.5 rounded-full ${step === i ? 'w-8 bg-neon-primary' : 'w-4 bg-zinc-800'}`} 
                />
              ))}
            </View>
            <View className="w-11" />
          </View>

          <View className="items-center mb-10">
            <View className="bg-emerald-500/10 p-6 rounded-4xl mb-6">
              {step === 1 && <Camera size={48} color="#10b981" />}
              {step === 2 && <User size={48} color="#10b981" />}
              {step === 3 && <Briefcase size={48} color="#10b981" />}
              {step === 4 && <Banknote size={48} color="#10b981" />}
            </View>
            <Text className="text-white text-3xl font-black text-center mb-2">
              {step === 1 && "Identity"}
              {step === 2 && "Profile"}
              {step === 3 && "Profession"}
              {step === 4 && "Preference"}
            </Text>
          </View>

          <View className="bg-dark-card border border-dark-border rounded-4xl p-8 shadow-2xl shadow-black">
            {renderStep()}

            <TouchableOpacity
              onPress={step === 4 ? handleComplete : handleNext}
              disabled={(step === 2 && !formData.name.trim()) || (step === 3 && !formData.profession.trim()) || loading}
              className={`flex-row items-center justify-center p-6 rounded-3xl ${
                ((step === 2 && formData.name.trim()) || (step === 3 && formData.profession.trim()) || step === 4 || step === 1) 
                ? 'bg-neon-primary' : 'bg-zinc-800'
              }`}
            >
              <Text className="text-black font-black uppercase text-sm tracking-widest mr-2 italic">
                {loading ? <ActivityIndicator color="#000" /> : (step === 4 ? "Complete Setup" : "Continue")}
              </Text>
              {!loading && <ArrowRight size={18} color="#000" />}
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center justify-center mt-auto pt-10 gap-2">
            <ShieldCheck size={16} color="#3f3f46" />
            <Text className="text-zinc-600 text-[10px] font-bold uppercase tracking-tighter">
              Setup is required only once per device
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
