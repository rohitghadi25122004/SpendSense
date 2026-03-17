import { supabase } from './supabase';
import { categorizeSMSBatch } from './ai-service';
import { PermissionsAndroid, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDeviceId } from './device';

function getSmsAndroidModule(): any | null {
  if (Platform.OS !== 'android') return null;
  try {
    // Lazy-load optional native module so bundling doesn't fail when it's absent.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('react-native-get-sms-android');
  } catch {
    return null;
  }
}

function looksLikeScamOrOtp(bodyLower: string) {
  // Block common spam/scam patterns even if they contain "credited"/"debited".
  // Example user shared: "Personal loan is ready ... Use OTP 3452 ... http://..."
  const hasOtp = /\botp\b/.test(bodyLower);
  const hasUrl = /https?:\/\//.test(bodyLower) || /\bwww\./.test(bodyLower);
  const scamKeywords = [
    'personal loan',
    'pre-approved',
    'preapproved',
    'loan is ready',
    'loan ready',
    'instant loan',
    'get loan',
    'limited time',
    'offer',
    'signup',
    'sign up',
    'click',
    'free',
    'win',
    'congratulations',
  ];
  const hasScamKeyword = scamKeywords.some(k => bodyLower.includes(k));

  // OTP and/or URL is a very strong signal it's not a real transaction alert for our use-case.
  if (hasOtp) return true;
  if (hasUrl && hasScamKeyword) return true;

  // Also block "loan" promos with currency mention.
  if (bodyLower.includes('loan') && (hasOtp || hasUrl || hasScamKeyword)) return true;

  return false;
}

function looksLikeTransaction(bodyLower: string) {
  // Positive transaction signals
  const hasTransactionKeyword = bodyLower.includes('debited') || bodyLower.includes('credited');
  const hasCurrency =
    bodyLower.includes('amount') ||
    bodyLower.includes('rs') ||
    bodyLower.includes('inr') ||
    bodyLower.includes('₹') ||
    bodyLower.includes('$') ||
    bodyLower.includes('usd') ||
    bodyLower.includes('eur') ||
    bodyLower.includes('gbp');

  if (!hasTransactionKeyword || !hasCurrency) return false;

  // Negative signals
  if (looksLikeScamOrOtp(bodyLower)) return false;

  // Additional guard: many scams say "credited to your bank a/c" but don't include typical refs
  // Accept transactions that look like bank alerts / UPI refs / card refs etc.
  const hasRef =
    bodyLower.includes('upi ref') ||
    bodyLower.includes('ref no') ||
    bodyLower.includes('utr') ||
    bodyLower.includes('txn') ||
    bodyLower.includes('transaction') ||
    bodyLower.includes('a/c') ||
    bodyLower.includes('acct');

  return hasRef || bodyLower.includes('credited to') || bodyLower.includes('debited for');
}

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

export async function syncSMSExpenses(
  profileId: string, 
  onBatchComplete?: (count: number) => void,
  onDiscovery?: (totalToProcess: number) => void
) {
  const SmsAndroid = getSmsAndroidModule();
  if (!SmsAndroid) {
    console.warn(
      '[Sync] SMS module not available. Install `react-native-get-sms-android` (and configure native build) to enable SMS sync.'
    );
    return { success: false, count: 0 };
  }

  const hasPermission = await requestSMSPermission();
  if (!hasPermission) return { success: false, count: 0 };

  // 1. Fetch categories for mapping
  const { data: categories } = await supabase.from('categories').select('id, name');
  if (!categories) return { success: false, count: 0 };

  // 2. Identification
  const deviceId = await getDeviceId();
  console.log(`[Sync] Device ID: ${deviceId.substring(0, 8)}...`);

  // 3. Strategy: Check if we've synced today
  const lastSyncStr = await AsyncStorage.getItem(`last_sms_sync_date_${deviceId}`);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  let minDate: number;
  
  if (lastSyncStr && new Date(lastSyncStr).getTime() >= todayStart.getTime()) {
    // If we've already synced once today, only look for messages from today onwards
    minDate = todayStart.getTime();
    console.log("[Sync] Frequent open: Scanning TODAY's SMS only.");
  } else {
    // History Sync: Get date of most recent SYNCED expense FROM THIS DEVICE
    const { data: latestExpense } = await supabase
      .from('expenses')
      .select('date')
      .eq('profile_id', profileId)
      .eq('device_id', deviceId) // Only look at THIS device's history
      .eq('is_manual', false)    // Ignore manually added ones to get the true SMS timeline
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle();

    const historyDays = 30; 
    minDate = latestExpense ? new Date(latestExpense.date).getTime() : Date.now() - (historyDays * 24 * 60 * 60 * 1000);
    console.log(`[Sync] Scanning SMS from: ${new Date(minDate).toLocaleString()}`);
  }

  return new Promise((resolve) => {
    const filter = {
      box: 'inbox',
      maxCount: 1000, // Fetch more to cover a full month for active users
    };

    SmsAndroid.list(
      JSON.stringify(filter),
      (fail: any) => {
        console.error("Failed to list SMS", fail);
        resolve({ success: false, count: 0 });
      },
      async (count: number, smsList: string) => {
        const messages = JSON.parse(smsList);
        if (messages.length === 0) return resolve({ success: true, count: 0 });

        // Filter messages by date in JS (more reliable than library filter)
        // Also filter for transaction keywords
        const potentialTransactions = messages
          .filter((msg: any) => {
            const msgDate = new Date(msg.date).getTime();
            if (msgDate <= minDate) return false;

            const body = msg.body.toLowerCase();
            return looksLikeTransaction(body);
          })
          .sort((a: any, b: any) => b.date - a.date);

        console.log(`[Sync] Found ${potentialTransactions.length} potential transactions in last ${messages.length} messages.`);

        if (potentialTransactions.length === 0) return resolve({ success: true, count: 0 });

        // Batch check existing raw_sms_text to be absolutely sure
        const rawTexts = potentialTransactions.map((m: any) => m.body);
        const { data: existingRecords } = await supabase
          .from('expenses')
          .select('raw_sms_text')
          .eq('profile_id', profileId)
          .eq('device_id', deviceId) 
          .in('raw_sms_text', rawTexts);

        const existingTexts = new Set(existingRecords?.map((r: any) => r.raw_sms_text) || []);
        const newTransactions = potentialTransactions.filter((m: any) => !existingTexts.has(m.body));

        if (newTransactions.length === 0) {
          console.log("[Sync] All potential transactions already exist in database.");
          return resolve({ success: true, count: 0 });
        }

        // Discovery callback: Only tell UI about UNIQUE transactions that need processing
        if (onDiscovery) onDiscovery(newTransactions.length);
        console.log(`[Sync] Found ${newTransactions.length} NEW transactions to categorize.`);

        let totalAdded = 0;
        let processedCount = 0;
        const batchSize = 7;
        const totalBatches = Math.ceil(newTransactions.length / batchSize);
        
        for (let i = 0; i < newTransactions.length; i += (batchSize * 2)) {
          const chunk = newTransactions.slice(i, i + (batchSize * 2));
          const currentBatches = [
            chunk.slice(0, batchSize),
            chunk.slice(batchSize, batchSize * 2)
          ].filter(b => b.length > 0);

          try {
            console.log(`[Sync] Categorizing ${chunk.length} transactions...`);
            const batchResults = await Promise.all(currentBatches.map(b => categorizeSMSBatch(b)));

            for (let j = 0; j < currentBatches.length; j++) {
              const batch = currentBatches[j];
              const categorizedBatch = batchResults[j];
              processedCount += batch.length;

              if (categorizedBatch && categorizedBatch.length > 0) {
                const inserts = categorizedBatch.map(item => {
                  const category = categories.find((c: any) => c.name.toLowerCase() === (item.category || 'general').toLowerCase()) 
                                   || categories.find((c: any) => c.name === 'General');
                  
                  const originalMsg = batch.find((m: any) => m.body === item.originalText);
                  
                  return {
                    profile_id: profileId,
                    device_id: deviceId,
                    amount: parseFloat(item.amount.toString()) || 0,
                    merchant: item.merchant || 'General Expense',
                    category_id: category?.id,
                    raw_sms_text: item.originalText,
                    is_manual: false, // Ensure it's tagged as an SMS expense
                    date: originalMsg ? new Date(originalMsg.date).toISOString() : new Date().toISOString()
                  };
                }).filter(ins => ins.amount > 0);

                if (inserts.length > 0) {
                  const { data: inserted, error: insertError } = await supabase.from('expenses').insert(inserts).select();
                  if (insertError) {
                    console.error('[Sync] Batch Insert Error:', insertError.message);
                  } else if (inserted) {
                    totalAdded += inserted.length;
                  }
                }
              }
              // Update progress bar based on messages ATTEMPTED
              if (onBatchComplete) onBatchComplete(processedCount);
            }
          } catch (batchErr) {
            console.error("[Sync] Parallel batch failed:", batchErr);
            processedCount += chunk.length;
            if (onBatchComplete) onBatchComplete(processedCount);
          }
        }
        
        // Mark sync as completed for today
        await AsyncStorage.setItem(`last_sms_sync_date_${deviceId}`, new Date().toISOString());
        console.log(`[Sync] All done. Total added: ${totalAdded}`);
        resolve({ success: true, count: totalAdded });
      }
    );
  });
}
