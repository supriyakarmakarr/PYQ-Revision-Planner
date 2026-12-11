import type { Module, Subtopic, SyllabusHierarchy, Topic } from '../types/planner';

const MODULE_HEADER_REGEX =
  /^(?:module|unit|chapter|part|section)\s*[a-z0-9ivx]+\s*[:.\-–—]?\s*(.+)?$/i;

const NUMBERED_HEADING_REGEX = /^(\d{1,2})\s*[.)]\s+(.+)$/;
const BULLET_PREFIX_REGEX = /^(?:[-*•●◦▪▫]|(?:\d{1,2}(?:\.\d{1,2})?|[a-z])[.)])\s+/i;
const PURE_METADATA_LINE_REGEX =
  /^(?:course|subject|paper|code|credits?|semester|prerequisites?|objectives?|outcomes?)\s*[:\-]\s*.+$/i;
const EMPTY_SYLLABUS_LABEL_REGEX = /^syllabus\s*[:\-]?\s*$/i;
const SYLLABUS_PREFIX_REGEX = /^syllabus\s*[:\-]\s*/i;

export function slugifyId(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

function extractSubtopicsAndAliases(
  topicId: string,
  topicName: string
): { subtopics: Subtopic[]; aliases: string[] } {
  const subtopics: Subtopic[] = [];
  const aliases = new Set<string>([topicName]);

  // Handle parenthetical details: e.g. "Properties of Systems (Intensive and Extensive)"
  const parenMatch = topicName.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const baseName = parenMatch[1].trim();
    const inside = parenMatch[2].trim();
    if (baseName) {
      aliases.add(baseName);
    }
    const parts = inside
      .split(/,|\/|\band\b/i)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2);
    for (const part of parts) {
      aliases.add(part);
      subtopics.push({
        id: `${topicId}_sub_${slugifyId(part)}`,
        topicId,
        name: part,
      });
    }
  }

  // Handle colon sub-items: e.g. "Stack Operations: Push, Pop, Peek"
  const colonIdx = topicName.indexOf(':');
  if (colonIdx > 2 && colonIdx < topicName.length - 2) {
    const prefix = topicName.slice(0, colonIdx).trim();
    const rest = topicName.slice(colonIdx + 1).trim();
    aliases.add(prefix);
    const items = rest
      .split(/,|;|\band\b/i)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    for (const item of items) {
      aliases.add(item);
      subtopics.push({
        id: `${topicId}_sub_${slugifyId(item)}`,
        topicId,
        name: item,
      });
    }
  }

  // Extract common phrase permutations for academic topics
  const ofMatch = topicName.match(
    /^([A-Za-z0-9\s-]+?)\s+of\s+([A-Za-z0-9\s-]+?)(?:\s*\(.*\))?$/i
  );
  if (ofMatch) {
    const head = ofMatch[1].trim();
    const tail = ofMatch[2].trim();
    aliases.add(`${head} of ${tail}`);
    const tailWords = tail.split(/\s+/);
    if (tailWords.length >= 1) {
      const rootAdj = tailWords[0].replace(/s$/i, '');
      aliases.add(`${rootAdj} ${head}`);
    }
  }

  // Extract acronym in parentheses if present (e.g., "Steady Flow Energy Equation (SFEE)")
  const acronymMatch = topicName.match(/\(([A-Z]{2,8})\)/);
  if (acronymMatch) {
    aliases.add(acronymMatch[1]);
  }

  return {
    subtopics,
    aliases: Array.from(aliases),
  };
}

function isLikelyModuleHeading(
  line: string,
  nextNonEmptyLine?: string
): boolean {
  if (MODULE_HEADER_REGEX.test(line)) {
    return true;
  }
  if (
    NUMBERED_HEADING_REGEX.test(line) &&
    nextNonEmptyLine &&
    /^(?:[-*•●◦▪▫]|\d+\.\d+|[a-z]\))/i.test(nextNonEmptyLine)
  ) {
    return true;
  }
  return false;
}

/**
 * Splits dense comma/semicolon-separated syllabus lines into individual topics
 * when commas clearly separate multiple distinct concepts rather than parenthetical text.
 */
function expandTopicLine(cleanedLine: string): string[] {
  if (cleanedLine.includes(':')) {
    const colonIdx = cleanedLine.indexOf(':');
    const prefix = cleanedLine.slice(0, colonIdx).trim();
    const rest = cleanedLine.slice(colonIdx + 1).trim();
    const commaParts = rest
      .split(/,|;/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    if (commaParts.length >= 3 && prefix.split(/\s+/).length <= 4) {
      return commaParts;
    }
    return [cleanedLine];
  }

  // Mask commas inside parentheses before splitting
  const masked = cleanedLine.replace(/\([^)]*\)/g, (m) =>
    m.replace(/,/g, '§')
  );
  const parts = masked
    .split(/,|;/)
    .map((s) => s.replace(/§/g, ',').trim())
    .filter((s) => s.length >= 2);

  if (parts.length >= 2 && parts.every((p) => p.split(/\s+/).length <= 8)) {
    return parts;
  }

  return [cleanedLine];
}

export function parseSyllabus(rawSyllabus: string): SyllabusHierarchy {
  const lines = rawSyllabus
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const modules: Module[] = [];
  const allTopics: Topic[] = [];
  const usedTopicIds = new Set<string>();

  let currentModule: Module | null = null;
  let topicOrderCounter = 0;

  const ensureModule = (name: string): Module => {
    const modId = `mod_${modules.length + 1}_${slugifyId(name) || 'section'}`;
    const mod: Module = {
      id: modId,
      name,
      orderIndex: modules.length,
      topics: [],
    };
    modules.push(mod);
    currentModule = mod;
    return mod;
  };

  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i];
    const nextLine = lines[i + 1];

    if (EMPTY_SYLLABUS_LABEL_REGEX.test(line)) {
      continue;
    }

    if (PURE_METADATA_LINE_REGEX.test(line) && !MODULE_HEADER_REGEX.test(line)) {
      continue;
    }

    if (SYLLABUS_PREFIX_REGEX.test(line)) {
      line = line.replace(SYLLABUS_PREFIX_REGEX, '').trim();
      if (!line) continue;
    }

    if (isLikelyModuleHeading(line, nextLine)) {
      ensureModule(line);
      continue;
    }

    const activeModule = currentModule ?? ensureModule('Core Syllabus');
    const cleanedLine = line.replace(BULLET_PREFIX_REGEX, '').trim();
    if (!cleanedLine || cleanedLine.length < 2) {
      continue;
    }

    const candidateTopics = expandTopicLine(cleanedLine);

    for (const cleanedTopic of candidateTopics) {
      const duplicateInModule = activeModule.topics.some(
        (t) => t.name.toLowerCase() === cleanedTopic.toLowerCase()
      );
      if (duplicateInModule) {
        continue;
      }

      let topicId = `topic_${activeModule.id}_${slugifyId(cleanedTopic) || topicOrderCounter}`;
      if (usedTopicIds.has(topicId)) {
        topicId = `${topicId}_${topicOrderCounter}`;
      }
      usedTopicIds.add(topicId);

      const { subtopics, aliases } = extractSubtopicsAndAliases(
        topicId,
        cleanedTopic
      );

      const topic: Topic = {
        id: topicId,
        moduleId: activeModule.id,
        moduleName: activeModule.name,
        name: cleanedTopic,
        subtopics,
        aliases,
        orderIndex: topicOrderCounter,
      };

      topicOrderCounter += 1;
      activeModule.topics.push(topic);
      allTopics.push(topic);
    }
  }

  return {
    modules,
    topics: allTopics,
  };
}
