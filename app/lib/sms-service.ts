import SmsAndroid from 'react-native-get-sms-android';
import { supabase } from './supabase';
import { parseSMS } from './sms-parser';
import { PermissionsAndroid, Platform } from 'react-native';

export async function requestSMSPermission() {
  if (Platform.OS !== 'android') return false;
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_SMS,
      {
        title: "✨ Auto-Track Your Expenses",
        message: "SpendSense can automatically organize your spending by reading transaction SMS from your bank. This is 100% private and stays on your device.",
        buttonNeutral: "Later",
        buttonNegative: "No thanks",
        buttonPositive: "Turn on Auto-Sync"
      }
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch (err) {
    console.warn(err);
    return false;
  }
}

export async function syncSMSExpenses(profileId: string) {
  const hasPermission = await requestSMSPermission();
  if (!hasPermission) return { success: false, count: 0 };

  // 1. Fetch categories for mapping
  const { data: categories } = await supabase.from('categories').select('id, name');
  if (!categories) return { success: false, count: 0 };

  return new Promise((resolve) => {
    // Get messages from last 30 days
    const minDate = new Date();
    minDate.setDate(minDate.getDate() - 30);
    
    const filter = {
      box: 'inbox',
      indexFrom: 0,
      maxCount: 100, // Process top 100 messages
    };

    SmsAndroid.list(
      JSON.stringify(filter),
      (fail: any) => {
        console.error("Failed to list SMS", fail);
        resolve({ success: false, count: 0 });
      },
      async (count: number, smsList: string) => {
        const messages = JSON.parse(smsList);
        let syncCount = 0;

        for (const msg of messages) {
          // Check if it's a transaction message
          const lowerBody = msg.body.toLowerCase();
          const looksLikeTransaction = 
            lowerBody.includes('spent') || 
            lowerBody.includes('debited') || 
            lowerBody.includes('transaction') || 
            lowerBody.includes('vpa') || 
            (lowerBody.includes('rs') && lowerBody.includes('at'));

          if (looksLikeTransaction) {
            const parsed = parseSMS(msg.body);
            if (parsed && parseFloat(parsed.amount) > 0) {
              // 2. Check if already exists to avoid duplicates
              // We use raw_sms_text as a unique finger print for this check
              const { data: existing } = await supabase
                .from('expenses')
                .select('id')
                .eq('profile_id', profileId)
                .eq('raw_sms_text', msg.body)
                .maybeSingle();

              if (!existing) {
                const category = categories.find(c => c.name.toLowerCase() === parsed.categoryName.toLowerCase()) 
                                || categories.find(c => c.name === 'Essentials');
                
                await supabase.from('expenses').insert({
                  profile_id: profileId,
                  amount: parseFloat(parsed.amount),
                  merchant: parsed.merchant,
                  category_id: category?.id,
                  raw_sms_text: msg.body,
                  date: new Date(msg.date).toISOString()
                });
                syncCount++;
              }
            }
          }
        }
        resolve({ success: true, count: syncCount });
      }
    );
  });
}
