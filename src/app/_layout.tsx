import React, { useEffect } from 'react';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
  useFonts,
} from '@expo-google-fonts/dm-sans';
import * as Linking from 'expo-linking';
import { SplashScreen, Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DropProvider, useDrop } from '@/context/DropContext';
import { parseIncomingDeepLink } from '@/lib/format';
import { COLORS } from '@/lib/theme';

void SplashScreen.preventAutoHideAsync();

function DeepLinkBridge() {
  const router = useRouter();
  const { setCountry } = useDrop();
  const incomingUrl = Linking.useURL();

  useEffect(() => {
    if (!incomingUrl) return;
    const parsed = parseIncomingDeepLink(incomingUrl);
    if (!parsed) return;

    if (parsed.cc) {
      setCountry(parsed.cc);
    }
    if (parsed.q) {
      router.push({
        pathname: '/product',
        params: {
          q: parsed.q,
          ...(parsed.cc ? { cc: parsed.cc } : {}),
        },
      });
      return;
    }
    if (parsed.view === 'popular') {
      router.navigate('/(tabs)/popular');
    } else if (parsed.view === 'watchlist') {
      router.navigate('/(tabs)/watchlist');
    } else if (parsed.view === 'scan') {
      router.navigate('/(tabs)/scan');
    } else if (parsed.view === 'home') {
      router.navigate('/(tabs)');
    }
  }, [incomingUrl, router, setCountry]);

  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <DropProvider>
        <StatusBar style="dark" />
        <DeepLinkBridge />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.paper },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="product" options={{ headerShown: false }} />
        </Stack>
      </DropProvider>
    </SafeAreaProvider>
  );
}
