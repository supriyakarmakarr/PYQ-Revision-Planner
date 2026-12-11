import type {
  MappingConfidence,
  SyllabusHierarchy,
  Topic,
} from '../types/planner';

/**
 * Generic exam instruction words that must NEVER independently determine a topic.
 */
export const INSTRUCTION_WORDS = new Set([
  'explain',
  'state',
  'define',
  'describe',
  'discuss',
  'write',
  'what',
  'why',
  'how',
  'which',
  'when',
  'where',
  'derive',
  'calculate',
  'compute',
  'evaluate',
  'compare',
  'contrast',
  'differentiate',
  'distinguish',
  'illustrate',
  'prove',
  'sketch',
  'draw',
  'classify',
  'apply',
  'determine',
  'measure',
  'name',
  'list',
  'enumerate',
  'elaborate',
  'justify',
  'verify',
  'show',
  'find',
  'obtain',
  'solve',
  'mention',
  'give',
  'brief',
  'briefly',
  'detail',
  'details',
  'short',
  'note',
  'notes',
  'neat',
  'suitable',
  'example',
  'examples',
  'diagram',
  'diagrams',
  'schematic',
  'plane',
  'planes',
  'advantage',
  'advantages',
  'disadvantage',
  'disadvantages',
  'limitation',
  'limitations',
  'significance',
  'effect',
  'effects',
  'assumption',
  'assumptions',
  'basis',
  'used',
  'using',
  'make',
  'made',
  'address',
  'addresses',
  'general',
  'basic',
  'various',
  'different',
  'following',
  'expression',
  'meaning',
  'concept',
  'undergoing',
  'mark',
  'marks',
  'optional',
]);

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'of',
  'in',
  'on',
  'at',
  'to',
  'for',
  'with',
  'by',
  'from',
  'and',
  'or',
  'as',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'its',
  'it',
  'their',
  'them',
  'this',
  'that',
  'these',
  'those',
  'into',
  'between',
  'among',
  'about',
  'if',
  'then',
  'when',
  'how',
  'per',
  'via',
]);

const LEMMA_MAP: Record<string, string> = {
  properties: 'property',
  processes: 'process',
  cycles: 'cycle',
  systems: 'system',
  operations: 'operation',
  losses: 'loss',
  equations: 'equation',
  statements: 'statement',
  theorems: 'theorem',
  surfaces: 'surface',
  tables: 'table',
  diagrams: 'diagram',
  calorimeters: 'calorimeter',
  turbines: 'turbine',
  plants: 'plant',
  trees: 'tree',
  structures: 'structure',
  transformers: 'transformer',
  queues: 'queue',
  stacks: 'stack',
  engines: 'engine',
  temperatures: 'temperature',
  irreversibilities: 'irreversibility',
  complexities: 'complexity',
  principles: 'principle',
  constructions: 'construction',
  superheating: 'superheat',
  superheated: 'superheat',
  regenerative: 'regenerative',
  reversible: 'reversible',
  irreversible: 'irreversible',
  working: 'work',
  operating: 'operate',
  operation: 'work',
};

const SYNONYM_REWRITES: [RegExp, string][] = [
  [/\bsf\s*e\s*e\b/gi, 'steady flow energy equation'],
  [/\bsfee\b/gi, 'steady flow energy equation'],
  [/\b1st\s+law\b/gi, 'first law'],
  [/\b2nd\s+law\b/gi, 'second law'],
  [/\b0th\s+law\b/gi, 'zeroth law'],
  [/\bkelvin\s*[-–]\s*planck\b/gi, 'kelvin planck'],
  [/\bp\s*[-–]\s*v\s*[-–]\s*t\b/gi, 'pvt'],
  [/\bworking\s+principle\b/gi, 'working principle operation'],
  [/\bbasic\s+operation\b/gi, 'working principle operation'],
  [/\bworking\s+of\b/gi, 'working principle of'],
  [/\bbst\b/gi, 'binary search tree'],
  [/\bdbms\b/gi, 'database management system'],
];

const CONTRADICTING_QUALIFIERS = [
  ['first', 'second', 'third', 'zeroth'],
  ['otto', 'diesel', 'brayton', 'rankine', 'carnot'],
  ['stack', 'queue', 'tree', 'graph'],
  ['intensive', 'extensive'],
  ['open', 'closed', 'isolated'],
];

const LEADING_INSTRUCTION_PATTERNS: RegExp[] = [
  /^(?:state|explain|define|describe|discuss|write|derive|calculate|compute|compare|differentiate|distinguish|illustrate|prove|sketch|draw|classify|determine|enumerate|elaborate)\s+(?:and\s+(?:state|explain|define|describe|discuss|prove|apply)\s+)?(?:the\s+|a\s+|an\s+|briefly\s+|in\s+detail\s+)?/i,
  /^(?:what\s+(?:is|are)\s+(?:meant\s+by\s+)?(?:a\s+|an\s+|the\s+)?)/i,
  /^(?:write\s+(?:a\s+)?short\s+notes?\s+on\s+(?:the\s+)?)/i,
  /^(?:differentiate|distinguish)\s+between\s+/i,
  /^(?:compare\s+)/i,
];

export interface TopicIndexEntry {
  topic: Topic;
  phrases: string[];
  meaningfulTokens: Set<string>;
  subtopicTokenSets: { subtopicName: string; tokens: Set<string> }[];
}

export interface SemanticIndex {
  entries: TopicIndexEntry[];
  tokenIdf: Map<string, number>;
}

export interface SemanticMatchCandidate {
  topicId: string;
  topicName: string;
  score: number;
  matchedTerms: string[];
  matchedSubtopic?: string;
}

export interface SemanticMatchOutput {
  topicIds: string[];
  confidence: MappingConfidence;
  score: number;
  needsReview: boolean;
  isOutOfSyllabus: boolean;
  reason: string;
  candidates: SemanticMatchCandidate[];
}

export function stemToken(token: string): string {
  const lower = token.toLowerCase();
  if (LEMMA_MAP[lower]) {
    return LEMMA_MAP[lower];
  }
  if (lower.length > 4 && lower.endsWith('ies')) {
    return `${lower.slice(0, -3)}y`;
  }
  if (lower.length > 4 && lower.endsWith('es') && !lower.endsWith('ses')) {
    return lower.slice(0, -2);
  }
  if (lower.length > 3 && lower.endsWith('s') && !lower.endsWith('ss')) {
    return lower.slice(0, -1);
  }
  return lower;
}

export function normalizeAcademicText(text: string): string {
  let result = text
    .toLowerCase()
    .replace(/[\[(]\s*\d+\s*(?:marks?|m)\s*[\])]/gi, ' ');
  for (const [pattern, replacement] of SYNONYM_REWRITES) {
    result = result.replace(pattern, replacement);
  }
  return result
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripLeadingInstructions(text: string): string {
  let cleaned = text.trim();
  for (let pass = 0; pass < 2; pass += 1) {
    for (const pattern of LEADING_INSTRUCTION_PATTERNS) {
      cleaned = cleaned.replace(pattern, '');
    }
  }
  return cleaned.trim();
}

export function extractConceptTokens(
  text: string,
  options: { preserveAllTopicWords?: boolean } = {}
): string[] {
  const stripped = options.preserveAllTopicWords
    ? text
    : stripLeadingInstructions(text);
  const normalized = normalizeAcademicText(stripped);
  const rawTokens = normalized.split(/\s+/).filter(Boolean);

  const tokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i += 1) {
    const raw = rawTokens[i];
    if (STOP_WORDS.has(raw) || /^\d+$/.test(raw)) {
      continue;
    }

    // Preserve compound "steady state" even though "state" can be an instruction word
    const prev = rawTokens[i - 1];
    const next = rawTokens[i + 1];
    const inCompoundState =
      raw === 'state' &&
      (prev === 'steady' || prev === 'thermodynamic' || next === 'of' || next === 'variable');

    if (!options.preserveAllTopicWords && INSTRUCTION_WORDS.has(raw) && !inCompoundState) {
      continue;
    }

    tokens.push(stemToken(raw));
  }

  return tokens;
}

export function buildSemanticIndex(hierarchy: SyllabusHierarchy): SemanticIndex {
  const entries: TopicIndexEntry[] = [];
  const docFreq = new Map<string, number>();

  for (const topic of hierarchy.topics) {
    const phraseSet = new Set<string>();
    const tokenSet = new Set<string>();
    const subtopicTokenSets: { subtopicName: string; tokens: Set<string> }[] = [];

    for (const alias of topic.aliases) {
      const normalizedAlias = normalizeAcademicText(alias);
      if (normalizedAlias) {
        phraseSet.add(normalizedAlias);
      }
      for (const tok of extractConceptTokens(alias, {
        preserveAllTopicWords: true,
      })) {
        if (!INSTRUCTION_WORDS.has(tok) || tok === 'state' || tok === 'work') {
          tokenSet.add(tok);
        }
      }
    }

    for (const sub of topic.subtopics) {
      const subTokens = new Set(
        extractConceptTokens(sub.name, { preserveAllTopicWords: true })
      );
      if (subTokens.size > 0) {
        subtopicTokenSets.push({ subtopicName: sub.name, tokens: subTokens });
      }
    }

    for (const tok of tokenSet) {
      docFreq.set(tok, (docFreq.get(tok) ?? 0) + 1);
    }

    entries.push({
      topic,
      phrases: Array.from(phraseSet),
      meaningfulTokens: tokenSet,
      subtopicTokenSets,
    });
  }

  const totalTopics = Math.max(1, entries.length);
  const tokenIdf = new Map<string, number>();
  for (const [tok, df] of docFreq.entries()) {
    tokenIdf.set(tok, Math.log(1 + totalTopics / df));
  }

  return { entries, tokenIdf };
}

function hasContradictingQualifier(
  questionTokens: Set<string>,
  topicTokens: Set<string>
): boolean {
  for (const group of CONTRADICTING_QUALIFIERS) {
    const qMatches = group.filter((g) => questionTokens.has(stemToken(g)));
    const tMatches = group.filter((g) => topicTokens.has(stemToken(g)));
    if (qMatches.length > 0 && tMatches.length > 0) {
      const sharesAny = qMatches.some((q) => tMatches.includes(q));
      if (!sharesAny) {
        return true;
      }
    }
  }
  return false;
}

function splitIntoSemanticClauses(questionText: string): string[] {
  const stripped = stripLeadingInstructions(questionText);
  const clauses = stripped
    .split(/\s*(?:;|,\s+and\s+|\s+and\s+(?=(?:state|explain|define|describe|discuss|derive|calculate|compare|working|construction|apply|prove|determine|classify)\b)|\s+and\s+the\s+|\s+and\s+)\s*/i)
    .map((c) => c.trim())
    .filter((c) => c.length >= 3);

  return clauses.length > 1 ? clauses : [stripped];
}

function scoreEntryAgainstTokens(
  entry: TopicIndexEntry,
  normalizedText: string,
  tokens: string[],
  tokenIdf: Map<string, number>
): SemanticMatchCandidate {
  const tokenSet = new Set(tokens);
  if (tokenSet.size === 0 || entry.meaningfulTokens.size === 0) {
    return {
      topicId: entry.topic.id,
      topicName: entry.topic.name,
      score: 0,
      matchedTerms: [],
    };
  }

  if (hasContradictingQualifier(tokenSet, entry.meaningfulTokens)) {
    return {
      topicId: entry.topic.id,
      topicName: entry.topic.name,
      score: 0,
      matchedTerms: [],
    };
  }

  let matchedWeight = 0;
  let totalTopicWeight = 0;
  const matchedTerms: string[] = [];

  for (const tok of entry.meaningfulTokens) {
    const w = tokenIdf.get(tok) ?? 1;
    totalTopicWeight += w;
    if (tokenSet.has(tok)) {
      matchedWeight += w;
      matchedTerms.push(tok);
    }
  }

  // Coverage of topic's specific vocabulary
  const topicRecall = totalTopicWeight > 0 ? matchedWeight / totalTopicWeight : 0;

  // Coverage of question's meaningful tokens
  let matchedQuestionWeight = 0;
  let totalQuestionWeight = 0;
  for (const tok of tokenSet) {
    const w = tokenIdf.get(tok) ?? 1.2;
    totalQuestionWeight += w;
    if (entry.meaningfulTokens.has(tok)) {
      matchedQuestionWeight += w;
    }
  }
  const questionPrecision =
    totalQuestionWeight > 0 ? matchedQuestionWeight / totalQuestionWeight : 0;

  // Phrase match bonus (complete multi-word academic concept match)
  let phraseBonus = 0;
  const stemmedNormalized = tokens.join(' ');
  for (const phrase of entry.phrases) {
    const phraseTokens = extractConceptTokens(phrase, {
      preserveAllTopicWords: true,
    });
    if (phraseTokens.length >= 2) {
      const stemmedPhrase = phraseTokens.join(' ');
      if (
        normalizedText.includes(phrase) ||
        stemmedNormalized.includes(stemmedPhrase)
      ) {
        phraseBonus = Math.max(
          phraseBonus,
          0.28 + Math.min(0.32, phraseTokens.length * 0.08)
        );
      }
    } else if (phraseTokens.length === 1 && tokenSet.has(phraseTokens[0])) {
      // Single-word topic gets strong bonus only when the question isn't asking about a more specific sub-concept
      if (entry.meaningfulTokens.size === 1) {
        phraseBonus = Math.max(
          phraseBonus,
          tokenSet.size === 1 ? 0.4 : 0.08
        );
      }
    }
  }

  // Subtopic specificity boost
  let matchedSubtopic: string | undefined;
  let subtopicBonus = 0;
  for (const sub of entry.subtopicTokenSets) {
    let hitCount = 0;
    for (const st of sub.tokens) {
      if (tokenSet.has(st)) {
        hitCount += 1;
      }
    }
    if (hitCount > 0 && hitCount === sub.tokens.size) {
      matchedSubtopic = sub.subtopicName;
      subtopicBonus = Math.max(subtopicBonus, 0.18);
    }
  }

  // Require at least 1 high-specificity match OR 2+ shared tokens if all shared tokens are common
  const maxMatchedIdf = matchedTerms.reduce(
    (max, term) => Math.max(max, tokenIdf.get(term) ?? 0),
    0
  );

  // If the only matched word is an ultra-common domain word shared by >=40% of topics and no phrase match
  if (matchedTerms.length === 1 && maxMatchedIdf < 1.15 && phraseBonus === 0 && entry.meaningfulTokens.size > 1) {
    return {
      topicId: entry.topic.id,
      topicName: entry.topic.name,
      score: 0.12,
      matchedTerms,
    };
  }

  const baseScore = topicRecall * 0.55 + questionPrecision * 0.45;
  const finalScore = baseScore + phraseBonus + subtopicBonus;

  return {
    topicId: entry.topic.id,
    topicName: entry.topic.name,
    score: Number(finalScore.toFixed(3)),
    matchedTerms,
    matchedSubtopic,
  };
}

export function matchQuestionSemantically(
  questionText: string,
  index: SemanticIndex
): SemanticMatchOutput {
  if (index.entries.length === 0) {
    return {
      topicIds: [],
      confidence: 'low',
      score: 0,
      needsReview: true,
      isOutOfSyllabus: true,
      reason: 'No syllabus topics available to match against.',
      candidates: [],
    };
  }

  const stripped = stripLeadingInstructions(questionText);
  const normalizedFull = normalizeAcademicText(stripped);
  const fullTokens = extractConceptTokens(questionText);

  if (fullTokens.length === 0) {
    return {
      topicIds: [],
      confidence: 'low',
      score: 0,
      needsReview: true,
      isOutOfSyllabus: true,
      reason: 'Question contains only generic instruction words or lacks technical terms.',
      candidates: [],
    };
  }

  const fullCandidates = index.entries
    .map((entry) =>
      scoreEntryAgainstTokens(entry, normalizedFull, fullTokens, index.tokenIdf)
    )
    .filter((c) => c.score > 0.15)
    .sort((a, b) => b.score - a.score);

  const best = fullCandidates[0];

  if (!best || best.score < 0.34) {
    return {
      topicIds: [],
      confidence: 'low',
      score: best?.score ?? 0,
      needsReview: true,
      isOutOfSyllabus: true,
      reason:
        'Concept does not confidently match any topic in the provided syllabus; flagged for manual review.',
      candidates: fullCandidates.slice(0, 3),
    };
  }

  // Evaluate multi-topic mappings using semantic clauses so distinct concepts in one question map accurately
  const selectedIds = new Set<string>([best.topicId]);
  const clauses = splitIntoSemanticClauses(questionText);

  if (clauses.length > 1) {
    for (const clause of clauses) {
      const clauseTokens = extractConceptTokens(clause);
      if (clauseTokens.length === 0) {
        continue;
      }
      const normalizedClause = normalizeAcademicText(clause);
      const clauseBest = index.entries
        .map((entry) =>
          scoreEntryAgainstTokens(
            entry,
            normalizedClause,
            clauseTokens,
            index.tokenIdf
          )
        )
        .sort((a, b) => b.score - a.score)[0];

      if (
        clauseBest &&
        clauseBest.score >= 0.48 &&
        clauseBest.matchedTerms.length >= 1
      ) {
        // Avoid adding a subset/parent topic if best already covers all its matched terms
        const bestTerms = new Set(best.matchedTerms);
        const bringsNewTerm = clauseBest.matchedTerms.some(
          (t) => !bestTerms.has(t)
        );
        if (clauseBest.topicId === best.topicId || bringsNewTerm) {
          selectedIds.add(clauseBest.topicId);
        }
      }
    }
  } else if (fullCandidates.length > 1) {
    // Also check if a second candidate has independent high-confidence non-overlapping term support
    const second = fullCandidates[1];
    const bestTermSet = new Set(best.matchedTerms);
    const independentTerms = second.matchedTerms.filter(
      (t) => !bestTermSet.has(t)
    );
    if (second.score >= 0.56 && independentTerms.length >= 2) {
      selectedIds.add(second.topicId);
    }
  }

  const secondBest = fullCandidates[1];
  const margin = secondBest ? best.score - secondBest.score : best.score;

  let confidence: MappingConfidence = 'medium';
  if (best.score >= 0.62 && (margin >= 0.12 || selectedIds.has(secondBest?.topicId ?? ''))) {
    confidence = 'high';
  } else if (best.score < 0.46) {
    confidence = 'low';
  }

  const needsReview = confidence === 'low';
  const matchedSummary = best.matchedTerms.slice(0, 4).join(', ');
  const reason =
    selectedIds.size > 1
      ? `Mapped to ${selectedIds.size} concepts based on technical terms (${matchedSummary}).`
      : `Matched "${best.topicName}" via key academic terms (${matchedSummary}).`;

  return {
    topicIds: Array.from(selectedIds),
    confidence,
    score: best.score,
    needsReview,
    isOutOfSyllabus: false,
    reason,
    candidates: fullCandidates.slice(0, 4),
  };
}
