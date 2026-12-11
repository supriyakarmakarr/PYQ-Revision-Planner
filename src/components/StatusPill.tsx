import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Palette, Radius, Spacing } from '@/constants/palette';

interface StatusPillProps {
  label: string;
  tone: 'ready' | 'pending';
}

export function StatusPill({ label, tone }: StatusPillProps) {
  const isReady = tone === 'ready';

  return (
    <View
      style={[
        styles.pill,
        isReady ? styles.readyPill : styles.pendingPill,
      ]}>
      <View
        style={[
          styles.dot,
          isReady ? styles.readyDot : styles.pendingDot,
        ]}
      />
      <Text
        style={[
          styles.text,
          isReady ? styles.readyText : styles.pendingText,
        ]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  readyPill: {
    backgroundColor: Palette.successBackground,
    borderColor: Palette.successBorder,
  },
  pendingPill: {
    backgroundColor: Palette.softOrange,
    borderColor: Palette.lightOrange,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
  },
  readyDot: {
    backgroundColor: Palette.success,
  },
  pendingDot: {
    backgroundColor: Palette.primary,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
  readyText: {
    color: Palette.success,
  },
  pendingText: {
    color: Palette.primaryPressed,
  },
});
