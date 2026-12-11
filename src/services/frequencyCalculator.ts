import type {
  PYQQuestion,
  SyllabusHierarchy,
  TopicFrequency,
  TopicMapping,
} from '../types/planner';
import { calculateTopicPriority } from './priorityCalculator';

export function calculateTopicFrequencies(
  hierarchy: SyllabusHierarchy,
  questions: PYQQuestion[],
  mappings: TopicMapping[]
): TopicFrequency[] {
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const mappingByQuestionId = new Map(mappings.map((m) => [m.questionId, m]));

  // HashMap / Map: Topic ID -> Set of distinct non-duplicate PYQ question IDs
  const topicToQuestionIds = new Map<string, Set<string>>();
  for (const topic of hierarchy.topics) {
    topicToQuestionIds.set(topic.id, new Set<string>());
  }

  for (const question of questions) {
    if (question.isDuplicateOf) {
      continue;
    }
    const mapping = mappingByQuestionId.get(question.id);
    if (!mapping || mapping.status === 'unclassified') {
      continue;
    }

    // Deduplicate topic IDs per question so a question never counts twice for the same topic
    const uniqueTopicIds = new Set(mapping.topicIds);
    for (const topicId of uniqueTopicIds) {
      const bucket = topicToQuestionIds.get(topicId);
      if (bucket) {
        bucket.add(question.id);
      }
    }
  }

  const results: TopicFrequency[] = hierarchy.topics.map((topic) => {
    const qIdSet = topicToQuestionIds.get(topic.id) ?? new Set<string>();
    const evidence: TopicFrequency['evidence'] = [];
    const yearsSet = new Set<string>();
    const paperTitlesSet = new Set<string>();

    for (const qId of qIdSet) {
      const question = questionById.get(qId);
      const mapping = mappingByQuestionId.get(qId);
      if (!question || !mapping) {
        continue;
      }

      yearsSet.add(question.yearLabel);
      paperTitlesSet.add(question.paperTitle);
      evidence.push({
        question,
        confidence: mapping.confidence,
        isManualOverride: mapping.isManualOverride,
        reason: mapping.reason,
      });
    }

    // Sort evidence chronologically descending by year then paper/question number
    evidence.sort((a, b) => {
      const yearCmp = b.question.yearLabel.localeCompare(a.question.yearLabel);
      if (yearCmp !== 0) {
        return yearCmp;
      }
      return a.question.questionNumber.localeCompare(b.question.questionNumber);
    });

    const frequency = evidence.length;
    const yearsAppeared = Array.from(yearsSet).sort((a, b) => b.localeCompare(a));

    return {
      topicId: topic.id,
      topicName: topic.name,
      moduleId: topic.moduleId,
      moduleName: topic.moduleName,
      frequency,
      yearsAppeared,
      paperTitles: Array.from(paperTitlesSet),
      priority: calculateTopicPriority(frequency),
      evidence,
    };
  });

  // Sort by frequency descending, then syllabus order
  results.sort((a, b) => {
    if (b.frequency !== a.frequency) {
      return b.frequency - a.frequency;
    }
    return a.topicName.localeCompare(b.topicName);
  });

  return results;
}
