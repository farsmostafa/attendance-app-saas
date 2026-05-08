import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import * as Font from 'expo-font';
import { I18nextProvider } from 'react-i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Text, View, ActivityIndicator } from 'react-native';
import i18n from '../src/i18n';
import { ThemeProvider } from '../src/theme/theme-context';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout() {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [fontError, setFontError] = useState<Error | null>(null);

  useEffect(() => {
    async function loadFonts() {
      try {
        await Font.loadAsync({
          'Inter-Regular': require('../assets/fonts/Inter-Regular.ttf'),
          'Inter-Medium': require('../assets/fonts/Inter-Medium.ttf'),
          'Inter-SemiBold': require('../assets/fonts/Inter-SemiBold.ttf'),
          'Inter-Bold': require('../assets/fonts/Inter-Bold.ttf'),
          'Cairo-Regular': require('../assets/fonts/Cairo-Regular.ttf'),
          'Cairo-Medium': require('../assets/fonts/Cairo-Medium.ttf'),
          'Cairo-SemiBold': require('../assets/fonts/Cairo-SemiBold.ttf'),
          'Cairo-Bold': require('../assets/fonts/Cairo-Bold.ttf'),
        });
        setFontsLoaded(true);
      } catch (error) {
        setFontError(error as Error);
        setFontsLoaded(true);
      }
    }

    loadFonts();
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (fontError) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Failed to load fonts: {fontError.message}</Text>
      </View>
    );
  }

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              headerShown: false,
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(employee)" />
            <Stack.Screen name="(manager)" />
            <Stack.Screen name="(hr)" />
            <Stack.Screen name="(owner)" />
            <Stack.Screen name="(platform)" />
            <Stack.Screen name="settings" />
          </Stack>
        </ThemeProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
