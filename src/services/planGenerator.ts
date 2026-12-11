import type {
  AnalysisResult,
  DailyStudyHoursOption,
  PYQPaper,
  PlanSetupConfig,
  RevisionPlan,
  RevisionTask,
  RevisionTaskType,
  TopicConfidenceLevel,
  TopicFrequency,
} from '../types/planner';

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map((n) => Number(n));
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDate(fromDateStr);
  const to = parseLocalDate(toDateStr);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

export function formatDisplayDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) {
    return dateStr;
  }
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function getDailyCapacityMinutes(hours: DailyStudyHoursOption): number {
  return hours * 60;
}

export function getAvailableStudyDates(
  startDateStr: string,
  examDateStr: string,
  unavailableDates: string[]
): {
  totalDaysUntilExam: number;
  studyDates: string[];
} {
  const totalDaysUntilExam = diffDays(startDateStr, examDateStr);
  if (totalDaysUntilExam <= 0) {
    return { totalDaysUntilExam, studyDates: [] };
  }

  const blocked = new Set(unavailableDates);
  const studyDates: string[] = [];

  // Schedule from startDateStr up to the day BEFORE examDateStr
  for (let offset = 0; offset < totalDaysUntilExam; offset += 1) {
    const candidate = addDaysToDateString(startDateStr, offset);
    if (!blocked.has(candidate)) {
      studyDates.push(candidate);
    }
  }

  return { totalDaysUntilExam, studyDates };
}

export function validatePlanSetup(
  config: PlanSetupConfig,
  todayStr: string = getTodayDateString()
): { valid: boolean; error?: string; totalDaysUntilExam: number; effectiveStudyDays: number } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(config.examDate)) {
    return {
      valid: false,
      error: 'Please select a valid exam date.',
      totalDaysUntilExam: 0,
      effectiveStudyDays: 0,
    };
  }

  const { totalDaysUntilExam, studyDates } = getAvailableStudyDates(
    todayStr,
    config.examDate,
    config.unavailableDates
  );

  if (totalDaysUntilExam <= 0) {
    return {
      valid: false,
      error: 'Exam date must be in the future (tomorrow or later).',
      totalDaysUntilExam,
      effectiveStudyDays: 0,
    };
  }

  if (studyDates.length === 0) {
    return {
      valid: false,
      error:
        'All preparation days before your exam are marked unavailable. Free up at least one study day.',
      totalDaysUntilExam,
      effectiveStudyDays: 0,
    };
  }

  return {
    valid: true,
    totalDaysUntilExam,
    effectiveStudyDays: studyDates.length,
  };
}

function getPriorityRank(
  tf: TopicFrequency,
  confidence: TopicConfidenceLevel
): number {
  if (tf.priority === 'High' && confidence === 'Low') return 1;
  if (tf.priority === 'High' && confidence === 'Medium') return 2;
  if (tf.priority === 'Medium' && confidence === 'Low') return 3;
  if (tf.priority === 'High' && confidence === 'High') return 4;
  if (tf.priority === 'Medium') return 5;
  return 6;
}

interface CandidateTask {
  key: string;
  topicIds: string[];
  topicNames: string[];
  moduleNames: string[];
  taskType: RevisionTaskType;
  title: string;
  description: string;
  durationMinutes: number;
  rank: number;
  dependsOnLearnTopicId?: string;
  relatedQuestions: RevisionTask['relatedQuestions'];
}

function estimateLearnMinutes(
  tf: TopicFrequency,
  confidence: TopicConfidenceLevel,
  dailyCapacity: number
): number {
  let base = 40;
  if (confidence === 'Low') base = 55;
  else if (confidence === 'High') base = 30;

  if (tf.frequency >= 3) base += 10;
  return Math.max(20, Math.min(dailyCapacity, base));
}

function estimatePyqSolveMinutes(
  tf: TopicFrequency,
  confidence: TopicConfidenceLevel,
  dailyCapacity: number
): number {
  const qCount = tf.evidence.length;
  const base = Math.min(60, 20 + qCount * 10 + (confidence === 'Low' ? 10 : 0));
  return Math.max(20, Math.min(dailyCapacity, base));
}

function toRelatedQuestions(
  tf: TopicFrequency
): RevisionTask['relatedQuestions'] {
  return tf.evidence.map((ev) => ({
    questionId: ev.question.id,
    paperTitle: ev.question.paperTitle,
    yearLabel: ev.question.yearLabel,
    questionNumber: ev.question.questionNumber,
    rawText: ev.question.rawText,
  }));
}

function buildCandidateTasks(
  analysis: AnalysisResult,
  config: PlanSetupConfig,
  pyqs: PYQPaper[],
  effectiveStudyDays: number,
  completedKeys: Set<string>
): {
  coreTasks: CandidateTask[];
  enhancementTasks: CandidateTask[];
  finalRevisionTask: CandidateTask | null;
} {
  const dailyCapacity = getDailyCapacityMinutes(config.dailyHours);
  const sortedTopics = [...analysis.topicFrequencies].sort((a, b) => {
    const confA = config.topicConfidence[a.topicId] ?? 'Medium';
    const confB = config.topicConfidence[b.topicId] ?? 'Medium';
    const rankDiff = getPriorityRank(a, confA) - getPriorityRank(b, confB);
    if (rankDiff !== 0) return rankDiff;
    if (b.frequency !== a.frequency) return b.frequency - a.frequency;
    return a.topicName.localeCompare(b.topicName);
  });

  const coreTasks: CandidateTask[] = [];
  const enhancementTasks: CandidateTask[] = [];

  for (const tf of sortedTopics) {
    const confidence = config.topicConfidence[tf.topicId] ?? 'Medium';
    const rank = getPriorityRank(tf, confidence);
    const relatedQuestions = toRelatedQuestions(tf);

    const learnKey = `Learn:${tf.topicId}`;
    if (!completedKeys.has(learnKey)) {
      coreTasks.push({
        key: learnKey,
        topicIds: [tf.topicId],
        topicNames: [tf.topicName],
        moduleNames: [tf.moduleName],
        taskType: 'Learn',
        title: `Study: ${tf.topicName}`,
        description: `Build core understanding of ${tf.topicName} (${tf.moduleName}). Focus on definitions, concepts, and derivations.`,
        durationMinutes: estimateLearnMinutes(tf, confidence, dailyCapacity),
        rank,
        relatedQuestions,
      });
    }

    if (tf.evidence.length > 0) {
      const pyqKey = `Solve PYQs:${tf.topicId}`;
      if (!completedKeys.has(pyqKey)) {
        coreTasks.push({
          key: pyqKey,
          topicIds: [tf.topicId],
          topicNames: [tf.topicName],
          moduleNames: [tf.moduleName],
          taskType: 'Solve PYQs',
          title: `Solve PYQs: ${tf.topicName}`,
          description: `Practice ${tf.evidence.length} past exam question${tf.evidence.length > 1 ? 's' : ''} mapped to ${tf.topicName}.`,
          durationMinutes: estimatePyqSolveMinutes(tf, confidence, dailyCapacity),
          rank,
          dependsOnLearnTopicId: tf.topicId,
          relatedQuestions,
        });
      }
    }

    if (confidence === 'Low') {
      const weakKey = `Practice Weak Areas:${tf.topicId}`;
      if (!completedKeys.has(weakKey)) {
        enhancementTasks.push({
          key: weakKey,
          topicIds: [tf.topicId],
          topicNames: [tf.topicName],
          moduleNames: [tf.moduleName],
          taskType: 'Practice Weak Areas',
          title: `Weak Area Drill: ${tf.topicName}`,
          description: `Targeted practice for low-confidence topic ${tf.topicName}. Review mistakes and key steps.`,
          durationMinutes: Math.min(dailyCapacity, 35),
          rank,
          dependsOnLearnTopicId: tf.topicId,
          relatedQuestions,
        });
      }
    }

    if (tf.frequency >= 1 || confidence !== 'High') {
      const reviseKey = `Revise:${tf.topicId}`;
      if (!completedKeys.has(reviseKey)) {
        enhancementTasks.push({
          key: reviseKey,
          topicIds: [tf.topicId],
          topicNames: [tf.topicName],
          moduleNames: [tf.moduleName],
          taskType: 'Revise',
          title: `Revise: ${tf.topicName}`,
          description: `Quick spaced recall of key points and formulas for ${tf.topicName}.`,
          durationMinutes: Math.min(dailyCapacity, tf.priority === 'High' ? 30 : 25),
          rank,
          dependsOnLearnTopicId: tf.topicId,
          relatedQuestions,
        });
      }
    }
  }

  // Add Mock Test when enough days & PYQ papers exist
  if (effectiveStudyDays >= 4 && pyqs.length >= 2) {
    const mockKey = 'Mock Test:paper_1';
    if (!completedKeys.has(mockKey)) {
      const samplePaper = pyqs[0];
      const topTopics = sortedTopics.slice(0, 4);
      enhancementTasks.push({
        key: mockKey,
        topicIds: topTopics.map((t) => t.topicId),
        topicNames: topTopics.map((t) => t.topicName),
        moduleNames: Array.from(new Set(topTopics.map((t) => t.moduleName))),
        taskType: 'Mock Test',
        title: `Timed Mock Test (${samplePaper.title})`,
        description: `Attempt questions from "${samplePaper.title}" under exam timing conditions and check weak steps.`,
        durationMinutes: Math.min(dailyCapacity, Math.max(45, Math.round(dailyCapacity * 0.75))),
        rank: 3,
        relatedQuestions: analysis.questions
          .filter((q) => q.paperId === samplePaper.id && !q.isDuplicateOf)
          .slice(0, 6)
          .map((q) => ({
            questionId: q.id,
            paperTitle: q.paperTitle,
            yearLabel: q.yearLabel,
            questionNumber: q.questionNumber,
            rawText: q.rawText,
          })),
      });
    }
  }

  const finalKey = 'Final Revision:all';
  const topFocusTopics = sortedTopics.slice(0, Math.min(6, sortedTopics.length));
  const finalRevisionTask: CandidateTask | null =
    !completedKeys.has(finalKey) && topFocusTopics.length > 0
      ? {
          key: finalKey,
          topicIds: topFocusTopics.map((t) => t.topicId),
          topicNames: topFocusTopics.map((t) => t.topicName),
          moduleNames: Array.from(new Set(topFocusTopics.map((t) => t.moduleName))),
          taskType: 'Final Revision',
          title: 'Final Pre-Exam Formula & Concept Review',
          description:
            'Review high-frequency formulas, definitions, diagrams, and key steps from your priority topics.',
          durationMinutes: Math.min(dailyCapacity, Math.max(30, Math.round(dailyCapacity * 0.65))),
          rank: 1,
          relatedQuestions: [],
        }
      : null;

  return { coreTasks, enhancementTasks, finalRevisionTask };
}

function scheduleTasksAcrossDays(
  studyDates: string[],
  dailyCapacity: number,
  coreTasks: CandidateTask[],
  enhancementTasks: CandidateTask[],
  finalRevisionTask: CandidateTask | null,
  existingCompletedByDate: Map<string, number>,
  startingDayOffset: number
): {
  scheduled: RevisionTask[];
  unscheduledCoreCount: number;
} {
  if (studyDates.length === 0) {
    return { scheduled: [], unscheduledCoreCount: coreTasks.length };
  }

  const remainingCapacityByDay = studyDates.map((date) => {
    const used = existingCompletedByDate.get(date) ?? 0;
    return Math.max(0, dailyCapacity - used);
  });

  const scheduled: RevisionTask[] = [];
  const learnDayByTopic = new Map<string, number>();

  // Reserve space on the last available study day for Final Revision if possible
  const finalDayIdx = studyDates.length - 1;
  let finalReservedMinutes = 0;
  if (finalRevisionTask && remainingCapacityByDay[finalDayIdx] >= 20) {
    finalReservedMinutes = Math.min(
      finalRevisionTask.durationMinutes,
      remainingCapacityByDay[finalDayIdx]
    );
    remainingCapacityByDay[finalDayIdx] -= finalReservedMinutes;
  }

  const placeTask = (
    task: CandidateTask,
    minDayIdx: number,
    preferLater: boolean
  ): boolean => {
    const indices: number[] = [];
    if (preferLater) {
      for (let i = studyDates.length - 1; i >= minDayIdx; i -= 1) {
        indices.push(i);
      }
    } else {
      for (let i = minDayIdx; i < studyDates.length; i += 1) {
        indices.push(i);
      }
    }

    for (const dayIdx of indices) {
      if (remainingCapacityByDay[dayIdx] >= task.durationMinutes) {
        remainingCapacityByDay[dayIdx] -= task.durationMinutes;
        const date = studyDates[dayIdx];
        if (task.taskType === 'Learn' && task.topicIds[0]) {
          learnDayByTopic.set(task.topicIds[0], dayIdx);
        }

        scheduled.push({
          id: `task_${date}_${scheduled.length}_${Math.random().toString(36).slice(2, 6)}`,
          date,
          dayNumber: startingDayOffset + dayIdx + 1,
          topicIds: task.topicIds,
          topicNames: task.topicNames,
          moduleNames: task.moduleNames,
          taskType: task.taskType,
          title: task.title,
          description: task.description,
          durationMinutes: task.durationMinutes,
          completed: false,
          relatedQuestions: task.relatedQuestions,
        });
        return true;
      }
    }
    return false;
  };

  // Sort core tasks by priority rank, keeping Learn before Solve PYQs for the same topic
  const orderedCore = [...coreTasks].sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (a.taskType === 'Learn' && b.taskType !== 'Learn') return -1;
    if (b.taskType === 'Learn' && a.taskType !== 'Learn') return 1;
    return 0;
  });

  let unscheduledCoreCount = 0;
  for (const task of orderedCore) {
    const minDay =
      task.dependsOnLearnTopicId &&
      learnDayByTopic.has(task.dependsOnLearnTopicId) &&
      studyDates.length > 1
        ? Math.min(
            studyDates.length - 1,
            learnDayByTopic.get(task.dependsOnLearnTopicId)!
          )
        : 0;

    if (!placeTask(task, minDay, false)) {
      unscheduledCoreCount += 1;
    }
  }

  // Schedule Weak Area Drills, Revisions, and Mock Tests on remaining capacity
  const orderedEnhancements = [...enhancementTasks].sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return 0;
  });

  for (const task of orderedEnhancements) {
    const learnedDay = task.dependsOnLearnTopicId
      ? learnDayByTopic.get(task.dependsOnLearnTopicId)
      : undefined;
    const minDay =
      learnedDay !== undefined
        ? Math.min(studyDates.length - 1, learnedDay + (studyDates.length > 2 ? 1 : 0))
        : Math.floor(studyDates.length / 2);

    placeTask(task, minDay, task.taskType === 'Mock Test');
  }

  // Place Final Revision on the final day using its reserved capacity
  if (finalRevisionTask && finalReservedMinutes >= 20) {
    const date = studyDates[finalDayIdx];
    scheduled.push({
      id: `task_${date}_final_${Math.random().toString(36).slice(2, 6)}`,
      date,
      dayNumber: startingDayOffset + finalDayIdx + 1,
      topicIds: finalRevisionTask.topicIds,
      topicNames: finalRevisionTask.topicNames,
      moduleNames: finalRevisionTask.moduleNames,
      taskType: 'Final Revision',
      title: finalRevisionTask.title,
      description: finalRevisionTask.description,
      durationMinutes: finalReservedMinutes,
      completed: false,
      relatedQuestions: finalRevisionTask.relatedQuestions,
    });
  }

  return { scheduled, unscheduledCoreCount };
}

function buildPlanRecord(
  planId: string,
  config: PlanSetupConfig,
  allTasks: RevisionTask[],
  totalDaysUntilExam: number,
  effectiveStudyDays: number,
  unscheduledCoreCount: number,
  sourceAnalysisAt: string,
  createdAt: string
): RevisionPlan {
  const sortedTasks = [...allTasks].sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    if (dateCmp !== 0) return dateCmp;
    return a.dayNumber - b.dayNumber;
  });

  // Assign consistent sequential day numbers based on unique dates present or study timeline
  const uniqueDates = Array.from(new Set(sortedTasks.map((t) => t.date))).sort();
  const dayMap = new Map(uniqueDates.map((d, idx) => [d, idx + 1]));
  const normalizedTasks = sortedTasks.map((t) => ({
    ...t,
    dayNumber: dayMap.get(t.date) ?? t.dayNumber,
  }));

  const isCompactPlan = unscheduledCoreCount > 0;
  const insufficiencyWarning = isCompactPlan
    ? `Available study time (${effectiveStudyDays} study day${effectiveStudyDays === 1 ? '' : 's'} at ${config.dailyHours}h/day) is not enough to cover the entire syllabus. ${unscheduledCoreCount} lower-priority study task${unscheduledCoreCount === 1 ? ' was' : 's were'} omitted so you can focus on high-frequency and weak topics first.`
    : undefined;

  return {
    id: planId,
    config,
    tasks: normalizedTasks,
    totalDaysAvailable: totalDaysUntilExam,
    effectiveStudyDays,
    isCompactPlan,
    insufficiencyWarning,
    sourceAnalysisAt,
    createdAt,
    updatedAt: new Date().toISOString(),
  };
}

export function generateRevisionPlan(
  analysis: AnalysisResult,
  pyqs: PYQPaper[],
  config: PlanSetupConfig,
  todayStr: string = getTodayDateString()
): RevisionPlan {
  const validation = validatePlanSetup(config, todayStr);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid revision plan configuration.');
  }

  const { totalDaysUntilExam, studyDates } = getAvailableStudyDates(
    todayStr,
    config.examDate,
    config.unavailableDates
  );
  const dailyCapacity = getDailyCapacityMinutes(config.dailyHours);

  const { coreTasks, enhancementTasks, finalRevisionTask } =
    buildCandidateTasks(
      analysis,
      config,
      pyqs,
      studyDates.length,
      new Set<string>()
    );

  const { scheduled, unscheduledCoreCount } = scheduleTasksAcrossDays(
    studyDates,
    dailyCapacity,
    coreTasks,
    enhancementTasks,
    finalRevisionTask,
    new Map(),
    0
  );

  const now = new Date().toISOString();
  return buildPlanRecord(
    `plan_${Date.now()}`,
    config,
    scheduled,
    totalDaysUntilExam,
    studyDates.length,
    unscheduledCoreCount,
    analysis.analyzedAt,
    now
  );
}

export function regenerateRemainingRevisionPlan(
  existingPlan: RevisionPlan,
  analysis: AnalysisResult,
  pyqs: PYQPaper[],
  updatedConfig?: PlanSetupConfig,
  todayStr: string = getTodayDateString()
): RevisionPlan {
  const config = updatedConfig ?? existingPlan.config;
  const validation = validatePlanSetup(config, todayStr);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid revision plan configuration.');
  }

  const completedTasks = existingPlan.tasks.filter((t) => t.completed);
  const completedKeys = new Set<string>();
  const existingCompletedMinutesByDate = new Map<string, number>();

  for (const task of completedTasks) {
    existingCompletedMinutesByDate.set(
      task.date,
      (existingCompletedMinutesByDate.get(task.date) ?? 0) + task.durationMinutes
    );

    if (task.taskType === 'Mock Test') {
      completedKeys.add('Mock Test:paper_1');
    } else if (task.taskType === 'Final Revision') {
      completedKeys.add('Final Revision:all');
    } else {
      for (const topicId of task.topicIds) {
        completedKeys.add(`${task.taskType}:${topicId}`);
      }
    }
  }

  const { totalDaysUntilExam, studyDates } = getAvailableStudyDates(
    todayStr,
    config.examDate,
    config.unavailableDates
  );
  const dailyCapacity = getDailyCapacityMinutes(config.dailyHours);

  const { coreTasks, enhancementTasks, finalRevisionTask } =
    buildCandidateTasks(
      analysis,
      config,
      pyqs,
      studyDates.length,
      completedKeys
    );

  const { scheduled, unscheduledCoreCount } = scheduleTasksAcrossDays(
    studyDates,
    dailyCapacity,
    coreTasks,
    enhancementTasks,
    finalRevisionTask,
    existingCompletedMinutesByDate,
    0
  );

  return buildPlanRecord(
    existingPlan.id,
    config,
    [...completedTasks, ...scheduled],
    totalDaysUntilExam,
    studyDates.length,
    unscheduledCoreCount,
    analysis.analyzedAt,
    existingPlan.createdAt
  );
}
