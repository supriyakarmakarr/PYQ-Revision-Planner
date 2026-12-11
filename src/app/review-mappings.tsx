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

import { AppButton } from '@/components/AppButton';
import { EmptyStateCard } from '@/components/EmptyStateCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { usePlanner } from '@/hooks/usePlanner';

export default function ReviewMappingsScreen() {
  const {
    analysisResult,
    manualCorrections,
    saveQuestionCorrection,
    resetAllManualCorrections,
  } = usePlanner();

  const [filterMode, setFilterMode] = useState<'review' | 'all'>('review');
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null
  );
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const items = useMemo(() => {
    if (!analysisResult) return [];
    const mappingMap = new Map(
      analysisResult.mappings.map((m) => [m.questionId, m])
    );
    const topicNameMap = new Map(
      analysisResult.hierarchy.topics.map((t) => [t.id, t.name])
    );

    return analysisResult.questions
      .filter((q) => !q.isDuplicateOf)
      .map((q) => {
        const mapping = mappingMap.get(q.id);
        return {
          question: q,
          mapping,
          topicNames: (mapping?.topicIds ?? []).map(
            (id) => topicNameMap.get(id) ?? id
          ),
        };
      })
      .filter((row) =>
        filterMode === 'review' ? Boolean(row.mapping?.needsReview) : true
      );
  }, [analysisResult, filterMode]);

  const openEditor = (questionId: string, currentTopicIds: string[]) => {
    setSelectedTopicIds(currentTopicIds);
    setEditingQuestionId(questionId);
  };

  const toggleTopic = (id: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!editingQuestionId) return;
    setSaving(true);
    try {
      await saveQuestionCorrection(
        editingQuestionId,
        selectedTopicIds,
        selectedTopicIds.length === 0 ? 'unclassified' : 'corrected'
      );
      setEditingQuestionId(null);
    } finally {
      setSaving(false);
    }
  };

  if (!analysisResult) {
    return (
      <ScreenContainer>
        <EmptyStateCard
          iconName="analytics-outline"
          title="No Analysis Available"
          description="Add your syllabus and PYQs first to inspect question mappings."
        />
      </ScreenContainer>
    );
  }

  const manualCount = Object.keys(manualCorrections).length;

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>Question Mapping Review</Text>
        <Text style={styles.subtitle}>
          Confirm suggestions, assign topics manually, or mark out-of-syllabus
          questions as unclassified. Your corrections are preserved on future
          re-analyses.
        </Text>

        <View style={styles.tabsRow}>
          <Pressable
            onPress={() => setFilterMode('review')}
            style={[
              styles.tabChip,
              filterMode === 'review' && styles.tabChipActive,
            ]}>
            <Text
              style={[
                styles.tabChipText,
                filterMode === 'review' && styles.tabChipTextActive,
              ]}>
              Needs Review ({analysisResult.reviewRequiredCount})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setFilterMode('all')}
            style={[
              styles.tabChip,
              filterMode === 'all' && styles.tabChipActive,
            ]}>
            <Text
              style={[
                styles.tabChipText,
                filterMode === 'all' && styles.tabChipTextActive,
              ]}>
              All Questions ({analysisResult.totalAnalyzedQuestions})
            </Text>
          </Pressable>
        </View>

        {manualCount > 0 ? (
          <AppButton
            label={`Reset ${manualCount} Manual Correction${manualCount === 1 ? '' : 's'}`}
            iconName="refresh-outline"
            variant="outline"
            onPress={() => void resetAllManualCorrections()}
          />
        ) : null}
      </View>

      {analysisResult.duplicateGroups.length > 0 ? (
        <View style={styles.dupCard}>
          <Text style={styles.dupTitle}>
            Duplicate Questions Detected ({analysisResult.duplicateGroups.length})
          </Text>
          <Text style={styles.dupSubtitle}>
            Identical question text appeared multiple times. Same-paper repeats
            are automatically excluded from frequency inflation.
          </Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        <EmptyStateCard
          iconName="checkmark-done-circle-outline"
          title="All Uncertain Mappings Resolved"
          description="No questions currently require manual review. Switch to 'All Questions' if you want to adjust any mapping."
        />
      ) : (
        <View style={styles.list}>
          {items.map(({ question, mapping, topicNames }) => (
            <View key={question.id} style={styles.questionCard}>
              <View style={styles.cardTop}>
                <Text style={styles.paperMeta}>
                  {question.yearLabel} • {question.questionNumber}
                </Text>
                <View style={styles.statusTag}>
                  <Text style={styles.statusTagText}>
                    {mapping?.isManualOverride
                      ? mapping.status.toUpperCase()
                      : mapping?.isOutOfSyllabus
                        ? 'OUT OF SYLLABUS'
                        : `${(mapping?.confidence ?? 'low').toUpperCase()} CONF`}
                  </Text>
                </View>
              </View>

              <Text style={styles.questionText}>{question.rawText}</Text>

              <View style={styles.mappedBox}>
                <Text style={styles.mappedLabel}>Assigned Topic(s):</Text>
                <Text style={styles.mappedValue}>
                  {topicNames.length > 0
                    ? topicNames.join(', ')
                    : mapping?.status === 'unclassified'
                      ? 'Marked as Unclassified'
                      : 'Unassigned — needs manual review'}
                </Text>
              </View>

              <View style={styles.actionsRow}>
                {mapping &&
                mapping.topicIds.length > 0 &&
                !mapping.isManualOverride ? (
                  <View style={styles.halfBtn}>
                    <AppButton
                      label="Confirm"
                      iconName="checkmark-outline"
                      variant="secondary"
                      onPress={() =>
                        void saveQuestionCorrection(
                          question.id,
                          mapping.topicIds,
                          'confirmed'
                        )
                      }
                    />
                  </View>
                ) : null}
                <View style={styles.halfBtn}>
                  <AppButton
                    label="Assign Topic"
                    iconName="create-outline"
                    variant="outline"
                    onPress={() =>
                      openEditor(question.id, mapping?.topicIds ?? [])
                    }
                  />
                </View>
              </View>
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
              <Text style={styles.modalTitle}>Assign Syllabus Topic(s)</Text>
              <Pressable onPress={() => setEditingQuestionId(null)}>
                <Ionicons name="close" size={24} color={Palette.charcoal} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalList}>
              {analysisResult.hierarchy.topics.map((topic) => {
                const selected = selectedTopicIds.includes(topic.id);
                return (
                  <Pressable
                    key={topic.id}
                    onPress={() => toggleTopic(topic.id)}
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
                    <View style={styles.topicTextWrap}>
                      <Text style={styles.topicName}>{topic.name}</Text>
                      <Text style={styles.topicMod}>{topic.moduleName}</Text>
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
                loading={saving}
                onPress={() => void handleSave()}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Palette.charcoal,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.secondaryText,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  tabChip: {
    flex: 1,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
  },
  tabChipActive: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  tabChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.secondaryText,
  },
  tabChipTextActive: {
    color: Palette.card,
  },
  dupCard: {
    backgroundColor: Palette.softOrange,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    gap: 4,
  },
  dupTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  dupSubtitle: {
    fontSize: 12,
    color: Palette.secondaryText,
    lineHeight: 17,
  },
  list: {
    gap: Spacing.md,
  },
  questionCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  paperMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primaryPressed,
  },
  statusTag: {
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  statusTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: Palette.secondaryText,
  },
  questionText: {
    fontSize: 14,
    lineHeight: 20,
    color: Palette.charcoal,
    fontWeight: '500',
  },
  mappedBox: {
    backgroundColor: Palette.background,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 2,
  },
  mappedLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.secondaryText,
    textTransform: 'uppercase',
  },
  mappedValue: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.charcoal,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  halfBtn: {
    flex: 1,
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
  modalList: {
    maxHeight: 360,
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
  topicTextWrap: {
    flex: 1,
    gap: 2,
  },
  topicName: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.charcoal,
  },
  topicMod: {
    fontSize: 12,
    color: Palette.secondaryText,
  },
  modalFooter: {
    paddingTop: Spacing.xs,
  },
});
