import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Palette } from '@/constants/palette';
import { PlannerProvider } from '@/context/PlannerContext';
import { usePlanner } from '@/hooks/usePlanner';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { isLoading } = usePlanner();

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isLoading]);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Palette.background },
        headerTintColor: Palette.charcoal,
        headerTitleStyle: { fontWeight: '700', color: Palette.charcoal },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Palette.background },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="add-syllabus"
        options={{
          title: 'Add Syllabus & PYQs',
          headerBackTitle: 'Home',
        }}
      />
      <Stack.Screen
        name="topic-detail"
        options={{
          title: 'Topic Evidence',
          headerBackTitle: 'Topics',
        }}
      />
      <Stack.Screen
        name="review-mappings"
        options={{
          title: 'Review Mappings',
          headerBackTitle: 'Topics',
        }}
      />
      <Stack.Screen
        name="plan-setup"
        options={{
          title: 'Plan Setup',
          headerBackTitle: 'Back',
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PlannerProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </PlannerProvider>
    </SafeAreaProvider>
  );
}
