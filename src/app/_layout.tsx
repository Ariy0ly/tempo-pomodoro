import { Onest_400Regular, Onest_500Medium } from '@expo-google-fonts/onest';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TempoSplashOverlay } from '@/components/tempo-splash-overlay';
import { TEMPO_COLORS } from '@/constants/moods';
import { AmbientAudioProvider } from '@/context/ambient-audio-context';
import { MoodProvider } from '@/context/mood-context';
import { SessionProvider } from '@/context/session-context';
import { TagProvider } from '@/context/tag-context';
import { TimerProvider } from '@/context/timer-context';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'Sentient-Regular': require('@/assets/fonts/Sentient-Regular.ttf'),
    'Sentient-Medium': require('@/assets/fonts/Sentient-Medium.ttf'),
    'Sentient-Bold': require('@/assets/fonts/Sentient-Bold.ttf'),
    Onest_400Regular,
    Onest_500Medium,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <MoodProvider>
          <TagProvider>
            <SessionProvider>
              <TimerProvider>
                <AmbientAudioProvider>
                  <StatusBar style="dark" />
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: TEMPO_COLORS.background },
                    }}>
                    <Stack.Screen name="index" />
                    <Stack.Screen name="history" options={{ animation: 'slide_from_left' }} />
                  </Stack>
                  <TempoSplashOverlay ready={Boolean(fontsLoaded || fontError)} />
                </AmbientAudioProvider>
              </TimerProvider>
            </SessionProvider>
          </TagProvider>
        </MoodProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: TEMPO_COLORS.background,
  },
});
