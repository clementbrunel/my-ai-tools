// Configuration files of %APPDATA%\cbl-log (architecture, section 8): settings.json and session.json.
// Each carries a `schemaVersion`, is migrated to the current version on load, then validated.
import { z } from "zod";
import { LEVELS } from "./formats.js";

export const themeSchema = z.enum(["system", "dark", "light"]);
export type Theme = z.infer<typeof themeSchema>;

/** Reading of Docker Desktop container logs (architecture § 4.8). Engine options apply at the next launch. */
export const dockerSettingsSchema = z.object({
  /** Shows the Docker panel and talks to the daemon. */
  enabled: z.boolean().default(true),
  /** Daemon address (`npipe://…`, `tcp://…`); absent = DOCKER_HOST, then the current Docker context. */
  host: z.string().min(1).optional(),
  /** Lines loaded when a container is opened. */
  initialTail: z.number().int().min(1).max(1_000_000).default(5000),
  /** Size at which the spool file of a container is rotated, in MiB. */
  spoolMaxMb: z.number().int().min(1).max(100_000).default(256),
  /** Keeps the spool file when the tab is closed (history of a removed container). */
  keepSpoolOnClose: z.boolean().default(false),
});
export type DockerSettings = z.infer<typeof dockerSettingsSchema>;

export const defaultDockerSettings = (): DockerSettings => dockerSettingsSchema.parse({});

/** Font of the log rows (applied live). */
export const MIN_FONT_SIZE = 8;
export const MAX_FONT_SIZE = 32;
export const DEFAULT_FONT_SIZE = 13;
export const DEFAULT_FONT_FAMILY = "Consolas";

export const viewerSettingsSchema = z.object({
  /** Font of the log rows; absent = Consolas. Fallbacks (Consolas, Courier New, monospace) are always appended. */
  fontFamily: z.string().trim().min(1).max(100).optional(),
  /** Font size of the log rows, in px; the row height follows (rowHeightFor). */
  fontSize: z.number().int().min(MIN_FONT_SIZE).max(MAX_FONT_SIZE).default(DEFAULT_FONT_SIZE),
  /** Shows the line numbers in the gutter (the level marker stays). */
  showLineNumbers: z.boolean().default(true),
});
export type ViewerSettings = z.infer<typeof viewerSettingsSchema>;

export const defaultViewerSettings = (): ViewerSettings => viewerSettingsSchema.parse({});

/** Height of a log row for a font size: 13 px → 18 px, the historical geometry. */
export const rowHeightFor = (fontSize: number): number => Math.round(fontSize * 1.4);

/** CSS font-family of the log rows: the chosen font, then the historical fallbacks. */
export function fontStack(family: string | undefined): string {
  const fallbacks = [DEFAULT_FONT_FAMILY, "Courier New"];
  const chosen = family?.trim();
  const names = chosen ? [chosen, ...fallbacks.filter((f) => f.toLowerCase() !== chosen.toLowerCase())] : fallbacks;
  return [...names.map((n) => `"${n.replace(/["\\]/g, "")}"`), "monospace"].join(", ");
}

/** State given to a tab opened by the user (a restored tab keeps its saved state). */
export const tabDefaultsSchema = z.object({
  /** Follows the end of the file; off = the tab opens at the top of the file. */
  followOnOpen: z.boolean().default(true),
  /** Stack traces folded under their record. */
  foldTraces: z.boolean().default(false),
  /** Levels shown (the others are filtered out when the format is known). */
  levels: z.array(z.enum(LEVELS)).min(1).default([...LEVELS]),
});
export type TabDefaults = z.infer<typeof tabDefaultsSchema>;

export const defaultTabDefaults = (): TabDefaults => tabDefaultsSchema.parse({});

/** Search bar history (recent.json). */
export const MAX_SEARCH_HISTORY = 100;
export const DEFAULT_SEARCH_HISTORY = 20;

export const settingsSchema = z.object({
  schemaVersion: z.literal(1),
  theme: themeSchema.default("system"),
  /** Interface language; "system" follows Windows (French for any fr-* locale, English otherwise). Applied at the next launch. */
  language: z.enum(["system", "fr", "en"]).default("system"),
  /** Looks for a newer GitHub release at startup (the only network access of the app, NF-07). */
  checkForUpdates: z.boolean().default(true),
  /** Release channel: "beta" also offers the GitHub pre-releases (versions such as 3.3.0-beta.1). */
  updateChannel: z.enum(["stable", "beta"]).default("stable"),
  /** Reopens the tabs of the last session at startup. */
  restoreSession: z.boolean().default(true),
  /** Entries kept in the search bar history; 0 = no history. */
  searchHistorySize: z.number().int().min(0).max(MAX_SEARCH_HISTORY).default(DEFAULT_SEARCH_HISTORY),
  /** Windows notification for new lines matching a highlighting rule marked "notify". */
  ruleNotifications: z.boolean().default(true),
  /** « Ouvrir avec cbl-log » on the right-click menu of every file in the Explorer (HKCU registry). */
  explorerContextMenu: z.boolean().default(false),
  /** Asks before the tab menu closes several tabs at once. */
  confirmCloseTabs: z.boolean().default(true),
  /** Rolled archives of a file modified within this many hours are loaded before it (T-09); 0 = the file alone. */
  historyHours: z.number().min(0).max(720).default(2),
  /** Archive name pattern learned for a followed file (path key → regex source), see learnArchivePattern. */
  archivePatterns: z.record(z.string(), z.string()).default({}),
  docker: dockerSettingsSchema.default(() => defaultDockerSettings()),
  viewer: viewerSettingsSchema.default(() => defaultViewerSettings()),
  tabs: tabDefaultsSchema.default(() => defaultTabDefaults()),
});
export type Settings = z.infer<typeof settingsSchema>;

export const encodingSchema = z.enum(["utf-8", "utf-16le", "utf-16be", "windows-1252", "iso-8859-1"]);

const textMatcherSchema = z.object({
  pattern: z.string().min(1),
  isRegex: z.boolean().default(false),
  caseSensitive: z.boolean().default(false),
  wholeWord: z.boolean().optional(),
});

/** Filter of a tab (see FilterSettings): the levels shown, the texts to include / exclude. */
export const filterSettingsSchema = z.object({
  levels: z.array(z.enum(LEVELS)).default([...LEVELS]),
  include: z.array(textMatcherSchema).default([]),
  exclude: z.array(textMatcherSchema).default([]),
  foldTraces: z.boolean().default(false),
});

export const sessionTabSchema = z.object({
  path: z.string().min(1),
  follow: z.boolean().default(true),
  /** First visible row, relative to `clearedBefore`. Rows count from the start of the live file (not of its archives). */
  scrollRow: z.number().int().min(0).default(0),
  clearedBefore: z.number().int().min(0).default(0),
  /** Highlighting profile chosen for this tab; absent = automatic (from the detected format). */
  ruleSetId: z.string().optional(),
  /** Encoding forced by the user for this tab; absent = detected from the file content. */
  encoding: encodingSchema.optional(),
  /** Filter in force on this tab; absent = none. */
  filter: filterSettingsSchema.optional(),
  /** Name given by the user, shown instead of the file name; absent = file name. */
  customName: z.string().optional(),
});
export type SessionTab = z.infer<typeof sessionTabSchema>;

export const sessionSchema = z.object({
  schemaVersion: z.literal(1),
  tabs: z.array(sessionTabSchema),
  /** Path of the active tab. */
  activePath: z.string().optional(),
});
export type Session = z.infer<typeof sessionSchema>;

/** recent.json: files opened lately, most recent first. */
export const MAX_RECENT_FILES = 10;
/** A search of the search bar, as remembered in its history. */
export const searchHistoryEntrySchema = z.object({
  pattern: z.string().min(1),
  isRegex: z.boolean().default(false),
  caseSensitive: z.boolean().default(false),
  wholeWord: z.boolean().default(false),
});
export type SearchHistoryEntry = z.infer<typeof searchHistoryEntrySchema>;
export const searchHistorySchema = z.array(searchHistoryEntrySchema).max(MAX_SEARCH_HISTORY);

/** `entry` moved (or added) at the head of `list`, without duplicates, at most `max` entries (0 = none kept). */
export function withRecentSearch(list: readonly SearchHistoryEntry[], entry: SearchHistoryEntry, max: number): SearchHistoryEntry[] {
  if (max <= 0) return [];
  const same = (e: SearchHistoryEntry): boolean =>
    e.pattern === entry.pattern && e.isRegex === entry.isRegex && e.caseSensitive === entry.caseSensitive && e.wholeWord === entry.wholeWord;
  return [entry, ...list.filter((e) => !same(e))].slice(0, max);
}

/** A file of the recent list: its path (or `docker://` URI) and the tab name the user gave it, if any. */
export const recentFileSchema = z.object({
  path: z.string().min(1),
  /** Name given by the user to the tab, restored at reopening and shown in the menu; absent = file name. */
  customName: z.string().min(1).optional(),
});
export type RecentFile = z.infer<typeof recentFileSchema>;

export const recentSchema = z.object({
  schemaVersion: z.literal(1),
  /** Most recent first; a bare string is an entry written before names were kept. */
  files: z.array(z.union([z.string().min(1).transform((path): RecentFile => ({ path })), recentFileSchema])).default([]),
  /** Search bar history, most recent first (settings.searchHistorySize entries at most). */
  searches: z.array(searchHistoryEntrySchema).default([]),
});
export type Recent = z.infer<typeof recentSchema>;

export const defaultSettings = (): Settings => ({ schemaVersion: 1, theme: "system", language: "system", checkForUpdates: true, updateChannel: "stable", restoreSession: true, searchHistorySize: DEFAULT_SEARCH_HISTORY, ruleNotifications: true, explorerContextMenu: false, confirmCloseTabs: true, historyHours: 2, archivePatterns: {}, docker: defaultDockerSettings(), viewer: defaultViewerSettings(), tabs: defaultTabDefaults() });
export const emptyRecent = (): Recent => ({ schemaVersion: 1, files: [], searches: [] });
export const emptySession = (): Session => ({ schemaVersion: 1, tabs: [] });

/** Upgrades `from` -> `from + 1`. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/**
 * Brings a parsed config object up to `current`, applying `migrations[v]` for each version v below it.
 * Throws for a file that claims a newer version than this build understands.
 */
export function applyMigrations(raw: unknown, migrations: Readonly<Record<number, Migration>>, current: number): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return raw;
  let value = raw as Record<string, unknown>;
  let version = typeof value["schemaVersion"] === "number" ? value["schemaVersion"] : current;
  if (version > current) throw new Error(`schemaVersion ${version} is newer than the supported ${current}`);
  while (version < current) {
    const step = migrations[version];
    if (!step) throw new Error(`No migration from schemaVersion ${version}`);
    value = { ...step(value), schemaVersion: version + 1 };
    version++;
  }
  return value;
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

function parseWith<T>(text: string, schema: z.ZodType<T>, migrations: Readonly<Record<number, Migration>>, current: number): ParseResult<T> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (err) {
    return { ok: false, error: `Invalid JSON: ${err instanceof Error ? err.message : String(err)}` };
  }
  try {
    const result = schema.safeParse(applyMigrations(json, migrations, current));
    return result.success ? { ok: true, value: result.data } : { ok: false, error: result.error.message };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

const SETTINGS_MIGRATIONS: Readonly<Record<number, Migration>> = {};
const SESSION_MIGRATIONS: Readonly<Record<number, Migration>> = {};
const RECENT_MIGRATIONS: Readonly<Record<number, Migration>> = {};

export const parseSettings = (text: string): ParseResult<Settings> => parseWith(text, settingsSchema, SETTINGS_MIGRATIONS, 1);
export const parseSession = (text: string): ParseResult<Session> => parseWith(text, sessionSchema, SESSION_MIGRATIONS, 1);
export const parseRecent = (text: string): ParseResult<Recent> => parseWith(text, recentSchema, RECENT_MIGRATIONS, 1);
