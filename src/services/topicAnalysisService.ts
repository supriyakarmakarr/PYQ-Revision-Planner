import type {
  AnalysisResult,
  ManualQuestionCorrection,
  PYQPaper,
  SyllabusData,
} from '../types/planner';
import { validateAnalysisResults } from './analysisValidator';
import { calculateTopicFrequencies } from './frequencyCalculator';
import { extractAllQuestions } from './questionExtractor';
import { parseSyllabus } from './syllabusParser';
import { mapQuestionsToTopics } from './topicMapper';

/**
 * Pluggable interface allowing a future backend AI service to replace
 * or enhance local deterministic topic analysis without modifying UI screens.
 */
export interface TopicAnalysisEngine {
  analyze: (
    syllabus: SyllabusData,
    pyqs: PYQPaper[],
    manualCorrections?: Record<string, ManualQuestionCorrection>
  ) => AnalysisResult;
}

export function analyzeSyllabusAndPYQs(
  syllabus: SyllabusData,
  pyqs: PYQPaper[],
  manualCorrections: Record<string, ManualQuestionCorrection> = {}
): AnalysisResult {
  const hierarchy = parseSyllabus(syllabus.rawText);
  const { questions, duplicateGroups } = extractAllQuestions(pyqs);
  const mappings = mapQuestionsToTopics(questions, hierarchy, manualCorrections);
  const topicFrequencies = calculateTopicFrequencies(
    hierarchy,
    questions,
    mappings
  );

  const validation = validateAnalysisResults(
    hierarchy,
    questions,
    topicFrequencies,
    duplicateGroups
  );

  const activeQuestions = questions.filter((q) => !q.isDuplicateOf);
  const repeatedTopicCount = topicFrequencies.filter(
    (tf) => tf.frequency >= 2
  ).length;
  const reviewRequiredCount = mappings.filter((m) => m.needsReview).length;
  const outOfSyllabusCount = mappings.filter((m) => m.isOutOfSyllabus).length;

  return {
    analyzedAt: new Date().toISOString(),
    syllabusUpdatedAt: syllabus.updatedAt,
    totalSyllabusTopics: hierarchy.topics.length,
    totalAnalyzedQuestions: activeQuestions.length,
    repeatedTopicCount,
    reviewRequiredCount,
    outOfSyllabusCount,
    duplicateGroups,
    hierarchy,
    questions,
    mappings,
    topicFrequencies,
    validation,
  };
}

export const localTopicAnalysisEngine: TopicAnalysisEngine = {
  analyze: analyzeSyllabusAndPYQs,
};
