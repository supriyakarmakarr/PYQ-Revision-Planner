import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Palette, Radius, Spacing } from '@/constants/palette';
import type { PYQDraft, PaperValidationError } from '@/types/planner';

interface PYQInputCardProps {
  index: number;
  draft: PYQDraft;
  errors?: PaperValidationError;
  canDelete: boolean;
  onChangeField: (
    id: string,
    field: 'title' | 'subjectOrSemester' | 'rawText',
    value: string
  ) => void;
  onDelete: (id: string) => void;
}

export function PYQInputCard({
  index,
  draft,
  errors,
  canDelete,
  onChangeField,
  onDelete,
}: PYQInputCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.paperBadge}>
          <Ionicons
            name="document-text-outline"
            size={15}
            color={Palette.primary}
          />
          <Text style={styles.paperBadgeText}>Paper {index + 1}</Text>
        </View>

        <Pressable
          onPress={() => onDelete(draft.id)}
          disabled={!canDelete}
          accessibilityRole="button"
          accessibilityLabel={`Delete Paper ${index + 1}`}
          style={({ pressed }) => [
            styles.deleteButton,
            !canDelete && styles.deleteButtonDisabled,
            pressed && canDelete && styles.deleteButtonPressed,
          ]}>
          <Ionicons
            name="trash-outline"
            size={16}
            color={canDelete ? Palette.error : Palette.mutedText}
          />
          <Text
            style={[
              styles.deleteText,
              !canDelete && styles.deleteTextDisabled,
            ]}>
            Delete
          </Text>
        </Pressable>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>
          Year or Paper Title <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          value={draft.title}
          onChangeText={(text) => onChangeField(draft.id, 'title', text)}
          placeholder="e.g., 2024 End Semester Examination"
          placeholderTextColor={Palette.mutedText}
          style={[styles.input, errors?.title ? styles.inputError : null]}
        />
        {errors?.title ? (
          <Text style={styles.errorText}>{errors.title}</Text>
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Subject or Semester (Optional)</Text>
        <TextInput
          value={draft.subjectOrSemester}
          onChangeText={(text) =>
            onChangeField(draft.id, 'subjectOrSemester', text)
          }
          placeholder="e.g., Physics • Semester 3"
          placeholderTextColor={Palette.mutedText}
          style={styles.input}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>
          Question Paper Text <Text style={styles.required}>*</Text>
        </Text>
        <TextInput
          value={draft.rawText}
          onChangeText={(text) => onChangeField(draft.id, 'rawText', text)}
          placeholder="Paste the complete questions from this paper (including question numbers and subquestions)..."
          placeholderTextColor={Palette.mutedText}
          multiline
          textAlignVertical="top"
          style={[
            styles.input,
            styles.multilineInput,
            errors?.rawText ? styles.inputError : null,
          ]}
        />
        {errors?.rawText ? (
          <Text style={styles.errorText}>{errors.rawText}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.card,
    borderRadius: Radius.lg,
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paperBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    backgroundColor: Palette.softOrange,
    borderWidth: 1,
    borderColor: Palette.lightOrange,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: Radius.pill,
  },
  paperBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.charcoal,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.sm,
    backgroundColor: Palette.errorBackground,
  },
  deleteButtonDisabled: {
    backgroundColor: '#F3F4F6',
  },
  deleteButtonPressed: {
    opacity: 0.75,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.error,
  },
  deleteTextDisabled: {
    color: Palette.mutedText,
  },
  fieldGroup: {
    gap: Spacing.xs + 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.charcoal,
  },
  required: {
    color: Palette.primary,
  },
  input: {
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    fontSize: 14,
    color: Palette.charcoal,
  },
  multilineInput: {
    minHeight: 150,
    lineHeight: 20,
    paddingTop: Spacing.md,
  },
  inputError: {
    borderColor: Palette.error,
    backgroundColor: Palette.errorBackground,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.error,
  },
});
