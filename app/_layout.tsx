import "../global.css";
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { isProfileComplete } from './lib/profile';
import { View, ActivityIndicator } from 'react-native';

export default function RootLayout() {
  useEffect(() => {
    requestInitialPermissions();
  }, []);

  const requestInitialPermissions = async () => {
    try {
      // Request camera and media library permissions on first launch
      await ImagePicker.requestCameraPermissionsAsync();
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    } catch (e) {
      console.log('Permission request ignored or failed');
    }
  };

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="setup" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

