import type {
  PYQDraft,
  PYQPaper,
  PaperValidationError,
  ValidationResult,
} from '@/types/planner';

export function createEmptyPYQDraft(indexSeed?: number): PYQDraft {
  const suffix = indexSeed !== undefined ? `_${indexSeed}` : '';
  return {
    id: `draft_${Date.now()}${suffix}_${Math.random().toString(36).slice(2, 7)}`,
    title: '',
    subjectOrSemester: '',
    rawText: '',
  };
}

export function papersToDrafts(papers: PYQPaper[]): PYQDraft[] {
  return papers.map((paper) => ({
    id: paper.id,
    title: paper.title,
    subjectOrSemester: paper.subjectOrSemester ?? '',
    rawText: paper.rawText,
  }));
}

export function isDraftCompletelyBlank(draft: PYQDraft): boolean {
  return (
    draft.title.trim().length === 0 &&
    draft.subjectOrSemester.trim().length === 0 &&
    draft.rawText.trim().length === 0
  );
}

export function validateSyllabusAndPYQs(
  syllabusText: string,
  drafts: PYQDraft[]
): ValidationResult {
  const paperErrors: Record<string, PaperValidationError> = {};
  const validDrafts: PYQDraft[] = [];

  const syllabusError =
    syllabusText.trim().length === 0
      ? 'Please paste or enter your complete syllabus before saving.'
      : undefined;

  const nonBlankDrafts = drafts.filter((draft) => !isDraftCompletelyBlank(draft));

  for (const draft of nonBlankDrafts) {
    const titleEmpty = draft.title.trim().length === 0;
    const textEmpty = draft.rawText.trim().length === 0;

    if (titleEmpty || textEmpty) {
      paperErrors[draft.id] = {
        ...(titleEmpty ? { title: 'Enter the year or paper title.' } : {}),
        ...(textEmpty ? { rawText: 'Paste the question paper text.' } : {}),
      };
    } else {
      validDrafts.push({
        id: draft.id,
        title: draft.title.trim(),
        subjectOrSemester: draft.subjectOrSemester.trim(),
        rawText: draft.rawText.trim(),
      });
    }
  }

  let pyqsGeneralError: string | undefined;
  if (validDrafts.length < 2) {
    pyqsGeneralError =
      'Please add at least 2 complete PYQ papers (each with a year/title and question text).';
  }

  const hasPaperErrors = Object.keys(paperErrors).length > 0;
  const isValid = !syllabusError && !pyqsGeneralError && !hasPaperErrors;

  return {
    isValid,
    syllabusError,
    pyqsGeneralError,
    paperErrors,
    validDrafts,
  };
}

export function getTextSummaryStats(rawText: string): {
  lineCount: number;
  characterCount: number;
  previewLines: string[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return {
    lineCount: lines.length,
    characterCount: rawText.trim().length,
    previewLines: lines.slice(0, 4),
  };
}

export function formatShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Recently';
  }
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
