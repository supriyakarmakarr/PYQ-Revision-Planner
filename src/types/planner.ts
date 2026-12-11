export interface SyllabusData {
  id: string;
  rawText: string;
  createdAt: string;
  updatedAt: string;
}

export interface PYQPaper {
  id: string;
  title: string;
  subjectOrSemester?: string;
  rawText: string;
  createdAt: string;
  updatedAt: string;
}

export interface PYQDraft {
  id: string;
  title: string;
  subjectOrSemester: string;
  rawText: string;
}

export interface PlannerDataState {
  onboardingCompleted: boolean;
  syllabus: SyllabusData | null;
  pyqs: PYQPaper[];
}

export interface PaperValidationError {
  title?: string;
  rawText?: string;
}

export interface ValidationResult {
  isValid: boolean;
  syllabusError?: string;
  pyqsGeneralError?: string;
  paperErrors: Record<string, PaperValidationError>;
  validDrafts: PYQDraft[];
}

// ==========================================
// Task 2: Syllabus, Questions & Topic Analysis
// ==========================================

export interface Subtopic {
  id: string;
  topicId: string;
  name: string;
}

export interface Topic {
  id: string;
  moduleId: string;
  moduleName: string;
  name: string;
  subtopics: Subtopic[];
  aliases: string[];
  orderIndex: number;
}

export interface Module {
  id: string;
  name: string;
  orderIndex: number;
  topics: Topic[];
}

export interface SyllabusHierarchy {
  modules: Module[];
  topics: Topic[];
}

export interface PYQQuestion {
  id: string;
  paperId: string;
  paperTitle: string;
  yearLabel: string;
  questionNumber: string;
  rawText: string;
  normalizedText: string;
  isDuplicateOf?: string;
}

export interface DuplicateQuestionGroup {
  canonicalQuestionId: string;
  duplicateQuestionIds: string[];
  questionText: string;
}

export type MappingConfidence = 'high' | 'medium' | 'low';

export interface TopicMapping {
  questionId: string;
  topicIds: string[];
  confidence: MappingConfidence;
  score: number;
  needsReview: boolean;
  isOutOfSyllabus: boolean;
  reason: string;
  isManualOverride: boolean;
  status: 'auto' | 'confirmed' | 'corrected' | 'unclassified';
}

export interface ManualQuestionCorrection {
  questionId: string;
  assignedTopicIds: string[];
  status: 'confirmed' | 'corrected' | 'unclassified';
  updatedAt: string;
}

export type TopicPriority = 'High' | 'Medium' | 'Low';

export interface TopicFrequency {
  topicId: string;
  topicName: string;
  moduleId: string;
  moduleName: string;
  frequency: number;
  yearsAppeared: string[];
  paperTitles: string[];
  priority: TopicPriority;
  evidence: {
    question: PYQQuestion;
    confidence: MappingConfidence;
    isManualOverride: boolean;
    reason: string;
  }[];
}

export interface AnalysisValidationReport {
  isValid: boolean;
  warnings: string[];
  checkedInstructionWordLeak: boolean;
  checkedFrequencyEvidenceMatch: boolean;
  checkedDuplicateQuestions: boolean;
  uncoveredTopicCount: number;
}

export interface AnalysisResult {
  analyzedAt: string;
  syllabusUpdatedAt: string;
  totalSyllabusTopics: number;
  totalAnalyzedQuestions: number;
  repeatedTopicCount: number;
  reviewRequiredCount: number;
  outOfSyllabusCount: number;
  duplicateGroups: DuplicateQuestionGroup[];
  hierarchy: SyllabusHierarchy;
  questions: PYQQuestion[];
  mappings: TopicMapping[];
  topicFrequencies: TopicFrequency[];
  validation: AnalysisValidationReport;
}

// ==========================================
// Task 3: Personalized Revision Plan
// ==========================================

export type TopicConfidenceLevel = 'Low' | 'Medium' | 'High';

export type DailyStudyHoursOption = 1 | 2 | 3 | 4;

export type RevisionTaskType =
  | 'Learn'
  | 'Revise'
  | 'Solve PYQs'
  | 'Practice Weak Areas'
  | 'Mock Test'
  | 'Final Revision';

export interface RevisionTask {
  id: string;
  date: string; // YYYY-MM-DD
  dayNumber: number;
  topicIds: string[];
  topicNames: string[];
  moduleNames: string[];
  taskType: RevisionTaskType;
  title: string;
  description: string;
  durationMinutes: number;
  completed: boolean;
  completedAt?: string;
  relatedQuestions: {
    questionId: string;
    paperTitle: string;
    yearLabel: string;
    questionNumber: string;
    rawText: string;
  }[];
}

export interface PlanSetupConfig {
  examDate: string; // YYYY-MM-DD
  dailyHours: DailyStudyHoursOption;
  topicConfidence: Record<string, TopicConfidenceLevel>;
  unavailableDates: string[]; // YYYY-MM-DD[]
}

export interface RevisionPlan {
  id: string;
  config: PlanSetupConfig;
  tasks: RevisionTask[];
  totalDaysAvailable: number;
  effectiveStudyDays: number;
  isCompactPlan: boolean;
  insufficiencyWarning?: string;
  sourceAnalysisAt: string;
  createdAt: string;
  updatedAt: string;
}
