import React, { useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusPill } from '@/components/StatusPill';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';
import { formatShortDate } from '@/services/validationService';

export default function ProfileScreen() {
  const router = useRouter();
  const { syllabus, pyqs, analysisResult, revisionPlan, clearStudyData, resetOnboarding } =
    usePlanner();
  const [clearing, setClearing] = useState(false);

  const hasData = Boolean(syllabus) || pyqs.length > 0;

  const confirmClearData = () => {
    const runClear = async () => {
      setClearing(true);
      try {
        await clearStudyData();
      } finally {
        setClearing(false);
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (
        window.confirm(
          'Clear your saved syllabus and PYQ papers from local storage?'
        )
      ) {
        void runClear();
      }
      return;
    }

    Alert.alert(
      'Clear Saved Study Data?',
      'This will remove your saved syllabus and uploaded PYQ papers from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: () => {
            void runClear();
          },
        },
      ]
    );
  };

  const handleReviewOnboarding = async () => {
    await resetOnboarding();
    router.replace('/onboarding');
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.title}>Profile & Storage</Text>
        <Text style={styles.subtitle}>
          Manage your saved study inputs and local app preferences.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Ionicons name="school" size={26} color={Palette.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.appName}>PYQ Revision Planner</Text>
            <Text style={styles.versionText}>
              Local-first storage • Offline ready
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Syllabus Status</Text>
          <StatusPill
            tone={syllabus ? 'ready' : 'pending'}
            label={syllabus ? 'Saved' : 'Not Added'}
          />
        </View>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Uploaded PYQ Papers</Text>
          <Text style={styles.statusValue}>{pyqs.length}</Text>
        </View>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Analyzed Topics</Text>
          <Text style={styles.statusValue}>
            {analysisResult ? analysisResult.totalSyllabusTopics : 0}
          </Text>
        </View>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Revision Plan</Text>
          <StatusPill
            tone={revisionPlan ? 'ready' : 'pending'}
            label={
              revisionPlan
                ? `${revisionPlan.tasks.filter((t) => t.completed).length}/${revisionPlan.tasks.length} Tasks`
                : 'Not Created'
            }
          />
        </View>

        {syllabus ? (
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Last Modified</Text>
            <Text style={styles.statusValue}>
              {formatShortDate(syllabus.updatedAt)}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actionsCard}>
        <Text style={styles.actionsTitle}>Quick Actions</Text>

        <AppButton
          label={hasData ? 'Edit Syllabus & PYQs' : 'Add Syllabus & PYQs'}
          iconName="create-outline"
          onPress={() => router.push('/add-syllabus')}
        />

        <AppButton
          label="View Welcome Onboarding"
          iconName="sparkles-outline"
          variant="secondary"
          onPress={() => void handleReviewOnboarding()}
        />

        {hasData ? (
          <AppButton
            label="Clear Saved Syllabus & PYQs"
            iconName="trash-outline"
            variant="danger"
            loading={clearing}
            onPress={confirmClearData}
          />
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: Palette.secondaryText,
  },
  card: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  appName: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  versionText: {
    fontSize: 13,
    color: Palette.secondaryText,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLabel: {
    fontSize: 14,
    color: Palette.secondaryText,
    fontWeight: '500',
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  actionsCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  actionsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.charcoal,
  },
});
