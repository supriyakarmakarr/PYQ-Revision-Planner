import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';

export default function TopicDetailScreen() {
  const { topicId } = useLocalSearchParams<{ topicId: string }>();
  const { analysisResult, saveQuestionCorrection } = usePlanner();

  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null
  );
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [savingCorrection, setSavingCorrection] = useState(false);

  const topicFreq = useMemo(() => {
    return analysisResult?.topicFrequencies.find(
      (item) => item.topicId === topicId
    );
  }, [analysisResult, topicId]);

  const openEditor = (questionId: string) => {
    const existingMapping = analysisResult?.mappings.find(
      (m) => m.questionId === questionId
    );
    setSelectedTopicIds(existingMapping?.topicIds ?? []);
    setEditingQuestionId(questionId);
  };

  const toggleTopicSelection = (id: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveCorrection = async () => {
    if (!editingQuestionId) return;
    setSavingCorrection(true);
    try {
      await saveQuestionCorrection(
        editingQuestionId,
        selectedTopicIds,
        selectedTopicIds.length === 0 ? 'unclassified' : 'corrected'
      );
      setEditingQuestionId(null);
    } finally {
      setSavingCorrection(false);
    }
  };

  if (!analysisResult || !topicFreq) {
    return (
      <ScreenContainer>
        <EmptyStateCard
          iconName="alert-circle-outline"
          title="Topic Not Found"
          description="Return to the Topics tab and select a topic from the current analysis."
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <View style={styles.summaryCard}>
        <Text style={styles.moduleName}>{topicFreq.moduleName}</Text>
        <Text style={styles.topicTitle}>{topicFreq.topicName}</Text>

        <View style={styles.badgesRow}>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeValue}>
              {topicFreq.frequency}{' '}
              {topicFreq.frequency === 1 ? 'question' : 'questions'}
            </Text>
          </View>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeValue}>
              Priority: {topicFreq.priority}
            </Text>
          </View>
        </View>

        <Text style={styles.yearsLine}>
          Years appeared:{' '}
          <Text style={styles.yearsBold}>
            {topicFreq.yearsAppeared.length > 0
              ? topicFreq.yearsAppeared.join(', ')
              : 'None in uploaded PYQs'}
          </Text>
        </Text>

        {topicFreq.priority === 'Low' ? (
          <View style={styles.noteBox}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={Palette.secondaryText}
            />
            <Text style={styles.noteText}>
              Low priority means 0 matching questions appeared in your uploaded
              PYQ papers—not that this topic can be skipped.
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Question-Level Evidence ({topicFreq.evidence.length})
        </Text>
        <Text style={styles.sectionSubtitle}>
          Verify every question counted toward this topic&apos;s frequency or
          manually reassign if needed.
        </Text>
      </View>

      {topicFreq.evidence.length === 0 ? (
        <EmptyStateCard
          iconName="document-text-outline"
          title="No Mapped Questions Yet"
          description="No uploaded PYQ question matched this topic automatically. Check 'Review Uncertain Mappings' if you believe a question belongs here."
        />
      ) : (
        <View style={styles.evidenceList}>
          {topicFreq.evidence.map((item) => (
            <View key={item.question.id} style={styles.evidenceCard}>
              <View style={styles.evidenceTop}>
                <View style={styles.paperPill}>
                  <Text style={styles.paperPillText}>
                    {item.question.yearLabel} • {item.question.questionNumber}
                  </Text>
                </View>

                <View
                  style={[
                    styles.confPill,
                    item.confidence === 'high'
                      ? styles.confHigh
                      : item.confidence === 'medium'
                        ? styles.confMedium
                        : styles.confLow,
                  ]}>
                  <Text style={styles.confText}>
                    {item.isManualOverride
                      ? 'Manual'
                      : `${item.confidence.toUpperCase()} conf`}
                  </Text>
                </View>
              </View>

              <Text style={styles.paperTitleText}>
                {item.question.paperTitle}
              </Text>
              <Text style={styles.questionText}>{item.question.rawText}</Text>
              <Text style={styles.reasonText}>{item.reason}</Text>

              <AppButton
                label="Edit Topic Mapping"
                iconName="create-outline"
                variant="outline"
                onPress={() => openEditor(item.question.id)}
              />
            </View>
          ))}
        </View>
      )}

      <Modal
        visible={Boolean(editingQuestionId)}
        animationType="slide"
        transparent
        onRequestClose={() => setEditingQuestionId(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reassign Question Topic(s)</Text>
              <Pressable onPress={() => setEditingQuestionId(null)}>
                <Ionicons name="close" size={24} color={Palette.charcoal} />
              </Pressable>
            </View>
            <Text style={styles.modalSubtitle}>
              Select one or more syllabus topics for this question, or leave
              empty to mark unclassified.
            </Text>

            <ScrollView style={styles.modalList}>
              {analysisResult.hierarchy.topics.map((t) => {
                const selected = selectedTopicIds.includes(t.id);
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => toggleTopicSelection(t.id)}
                    style={[
                      styles.topicOption,
                      selected && styles.topicOptionSelected,
                    ]}>
                    <Ionicons
                      name={selected ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={
                        selected ? Palette.primary : Palette.secondaryText
                      }
                    />
                    <View style={styles.topicOptionTextWrap}>
                      <Text style={styles.topicOptionName}>{t.name}</Text>
                      <Text style={styles.topicOptionMod}>{t.moduleName}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.modalFooter}>
              <AppButton
                label={
                  selectedTopicIds.length === 0
                    ? 'Mark Unclassified'
                    : `Save (${selectedTopicIds.length} Selected)`
                }
                loading={savingCorrection}
                onPress={() => void handleSaveCorrection()}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
  },
  moduleName: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primaryPressed,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  topicTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Palette.charcoal,
    lineHeight: 26,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  infoBadge: {
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill,
  },
  infoBadgeValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  yearsLine: {
    fontSize: 13,
    color: Palette.secondaryText,
  },
  yearsBold: {
    fontWeight: '700',
    color: Palette.charcoal,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Palette.background,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.secondaryText,
  },
  sectionHeader: {
    gap: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Palette.secondaryText,
  },
  evidenceList: {
    gap: Spacing.md,
  },
  evidenceCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
  },
  evidenceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  paperPill: {
    backgroundColor: Palette.softOrange,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  paperPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primaryPressed,
  },
  confPill: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  confHigh: {
    backgroundColor: Palette.successBackground,
  },
  confMedium: {
    backgroundColor: Palette.softOrange,
  },
  confLow: {
    backgroundColor: Palette.errorBackground,
  },
  confText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  paperTitleText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.secondaryText,
  },
  questionText: {
    fontSize: 14,
    lineHeight: 20,
    color: Palette.charcoal,
    fontWeight: '500',
  },
  reasonText: {
    fontSize: 12,
    color: Palette.secondaryText,
    fontStyle: 'italic',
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
    maxHeight: '82%',
    gap: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Palette.secondaryText,
  },
  modalList: {
    maxHeight: 340,
  },
  topicOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  topicOptionSelected: {
    backgroundColor: Palette.softOrange,
    borderRadius: Radius.md,
  },
  topicOptionTextWrap: {
    flex: 1,
    gap: 2,
  },
  topicOptionName: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.charcoal,
  },
  topicOptionMod: {
    fontSize: 12,
    color: Palette.secondaryText,
  },
  modalFooter: {
    paddingTop: Spacing.xs,
  },
});
