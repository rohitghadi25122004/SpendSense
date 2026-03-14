import { supabase } from './supabase';
import { getDeviceId } from './device';

export async function ensureProfile() {
  const deviceId = await getDeviceId();
  
  // Check if profile exists
  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('device_id', deviceId)
    .single();
  
  if (existing) {
    return existing;
  }
  
  // Create new profile
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      device_id: deviceId,
      currency: 'INR',
    })
    .select()
    .single();
  
  if (error) {
    throw error;
  }
  
  return data;
}
export async function isProfileComplete() {
  const profile = await ensureProfile();
  return !!(profile.full_name && profile.profession);
}
