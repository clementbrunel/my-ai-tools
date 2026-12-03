// Format assistant of the "Profil" tab: from a sample line and the word the user points at as the
// level, builds a user log format (regex + level table) that cbl-log can detect and parse. The words
// before the level are generalized by shape (digits, letters, brackets) so the format stays specific
// to this kind of file without depending on the values of the sample line.
import { compileFormat, LEVELS, parseLine, type Level, type LogFormat } from "@cbl-log/shared";

export interface Token {
  text: string;
  /** Spaces between the previous token and this one (0 for the first one, or glued tokens). */
  gap: number;
}

/** Words of a line; a bracketed group ([pool-1 thread-2], <ERR>, (main)) stays one token. */
export function tokenize(line: string): Token[] {
  const tokens: Token[] = [];
  let end = 0;
  for (const m of line.matchAll(/\[[^\]]*\]|\([^)]*\)|<[^>]*>|\{[^}]*\}|\S+/g)) {
    tokens.push({ text: m[0], gap: m.index - end });
    end = m.index + m[0].length;
  }
  return tokens;
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
/** Punctuation around a word, spaces made flexible (padded levels: `[INFO ]`, `[ERROR]`). */
const flexible = (s: string): string => escape(s).replace(/ +/g, "\\s*");

const CLOSING: Record<string, string> = { "[": "]", "(": ")", "<": ">", "{": "}" };

/** Regex matching any token of the same shape: `12:04:31.118` -> `\d+:\d+:\d+\.\d+`, `[main]` -> `\[[^\]]*\]`. */
export function tokenShape(text: string): string {
  const close = CLOSING[text[0]!];
  if (close && text.endsWith(close) && text.length >= 2) return `${escape(text[0]!)}[^${escape(close)}]*${escape(close)}`;
  if (!/\d/.test(text)) return "\\S+";
  return text
    .split(/(\d+|[A-Za-z]+)/)
    .filter((part) => part !== "")
    .map((part) => (/^\d+$/.test(part) ? "\\d+" : /^[A-Za-z]+$/.test(part) ? "[A-Za-z]+" : escape(part)))
    .join("");
}

/** The level word inside a token (`<ERR>` -> ERR, `level=WARN` -> WARN), with what surrounds it. */
export function levelParts(text: string): { before: string; word: string; after: string } | undefined {
  const m = /^(.*?)([A-Za-z]{1,12})([^A-Za-z0-9]*)$/.exec(text);
  return m ? { before: m[1]!, word: m[2]!, after: m[3]! } : undefined;
}

const LEVEL_GROUP = "(?<level>[A-Za-z]+)";

/** Regex of the line: the tokens before the level by shape, the level, then the message. */
export function lineRegex(tokens: readonly Token[], levelIndex: number): string | undefined {
  const parts = levelParts(tokens[levelIndex]?.text ?? "");
  if (!parts) return undefined;
  let re = "^";
  tokens.slice(0, levelIndex + 1).forEach((tok, i) => {
    if (i > 0) re += tok.gap > 0 ? "\\s+" : "";
    re += i < levelIndex ? tokenShape(tok.text) : `${flexible(parts.before)}${LEVEL_GROUP}${flexible(parts.after)}`;
  });
  return `${re}\\s*(?<msg>.*)$`;
}

/** Usual level labels (upper case; format lookups also try the upper-cased label). */
export const LEVEL_WORDS: Readonly<Record<Level, readonly string[]>> = {
  fatal: ["FATAL", "FTL", "CRIT", "CRITICAL", "CRT", "EMERG", "ALERT", "F"],
  error: ["ERROR", "ERR", "SEVERE", "E"],
  warn: ["WARN", "WARNING", "WRN", "W"],
  info: ["INFO", "INF", "NOTICE", "I"],
  debug: ["DEBUG", "DBG", "DBUG", "CONFIG", "FINE", "D"],
  trace: ["TRACE", "TRC", "VERBOSE", "VRB", "FINER", "FINEST", "T", "V"],
};

/** cbl-log level a label most likely means (undefined: the user has to say). */
export const guessLevel = (label: string): Level | undefined =>
  LEVELS.find((level) => LEVEL_WORDS[level].includes(label.toUpperCase()));

/** Distinct level labels the regex finds in the sample, in order of appearance. */
export function levelLabels(line: string, sample: readonly string[]): string[] {
  const re = new RegExp(line);
  const seen = new Set<string>();
  for (const text of sample) {
    const label = re.exec(text)?.groups?.["level"];
    if (label) seen.add(label);
  }
  return [...seen];
}

/** A file name / id from the format name: lowercase ascii words joined by dashes, unique among `taken`. */
export function formatId(name: string, taken: readonly string[]): string {
  const base =
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "format";
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}

/**
 * The user format. `chosen` is what the user said of each label seen in the sample ("" = no level).
 * The usual labels are mapped too, so that a level that only shows up later in the file (FATAL,
 * TRACE…) still has one. Detection asks for one of these labels at the level position, so that a
 * format built from a loose line (words without digits) does not claim unrelated files.
 * Lines that do not match (stack traces) belong to the record above them.
 */
export function buildFormat(id: string, name: string, line: string, chosen: Readonly<Record<string, Level | "">>): LogFormat {
  const levels: Record<string, Level> = {};
  for (const level of LEVELS) for (const word of LEVEL_WORDS[level]) levels[word] = level;
  for (const [label, level] of Object.entries(chosen)) {
    if (level) levels[label] = level;
    else {
      delete levels[label];
      delete levels[label.toUpperCase()];
    }
  }
  const words = new Set<string>();
  for (const label of Object.keys(levels)) {
    words.add(label);
    words.add(label.toLowerCase());
    words.add(label[0]! + label.slice(1).toLowerCase());
  }
  // longest first: ERROR before ERR before E
  const alternatives = [...words].sort((a, b) => b.length - a.length).join("|");
  return {
    schemaVersion: 1,
    id,
    name,
    detect: line.replace(LEVEL_GROUP, `(?:${alternatives})(?![A-Za-z])`),
    line,
    dateOrder: "mdy",
    levels,
    levelFallbacks: [],
    continuation: "not-line",
  };
}

/** How many sample lines the format reads a level from (non-blank lines only). */
export function coverage(format: LogFormat, sample: readonly string[]): { matched: number; total: number } {
  const compiled = compileFormat(format);
  const lines = sample.filter((l) => l.trim() !== "");
  return { matched: lines.filter((l) => parseLine(compiled, l)?.level !== undefined).length, total: lines.length };
}

export { LEVELS };
