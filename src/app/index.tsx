import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';

import { Palette, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';

export default function IndexGate() {
  const { isLoading, onboardingCompleted } = usePlanner();

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={Palette.primary} />
        <Text style={styles.label}>Loading PYQ Revision Planner...</Text>
      </View>
    );
  }

  return (
    <Redirect href={onboardingCompleted ? '/(tabs)' : '/onboarding'} />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  label: {
    fontSize: 14,
    color: Palette.secondaryText,
    fontWeight: '500',
  },
});
