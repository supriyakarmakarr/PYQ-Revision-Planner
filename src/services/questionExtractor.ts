import type {
  DuplicateQuestionGroup,
  PYQPaper,
  PYQQuestion,
} from '../types/planner';

const MAIN_QUESTION_START = /^(?:Q\.?\s*\d+|Question\s+\d+|\d{1,2}[.)])\s*/i;
const SUBQUESTION_START = /^(?:\([a-z0-9ivx]{1,4}\)|[a-z]\))\s+/i;
const OR_SEPARATOR = /^OR$/i;

export function extractYearLabel(paperTitle: string): string {
  const yearMatch = paperTitle.match(/\b(19|20)\d{2}\b/);
  return yearMatch ? yearMatch[0] : paperTitle.trim();
}

export function normalizeQuestionForComparison(text: string): string {
  return text
    .toLowerCase()
    .replace(/^(?:q\.?\s*\d+|question\s+\d+|\d{1,2}[.)])\s*/i, '')
    .replace(/^(?:\([a-z0-9ivx]{1,4}\)|[a-z]\))\s+/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stableHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function splitBlockIntoSubquestions(
  blockLines: string[],
  defaultNumber: string
): { questionNumber: string; text: string }[] {
  if (blockLines.length === 0) {
    return [];
  }

  // Extract main question label if present on the first line
  const firstLine = blockLines[0];
  const mainMatch = firstLine.match(
    /^(Q\.?\s*\d+|Question\s+\d+|\d{1,2}[.)])\s*(.*)$/i
  );

  let mainNumber = defaultNumber;
  const workingLines = [...blockLines];
  if (mainMatch) {
    mainNumber = mainMatch[1].replace(/\s+/g, '').replace(/[.)]+$/, '');
    if (/^\d+$/.test(mainNumber)) {
      mainNumber = `Q${mainNumber}`;
    } else {
      mainNumber = mainNumber.toUpperCase().replace(/^Q\./, 'Q');
    }
    workingLines[0] = mainMatch[2].trim();
  }

  // Check if there are subquestions like (a), (b) inside workingLines
  const subItems: { subLabel: string; lines: string[] }[] = [];
  const stemLines: string[] = [];

  for (const line of workingLines) {
    if (!line || OR_SEPARATOR.test(line)) {
      continue;
    }
    const subMatch = line.match(
      /^(\([a-z0-9ivx]{1,4}\)|[a-z]\))\s+(.+)$/i
    );
    if (subMatch) {
      subItems.push({
        subLabel: subMatch[1],
        lines: [subMatch[2].trim()],
      });
    } else if (subItems.length > 0) {
      subItems[subItems.length - 1].lines.push(line);
    } else {
      stemLines.push(line);
    }
  }

  if (subItems.length > 0) {
    const stemText = stemLines.join(' ').trim();
    return subItems
      .map((item) => {
        const body = item.lines.join(' ').trim();
        const combined =
          stemText && stemText.length <= 120 && !/[?:]$/.test(stemText)
            ? `${stemText} ${body}`
            : body;
        return {
          questionNumber: `${mainNumber} ${item.subLabel}`,
          text: combined.trim(),
        };
      })
      .filter((entry) => entry.text.length > 0);
  }

  const singleText = workingLines.filter(Boolean).join(' ').trim();
  return singleText
    ? [{ questionNumber: mainNumber, text: singleText }]
    : [];
}

export function extractQuestionsFromPaper(paper: PYQPaper): PYQQuestion[] {
  const rawLines = paper.rawText.split(/\r?\n/);
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  for (const rawLine of rawLines) {
    const line = rawLine.trim();

    if (!line) {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
      continue;
    }

    if (OR_SEPARATOR.test(line)) {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
      continue;
    }

    if (MAIN_QUESTION_START.test(line) && currentBlock.length > 0) {
      blocks.push(currentBlock);
      currentBlock = [line];
      continue;
    }

    // If a standalone subquestion starts after non-numbered lines inside a block
    if (
      SUBQUESTION_START.test(line) &&
      currentBlock.length === 0
    ) {
      currentBlock.push(line);
      continue;
    }

    currentBlock.push(line);
  }

  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  const extracted: PYQQuestion[] = [];
  const yearLabel = extractYearLabel(paper.title);

  blocks.forEach((block, blockIndex) => {
    const items = splitBlockIntoSubquestions(block, `Q${blockIndex + 1}`);
    items.forEach((item, subIndex) => {
      const normalizedText = normalizeQuestionForComparison(item.text);
      if (!normalizedText) {
        return;
      }
      const id = `q_${paper.id}_${stableHash(
        `${item.questionNumber}_${normalizedText}_${blockIndex}_${subIndex}`
      )}`;

      extracted.push({
        id,
        paperId: paper.id,
        paperTitle: paper.title,
        yearLabel,
        questionNumber: item.questionNumber,
        rawText: item.text,
        normalizedText,
      });
    });
  });

  return extracted;
}

export function extractAllQuestions(papers: PYQPaper[]): {
  questions: PYQQuestion[];
  duplicateGroups: DuplicateQuestionGroup[];
} {
  const rawQuestions = papers.flatMap(extractQuestionsFromPaper);
  const byNormalizedText = new Map<string, PYQQuestion[]>();

  for (const question of rawQuestions) {
    const list = byNormalizedText.get(question.normalizedText) ?? [];
    list.push(question);
    byNormalizedText.set(question.normalizedText, list);
  }

  const duplicateGroups: DuplicateQuestionGroup[] = [];
  const samePaperDuplicateIds = new Map<string, string>();

  for (const [, group] of byNormalizedText.entries()) {
    if (group.length <= 1) {
      continue;
    }

    const canonical = group[0];
    const dupIds = group.slice(1).map((q) => q.id);
    duplicateGroups.push({
      canonicalQuestionId: canonical.id,
      duplicateQuestionIds: dupIds,
      questionText: canonical.rawText,
    });

    // Automatically mark duplicates within the SAME paper to prevent double-counting.
    // Identical questions across DIFFERENT years are flagged in duplicateGroups for review.
    const seenPaperIds = new Map<string, string>();
    for (const q of group) {
      const firstInSamePaper = seenPaperIds.get(q.paperId);
      if (firstInSamePaper) {
        samePaperDuplicateIds.set(q.id, firstInSamePaper);
      } else {
        seenPaperIds.set(q.paperId, q.id);
      }
    }
  }

  const questions = rawQuestions.map((q) => {
    const dupOf = samePaperDuplicateIds.get(q.id);
    return dupOf ? { ...q, isDuplicateOf: dupOf } : q;
  });

  return { questions, duplicateGroups };
}
