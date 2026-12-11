import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  generateRevisionPlan,
  regenerateRemainingRevisionPlan,
} from '@/services/planGenerator';
import { analyzeSyllabusAndPYQs } from '@/services/topicAnalysisService';
import {
  clearAllPlannerData,
  loadPlannerData,
  saveAnalysisResult,
  saveManualCorrections,
  saveRevisionPlan,
  saveSyllabusAndPYQs,
  setOnboardingCompleted,
} from '@/storage/plannerStorage';
import type {
  AnalysisResult,
  ManualQuestionCorrection,
  PYQDraft,
  PYQPaper,
  PlanSetupConfig,
  PlannerDataState,
  RevisionPlan,
  SyllabusData,
} from '@/types/planner';

interface PlannerContextValue extends PlannerDataState {
  isLoading: boolean;
  isAnalyzing: boolean;
  error: string | null;
  manualCorrections: Record<string, ManualQuestionCorrection>;
  analysisResult: AnalysisResult | null;
  revisionPlan: RevisionPlan | null;
  isPlanStale: boolean;
  refreshData: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  saveStudyInputs: (syllabusText: string, validDrafts: PYQDraft[]) => Promise<void>;
  clearStudyData: () => Promise<void>;
  runTopicAnalysis: () => Promise<AnalysisResult | null>;
  saveQuestionCorrection: (
    questionId: string,
    assignedTopicIds: string[],
    status: ManualQuestionCorrection['status']
  ) => Promise<void>;
  resetAllManualCorrections: () => Promise<void>;
  createRevisionPlan: (config: PlanSetupConfig) => Promise<RevisionPlan>;
  regeneratePlan: (updatedConfig?: PlanSetupConfig) => Promise<RevisionPlan>;
  toggleTaskCompletion: (taskId: string) => Promise<void>;
  updateTaskDuration: (taskId: string, durationMinutes: number) => Promise<void>;
  deleteRevisionPlan: () => Promise<void>;
}

const PlannerContext = createContext<PlannerContextValue | undefined>(undefined);

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onboardingCompleted, setOnboardingState] = useState(false);
  const [syllabus, setSyllabus] = useState<SyllabusData | null>(null);
  const [pyqs, setPyqs] = useState<PYQPaper[]>([]);
  const [manualCorrections, setManualCorrections] = useState<
    Record<string, ManualQuestionCorrection>
  >({});
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(
    null
  );
  const [revisionPlan, setRevisionPlan] = useState<RevisionPlan | null>(null);

  const computeAndPersistAnalysis = useCallback(
    async (
      targetSyllabus: SyllabusData,
      targetPyqs: PYQPaper[],
      targetCorrections: Record<string, ManualQuestionCorrection>
    ): Promise<AnalysisResult> => {
      const result = analyzeSyllabusAndPYQs(
        targetSyllabus,
        targetPyqs,
        targetCorrections
      );
      await saveAnalysisResult(result);
      setAnalysisResult(result);
      return result;
    },
    []
  );

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const state = await loadPlannerData();
      setOnboardingState(state.onboardingCompleted);
      setSyllabus(state.syllabus);
      setPyqs(state.pyqs);
      setManualCorrections(state.manualCorrections);
      setRevisionPlan(state.revisionPlan);

      // Automatically analyze existing Task 1 saved data if analysis hasn't been generated yet
      // or if syllabus was modified after the last analysis.
      if (state.syllabus && state.pyqs.length > 0) {
        const latestPyqUpdate = state.pyqs.reduce(
          (latest, p) => (p.updatedAt > latest ? p.updatedAt : latest),
          ''
        );
        const needsAutoAnalysis =
          !state.analysisResult ||
          state.analysisResult.syllabusUpdatedAt !== state.syllabus.updatedAt ||
          latestPyqUpdate > state.analysisResult.analyzedAt;

        if (needsAutoAnalysis) {
          const fresh = analyzeSyllabusAndPYQs(
            state.syllabus,
            state.pyqs,
            state.manualCorrections
          );
          await saveAnalysisResult(fresh);
          setAnalysisResult(fresh);
        } else {
          setAnalysisResult(state.analysisResult);
        }
      } else {
        setAnalysisResult(null);
      }
    } catch {
      setError('Unable to load saved study data from local storage.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const completeOnboarding = useCallback(async () => {
    await setOnboardingCompleted(true);
    setOnboardingState(true);
  }, []);

  const resetOnboarding = useCallback(async () => {
    await setOnboardingCompleted(false);
    setOnboardingState(false);
  }, []);

  const saveStudyInputs = useCallback(
    async (syllabusText: string, validDrafts: PYQDraft[]) => {
      const syllabusChanged = syllabus?.rawText !== syllabusText.trim();
      const saved = await saveSyllabusAndPYQs(
        syllabusText,
        validDrafts,
        syllabus,
        pyqs
      );
      setSyllabus(saved.syllabus);
      setPyqs(saved.pyqs);

      // Drop manual question corrections belonging to replaced papers/syllabus
      const activeQuestionCorrections = syllabusChanged ? {} : manualCorrections;
      if (syllabusChanged && Object.keys(manualCorrections).length > 0) {
        await saveManualCorrections({});
        setManualCorrections({});
      }

      setIsAnalyzing(true);
      try {
        const freshAnalysis = await computeAndPersistAnalysis(
          saved.syllabus,
          saved.pyqs,
          activeQuestionCorrections
        );

        // If the user switched subjects (no overlapping topic IDs with old plan), clear the obsolete plan
        if (revisionPlan) {
          const newTopicIds = new Set(
            freshAnalysis.hierarchy.topics.map((t) => t.id)
          );
          const hasOverlap = revisionPlan.tasks.some((task) =>
            task.topicIds.some((id) => newTopicIds.has(id))
          );
          if (!hasOverlap) {
            await saveRevisionPlan(null);
            setRevisionPlan(null);
          }
        }
      } finally {
        setIsAnalyzing(false);
      }
    },
    [syllabus, pyqs, manualCorrections, revisionPlan, computeAndPersistAnalysis]
  );

  const runTopicAnalysis = useCallback(async (): Promise<AnalysisResult | null> => {
    if (!syllabus || pyqs.length === 0) {
      return null;
    }
    setIsAnalyzing(true);
    try {
      return await computeAndPersistAnalysis(syllabus, pyqs, manualCorrections);
    } finally {
      setIsAnalyzing(false);
    }
  }, [syllabus, pyqs, manualCorrections, computeAndPersistAnalysis]);

  const saveQuestionCorrection = useCallback(
    async (
      questionId: string,
      assignedTopicIds: string[],
      status: ManualQuestionCorrection['status']
    ) => {
      const updatedCorrections: Record<string, ManualQuestionCorrection> = {
        ...manualCorrections,
        [questionId]: {
          questionId,
          assignedTopicIds,
          status,
          updatedAt: new Date().toISOString(),
        },
      };
      await saveManualCorrections(updatedCorrections);
      setManualCorrections(updatedCorrections);

      if (syllabus && pyqs.length > 0) {
        await computeAndPersistAnalysis(syllabus, pyqs, updatedCorrections);
      }
    },
    [manualCorrections, syllabus, pyqs, computeAndPersistAnalysis]
  );

  const resetAllManualCorrections = useCallback(async () => {
    await saveManualCorrections({});
    setManualCorrections({});
    if (syllabus && pyqs.length > 0) {
      await computeAndPersistAnalysis(syllabus, pyqs, {});
    }
  }, [syllabus, pyqs, computeAndPersistAnalysis]);

  const createRevisionPlan = useCallback(
    async (config: PlanSetupConfig): Promise<RevisionPlan> => {
      if (!analysisResult) {
        throw new Error('Topic analysis must be completed before creating a plan.');
      }
      const plan = generateRevisionPlan(analysisResult, pyqs, config);
      await saveRevisionPlan(plan);
      setRevisionPlan(plan);
      return plan;
    },
    [analysisResult, pyqs]
  );

  const regeneratePlan = useCallback(
    async (updatedConfig?: PlanSetupConfig): Promise<RevisionPlan> => {
      if (!revisionPlan || !analysisResult) {
        throw new Error('Existing plan and analysis are required to regenerate.');
      }
      const nextPlan = regenerateRemainingRevisionPlan(
        revisionPlan,
        analysisResult,
        pyqs,
        updatedConfig
      );
      await saveRevisionPlan(nextPlan);
      setRevisionPlan(nextPlan);
      return nextPlan;
    },
    [revisionPlan, analysisResult, pyqs]
  );

  const toggleTaskCompletion = useCallback(
    async (taskId: string) => {
      if (!revisionPlan) {
        return;
      }
      const now = new Date().toISOString();
      const updatedPlan: RevisionPlan = {
        ...revisionPlan,
        tasks: revisionPlan.tasks.map((task) => {
          if (task.id !== taskId) {
            return task;
          }
          const nextCompleted = !task.completed;
          return {
            ...task,
            completed: nextCompleted,
            completedAt: nextCompleted ? now : undefined,
          };
        }),
        updatedAt: now,
      };
      await saveRevisionPlan(updatedPlan);
      setRevisionPlan(updatedPlan);
    },
    [revisionPlan]
  );

  const updateTaskDuration = useCallback(
    async (taskId: string, durationMinutes: number) => {
      if (!revisionPlan) {
        return;
      }
      const safeDuration = Math.max(15, Math.min(240, durationMinutes));
      const updatedPlan: RevisionPlan = {
        ...revisionPlan,
        tasks: revisionPlan.tasks.map((task) =>
          task.id === taskId ? { ...task, durationMinutes: safeDuration } : task
        ),
        updatedAt: new Date().toISOString(),
      };
      await saveRevisionPlan(updatedPlan);
      setRevisionPlan(updatedPlan);
    },
    [revisionPlan]
  );

  const deleteRevisionPlan = useCallback(async () => {
    await saveRevisionPlan(null);
    setRevisionPlan(null);
  }, []);

  const clearStudyData = useCallback(async () => {
    await clearAllPlannerData();
    setSyllabus(null);
    setPyqs([]);
    setManualCorrections({});
    setAnalysisResult(null);
    setRevisionPlan(null);
  }, []);

  const isPlanStale = useMemo(() => {
    if (!revisionPlan || !analysisResult) {
      return false;
    }
    return analysisResult.analyzedAt > revisionPlan.sourceAnalysisAt;
  }, [revisionPlan, analysisResult]);

  return (
    <PlannerContext.Provider
      value={{
        onboardingCompleted,
        syllabus,
        pyqs,
        isLoading,
        isAnalyzing,
        error,
        manualCorrections,
        analysisResult,
        revisionPlan,
        isPlanStale,
        refreshData,
        completeOnboarding,
        resetOnboarding,
        saveStudyInputs,
        clearStudyData,
        runTopicAnalysis,
        saveQuestionCorrection,
        resetAllManualCorrections,
        createRevisionPlan,
        regeneratePlan,
        toggleTaskCompletion,
        updateTaskDuration,
        deleteRevisionPlan,
      }}>
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlannerContext(): PlannerContextValue {
  const context = useContext(PlannerContext);
  if (!context) {
    throw new Error('usePlannerContext must be used inside a PlannerProvider');
  }
  return context;
}
