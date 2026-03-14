import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { isProfileComplete } from './lib/profile';
import { View, ActivityIndicator } from 'react-native';

export default function Index() {
  const [complete, setComplete] = useState<boolean | null>(null);

  useEffect(() => {
    isProfileComplete().then(setComplete);
  }, []);

  if (complete === null) {
    return (
      <View style={{ flex: 1, backgroundColor: '#09090b', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return <Redirect href={complete ? "/(tabs)" : "/setup"} />;
}
