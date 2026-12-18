import type { UpdateAction, UpdatePanelState } from "../main/update-check";
import type { LogFormat, ParseRuleSetResult, RuleSet, SearchHistoryEntry, Session, Settings } from "@cbl-log/shared";

/** Report of "Aide > Signaler un bug / proposer une idée" (same shape as main/feedback.ts). */
export interface FeedbackDraft {
  kind: "bug" | "request";
  title: string;
  description: string;
  includeEnv: boolean;
}

/** API exposed to the renderer through contextBridge (`window.cblLog`). */
export interface CblLogApi {
  readonly version: string;
  /** Shows the native open dialog; resolves with the chosen paths (empty if cancelled). */
  openFileDialog(): Promise<string[]>;
  /** Paths the main process wants opened (menu, command line, second instance). */
  onOpenFiles(cb: (paths: string[]) => void): () => void;
  /** Filesystem path of a dropped `File` (empty for non-file items). */
  getPathForFile(file: File): string;
  /** Tells the main process the renderer is listening: queued paths are then delivered. */
  notifyReady(): void;
  /** Records a successfully opened file in the "Fichiers récents" menu (recent.json); resolves with the name the user gave it, if any. */
  addRecentFile(path: string): Promise<string | undefined>;
  /** Keeps the tab name chosen by the user for `path` in the recent list (empty = back to the file name). */
  renameRecentFile(path: string, name: string): Promise<void>;
  /** Brings the window to the front (restored if minimized), e.g. on a click on a notification. */
  focusWindow(): void;
  /** Search bar history (recent.json), most recent first. */
  loadSearchHistory(): Promise<SearchHistoryEntry[]>;
  /** Replaces the search bar history (the renderer applies settings.searchHistorySize). */
  saveSearchHistory(list: SearchHistoryEntry[]): Promise<void>;
  /** Native context menu for a file (open its folder, show it in the file manager, copy its path, designate an archive). */
  showFileContextMenu(path: string): Promise<void>;
  /** "Désigner une archive du rolling…" was chosen for `path` and `archive` picked in its folder. */
  onArchiveDesignated(cb: (path: string, archive: string) => void): () => void;
  /** Highlighting rule sets from the user data folder (the default set is created on first run). */
  loadRuleSets(): Promise<{ sets: RuleSet[]; warnings: string[] }>;
  saveRuleSet(set: RuleSet): Promise<void>;
  /** Save dialog + write, to share a profile; resolves with the path written (undefined if cancelled). */
  exportRuleSet(set: RuleSet): Promise<string | undefined>;
  /** Open dialog + validation of a shared profile file (undefined if cancelled); nothing is stored yet. */
  importRuleSet(): Promise<ParseRuleSetResult | undefined>;
  /** settings.json (a missing file gives the defaults; an unusable one is reported in `warning`). */
  loadSettings(): Promise<{ value: Settings; warning?: string }>;
  saveSettings(settings: Settings): Promise<void>;
  /** Raw text of settings.json for the "Configuration" window (the defaults when the file does not exist yet). */
  readSettingsText(): Promise<{ text: string; path: string; exists: boolean }>;
  /** Validates then writes settings.json as typed; refused (file untouched) when invalid. */
  saveSettingsText(text: string): Promise<{ ok: true; value: Settings } | { ok: false; errors: string[] }>;
  /** Shows settings.json in the file manager (created with the defaults if missing). */
  revealSettingsFile(): Promise<void>;
  /** "Fichier › Configuration…" (Ctrl+,) was chosen. */
  onOpenSettings(cb: () => void): () => void;
  loadSession(): Promise<{ value: Session; warning?: string }>;
  saveSession(session: Session): Promise<void>;
  /** "Affichage > Zoom" changed the page zoom (percent, 100 = real size). */
  onZoomChanged(cb: (percent: number) => void): () => void;
  /** A config file was edited outside the app (hot reload). */
  onConfigChanged(cb: (kind: "settings" | "rules" | "formats") => void): () => void;
  /** "Aide > Signaler un bug / proposer une idée" was chosen. */
  onOpenFeedback(cb: () => void): () => void;
  /** Environment lines that can go in the report, and why a report cannot be opened now (anti-flood). */
  feedbackStatus(): Promise<{ env: string[]; blocked?: string }>;
  /** Opens the pre-filled GitHub issue in the browser; refused (with the reason) when invalid or too frequent. */
  submitFeedback(draft: FeedbackDraft): Promise<{ ok: true } | { ok: false; reason: string }>;
  /** User log formats from the formats folder (built-in ones come with the app). */
  loadFormats(): Promise<{ formats: LogFormat[]; warnings: string[] }>;
  /** Writes a user format (formats/<id>.json, replaced if it exists); the formats are then reloaded. */
  saveFormat(format: LogFormat): Promise<{ ok: true } | { ok: false; error: string }>;
  /** Opens the user formats folder in the file manager (created if missing); `error` when it could not be opened. */
  revealFormatsFolder(): Promise<{ path: string; error?: string }>;
  /** "Aide > Notes de version…" was chosen. */
  onOpenReleaseNotes(cb: () => void): () => void;
  /** "Aide > Raccourcis clavier" (or F1) was chosen. */
  onOpenShortcuts(cb: () => void): () => void;
  /** State of the in-app update panel (null: closed by the main process). */
  onUpdateState(cb: (state: UpdatePanelState | null) => void): () => void;
  /** Answer to the "update available" panel. */
  updateAction(action: UpdateAction): void;
}
