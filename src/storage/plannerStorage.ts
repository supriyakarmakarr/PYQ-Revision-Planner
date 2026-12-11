import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '@/storage/storageKeys';
import type {
  AnalysisResult,
  ManualQuestionCorrection,
  PYQDraft,
  PYQPaper,
  PlannerDataState,
  RevisionPlan,
  SyllabusData,
} from '@/types/planner';

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getOnboardingCompleted(): Promise<boolean> {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETED);
  return value === 'true';
}

export async function setOnboardingCompleted(completed: boolean): Promise<void> {
  await AsyncStorage.setItem(
    STORAGE_KEYS.ONBOARDING_COMPLETED,
    completed ? 'true' : 'false'
  );
}

export async function getSyllabus(): Promise<SyllabusData | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.SYLLABUS);
  const parsed = safeParseJson<SyllabusData | null>(raw, null);
  if (!parsed || typeof parsed.rawText !== 'string') {
    return null;
  }
  return parsed;
}

export async function saveSyllabus(syllabus: SyllabusData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.SYLLABUS, JSON.stringify(syllabus));
}

export async function getPYQPapers(): Promise<PYQPaper[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.PYQ_PAPERS);
  const parsed = safeParseJson<PYQPaper[]>(raw, []);
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(
    (item): item is PYQPaper =>
      Boolean(item) &&
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.rawText === 'string'
  );
}

export async function savePYQPapers(papers: PYQPaper[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.PYQ_PAPERS, JSON.stringify(papers));
}

export async function getManualCorrections(): Promise<
  Record<string, ManualQuestionCorrection>
> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.MANUAL_CORRECTIONS);
  const parsed = safeParseJson<Record<string, ManualQuestionCorrection>>(
    raw,
    {}
  );
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  return parsed;
}

export async function saveManualCorrections(
  corrections: Record<string, ManualQuestionCorrection>
): Promise<void> {
  await AsyncStorage.setItem(
    STORAGE_KEYS.MANUAL_CORRECTIONS,
    JSON.stringify(corrections)
  );
}

export async function getAnalysisResult(): Promise<AnalysisResult | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.ANALYSIS_RESULT);
  const parsed = safeParseJson<AnalysisResult | null>(raw, null);
  if (!parsed || !Array.isArray(parsed.topicFrequencies)) {
    return null;
  }
  return parsed;
}

export async function saveAnalysisResult(
  result: AnalysisResult | null
): Promise<void> {
  if (!result) {
    await AsyncStorage.removeItem(STORAGE_KEYS.ANALYSIS_RESULT);
    return;
  }
  await AsyncStorage.setItem(
    STORAGE_KEYS.ANALYSIS_RESULT,
    JSON.stringify(result)
  );
}

export async function getRevisionPlan(): Promise<RevisionPlan | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.REVISION_PLAN);
  const parsed = safeParseJson<RevisionPlan | null>(raw, null);
  if (!parsed || !Array.isArray(parsed.tasks)) {
    return null;
  }
  return parsed;
}

export async function saveRevisionPlan(
  plan: RevisionPlan | null
): Promise<void> {
  if (!plan) {
    await AsyncStorage.removeItem(STORAGE_KEYS.REVISION_PLAN);
    return;
  }
  await AsyncStorage.setItem(STORAGE_KEYS.REVISION_PLAN, JSON.stringify(plan));
}

export interface FullPlannerStorageState extends PlannerDataState {
  manualCorrections: Record<string, ManualQuestionCorrection>;
  analysisResult: AnalysisResult | null;
  revisionPlan: RevisionPlan | null;
}

export async function loadPlannerData(): Promise<FullPlannerStorageState> {
  const [
    onboardingCompleted,
    syllabus,
    pyqs,
    manualCorrections,
    analysisResult,
    revisionPlan,
  ] = await Promise.all([
    getOnboardingCompleted(),
    getSyllabus(),
    getPYQPapers(),
    getManualCorrections(),
    getAnalysisResult(),
    getRevisionPlan(),
  ]);

  return {
    onboardingCompleted,
    syllabus,
    pyqs,
    manualCorrections,
    analysisResult,
    revisionPlan,
  };
}

export async function saveSyllabusAndPYQs(
  syllabusText: string,
  validDrafts: PYQDraft[],
  existingSyllabus: SyllabusData | null,
  existingPapers: PYQPaper[]
): Promise<{ syllabus: SyllabusData; pyqs: PYQPaper[] }> {
  const now = new Date().toISOString();
  const trimmedSyllabus = syllabusText.trim();

  const syllabus: SyllabusData = {
    id: existingSyllabus?.id ?? createId('syllabus'),
    rawText: trimmedSyllabus,
    createdAt: existingSyllabus?.createdAt ?? now,
    updatedAt: now,
  };

  const existingMap = new Map(existingPapers.map((paper) => [paper.id, paper]));

  const pyqs: PYQPaper[] = validDrafts.map((draft) => {
    const previous = existingMap.get(draft.id);
    const trimmedSubject = draft.subjectOrSemester.trim();

    return {
      id: previous?.id ?? (draft.id || createId('pyq')),
      title: draft.title.trim(),
      ...(trimmedSubject ? { subjectOrSemester: trimmedSubject } : {}),
      rawText: draft.rawText.trim(),
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
    };
  });

  await Promise.all([saveSyllabus(syllabus), savePYQPapers(pyqs)]);

  return { syllabus, pyqs };
}

export async function clearAllPlannerData(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.SYLLABUS,
    STORAGE_KEYS.PYQ_PAPERS,
    STORAGE_KEYS.MANUAL_CORRECTIONS,
    STORAGE_KEYS.ANALYSIS_RESULT,
    STORAGE_KEYS.REVISION_PLAN,
  ]);
}
