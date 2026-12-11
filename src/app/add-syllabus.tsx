import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { PYQInputCard } from '@/components/PYQInputCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { Palette, Radius, Spacing } from '@/constants/palette';
import { SAMPLE_PYQS, SAMPLE_SYLLABUS } from '@/constants/sampleData';
import { usePlanner } from '@/hooks/usePlanner';
import {
  createEmptyPYQDraft,
  isDraftCompletelyBlank,
  papersToDrafts,
  validateSyllabusAndPYQs,
} from '@/services/validationService';
import type { PYQDraft, PaperValidationError } from '@/types/planner';

function createInitialDrafts(): PYQDraft[] {
  return [createEmptyPYQDraft(1), createEmptyPYQDraft(2)];
}

export default function AddSyllabusScreen() {
  const router = useRouter();
  const { isLoading, syllabus, pyqs, saveStudyInputs } = usePlanner();

  const [syllabusText, setSyllabusText] = useState('');
  const [drafts, setDrafts] = useState<PYQDraft[]>(createInitialDrafts);
  const [syllabusError, setSyllabusError] = useState<string | undefined>();
  const [pyqsGeneralError, setPyqsGeneralError] = useState<string | undefined>();
  const [paperErrors, setPaperErrors] = useState<
    Record<string, PaperValidationError>
  >({});
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const initializedRef = useRef(false);

  useEffect(() => {
    if (isLoading || initializedRef.current) {
      return;
    }
    initializedRef.current = true;
    if (syllabus) {
      setSyllabusText(syllabus.rawText);
    }
    if (pyqs.length > 0) {
      const loadedDrafts = papersToDrafts(pyqs);
      if (loadedDrafts.length === 1) {
        loadedDrafts.push(createEmptyPYQDraft(2));
      }
      setDrafts(loadedDrafts);
    }
  }, [isLoading, syllabus, pyqs]);

  const clearErrors = () => {
    setSyllabusError(undefined);
    setPyqsGeneralError(undefined);
    setPaperErrors({});
    if (statusMessage?.type === 'error') {
      setStatusMessage(null);
    }
  };

  const handleFieldChange = (
    id: string,
    field: 'title' | 'subjectOrSemester' | 'rawText',
    value: string
  ) => {
    setDrafts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
    setPaperErrors((prev) => {
      if (!prev[id]) {
        return prev;
      }
      const updated = { ...prev };
      const current = { ...updated[id] };
      if (field === 'title') {
        delete current.title;
      }
      if (field === 'rawText') {
        delete current.rawText;
      }
      if (!current.title && !current.rawText) {
        delete updated[id];
      } else {
        updated[id] = current;
      }
      return updated;
    });
    setPyqsGeneralError(undefined);
    if (statusMessage?.type === 'error') {
      setStatusMessage(null);
    }
  };

  const handleAddPaper = () => {
    setDrafts((prev) => [...prev, createEmptyPYQDraft(prev.length + 1)]);
    setPyqsGeneralError(undefined);
  };

  const handleDeletePaper = (id: string) => {
    if (drafts.length <= 1) {
      return;
    }

    const target = drafts.find((d) => d.id === id);
    const removeDraft = () => {
      setDrafts((prev) => prev.filter((item) => item.id !== id));
      setPaperErrors((prev) => {
        if (!prev[id]) {
          return prev;
        }
        const next = { ...prev };
        delete next[id];
        return next;
      });
    };

    if (!target || isDraftCompletelyBlank(target)) {
      removeDraft();
      return;
    }

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Delete this question paper entry?')) {
        removeDraft();
      }
      return;
    }

    Alert.alert(
      'Delete Question Paper?',
      'Are you sure you want to remove this PYQ paper from the form?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: removeDraft },
      ]
    );
  };

  const handleClearForm = () => {
    const resetFields = () => {
      setSyllabusText('');
      setDrafts(createInitialDrafts());
      clearErrors();
      setStatusMessage({
        type: 'success',
        text: 'Form cleared. Paste your own syllabus and PYQ papers below.',
      });
    };

    const hasAnyText =
      syllabusText.trim().length > 0 ||
      drafts.some((d) => !isDraftCompletelyBlank(d));

    if (!hasAnyText) {
      resetFields();
      return;
    }

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Clear all text in this form so you can paste fresh study material?')) {
        resetFields();
      }
      return;
    }

    Alert.alert(
      'Clear Form?',
      'Remove all current syllabus and PYQ text from this form so you can start fresh?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear Form', style: 'destructive', onPress: resetFields },
      ]
    );
  };

  const applySampleData = () => {
    setSyllabusText(SAMPLE_SYLLABUS);
    setDrafts(
      SAMPLE_PYQS.map((seed, index) => ({
        id: `sample_${Date.now()}_${index}`,
        title: seed.title,
        subjectOrSemester: seed.subjectOrSemester,
        rawText: seed.rawText,
      }))
    );
    clearErrors();
    setStatusMessage({
      type: 'success',
      text: 'Sample syllabus and 3 PYQ papers loaded. Review or tap Save & Continue.',
    });
  };

  const handleUseSampleData = () => {
    const hasUnsavedInput =
      syllabusText.trim().length > 0 ||
      drafts.some((draft) => !isDraftCompletelyBlank(draft));

    if (!hasUnsavedInput) {
      applySampleData();
      return;
    }

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (
        window.confirm(
          'Replace your current inputs with sample syllabus and PYQ papers?'
        )
      ) {
        applySampleData();
      }
      return;
    }

    Alert.alert(
      'Load Sample Data?',
      'This will replace the current text in the form with sample engineering syllabus and PYQ papers.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Load Sample', onPress: applySampleData },
      ]
    );
  };

  const handleSave = async () => {
    const validation = validateSyllabusAndPYQs(syllabusText, drafts);

    setSyllabusError(validation.syllabusError);
    setPyqsGeneralError(validation.pyqsGeneralError);
    setPaperErrors(validation.paperErrors);

    if (!validation.isValid) {
      setStatusMessage({
        type: 'error',
        text: 'Please fix the highlighted fields before saving.',
      });
      return;
    }

    setSaving(true);
    setStatusMessage(null);
    try {
      await saveStudyInputs(syllabusText, validation.validDrafts);
      router.replace('/(tabs)');
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not save to local storage. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} keyboardAware>
      <View style={styles.topBanner}>
        <View style={styles.topBannerTextGroup}>
          <Text style={styles.topBannerTitle}>Start fresh or test with sample data</Text>
          <Text style={styles.topBannerSubtitle}>
            Clear previous material before pasting a new subject, or load sample data.
          </Text>
        </View>
        <View style={styles.topActionsRow}>
          <View style={styles.topActionBtn}>
            <AppButton
              label="Clear Form"
              iconName="trash-outline"
              variant="outline"
              onPress={handleClearForm}
            />
          </View>
          <View style={styles.topActionBtn}>
            <AppButton
              label="Use Sample Data"
              iconName="sparkles-outline"
              variant="secondary"
              onPress={handleUseSampleData}
            />
          </View>
        </View>
      </View>

      {statusMessage ? (
        <View
          style={[
            styles.feedbackBanner,
            statusMessage.type === 'error'
              ? styles.feedbackError
              : styles.feedbackSuccess,
          ]}>
          <Ionicons
            name={
              statusMessage.type === 'error'
                ? 'alert-circle-outline'
                : 'checkmark-circle-outline'
            }
            size={18}
            color={
              statusMessage.type === 'error' ? Palette.error : Palette.success
            }
          />
          <Text
            style={[
              styles.feedbackText,
              {
                color:
                  statusMessage.type === 'error'
                    ? Palette.error
                    : Palette.success,
              },
            ]}>
            {statusMessage.text}
          </Text>
        </View>
      ) : null}

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Ionicons name="layers-outline" size={20} color={Palette.primary} />
          <Text style={styles.sectionTitle}>1. Course Syllabus</Text>
        </View>

        <Text style={styles.helperText}>
          Include modules, units, chapters, and topics for accurate mapping
          later.
        </Text>

        <TextInput
          value={syllabusText}
          onChangeText={(text) => {
            setSyllabusText(text);
            if (syllabusError) {
              setSyllabusError(undefined);
            }
            if (statusMessage?.type === 'error') {
              setStatusMessage(null);
            }
          }}
          placeholder="Paste your complete syllabus here (modules, units, chapters, and topics)..."
          placeholderTextColor={Palette.mutedText}
          multiline
          textAlignVertical="top"
          style={[
            styles.syllabusInput,
            syllabusError ? styles.inputError : null,
          ]}
        />

        {syllabusError ? (
          <Text style={styles.errorText}>{syllabusError}</Text>
        ) : null}
      </View>

      <View style={styles.pyqSectionHeader}>
        <View style={styles.sectionHeader}>
          <Ionicons
            name="newspaper-outline"
            size={20}
            color={Palette.primary}
          />
          <Text style={styles.sectionTitle}>2. Previous Years&apos; Papers</Text>
        </View>
        <Text style={styles.helperText}>
          Add at least 2 complete question papers. Empty extra cards are ignored
          on save.
        </Text>

        {pyqsGeneralError ? (
          <View style={styles.inlineErrorBox}>
            <Ionicons
              name="warning-outline"
              size={16}
              color={Palette.error}
            />
            <Text style={styles.inlineErrorText}>{pyqsGeneralError}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.cardsStack}>
        {drafts.map((draft, index) => (
          <PYQInputCard
            key={draft.id}
            index={index}
            draft={draft}
            errors={paperErrors[draft.id]}
            canDelete={drafts.length > 1}
            onChangeField={handleFieldChange}
            onDelete={handleDeletePaper}
          />
        ))}
      </View>

      <View style={styles.footerActions}>
        <AppButton
          label="Add Another PYQ"
          iconName="add-outline"
          variant="outline"
          onPress={handleAddPaper}
        />

        <AppButton
          label="Save & Continue"
          iconName="checkmark-done-outline"
          loading={saving}
          onPress={() => void handleSave()}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBanner: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  topBannerTextGroup: {
    gap: 2,
  },
  topBannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  topBannerSubtitle: {
    fontSize: 13,
    color: Palette.secondaryText,
  },
  topActionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  topActionBtn: {
    flex: 1,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  feedbackError: {
    backgroundColor: Palette.errorBackground,
    borderColor: Palette.errorBorder,
  },
  feedbackSuccess: {
    backgroundColor: Palette.successBackground,
    borderColor: Palette.successBorder,
  },
  feedbackText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  sectionCard: {
    backgroundColor: Palette.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  helperText: {
    fontSize: 13,
    lineHeight: 19,
    color: Palette.secondaryText,
  },
  syllabusInput: {
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    minHeight: 190,
    fontSize: 14,
    lineHeight: 20,
    color: Palette.charcoal,
    marginTop: Spacing.xs,
  },
  inputError: {
    borderColor: Palette.error,
    backgroundColor: Palette.errorBackground,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.error,
  },
  pyqSectionHeader: {
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.xs,
  },
  inlineErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.errorBackground,
    borderWidth: 1,
    borderColor: Palette.errorBorder,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.xs,
  },
  inlineErrorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Palette.error,
  },
  cardsStack: {
    gap: Spacing.md,
  },
  footerActions: {
    gap: Spacing.md,
    paddingTop: Spacing.xs,
  },
});
