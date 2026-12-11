import type {
  AnalysisValidationReport,
  DuplicateQuestionGroup,
  PYQQuestion,
  SyllabusHierarchy,
  TopicFrequency,
} from '../types/planner';
import { INSTRUCTION_WORDS } from './semanticMatcher';

export function validateAnalysisResults(
  hierarchy: SyllabusHierarchy,
  questions: PYQQuestion[],
  topicFrequencies: TopicFrequency[],
  duplicateGroups: DuplicateQuestionGroup[]
): AnalysisValidationReport {
  const warnings: string[] = [];

  // 1. Check that no syllabus topic name is merely a generic instruction word
  let checkedInstructionWordLeak = true;
  for (const topic of hierarchy.topics) {
    const clean = topic.name.trim().toLowerCase();
    if (INSTRUCTION_WORDS.has(clean)) {
      checkedInstructionWordLeak = false;
      warnings.push(
        `Topic "${topic.name}" matches a generic instruction word and should be reviewed.`
      );
    }
  }

  // 2. Verify every topic's frequency matches its underlying question evidence count
  // and distinct years never exceed distinct years in evidence
  let checkedFrequencyEvidenceMatch = true;
  for (const tf of topicFrequencies) {
    const distinctIds = new Set(tf.evidence.map((e) => e.question.id));
    if (tf.frequency !== tf.evidence.length || tf.frequency !== distinctIds.size) {
      checkedFrequencyEvidenceMatch = false;
      warnings.push(
        `Frequency mismatch detected for "${tf.topicName}".`
      );
    }
    const evidenceYears = new Set(tf.evidence.map((e) => e.question.yearLabel));
    if (tf.yearsAppeared.length !== evidenceYears.size) {
      checkedFrequencyEvidenceMatch = false;
      warnings.push(
        `Year coverage mismatch detected for "${tf.topicName}".`
      );
    }
  }

  // 3. Duplicate detection check
  if (duplicateGroups.length > 0) {
    warnings.push(
      `${duplicateGroups.length} identical question(s) detected across uploaded entries.`
    );
  }

  const uncoveredTopicCount = topicFrequencies.filter(
    (tf) => tf.frequency === 0
  ).length;

  if (questions.length === 0) {
    warnings.push('No individual questions could be extracted from the uploaded PYQs.');
  }

  return {
    isValid: checkedInstructionWordLeak && checkedFrequencyEvidenceMatch,
    warnings,
    checkedInstructionWordLeak,
    checkedFrequencyEvidenceMatch,
    checkedDuplicateQuestions: true,
    uncoveredTopicCount,
  };
}
