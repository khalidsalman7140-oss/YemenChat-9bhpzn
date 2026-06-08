/*
 * YemenChat - Root Layout (Updated)
 * Includes: Auth, Requests Context, RTL, Navigation
 */

import { AlertProvider, AuthProvider } from '@/template';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { I18nManager } from 'react-native';
import { RequestsProvider } from '@/contexts/RequestsContext';

// Force RTL for Arabic UI
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

export default function RootLayout() {
  return (
    <AlertProvider>
      <SafeAreaProvider>
        <AuthProvider>
          <RequestsProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="login" options={{ headerShown: false }} />
              <Stack.Screen name="admin" options={{ headerShown: false }} />
            </Stack>
          </RequestsProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </AlertProvider>
  );
}
