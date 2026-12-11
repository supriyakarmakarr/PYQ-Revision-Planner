import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppButton } from '@/components/AppButton';
import { Palette, Radius, Spacing } from '@/constants/palette';

interface EmptyStateCardProps {
  iconName: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  actionIconName?: keyof typeof Ionicons.glyphMap;
  onActionPress?: () => void;
  badgeText?: string;
}

export function EmptyStateCard({
  iconName,
  title,
  description,
  actionLabel,
  actionIconName,
  onActionPress,
  badgeText,
}: EmptyStateCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.iconCircle}>
        <Ionicons name={iconName} size={30} color={Palette.primary} />
      </View>

      {badgeText ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeText}</Text>
        </View>
      ) : null}

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      {actionLabel && onActionPress ? (
        <AppButton
          label={actionLabel}
          iconName={actionIconName}
          onPress={onActionPress}
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.border,
    shadowColor: Palette.charcoal,
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  badge: {
    backgroundColor: Palette.softOrange,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    marginBottom: Spacing.sm,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.primary,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: Palette.charcoal,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.secondaryText,
    textAlign: 'center',
  },
  button: {
    alignSelf: 'stretch',
    marginTop: Spacing.xl,
  },
});
