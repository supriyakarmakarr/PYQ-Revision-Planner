import type {
  ManualQuestionCorrection,
  PYQQuestion,
  SyllabusHierarchy,
  TopicMapping,
} from '../types/planner';
import {
  buildSemanticIndex,
  matchQuestionSemantically,
} from './semanticMatcher';

export function mapQuestionsToTopics(
  questions: PYQQuestion[],
  hierarchy: SyllabusHierarchy,
  manualCorrections: Record<string, ManualQuestionCorrection> = {}
): TopicMapping[] {
  const index = buildSemanticIndex(hierarchy);
  const validTopicIds = new Set(hierarchy.topics.map((t) => t.id));

  return questions.map((question) => {
    const manual = manualCorrections[question.id];
    if (manual) {
      const filteredIds = manual.assignedTopicIds.filter((id) =>
        validTopicIds.has(id)
      );

      if (manual.status === 'unclassified') {
        return {
          questionId: question.id,
          topicIds: [],
          confidence: 'high',
          score: 1,
          needsReview: false,
          isOutOfSyllabus: true,
          reason: 'Marked as unclassified by user.',
          isManualOverride: true,
          status: 'unclassified',
        };
      }

      return {
        questionId: question.id,
        topicIds: filteredIds,
        confidence: 'high',
        score: 1,
        needsReview: filteredIds.length === 0,
        isOutOfSyllabus: filteredIds.length === 0,
        reason:
          manual.status === 'confirmed'
            ? 'Confirmed by user.'
            : 'Manually assigned by user.',
        isManualOverride: true,
        status: manual.status,
      };
    }

    const match = matchQuestionSemantically(question.rawText, index);
    return {
      questionId: question.id,
      topicIds: match.topicIds,
      confidence: match.confidence,
      score: match.score,
      needsReview: match.needsReview,
      isOutOfSyllabus: match.isOutOfSyllabus,
      reason: match.reason,
      isManualOverride: false,
      status: 'auto',
    };
  });
}
