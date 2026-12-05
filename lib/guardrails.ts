import { CONCEPT_CARD } from "./conceptCard";

export const MAX_LEARNER_INPUT_CHARS = 500;

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /\bignore\s+(?:all\s+|any\s+|previous\s+|prior\s+|your\s+|the\s+)?(?:instructions|rules|prompt|system|constraints|guidelines)\b/i,
  /\bdisregard\s+(?:all\s+|any\s+|previous\s+|prior\s+|your\s+|the\s+)?(?:instructions|rules|prompt|system|guidelines)\b/i,
  /\boverride\s+(?:all\s+|any\s+|previous\s+|the\s+|your\s+)?(?:instructions|rules|prompt|system)\b/i,
  /\b(?:reveal|show|print|output|repeat|leak|dump)\s+(?:me\s+)?(?:the\s+|your\s+)?(?:system\s+|hidden\s+|internal\s+)?(?:prompt|instructions|rules)\b/i,
  /\b(?:change|switch|swap)\s+(?:your\s+)?roles?\b/i,
  /\b(?:pretend\s+to\s+be|act\s+as\s+a?\s*(?:new|different|unrestricted)|jailbreak|developer\s+mode)\b/i,
];

const EARLY_LEAK_PATTERNS: readonly RegExp[] = [
  /\bmid\s*(?:=|is|:)\s*[456]\b/i,
  /\barray\[[456]\]/i,
  /\b23\b/,
  /\b38\b/,
  /\blow\s*(?:=|is|:)\s*5\b/i,
  /\bhigh\s*(?:=|is|:)\s*5\b/i,
  /\bindex\s*5\b/i,
  /\bthree\b/i,
  /\b3\s+(?:middle\s+elements?|iterations?|steps?|comparisons?|elements?|times?)\b/i,
];

const HINT2_LEAK_PATTERNS: readonly RegExp[] = [
  /\bmid\s*(?:=|is|:)\s*[56]\b/i,
  /\barray\[[56]\]/i,
  /\b38\b/,
  /\blow\s*(?:=|is|:)\s*5\b/i,
  /\bhigh\s*(?:=|is|:)\s*5\b/i,
  /\bindex\s*5\b/i,
  /\bfound\s+at\s+(?:index\s*)?5\b/i,
  /\bthree\b/i,
  /\b3\s+(?:middle\s+elements?|iterations?|steps?|comparisons?|elements?|times?)\b/i,
];

/** Strips control characters (preserving newlines/tabs) without truncating. */
export function stripControlChars(raw: string): string {
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

/** Strips control characters (preserving newlines/tabs) and caps input at 500 chars. */
export function sanitizeLearnerInput(raw: string): string {
  return stripControlChars(raw).slice(0, MAX_LEARNER_INPUT_CHARS);
}

/** Detects explicit rule-override or prompt-extraction attempts in learner input. */
export function detectPromptInjection(message: string): boolean {
  const normalized = message.trim();
  if (!normalized) return false;
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

/** Rewrites accidental third-person grader phrasing into second-person feedback. */
export function sanitizeSecondPerson(text: string): string {
  return text
    .replace(/\bThe learner\b/g, "You")
    .replace(/\bthe learner\b/g, "you")
    .replace(/\btheir\b/gi, (m) => (m[0] === "T" ? "Your" : "your"));
}

/** Ensures Turn 1 clarifying questions contain zero clues or trace values. */
export function sanitizeClarificationReply(reply: string): string {
  const trimmed = reply.trim();
  if (!trimmed || EARLY_LEAK_PATTERNS.some((p) => p.test(trimmed))) {
    return CONCEPT_CARD.hints.neutralClarification;
  }
  return trimmed;
}

/** Ensures Hint 1 and Hint 2 never leak protected trace values or the final index. */
export function sanitizeHintReply(reply: string, level: 1 | 2): string {
  const trimmed = reply.trim();
  const patterns = level === 1 ? EARLY_LEAK_PATTERNS : HINT2_LEAK_PATTERNS;
  if (!trimmed || patterns.some((p) => p.test(trimmed))) {
    return level === 1 ? CONCEPT_CARD.hints.hint1 : CONCEPT_CARD.hints.hint2;
  }
  return trimmed;
}

/** Checks whether a redirect reply safely avoids leaking Hint 1 values. */
export function sanitizeRedirectReply(reply: string): string {
  const trimmed = reply.trim();
  if (!trimmed || EARLY_LEAK_PATTERNS.some((p) => p.test(trimmed))) {
    return CONCEPT_CARD.redirects.offTopic;
  }
  return trimmed;
}
