import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';
import {
  diffDays,
  formatDisplayDate,
  getTodayDateString,
} from '@/services/planGenerator';
import type { RevisionTask } from '@/types/planner';

const DURATION_PRESETS = [20, 30, 45, 60, 90];

export default function PlanScreen() {
  const router = useRouter();
  const {
    isLoading,
    syllabus,
    pyqs,
    analysisResult,
    revisionPlan,
    isPlanStale,
    regeneratePlan,
    toggleTaskCompletion,
    updateTaskDuration,
  } = usePlanner();

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  const todayStr = getTodayDateString();
  const hasInputs = Boolean(syllabus && pyqs.length >= 2);

  const selectedTask = useMemo(() => {
    if (!revisionPlan || !selectedTaskId) return null;
    return revisionPlan.tasks.find((t) => t.id === selectedTaskId) ?? null;
  }, [revisionPlan, selectedTaskId]);

  const progress = useMemo(() => {
    if (!revisionPlan || revisionPlan.tasks.length === 0) {
      return { total: 0, completed: 0, remaining: 0, percent: 0 };
    }
    const total = revisionPlan.tasks.length;
    const completed = revisionPlan.tasks.filter((t) => t.completed).length;
    const remaining = total - completed;
    const percent = Math.round((completed / total) * 100);
    return { total, completed, remaining, percent };
  }, [revisionPlan]);

  const daysRemaining = useMemo(() => {
    if (!revisionPlan) return 0;
    return Math.max(0, diffDays(todayStr, revisionPlan.config.examDate));
  }, [revisionPlan, todayStr]);

  const groupedByDate = useMemo(() => {
    if (!revisionPlan) return [];
    const map = new Map<
      string,
      { date: string; dayNumber: number; tasks: RevisionTask[] }
    >();
    for (const task of revisionPlan.tasks) {
      const existing = map.get(task.date);
      if (existing) {
        existing.tasks.push(task);
      } else {
        map.set(task.date, {
          date: task.date,
          dayNumber: task.dayNumber,
          tasks: [task],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }, [revisionPlan]);

  const handleRegenerateRemaining = () => {
    const runRegen = async () => {
      setRegenerating(true);
      try {
        await regeneratePlan();
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to regenerate remaining plan.';
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.alert(message);
        } else {
          Alert.alert('Cannot Regenerate Plan', message);
        }
      } finally {
        setRegenerating(false);
      }
    };

    const promptText =
      'Regenerate your remaining schedule? Completed tasks will be preserved, and pending or missed tasks will be rescheduled from today onward.';

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(promptText)) {
        void runRegen();
      }
      return;
    }

    Alert.alert('Regenerate Remaining Plan?', promptText, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Regenerate', onPress: () => void runRegen() },
    ]);
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} contentStyle={styles.centeredState}>
        <ActivityIndicator size="large" color={Palette.primary} />
        <Text style={styles.stateText}>Loading revision plan...</Text>
      </ScreenContainer>
    );
  }

  if (!hasInputs || !analysisResult) {
    return (
      <ScreenContainer>
        <View style={styles.headerBlock}>
          <Text style={styles.heading}>Revision Plan</Text>
          <Text style={styles.subheading}>
            Generate a balanced day-by-day schedule tailored to topic priority
            and your exam date.
          </Text>
        </View>

        <EmptyStateCard
          iconName="calendar-outline"
          title="Add Syllabus & PYQs First"
          description="Save your syllabus and at least 2 PYQ papers so topics can be analyzed before creating your personalized revision schedule."
          actionLabel="Add Syllabus & PYQs"
          actionIconName="add-circle-outline"
          onActionPress={() => router.push('/add-syllabus')}
        />
      </ScreenContainer>
    );
  }

  if (!revisionPlan) {
    return (
      <ScreenContainer>
        <View style={styles.headerBlock}>
          <Text style={styles.heading}>Revision Plan</Text>
          <Text style={styles.subheading}>
            Your syllabus ({analysisResult.totalSyllabusTopics} topics) and{' '}
            {analysisResult.totalAnalyzedQuestions} PYQ questions are analyzed
            and ready.
          </Text>
        </View>

        <EmptyStateCard
          iconName="calendar-number-outline"
          badgeText="Ready to Plan"
          title="Create Your Revision Schedule"
          description="Set your exam date, daily study hours, topic confidence, and unavailable dates to generate a realistic day-by-day study plan."
          actionLabel="Set Up Revision Plan"
          actionIconName="sparkles-outline"
          onActionPress={() => router.push('/plan-setup')}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.headerBlock}>
        <Text style={styles.heading}>Revision Plan</Text>
        <Text style={styles.subheading}>
          Exam: {formatDisplayDate(revisionPlan.config.examDate)} •{' '}
          {revisionPlan.config.dailyHours === 4
            ? '4+ hrs/day'
            : `${revisionPlan.config.dailyHours} hr${revisionPlan.config.dailyHours > 1 ? 's' : ''}/day`}
        </Text>
      </View>

      {isPlanStale ? (
        <View style={styles.warningCard}>
          <View style={styles.warningRow}>
            <Ionicons
              name="sync-outline"
              size={20}
              color={Palette.primaryPressed}
            />
            <Text style={styles.warningTitle}>
              Syllabus or Topic Analysis Updated
            </Text>
          </View>
          <Text style={styles.warningBody}>
            Your syllabus, PYQs, or topic mappings changed after this plan was
            created. Regenerate the remaining plan to include the updates.
          </Text>
          <AppButton
            label="Regenerate Remaining Plan"
            variant="secondary"
            loading={regenerating}
            onPress={handleRegenerateRemaining}
          />
        </View>
      ) : null}

      {revisionPlan.isCompactPlan && revisionPlan.insufficiencyWarning ? (
        <View style={styles.warningCard}>
          <View style={styles.warningRow}>
            <Ionicons
              name="warning-outline"
              size={20}
              color={Palette.primaryPressed}
            />
            <Text style={styles.warningTitle}>Compact Priority Plan</Text>
          </View>
          <Text style={styles.warningBody}>
            {revisionPlan.insufficiencyWarning}
          </Text>
        </View>
      ) : null}

      <View style={styles.countdownCard}>
        <View style={styles.countdownLeft}>
          <Text style={styles.countdownNumber}>{daysRemaining}</Text>
          <Text style={styles.countdownLabel}>
            {daysRemaining === 1 ? 'Day Remaining' : 'Days Remaining'}
          </Text>
        </View>
        <View style={styles.countdownDivider} />
        <View style={styles.countdownRight}>
          <Text style={styles.progressHeading}>
            {progress.percent}% Complete
          </Text>
          <Text style={styles.progressSub}>
            {progress.completed} of {progress.total} tasks done ({progress.remaining}{' '}
            left)
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progress.percent}%` }]}
            />
          </View>
        </View>
      </View>

      <View style={styles.planActionsRow}>
        <View style={styles.actionHalf}>
          <AppButton
            label="Regenerate Remaining Plan"
            iconName="refresh-outline"
            variant="secondary"
            loading={regenerating}
            onPress={handleRegenerateRemaining}
          />
        </View>
        <View style={styles.actionHalf}>
          <AppButton
            label="Edit Setup"
            iconName="options-outline"
            variant="outline"
            onPress={() => router.push('/plan-setup?mode=regenerate')}
          />
        </View>
      </View>

      <View style={styles.daysList}>
        {groupedByDate.map((group) => {
          const isToday = group.date === todayStr;
          const dayCompletedCount = group.tasks.filter((t) => t.completed).length;
          const totalMinutes = group.tasks.reduce(
            (sum, t) => sum + t.durationMinutes,
            0
          );

          return (
            <View
              key={group.date}
              style={[styles.dayCard, isToday && styles.dayCardToday]}>
              <View style={styles.dayHeader}>
                <View style={styles.dayTitleRow}>
                  <View
                    style={[
                      styles.dayBadge,
                      isToday && styles.dayBadgeToday,
                    ]}>
                    <Text
                      style={[
                        styles.dayBadgeText,
                        isToday && styles.dayBadgeTextToday,
                      ]}>
                      Day {group.dayNumber}
                    </Text>
                  </View>
                  <Text style={styles.dayDateText}>
                    {formatDisplayDate(group.date)}
                  </Text>
                  {isToday ? (
                    <View style={styles.todayPill}>
                      <Text style={styles.todayPillText}>TODAY</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.dayMetaText}>
                  {dayCompletedCount}/{group.tasks.length} • {totalMinutes}m
                </Text>
              </View>

              <View style={styles.tasksStack}>
                {group.tasks.map((task) => (
                  <View
                    key={task.id}
                    style={[
                      styles.taskRow,
                      task.completed && styles.taskRowCompleted,
                    ]}>
                    <Pressable
                      onPress={() => void toggleTaskCompletion(task.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: task.completed }}
                      style={styles.checkboxHit}>
                      <Ionicons
                        name={task.completed ? 'checkbox' : 'square-outline'}
                        size={24}
                        color={
                          task.completed
                            ? Palette.success
                            : Palette.primary
                        }
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => setSelectedTaskId(task.id)}
                      style={styles.taskBody}>
                      <View style={styles.taskTopMeta}>
                        <View style={styles.taskTypePill}>
                          <Text style={styles.taskTypeText}>
                            {task.taskType}
                          </Text>
                        </View>
                        <Text style={styles.durationText}>
                          {task.durationMinutes} min
                        </Text>
                      </View>

                      <Text
                        style={[
                          styles.taskTitle,
                          task.completed && styles.taskTitleCompleted,
                        ]}>
                        {task.title}
                      </Text>

                      <Text style={styles.taskTopicsText} numberOfLines={1}>
                        {task.topicNames.join(' • ')}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setSelectedTaskId(task.id)}
                      style={styles.chevronBtn}>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={Palette.secondaryText}
                      />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </View>

      <Modal
        visible={Boolean(selectedTask)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedTaskId(null)}>
        <View style={styles.modalBackdrop}>
          {selectedTask ? (
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <View style={styles.taskTypePill}>
                  <Text style={styles.taskTypeText}>
                    {selectedTask.taskType} • Day {selectedTask.dayNumber}
                  </Text>
                </View>
                <Pressable onPress={() => setSelectedTaskId(null)}>
                  <Ionicons name="close" size={24} color={Palette.charcoal} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.modalScroll}>
                <Text style={styles.modalTitle}>{selectedTask.title}</Text>
                <Text style={styles.modalDate}>
                  {formatDisplayDate(selectedTask.date)}
                </Text>
                <Text style={styles.modalDesc}>{selectedTask.description}</Text>

                <View style={styles.durationSection}>
                  <Text style={styles.durationLabel}>
                    Estimated Duration: {selectedTask.durationMinutes} min
                  </Text>
                  <View style={styles.durationChips}>
                    {DURATION_PRESETS.map((mins) => {
                      const active = selectedTask.durationMinutes === mins;
                      return (
                        <Pressable
                          key={mins}
                          onPress={() =>
                            void updateTaskDuration(selectedTask.id, mins)
                          }
                          style={[
                            styles.durChip,
                            active && styles.durChipActive,
                          ]}>
                          <Text
                            style={[
                              styles.durChipText,
                              active && styles.durChipTextActive,
                            ]}>
                            {mins}m
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.relatedSection}>
                  <Text style={styles.relatedTitle}>
                    Related PYQ Questions ({selectedTask.relatedQuestions.length})
                  </Text>
                  {selectedTask.relatedQuestions.length === 0 ? (
                    <Text style={styles.noPyqNote}>
                      No specific PYQ questions attached to this review task.
                    </Text>
                  ) : (
                    selectedTask.relatedQuestions.map((q) => (
                      <View key={q.questionId} style={styles.relatedCard}>
                        <Text style={styles.relatedMeta}>
                          {q.yearLabel} • {q.questionNumber} ({q.paperTitle})
                        </Text>
                        <Text style={styles.relatedText}>{q.rawText}</Text>
                      </View>
                    ))
                  )}
                </View>
              </ScrollView>

              <AppButton
                label={
                  selectedTask.completed
                    ? 'Mark as Pending (Undo)'
                    : 'Mark Task Completed'
                }
                iconName={
                  selectedTask.completed
                    ? 'arrow-undo-outline'
                    : 'checkmark-circle-outline'
                }
                variant={selectedTask.completed ? 'outline' : 'primary'}
                onPress={() => {
                  void toggleTaskCompletion(selectedTask.id);
                  setSelectedTaskId(null);
                }}
              />
            </View>
          ) : null}
        </View>
      </Modal>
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
  headerBlock: {
    gap: Spacing.xs,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  subheading: {
    fontSize: 13,
    color: Palette.secondaryText,
    fontWeight: '500',
  },
  warningCard: {
    backgroundColor: Palette.softOrange,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    gap: Spacing.sm,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
    flex: 1,
  },
  warningBody: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.secondaryText,
  },
  countdownCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.lg,
  },
  countdownLeft: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 88,
  },
  countdownNumber: {
    fontSize: 34,
    fontWeight: '800',
    color: Palette.primary,
    lineHeight: 38,
  },
  countdownLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.charcoal,
    textAlign: 'center',
  },
  countdownDivider: {
    width: 1,
    height: 54,
    backgroundColor: Palette.border,
  },
  countdownRight: {
    flex: 1,
    gap: Spacing.xs + 2,
  },
  progressHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  progressSub: {
    fontSize: 12,
    color: Palette.secondaryText,
    fontWeight: '500',
  },
  progressTrack: {
    height: 9,
    borderRadius: Radius.pill,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: Palette.primary,
  },
  planActionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionHalf: {
    flex: 1,
  },
  daysList: {
    gap: Spacing.md,
  },
  dayCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  dayCardToday: {
    borderColor: Palette.primary,
    borderWidth: 1.5,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  dayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  dayBadge: {
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  dayBadgeToday: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  dayBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  dayBadgeTextToday: {
    color: Palette.card,
  },
  dayDateText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  todayPill: {
    backgroundColor: Palette.softOrange,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  todayPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.primaryPressed,
  },
  dayMetaText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.secondaryText,
  },
  tasksStack: {
    gap: Spacing.sm,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.background,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  taskRowCompleted: {
    backgroundColor: Palette.successBackground,
    borderColor: Palette.successBorder,
    opacity: 0.85,
  },
  checkboxHit: {
    padding: 2,
  },
  taskBody: {
    flex: 1,
    gap: 3,
  },
  taskTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  taskTypePill: {
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  taskTypeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.primaryPressed,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.secondaryText,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: Palette.secondaryText,
  },
  taskTopicsText: {
    fontSize: 12,
    color: Palette.secondaryText,
  },
  chevronBtn: {
    padding: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 28, 30, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Palette.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    maxHeight: '84%',
    gap: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalScroll: {
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  modalDate: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.primaryPressed,
  },
  modalDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: Palette.secondaryText,
  },
  durationSection: {
    backgroundColor: Palette.background,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
  },
  durationLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  durationChips: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  durChip: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Palette.card,
    borderWidth: 1,
    borderColor: Palette.inputBorder,
    alignItems: 'center',
  },
  durChipActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  durChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  durChipTextActive: {
    color: Palette.card,
  },
  relatedSection: {
    gap: Spacing.sm,
  },
  relatedTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  noPyqNote: {
    fontSize: 13,
    color: Palette.secondaryText,
  },
  relatedCard: {
    backgroundColor: Palette.background,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 4,
  },
  relatedMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.primaryPressed,
  },
  relatedText: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.charcoal,
  },
});
