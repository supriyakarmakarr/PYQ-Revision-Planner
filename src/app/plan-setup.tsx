import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { DateCalendarPicker } from '@/components/DateCalendarPicker';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';
import {
  addDaysToDateString,
  formatDisplayDate,
  getTodayDateString,
  validatePlanSetup,
} from '@/services/planGenerator';
import type {
  DailyStudyHoursOption,
  PlanSetupConfig,
  TopicConfidenceLevel,
} from '@/types/planner';

const STUDY_HOUR_OPTIONS: { value: DailyStudyHoursOption; label: string }[] = [
  { value: 1, label: '1 hour' },
  { value: 2, label: '2 hours' },
  { value: 3, label: '3 hours' },
  { value: 4, label: '4+ hours' },
];

const CONFIDENCE_OPTIONS: TopicConfidenceLevel[] = ['Low', 'Medium', 'High'];

export default function PlanSetupScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const {
    analysisResult,
    revisionPlan,
    createRevisionPlan,
    regeneratePlan,
  } = usePlanner();

  const todayStr = getTodayDateString();
  const tomorrowStr = addDaysToDateString(todayStr, 1);
  const isRegenerateMode = mode === 'regenerate' && Boolean(revisionPlan);

  const [examDate, setExamDate] = useState<string>(() =>
    revisionPlan?.config.examDate && revisionPlan.config.examDate > todayStr
      ? revisionPlan.config.examDate
      : addDaysToDateString(todayStr, 14)
  );
  const [dailyHours, setDailyHours] = useState<DailyStudyHoursOption>(
    revisionPlan?.config.dailyHours ?? 2
  );
  const [topicConfidence, setTopicConfidence] = useState<
    Record<string, TopicConfidenceLevel>
  >(revisionPlan?.config.topicConfidence ?? {});
  const [unavailableDates, setUnavailableDates] = useState<string[]>(
    revisionPlan?.config.unavailableDates ?? []
  );
  const [showConfidenceList, setShowConfidenceList] = useState(false);
  const [showUnavailablePicker, setShowUnavailablePicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Drop unavailable dates that are no longer strictly before examDate
  useEffect(() => {
    setUnavailableDates((prev) =>
      prev.filter((d) => d >= todayStr && d < examDate)
    );
  }, [examDate, todayStr]);

  const config: PlanSetupConfig = useMemo(
    () => ({
      examDate,
      dailyHours,
      topicConfidence,
      unavailableDates,
    }),
    [examDate, dailyHours, topicConfidence, unavailableDates]
  );

  const validation = useMemo(
    () => validatePlanSetup(config, todayStr),
    [config, todayStr]
  );

  const maxUnavailableDate = useMemo(
    () => addDaysToDateString(examDate, -1),
    [examDate]
  );

  const toggleUnavailableDate = (dateStr: string) => {
    setUnavailableDates((prev) =>
      prev.includes(dateStr)
        ? prev.filter((d) => d !== dateStr)
        : [...prev, dateStr].sort()
    );
    setErrorMsg(null);
  };

  const setConfidenceForTopic = (
    topicId: string,
    level: TopicConfidenceLevel
  ) => {
    setTopicConfidence((prev) => ({
      ...prev,
      [topicId]: level,
    }));
  };

  const handleGenerate = async () => {
    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Please check your plan settings.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (isRegenerateMode) {
        await regeneratePlan(config);
      } else {
        await createRevisionPlan(config);
      }
      router.replace('/(tabs)/plan');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not generate revision plan.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!analysisResult || analysisResult.hierarchy.topics.length === 0) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']}>
        <EmptyStateCard
          iconName="analytics-outline"
          title="Syllabus Analysis Required"
          description="Please add your syllabus and at least 2 PYQ papers first so we can extract topics before building your revision plan."
          actionLabel="Add Syllabus & PYQs"
          actionIconName="add-circle-outline"
          onActionPress={() => router.replace('/add-syllabus')}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="calendar-outline" size={20} color={Palette.primary} />
          <Text style={styles.sectionTitle}>1. Select Exam Date</Text>
        </View>
        <Text style={styles.helperText}>
          Choose a future exam date. We calculate your remaining preparation
          days automatically.
        </Text>

        <View style={styles.presetRow}>
          {[7, 14, 21, 30].map((days) => {
            const target = addDaysToDateString(todayStr, days);
            const active = examDate === target;
            return (
              <Pressable
                key={days}
                onPress={() => {
                  setExamDate(target);
                  setErrorMsg(null);
                }}
                style={[styles.presetChip, active && styles.presetChipActive]}>
                <Text
                  style={[
                    styles.presetChipText,
                    active && styles.presetChipTextActive,
                  ]}>
                  +{days}d
                </Text>
              </Pressable>
            );
          })}
        </View>

        <DateCalendarPicker
          mode="single"
          selectedDate={examDate}
          minDate={tomorrowStr}
          onSelectSingle={(date) => {
            setExamDate(date);
            setErrorMsg(null);
          }}
        />

        <View style={styles.summaryPill}>
          <Ionicons
            name="time-outline"
            size={16}
            color={Palette.primaryPressed}
          />
          <Text style={styles.summaryPillText}>
            Exam: {formatDisplayDate(examDate)} •{' '}
            {validation.totalDaysUntilExam > 0
              ? `${validation.totalDaysUntilExam} day${validation.totalDaysUntilExam === 1 ? '' : 's'} remaining (${validation.effectiveStudyDays} study day${validation.effectiveStudyDays === 1 ? '' : 's'})`
              : 'Select a future date'}
          </Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons
            name="hourglass-outline"
            size={20}
            color={Palette.primary}
          />
          <Text style={styles.sectionTitle}>2. Daily Study Time</Text>
        </View>
        <Text style={styles.helperText}>
          How many hours can you realistically dedicate on study days?
        </Text>

        <View style={styles.hoursGrid}>
          {STUDY_HOUR_OPTIONS.map((opt) => {
            const active = dailyHours === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setDailyHours(opt.value)}
                style={[styles.hourCard, active && styles.hourCardActive]}>
                <Text
                  style={[
                    styles.hourCardText,
                    active && styles.hourCardTextActive,
                  ]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Pressable
          onPress={() => setShowConfidenceList((prev) => !prev)}
          style={styles.accordionHeader}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="speedometer-outline"
              size={20}
              color={Palette.primary}
            />
            <View style={styles.accordionTitleGroup}>
              <Text style={styles.sectionTitle}>
                3. Topic Confidence (Optional)
              </Text>
              <Text style={styles.helperText}>
                Defaults to Medium if skipped. Low-confidence topics get extra
                revision.
              </Text>
            </View>
          </View>
          <Ionicons
            name={showConfidenceList ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={Palette.secondaryText}
          />
        </Pressable>

        {showConfidenceList ? (
          <View style={styles.confidenceList}>
            {analysisResult.topicFrequencies.map((tf) => {
              const current = topicConfidence[tf.topicId] ?? 'Medium';
              return (
                <View key={tf.topicId} style={styles.confidenceRow}>
                  <View style={styles.confidenceInfo}>
                    <Text style={styles.confidenceTopic} numberOfLines={2}>
                      {tf.topicName}
                    </Text>
                    <Text style={styles.confidenceMeta}>
                      {tf.priority} priority • {tf.frequency} PYQ
                      {tf.frequency === 1 ? '' : 's'}
                    </Text>
                  </View>
                  <View style={styles.confidenceButtons}>
                    {CONFIDENCE_OPTIONS.map((lvl) => {
                      const active = current === lvl;
                      return (
                        <Pressable
                          key={lvl}
                          onPress={() => setConfidenceForTopic(tf.topicId, lvl)}
                          style={[
                            styles.confBtn,
                            active && styles.confBtnActive,
                          ]}>
                          <Text
                            style={[
                              styles.confBtnText,
                              active && styles.confBtnTextActive,
                            ]}>
                            {lvl}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>

      <View style={styles.sectionCard}>
        <Pressable
          onPress={() => setShowUnavailablePicker((prev) => !prev)}
          style={styles.accordionHeader}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="ban-outline"
              size={20}
              color={Palette.primary}
            />
            <View style={styles.accordionTitleGroup}>
              <Text style={styles.sectionTitle}>
                4. Unavailable Dates (Optional)
              </Text>
              <Text style={styles.helperText}>
                {unavailableDates.length === 0
                  ? 'Tap to mark days when you cannot study.'
                  : `${unavailableDates.length} day${unavailableDates.length === 1 ? '' : 's'} excluded from schedule.`}
              </Text>
            </View>
          </View>
          <Ionicons
            name={showUnavailablePicker ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={Palette.secondaryText}
          />
        </Pressable>

        {showUnavailablePicker && maxUnavailableDate >= todayStr ? (
          <View style={styles.unavailableWrap}>
            <DateCalendarPicker
              mode="multi"
              selectedDates={unavailableDates}
              minDate={todayStr}
              maxDate={maxUnavailableDate}
              onToggleMulti={toggleUnavailableDate}
            />
            {unavailableDates.length > 0 ? (
              <Text style={styles.excludedList}>
                Excluded:{' '}
                {unavailableDates.map(formatDisplayDate).join(' • ')}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Ionicons
            name="alert-circle-outline"
            size={18}
            color={Palette.error}
          />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      <AppButton
        label={
          isRegenerateMode
            ? 'Save & Regenerate Remaining Plan'
            : 'Generate My Revision Plan'
        }
        iconName="sparkles-outline"
        loading={submitting}
        onPress={() => void handleGenerate()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  helperText: {
    fontSize: 13,
    lineHeight: 18,
    color: Palette.secondaryText,
  },
  presetRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  presetChip: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
  },
  presetChipActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  presetChipTextActive: {
    color: Palette.card,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  summaryPillText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Palette.charcoal,
  },
  hoursGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  hourCard: {
    width: '48%',
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
  },
  hourCardActive: {
    backgroundColor: Palette.softOrange,
    borderColor: Palette.primary,
  },
  hourCardText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.secondaryText,
  },
  hourCardTextActive: {
    color: Palette.primaryPressed,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  accordionTitleGroup: {
    flex: 1,
    gap: 2,
  },
  confidenceList: {
    gap: Spacing.md,
    paddingTop: Spacing.xs,
  },
  confidenceRow: {
    backgroundColor: Palette.background,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
  },
  confidenceInfo: {
    gap: 2,
  },
  confidenceTopic: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  confidenceMeta: {
    fontSize: 12,
    color: Palette.secondaryText,
  },
  confidenceButtons: {
    flexDirection: 'row',
    gap: Spacing.xs + 2,
  },
  confBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Palette.card,
    borderWidth: 1,
    borderColor: Palette.inputBorder,
    alignItems: 'center',
  },
  confBtnActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  confBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.secondaryText,
  },
  confBtnTextActive: {
    color: Palette.card,
  },
  unavailableWrap: {
    gap: Spacing.sm,
  },
  excludedList: {
    fontSize: 12,
    color: Palette.error,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.errorBackground,
    borderWidth: 1,
    borderColor: Palette.errorBorder,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Palette.error,
  },
});
