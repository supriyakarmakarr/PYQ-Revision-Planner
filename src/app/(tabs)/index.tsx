import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusPill } from '@/components/StatusPill';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';
import {
  formatShortDate,
  getTextSummaryStats,
} from '@/services/validationService';

export default function HomeScreen() {
  const router = useRouter();
  const { isLoading, error, syllabus, pyqs, refreshData } = usePlanner();

  const hasSavedData = Boolean(syllabus && syllabus.rawText.trim().length > 0);
  const syllabusStats = syllabus
    ? getTextSummaryStats(syllabus.rawText)
    : null;

  const openAddScreen = () => {
    router.push('/add-syllabus');
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} contentStyle={styles.centeredState}>
        <ActivityIndicator size="large" color={Palette.primary} />
        <Text style={styles.stateText}>Loading your study workspace...</Text>
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer scrollable={false} contentStyle={styles.centeredState}>
        <EmptyStateCard
          iconName="alert-circle-outline"
          title="Could Not Load Saved Data"
          description={error}
          actionLabel="Try Again"
          actionIconName="refresh"
          onActionPress={() => void refreshData()}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.headerCard}>
        <View style={styles.headerTopRow}>
          <View style={styles.brandIcon}>
            <Ionicons name="book-outline" size={22} color={Palette.primary} />
          </View>
          <StatusPill
            tone={hasSavedData && pyqs.length >= 2 ? 'ready' : 'pending'}
            label={
              hasSavedData && pyqs.length >= 2
                ? 'Syllabus & PYQs Ready'
                : 'Setup Needed'
            }
          />
        </View>

        <Text style={styles.welcomeHeading}>Welcome to PYQ Revision Planner</Text>
        <Text style={styles.introText}>
          Add your official course syllabus and previous years&apos; question
          papers to build an accurate foundation for topic analysis and exam
          revision planning.
        </Text>
      </View>

      {!hasSavedData ? (
        <EmptyStateCard
          iconName="documents-outline"
          badgeText="Step 1 of 3"
          title="No Syllabus or PYQs Added Yet"
          description="Paste your complete syllabus and at least 2 previous years' question papers to get started. Your data is saved securely on your device."
          actionLabel="Add Syllabus & PYQs"
          actionIconName="add-circle-outline"
          onActionPress={openAddScreen}
        />
      ) : (
        <View style={styles.summaryStack}>
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Ionicons
                  name="layers-outline"
                  size={20}
                  color={Palette.primary}
                />
                <Text style={styles.sectionTitle}>Saved Syllabus</Text>
              </View>
              {syllabus ? (
                <Text style={styles.timestampText}>
                  Updated {formatShortDate(syllabus.updatedAt)}
                </Text>
              ) : null}
            </View>

            {syllabusStats ? (
              <>
                <View style={styles.metaChipsRow}>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipValue}>
                      {syllabusStats.lineCount}
                    </Text>
                    <Text style={styles.metaChipLabel}>lines</Text>
                  </View>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipValue}>
                      {syllabusStats.characterCount}
                    </Text>
                    <Text style={styles.metaChipLabel}>characters</Text>
                  </View>
                </View>

                <View style={styles.previewBox}>
                  {syllabusStats.previewLines.map((line, index) => (
                    <Text
                      key={`${index}_${line.slice(0, 12)}`}
                      numberOfLines={1}
                      style={styles.previewLine}>
                      {line}
                    </Text>
                  ))}
                  {syllabusStats.lineCount > syllabusStats.previewLines.length ? (
                    <Text style={styles.moreLinesHint}>
                      +{syllabusStats.lineCount - syllabusStats.previewLines.length}{' '}
                      more lines saved
                    </Text>
                  ) : null}
                </View>
              </>
            ) : null}
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Ionicons
                  name="newspaper-outline"
                  size={20}
                  color={Palette.primary}
                />
                <Text style={styles.sectionTitle}>Uploaded PYQ Papers</Text>
              </View>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>
                  {pyqs.length} {pyqs.length === 1 ? 'paper' : 'papers'}
                </Text>
              </View>
            </View>

            <View style={styles.paperList}>
              {pyqs.map((paper, index) => {
                const paperStats = getTextSummaryStats(paper.rawText);
                return (
                  <View key={paper.id} style={styles.paperItem}>
                    <View style={styles.paperItemHeader}>
                      <Text style={styles.paperTitle} numberOfLines={1}>
                        {index + 1}. {paper.title}
                      </Text>
                      <Text style={styles.paperMetaCount}>
                        {paperStats.lineCount} lines
                      </Text>
                    </View>
                    {paper.subjectOrSemester ? (
                      <Text style={styles.paperSubtitle}>
                        {paper.subjectOrSemester}
                      </Text>
                    ) : null}
                    <Text style={styles.paperExcerpt} numberOfLines={2}>
                      {paper.rawText}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.homeActionStack}>
            <AppButton
              label="View Topic Analysis"
              iconName="bar-chart-outline"
              onPress={() => router.push('/(tabs)/topics')}
            />
            <AppButton
              label="Open Revision Plan"
              iconName="calendar-outline"
              variant="secondary"
              onPress={() => router.push('/(tabs)/plan')}
            />
            <AppButton
              label="Edit Syllabus & PYQs"
              iconName="create-outline"
              variant="outline"
              onPress={openAddScreen}
            />
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centeredState: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  stateText: {
    fontSize: 14,
    color: Palette.secondaryText,
    fontWeight: '500',
  },
  headerCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
    shadowColor: Palette.charcoal,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  brandIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeHeading: {
    fontSize: 23,
    fontWeight: '800',
    color: Palette.charcoal,
    lineHeight: 29,
  },
  introText: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.secondaryText,
  },
  summaryStack: {
    gap: Spacing.lg,
  },
  homeActionStack: {
    gap: Spacing.sm + 2,
  },
  sectionCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
    shadowColor: Palette.charcoal,
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  timestampText: {
    fontSize: 12,
    color: Palette.secondaryText,
  },
  metaChipsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.xs,
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill,
  },
  metaChipValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  metaChipLabel: {
    fontSize: 12,
    color: Palette.secondaryText,
  },
  previewBox: {
    backgroundColor: Palette.background,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.xs,
  },
  previewLine: {
    fontSize: 13,
    color: Palette.charcoal,
    lineHeight: 19,
  },
  moreLinesHint: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.primaryPressed,
    marginTop: Spacing.xs,
  },
  countBadge: {
    backgroundColor: Palette.softOrange,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primaryPressed,
  },
  paperList: {
    gap: Spacing.sm + 2,
  },
  paperItem: {
    backgroundColor: Palette.background,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.xs,
  },
  paperItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  paperTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
    flex: 1,
  },
  paperMetaCount: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.secondaryText,
  },
  paperSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.primaryPressed,
  },
  paperExcerpt: {
    fontSize: 13,
    lineHeight: 18,
    color: Palette.secondaryText,
  },
});
