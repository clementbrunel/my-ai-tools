import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  BUILTIN_FORMATS,
  DETECT_SAMPLE_LINES,
  compileFormat,
  createBuiltinRuleSets,
  createDefaultRuleSet,
  createWebSphereRuleSet,
  defaultFilterSettings,
  defaultSettings,
  withRecentSearch,
  dockerUri,
  detectFormat,
  formatForFilter,
  learnArchivePattern,
  parseDockerUri,
  toLineFilter,
  type CompiledFormat,
  type DockerListResult,
  type Encoding,
  type FilterSettings,
  type LogFormat,
  type HighlightRule,
  type RuleSet,
  type Row,
  type SearchQuery,
  type SearchHistoryEntry,
  type Session,
  type SessionTab,
  type Settings,
  type TabId,
} from "@cbl-log/shared";
import { subscribeEngine } from "./engine/client";
import type { RpcClient } from "./engine/rpc-client";
import { baseName, pathKey } from "./files/path-key";
import { useFileDrop } from "./files/useFileDrop";
import { DockerPanel } from "./docker/DockerPanel";
import { dockerStatusText } from "./docker/docker-panel";
import { FeedbackPanel } from "./feedback/FeedbackPanel";
import { UpdatePanel } from "./update/UpdatePanel";
import { SettingsPanel } from "./settings/SettingsPanel";
import { ShortcutsPanel } from "./shortcuts/ShortcutsPanel";
import { ReleaseNotesPanel } from "./update/ReleaseNotesPanel";
import type { UpdatePanelState } from "../main/update-check";
import { FilterBar } from "./filter/FilterBar";
import { LevelPills, type LevelFilterStatus } from "./filter/LevelPills";
import { nextVisibleHit } from "./filter/filter-nav";
import { addMatcher } from "./filter/filter-state";
import { compileRules, highlightLine } from "./highlight/highlight";
import { AlertThrottle, alertText, matchAlerts, notifyingRules, rowsToCheck, type RuleHit } from "./alerts/rule-alerts";
import { RulesEditor, type RulesEditorTab } from "./rules/RulesEditor";
import { autoRuleSet, importAsCopy, importKind, pickRuleSet, uniqueRuleSetId, withRuleSet } from "./rules/rule-profile";
import { buildSession, liveStartRow } from "./session/session-snapshot";
import { MergedLegend, SOURCE_COLORS, type LegendSource } from "./tabs/MergedLegend";
import { StatusBar } from "./tabs/StatusBar";
import { TabBar } from "./tabs/TabBar";
import { ConfirmClosePanel } from "./tabs/ConfirmClosePanel";
import { findRowAtTime, parseGotoInput, resolveTarget, wallClockOf, type GotoTimeResult } from "./formats/goto-time";
import { filterStatus, initialTabsState, searchStatus, tabLabel, tabsReducer, tabUri, type TabState } from "./tabs/tabs-reducer";
import { SearchBar } from "./search/SearchBar";
import { useMatchDensity } from "./search/useMatchDensity";
import { LogViewport } from "./viewer/LogViewport";
import { PageCache } from "./viewer/page-cache";
import { fmtNumber, t } from "@cbl-log/shared";

interface TabRuntime {
  cache: PageCache;
  /** Row count last seen, to know from where the cache is outdated when rows are appended. */
  total: number;
  pathKey: string;
  /** Pages of the filtered view in force (one per filter: positions mean nothing across filters). */
  filterCache?: PageCache;
  filterCacheId?: string;
  /** Lines available in the filtered view when the cache was last told about them. */
  filterTotal: number;
  /** Rows already tested against the rules that notify (lines present at opening never notify). */
  alertChecked: number;
}

const LEVELS_COUNT = 6;
/** Past this many lines of the busiest source, "Charger plus d'historique" of the "All" tab loads the whole history. */
const MERGE_WINDOW_MAX_LINES = 5_000_000;
const NO_MARKS: never[] = [];

/** Identifies what the viewport shows: a tab's file, or its filtered view (its remount key). */
/** Lines appended to a file are tested against the notifying rules at most this often (per tab). */
const ALERT_CHECK_MS = 1000;
const errorText = (err: unknown): string => (err instanceof Error ? err.message : String(err));
const viewKeyOf = (tabId: TabId, filterId: string | null | undefined): string => `${tabId}:${filterId ?? ""}`;

/** A filtered view is the one on screen: a filter (maybe only the fold of stack traces) is in force and answered. */
function isFilteredNow(tab: TabState | undefined, rt: TabRuntime | undefined): boolean {
  return !!tab?.filterId && !!rt?.filterCache && rt.filterCacheId === tab.filterId;
}

/** The filter reads the current file only: the last rolling is where its view begins. */
function filteredMarks(marks: TabState["marks"]): TabState["marks"] {
  const last = marks[marks.length - 1];
  return last ? [{ ...last, row: 0 }] : NO_MARKS;
}
const ignoreLeave = (): void => {};

export function App() {
  const [state, dispatch] = useReducer(tabsReducer, initialTabsState);
  const stateRef = useRef(state);
  stateRef.current = state;
  /** Files being opened (initial indexing in progress), by open id; progress is 0..1. */
  const [opening, setOpening] = useState<Record<string, { name: string; progress: number }>>({});
  const [zoom, setZoom] = useState<number | undefined>();
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | undefined>();
  const [ruleSets, setRuleSets] = useState<RuleSet[]>(createBuiltinRuleSets);
  const ruleSetsRef = useRef(ruleSets);
  ruleSetsRef.current = ruleSets;
  const [rulesOpen, setRulesOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [rulesTab, setRulesTab] = useState<RulesEditorTab>("rules");
  /** First lines of the active tab, for the format assistant of the "Profil" tab (undefined while read). */
  const [rulesSample, setRulesSample] = useState<string[] | undefined>();
  const [notesOpen, setNotesOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** Tabs waiting for the "close several tabs" confirmation. */
  const [pendingClose, setPendingClose] = useState<TabId[] | undefined>();
  /** Search bar history (recent.json), most recent first. */
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>([]);
  useEffect(() => {
    void window.cblLog.loadSearchHistory().then(setSearchHistory, () => undefined);
  }, []);
  const rememberSearch = useCallback((entry: SearchHistoryEntry) => {
    setSearchHistory((list) => {
      const next = withRecentSearch(list, entry, settingsRef.current.searchHistorySize);
      if (JSON.stringify(next) !== JSON.stringify(list)) void window.cblLog.saveSearchHistory(next).catch(() => undefined);
      return next;
    });
  }, []);
  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    void window.cblLog.saveSearchHistory([]).catch(() => undefined);
  }, []);
  const [updateState, setUpdateState] = useState<UpdatePanelState | null>(null);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  /** Docker side panel: shown or not, and the last container list of the engine. */
  const [dockerOpen, setDockerOpen] = useState(false);
  const [dockerList, setDockerList] = useState<DockerListResult | undefined>();
  /** Docker tabs whose history is being extended. */
  const [loadingMore, setLoadingMore] = useState<ReadonlySet<TabId>>(new Set());
  /** Tabs whose filter (levels, text, fold) has been sent to the engine and not yet answered: the view is about to change. */
  const [filterPending, setFilterPending] = useState<ReadonlySet<TabId>>(new Set());
  const filterPendingCount = useRef(new Map<TabId, number>());
  const [userFormats, setUserFormats] = useState<LogFormat[]>([]);
  const detecting = useRef(new Set<TabId>());
  const sessionReady = useRef(false);
  /** Last session written (or loaded): reopened if the engine process restarts. */
  const lastSessionObj = useRef<Session | undefined>(undefined);
  const restoreRef = useRef<(session: Session) => Promise<void>>(async () => {});
  /** Incremented by Ctrl+F: the search field takes the focus. */
  const [searchFocus, setSearchFocus] = useState(0);
  /** Incremented by Ctrl+Maj+F: the filter field takes the focus. */
  const [filterFocus, setFilterFocus] = useState(0);
  const [searchText, setSearchText] = useState<{ text: string; nonce: number } | undefined>();
  /** Scroll request for the view called `forKey` (a request meant for another view is ignored). */
  const [reveal, setReveal] = useState<{ row: number; nonce: number; align?: "center" | "top"; forKey: string } | undefined>();
  const revealNonce = useRef(0);
  const viewRow = useRef(0);
  /** First visible position of the filtered view (not a line number: see topLine). */
  const filteredViewRow = useRef(0);
  /** Line shown "in context" (double-click in the filtered view), outlined in the full view. */
  const [anchor, setAnchor] = useState<{ tabId: TabId; line: number } | undefined>();
  /** Rows of the filtered view hidden by "clear" (retained lines before the cleared origin). */
  const [filterBase, setFilterBase] = useState(0);
  const jumpedFor = useRef<string | undefined>(undefined);
  const saveTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const engineRef = useRef<RpcClient | undefined>(undefined);
  const engineWaiters = useRef<((engine: RpcClient) => void)[]>([]);
  const runtimes = useRef(new Map<TabId, TabRuntime>());
  /** Rule notifications: grouping per (tab, rule) and the pending check of each tab (set further down). */
  const alertThrottle = useRef(new AlertThrottle());
  const scheduleAlertsRef = useRef<(tabId: TabId) => void>(() => undefined);

  const withEngine = useCallback((): Promise<RpcClient> => {
    const engine = engineRef.current;
    return engine ? Promise.resolve(engine) : new Promise((resolve) => engineWaiters.current.push(resolve));
  }, []);

  const resetTabs = useCallback(() => {
    for (const rt of runtimes.current.values()) {
      rt.cache.clear();
      rt.filterCache?.clear();
    }
    runtimes.current.clear();
    appliedFilters.current.clear();
    dispatch({ type: "reset" });
  }, []);

  // Engine connection, and events pushed by the engine.
  useEffect(() => {
    let offEvents: (() => void) | undefined;
    const offSubscribe = subscribeEngine((engine, isReconnection) => {
      offEvents?.();
      engineRef.current = engine;
      if (isReconnection) {
        resetTabs();
        setNotice({ text: t("Le moteur a redémarré : les onglets sont rouverts depuis la dernière session."), isError: true });
        if (lastSessionObj.current) void restoreRef.current(lastSessionObj.current);
      } else {
        console.log("engine connected");
      }
      // Dev-only handle to drive the engine from DevTools: await __engine.request("open", { path })
      if (import.meta.env.DEV) (window as unknown as { __engine: unknown }).__engine = engine;
      for (const waiter of engineWaiters.current.splice(0)) waiter(engine);

      offEvents = engine.onAnyEvent((tabId, event) => {
        if (event.type === "indexing") {
          // events of a file still being opened come under its open id, not a tab id
          setOpening((o) => (o[tabId] ? { ...o, [tabId]: { ...o[tabId], progress: event.progress } } : o));
        }
        const rt = runtimes.current.get(tabId);
        if (rt) {
          if (event.type === "rows") {
            // the last line may have been open: re-read from the previous end
            rt.cache.invalidateFrom(Math.max(0, rt.total - 1), true);
            rt.total = event.total;
          } else if (event.type === "rolled") {
            // "All" tab: a source whose content is gone leaves the view, the rows after it move up
            rt.cache.invalidateFrom(event.source !== undefined ? 0 : event.at);
            // the filter keeps the results of the rolled file, but a vanished one (truncated without
            // archive) takes its lines out of the view: re-read it, its size comes with the next event
            rt.filterCache?.invalidateFrom(0);
            // the count is stale too: the next filter event must re-read the view from its start
            rt.filterTotal = 0;
            if (event.source === undefined) rt.alertChecked = Math.min(rt.alertChecked, event.at);
          } else if (event.type === "filter" && rt.filterCache && rt.filterCacheId === event.id) {
            // the view only grows at its end, unless the filter started over
            if (event.matches < rt.filterTotal) rt.filterCache.invalidateFrom(0);
            else rt.filterCache.invalidateFrom(Math.max(0, rt.filterTotal - 1), true);
            rt.filterTotal = event.matches;
          }
        }
        if (event.type === "rows" && event.appended > 0) scheduleAlertsRef.current(tabId);
        if (event.type === "rows" && event.total <= DETECT_SAMPLE_LINES * 3) {
          const tab = stateRef.current.tabs.find((t) => t.info.tabId === tabId);
          if (tab && !tab.formatId) void detectRef.current(tabId);
        }
        dispatch({ type: "event", tabId, event, receivedAt: Date.now() });
      });
    });
    return () => {
      offEvents?.();
      offSubscribe();
    };
  }, [resetTabs]);

  // Docker: the engine lists the containers and pushes every change, as long as the feature is enabled.
  const dockerEnabled = settings.docker.enabled;
  useEffect(() => {
    if (!dockerEnabled) {
      setDockerList(undefined);
      return;
    }
    let offList: (() => void) | undefined;
    const offSubscribe = subscribeEngine((engine) => {
      offList?.();
      offList = engine.onDockerContainers(setDockerList);
      engine.request("dockerSubscribe", {}).then(setDockerList, (err: unknown) => setDockerList({ status: "unavailable", error: err instanceof Error ? err.message : String(err), containers: [] }));
    });
    return () => {
      offList?.();
      offSubscribe();
    };
  }, [dockerEnabled]);

  /**
   * Opens one file in a tab (or activates its tab); `restore` re-applies a saved session position.
   * The encoding is forced when `opts.encoding` (or the restored tab) says so, else detected by the engine.
   */
  const openFile = useCallback(
    async (path: string, restore?: SessionTab, opts: { encoding?: Encoding; index?: number } = {}): Promise<{ ok: true; tabId: TabId } | { ok: false; message: string }> => {
      const engine = await withEngine();
      const key = pathKey(path);
      const docker = parseDockerUri(path);
      const existing = [...runtimes.current.entries()].find(([, rt]) => rt.pathKey === key);
      if (existing) {
        dispatch({ type: "activated", tabId: existing[0] });
        return { ok: true, tabId: existing[0] };
      }
      const openId = crypto.randomUUID();
      setOpening((o) => ({ ...o, [openId]: { name: docker?.name ?? baseName(path), progress: 0 } }));
      try {
        const encoding = docker ? undefined : (opts.encoding ?? restore?.encoding);
        const { historyHours, archivePatterns } = settingsRef.current;
        const archivePattern = archivePatterns[key];
        const info = await engine.request(
          "open",
          docker
            ? { docker: { ...docker, initialTail: settingsRef.current.docker.initialTail }, openId }
            : {
                path,
                openId,
                historyHours,
                ...(encoding ? { encoding } : {}),
                ...(archivePattern ? { archivePattern } : {}),
              },
        );
        const cache = new PageCache(async (first, count) => (await engine.request("getRows", { tabId: info.tabId, first, count })).rows);
        runtimes.current.set(info.tabId, { cache, total: info.totalRows, pathKey: key, filterTotal: 0, alertChecked: info.totalRows });
        // a tab opened by the user gets the defaults of the Configuration; a restored one its saved state (below)
        const defaults = restore ? undefined : settingsRef.current.tabs;
        dispatch({
          type: "opened",
          info,
          ...(docker ? { docker } : {}),
          ...(encoding ? { encodingChoice: encoding } : {}),
          ...(opts.index !== undefined ? { index: opts.index } : {}),
          ...(defaults ? { follow: defaults.followOnOpen, filter: { ...defaultFilterSettings(), levels: [...defaults.levels], foldTraces: defaults.foldTraces } } : {}),
        });
        void detectRef.current(info.tabId);
        const skipped = info.history?.skipped ?? 0;
        if (skipped > 0) {
          setNotice({
            text: t("{file} : {n} archive(s) de plus de {hours} h non chargée(s) (durée réglable : Fichier › Configuration › Durée d'historique)", { file: baseName(path), n: skipped, hours: info.history!.hours }),
            isError: false,
          });
        }
        if (restore) {
          dispatch({ type: "follow", tabId: info.tabId, follow: restore.follow });
          // saved rows count from the start of the live file (see buildSession)
          const live = liveStartRow({ info });
          if (restore.clearedBefore > 0) dispatch({ type: "clearedTo", tabId: info.tabId, row: live + restore.clearedBefore });
          dispatch({ type: "scrollRow", tabId: info.tabId, row: restore.clearedBefore > 0 ? restore.scrollRow : live + restore.scrollRow });
          if (restore.customName) dispatch({ type: "renamed", tabId: info.tabId, name: restore.customName });
          if (restore.ruleSetId) dispatch({ type: "ruleSetChosen", tabId: info.tabId, ruleSetId: restore.ruleSetId });
          if (restore.filter) dispatch({ type: "filterChanged", tabId: info.tabId, filter: restore.filter });
        }
        return { ok: true, tabId: info.tabId };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : String(err) };
      } finally {
        setOpening(({ [openId]: _done, ...rest }) => rest);
      }
    },
    [withEngine],
  );

  /** (Re)detects the log format of a tab from its first lines; stays raw (null) when none fits. */
  const detectTab = useCallback(
    async (tabId: TabId) => {
      if (detecting.current.has(tabId) || stateRef.current.tabs.find((t) => t.info.tabId === tabId)?.merged) return;
      detecting.current.add(tabId);
      try {
        const engine = await withEngine();
        const { rows } = await engine.request("getRows", { tabId, first: 0, count: DETECT_SAMPLE_LINES });
        const found = detectFormat(rows.map((r) => r.text), formatsRef.current);
        dispatch({ type: "formatDetected", tabId, formatId: found?.format.id ?? null });
      } catch {
        // tab closed meanwhile
      } finally {
        detecting.current.delete(tabId);
      }
    },
    [withEngine],
  );
  const detectRef = useRef(detectTab);
  detectRef.current = detectTab;

  /**
   * Sends the filter of a tab to the engine when it differs from the one in force there. The levels
   * need the format: while it is not known yet, a filter restricting levels waits for it.
   */
  const appliedFilters = useRef(new Map<TabId, string>());
  const filterSeq = useRef(0);
  /** Where the next view change must land (double-click "in context"), instead of the current position. */
  const pendingShow = useRef<{ tabId: TabId; line: number; align: "center" | "top" } | undefined>(undefined);

  /** Where line `row` falls in the filtered view; waits (a few seconds at most) until the scan covers it. */
  const locate = useCallback(
    async (tabId: TabId, filterId: string, row: number, wait: boolean) => {
      const engine = await withEngine();
      for (let attempt = 0; ; attempt++) {
        const where = await engine.request("filterLocate", { tabId, filterId, row });
        if (where.covered || !wait || attempt >= 40) return where;
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
    },
    [withEngine],
  );

  /** Line number of the first visible row of the tab's view, if it is known (rows loaded). */
  const topLine = useCallback((tabId: TabId): number | undefined => {
    const tab = stateRef.current.tabs.find((t) => t.info.tabId === tabId);
    const rt = runtimes.current.get(tabId);
    if (tab && isFilteredNow(tab, rt)) return rt?.filterCache?.getRow(filteredViewRow.current)?.lineNo;
    return viewRow.current;
  }, []);

  /** Puts a view at a position once it exists (follow mode keeps the end in view by itself). */
  const showAt = useCallback((tabId: TabId, filterId: string | null, row: number, align: "center" | "top") => {
    if (stateRef.current.tabs.find((t) => t.info.tabId === tabId)?.follow) return;
    setReveal({ row, nonce: ++revealNonce.current, align, forKey: viewKeyOf(tabId, filterId) });
  }, []);
  const applyFilter = useCallback(
    async (tab: TabState) => {
      const tabId = tab.info.tabId;
      // "Full file" lifts the levels and the text filters, but keeps the fold of stack traces as chosen
      // (the "All" tab has the formats of its sources and does not fold stack traces)
      const settings = tab.filterSuspended ? { ...defaultFilterSettings(), foldTraces: tab.filter.foldTraces } : tab.filter;
      if (!tab.merged && tab.formatId === undefined && (settings.levels.length < LEVELS_COUNT || settings.foldTraces)) return;
      const format = tab.formatId ? formatsRef.current.find((f) => f.format.id === tab.formatId)?.format : undefined;
      const filter = toLineFilter(tab.merged ? { ...settings, foldTraces: false } : settings, !!format || !!tab.merged, format?.continuation === "not-line");
      // the engine takes the level of each kept row from the format, so any active filter carries it
      const engineFormat = formatForFilter(filter, format);
      const key = JSON.stringify([filter, engineFormat]);
      const previous = appliedFilters.current.get(tabId);
      if (previous === key || (previous === undefined && filter === null)) {
        appliedFilters.current.set(tabId, key); // a fresh tab without filter: nothing to undo in the engine
        return;
      }
      appliedFilters.current.set(tabId, key);
      const seq = ++filterSeq.current;
      const target = pendingShow.current?.tabId === tabId ? pendingShow.current : undefined;
      pendingShow.current = undefined;
      const keepLine = target?.line ?? topLine(tabId); // the view changes, the reader stays where they are
      const align = target?.align ?? "top";
      const pending = filterPendingCount.current;
      pending.set(tabId, (pending.get(tabId) ?? 0) + 1);
      setFilterPending((s) => (s.has(tabId) ? s : new Set(s).add(tabId)));
      try {
        const engine = await withEngine();
        const { filterId } = await engine.request("setFilter", { tabId, filter, format: engineFormat });
        const rt = runtimes.current.get(tabId);
        if (!rt || seq !== filterSeq.current) return;
        if (filterId) {
          rt.filterCache?.clear();
          rt.filterCache = new PageCache(async (first, count) => (await engine.request("getRows", { tabId, first, count, filterId })).rows, undefined, true);
          rt.filterCacheId = filterId;
          rt.filterTotal = 0;
        } else {
          rt.filterCache?.clear();
          rt.filterCache = undefined;
          rt.filterCacheId = undefined;
        }
        dispatch({ type: "filterApplied", tabId, filterId });
        if (keepLine !== undefined) {
          if (filterId) {
            // keeping the position is a comfort: the filter is applied whatever happens to it
            const where = await locate(tabId, filterId, keepLine, true).catch(() => undefined);
            if (where && seq === filterSeq.current) showAt(tabId, filterId, where.position, align);
          } else {
            showAt(tabId, null, keepLine, align);
          }
        }
      } catch (err) {
        appliedFilters.current.delete(tabId);
        setNotice({ text: t("Filtre : {error}", { error: errorText(err) }), isError: true });
      } finally {
        // a newer request on the same tab keeps the loader up until it is answered too
        const left = (pending.get(tabId) ?? 1) - 1;
        if (left > 0) pending.set(tabId, left);
        else {
          pending.delete(tabId);
          setFilterPending((s) => {
            if (!s.has(tabId)) return s;
            const next = new Set(s);
            next.delete(tabId);
            return next;
          });
        }
      }
    },
    [withEngine, topLine, locate, showAt],
  );

  /** Records an opened tab in the recent list and gives it back the name the user chose for it there, unless it has one. */
  const addRecent = useCallback((uri: string, tabId: TabId) => {
    void window.cblLog
      .addRecentFile(uri)
      .then((name) => {
        const tab = stateRef.current.tabs.find((t) => t.info.tabId === tabId);
        if (name && !tab?.customName) dispatch({ type: "renamed", tabId, name });
      })
      .catch(() => undefined);
  }, []);

  /** Tab renamed by the user: the name is kept in the recent list too (empty = back to the file name). */
  const renameTab = useCallback((tabId: TabId, name: string) => {
    dispatch({ type: "renamed", tabId, name });
    const tab = stateRef.current.tabs.find((t) => t.info.tabId === tabId);
    if (tab && !tab.merged) void window.cblLog.renameRecentFile(tabUri(tab), name).catch(() => undefined);
  }, []);

  const openPaths = useCallback(
    async (paths: string[]) => {
      for (const path of paths) {
        const result = await openFile(path);
        if (result.ok) addRecent(path, result.tabId);
        else setNotice({ text: `${baseName(path)} : ${result.message}`, isError: true });
      }
    },
    [openFile, addRecent],
  );

  const restoreSession = useCallback(
    async (session: Session) => {
      const missing: string[] = [];
      for (const tab of session.tabs) {
        const result = await openFile(tab.path, tab);
        if (!result.ok) missing.push(baseName(tab.path));
      }
      if (session.activePath) {
        const key = pathKey(session.activePath);
        const active = [...runtimes.current.entries()].find(([, rt]) => rt.pathKey === key);
        if (active) dispatch({ type: "activated", tabId: active[0] });
      }
      if (missing.length > 0) setNotice({ text: t("Session : fichier(s) introuvable(s) : {files}", { files: missing.join(", ") }), isError: true });
    },
    [openFile],
  );

  const closeTab = useCallback(
    (tabId: TabId) => {
      const rt = runtimes.current.get(tabId);
      rt?.cache.clear();
      rt?.filterCache?.clear();
      appliedFilters.current.delete(tabId);
      runtimes.current.delete(tabId);
      alertThrottle.current.forget(`${tabId}\u0000`);
      dispatch({ type: "closed", tabId });
      void withEngine().then((engine) => engine.request("close", { tabId }).catch(() => undefined));
    },
    [withEngine],
  );

  /** Tab menu: closes several tabs, after a confirmation unless settings.confirmCloseTabs is off. */
  const closeMany = useCallback(
    (tabIds: TabId[]) => {
      if (tabIds.length > 1 && settingsRef.current.confirmCloseTabs) setPendingClose(tabIds);
      else for (const id of tabIds) closeTab(id);
    },
    [closeTab],
  );

  /** Opens containers of the panel (by name) in tabs. */
  const openContainers = useCallback(
    async (names: string[]) => {
      const context = dockerList?.context ?? "default";
      for (const name of names) {
        const uri = dockerUri({ context, name });
        const result = await openFile(uri);
        if (result.ok) addRecent(uri, result.tabId);
        else setNotice({ text: `${name} : ${result.message}`, isError: true });
      }
    },
    [dockerList?.context, openFile, addRecent],
  );

  /** "Charger plus d'historique": the engine rebuilds the spool with 10x more lines; the view stays on its line. */
  const loadMoreHistory = useCallback(
    async (tabId: TabId) => {
      const tab = stateRef.current.tabs.find((t) => t.info.tabId === tabId);
      if (!tab?.docker) return;
      setLoadingMore((s) => new Set(s).add(tabId));
      try {
        const engine = await withEngine();
        const tail = Math.max(settingsRef.current.docker.initialTail, tab.total) * 10;
        const result = await engine.request("dockerLoadMore", { tabId, tail });
        const rt = runtimes.current.get(tabId);
        if (rt) {
          rt.cache.invalidateFrom(0);
          rt.total = result.totalRows;
          rt.filterCache?.invalidateFrom(0);
          rt.filterTotal = 0;
        }
        dispatch({ type: "reloaded", tabId, total: result.totalRows, addedBefore: result.addedBefore });
        if (stateRef.current.activeId === tabId && !tab.follow && !isFilteredNow(tab, rt)) {
          setReveal({ row: viewRow.current + result.addedBefore, nonce: ++revealNonce.current, align: "top", forKey: viewKeyOf(tabId, null) });
        }
        setNotice({ text: result.addedBefore > 0 ? t("{n} ligne(s) d'historique ajoutée(s).", { n: fmtNumber(result.addedBefore) }) : t("Tout l'historique disponible est déjà chargé."), isError: false });
      } catch (err) {
        setNotice({ text: t("Historique : {error}", { error: errorText(err) }), isError: true });
      } finally {
        setLoadingMore((s) => {
          const next = new Set(s);
          next.delete(tabId);
          return next;
        });
      }
    },
    [withEngine],
  );

  /** Reopens a tab with another encoding (undefined = detect again), keeping its place, position and profile. */
  const reopenWithEncoding = useCallback(
    async (tabId: TabId, encoding: Encoding | undefined) => {
      const { tabs, activeId: current } = stateRef.current;
      const index = tabs.findIndex((t) => t.info.tabId === tabId);
      const tab = tabs[index];
      if (!tab) return;
      const session = buildSession([tab], tabId === current ? tabId : undefined, viewRow.current).tabs[0]!;
      const { encoding: _previous, ...restore } = session;
      closeTab(tabId);
      const result = await openFile(tab.info.path, restore, { index, ...(encoding ? { encoding } : {}) });
      if (!result.ok) setNotice({ text: `${baseName(tab.info.path)} : ${result.message}`, isError: true });
    },
    [closeTab, openFile],
  );

  // Startup: restore the saved session first, then announce we are ready so that files given on the
  // command line open after it (and end up active).
  restoreRef.current = restoreSession;
  const restoreStarted = useRef(false);
  useEffect(() => {
    const off = window.cblLog.onOpenFiles((paths) => void openPaths(paths));
    if (!restoreStarted.current) {
      restoreStarted.current = true;
      void (async () => {
        try {
          // settings.restoreSession off: start on the welcome screen (the session is rewritten by the next change)
          const { value: startup } = await window.cblLog.loadSettings();
          if (startup.restoreSession) {
            const { value, warning } = await window.cblLog.loadSession();
            if (warning) setNotice({ text: t("Session ignorée : {error}", { error: warning }), isError: true });
            lastSessionObj.current = value;
            await restoreSession(value);
          }
        } finally {
          sessionReady.current = true;
          window.cblLog.notifyReady();
        }
      })();
    }
    return off;
  }, [openPaths, restoreSession]);

  // Session: written shortly after a change, every 30 s (scroll position) and when the page goes away.
  const lastSession = useRef("");
  const saveSessionNow = useCallback(() => {
    if (!sessionReady.current) return;
    const { tabs, activeId: current } = stateRef.current;
    const session = buildSession(tabs, current, viewRow.current);
    const text = JSON.stringify(session);
    if (text === lastSession.current) return;
    lastSession.current = text;
    lastSessionObj.current = session;
    void window.cblLog.saveSession(session).catch(() => undefined);
  }, []);
  useEffect(() => {
    const timer = setTimeout(saveSessionNow, 1000);
    return () => clearTimeout(timer);
  }, [state.tabs, state.activeId, saveSessionNow]);
  useEffect(() => {
    const interval = setInterval(saveSessionNow, 30_000);
    window.addEventListener("pagehide", saveSessionNow);
    return () => {
      clearInterval(interval);
      window.removeEventListener("pagehide", saveSessionNow);
    };
  }, [saveSessionNow]);

  // Settings (theme): loaded at startup and reloaded when settings.json is edited outside the app.
  const loadSettingsNow = useCallback(() => {
    void window.cblLog.loadSettings().then(({ value, warning }) => {
      setSettings(value);
      if (warning) setNotice({ text: t("Réglages ignorés : {error}", { error: warning }), isError: true });
    });
  }, []);
  // The theme starts as the system's (settings.theme === "system"); the switch then pins light or dark.
  // prefers-color-scheme follows Electron's nativeTheme, so it tells the theme in force in every case.
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const darkRef = useRef(dark);
  darkRef.current = dark;
  useEffect(() => {
    const query = matchMedia("(prefers-color-scheme: dark)");
    const onChange = (): void => setDark(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const next: Settings = { ...prev, theme: darkRef.current ? "light" : "dark" };
      void window.cblLog.saveSettings(next).catch(() => undefined);
      return next;
    });
    setDark(!darkRef.current); // immediate; the media query confirms it once the main process applied it
  }, []);

  // Rules: loaded once, edited live, saved shortly after the last edit.
  const loadRulesNow = useCallback(() => {
    void window.cblLog.loadRuleSets().then(({ sets, warnings }) => {
      if (sets.length > 0) setRuleSets(sets);
      if (warnings.length > 0) setNotice({ text: t("Règles ignorées : {error}", { error: warnings.join(" ; ") }), isError: true });
    });
  }, []);
  const loadFormatsNow = useCallback(() => {
    void window.cblLog.loadFormats().then(({ formats: loaded, warnings }) => {
      setUserFormats(loaded);
      if (warnings.length > 0) setNotice({ text: t("Formats ignorés : {error}", { error: warnings.join(" ; ") }), isError: true });
    });
  }, []);
  useEffect(() => {
    loadRulesNow();
    loadSettingsNow();
    loadFormatsNow();
    return window.cblLog.onConfigChanged((kind) => {
      if (kind === "rules") loadRulesNow();
      else if (kind === "formats") loadFormatsNow();
      else loadSettingsNow();
    });
  }, [loadRulesNow, loadSettingsNow, loadFormatsNow]);
  useEffect(() => window.cblLog.onOpenFeedback(() => setFeedbackOpen(true)), []);
  useEffect(() => window.cblLog.onUpdateState(setUpdateState), []);
  // Zoom level shown for a moment after each change.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = window.cblLog.onZoomChanged((percent) => {
      setZoom(percent);
      clearTimeout(timer);
      timer = setTimeout(() => setZoom(undefined), 1500);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);
  useEffect(() => window.cblLog.onOpenReleaseNotes(() => setNotesOpen(true)), []);
  useEffect(() => window.cblLog.onOpenShortcuts(() => setShortcutsOpen(true)), []);
  useEffect(() => window.cblLog.onOpenSettings(() => setSettingsOpen(true)), []);
  // "?" opens the shortcuts window (F1 goes through the Aide menu), unless a field has the focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const t = e.target;
      const typing = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
      if (e.key === "?" && !e.ctrlKey && !e.altKey && !typing) {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // "Désigner une archive du rolling…": the archive names of this file are learned from the one picked,
  // remembered in settings.json, and the tab is reopened with its archives.
  useEffect(
    () =>
      window.cblLog.onArchiveDesignated((path, archive) => {
        let pattern: string;
        try {
          pattern = learnArchivePattern(path, archive);
        } catch (err) {
          setNotice({ text: `${baseName(archive)} : ${err instanceof Error ? err.message : String(err)}`, isError: true });
          return;
        }
        const next: Settings = { ...settingsRef.current, archivePatterns: { ...settingsRef.current.archivePatterns, [pathKey(path)]: pattern } };
        settingsRef.current = next;
        setSettings(next);
        void window.cblLog.saveSettings(next).catch(() => undefined);
        setNotice({ text: t("Archives de {file} reconnues d'après {archive}", { file: baseName(path), archive: baseName(archive) }), isError: false });
        const tab = stateRef.current.tabs.find((t) => pathKey(t.info.path) === pathKey(path));
        if (tab) void reopenWithEncoding(tab.info.tabId, tab.encodingChoice);
      }),
    [reopenWithEncoding],
  );

  /** Applies `edit` to one profile now and writes it to disk shortly after the last edit. */
  const editRuleSet = useCallback((setId: string, edit: (set: RuleSet) => RuleSet) => {
    setRuleSets((prev) =>
      prev.map((set) => {
        if (set.id !== setId) return set;
        const next = edit(set);
        clearTimeout(saveTimers.current.get(setId));
        saveTimers.current.set(
          setId,
          setTimeout(() => {
            void window.cblLog
              .saveRuleSet(next)
              .catch((err: unknown) => setNotice({ text: t("Règles non enregistrées : {error}", { error: errorText(err) }), isError: true }));
          }, 400),
        );
        return next;
      }),
    );
  }, []);

  const createRuleSet = useCallback(
    (name: string, base: RuleSet | undefined, onCreated?: (id: string) => void) => {
      const id = uniqueRuleSetId(ruleSets, name);
      const created: RuleSet = { schemaVersion: 1, id, name, formats: [], rules: (base ?? createDefaultRuleSet()).rules.map((r) => ({ ...r })) };
      setRuleSets((prev) => [...prev, created]);
      void window.cblLog.saveRuleSet(created).catch(() => undefined);
      onCreated?.(id);
    },
    [ruleSets],
  );

  /** Writes a profile to a file of the user's choice, to send it to colleagues. */
  const exportRuleSet = useCallback((set: RuleSet) => {
    window.cblLog
      .exportRuleSet(set)
      .then((path) => path && setNotice({ text: t("Profil « {name} » exporté : {path}", { name: set.name || set.id, path }), isError: false }))
      .catch((err: unknown) => setNotice({ text: t("Export impossible : {error}", { error: errorText(err) }), isError: true }));
  }, []);

  /** Reads a profile shared by a colleague, stores it and applies it to the displayed tab. */
  const importRuleSet = useCallback(
    (onImported: (id: string) => void) => {
      void window.cblLog.importRuleSet().then((result) => {
        if (!result) return;
        if (!result.ok) {
          setNotice({ text: t("Profil non importé : {error}", { error: result.error }), isError: true });
          return;
        }
        let set = result.value;
        const kind = importKind(ruleSets, set);
        if (kind === "same") {
          setNotice({ text: t("Le profil « {name} » est déjà à jour.", { name: set.name || set.id }), isError: false });
          onImported(set.id);
          return;
        }
        if (kind === "conflict") {
          const existing = ruleSets.find((s) => s.id === set.id);
          const replace = window.confirm(
            t("Un profil « {name} » existe déjà.\n\nOK : le remplacer par celui du fichier.\nAnnuler : garder les deux (le profil importé est ajouté sous un autre nom).", { name: existing?.name || set.id }),
          );
          if (replace) clearTimeout(saveTimers.current.get(set.id)); // a pending save of the old rules must not undo the import
          else set = importAsCopy(ruleSets, set);
        }
        setRuleSets((prev) => withRuleSet(prev, set));
        window.cblLog
          .saveRuleSet(set)
          .then(() => setNotice({ text: t("Profil « {name} » importé.", { name: set.name || set.id }), isError: false }))
          .catch((err: unknown) => setNotice({ text: t("Profil importé mais non enregistré : {error}", { error: errorText(err) }), isError: true }));
        onImported(set.id);
      });
    },
    [ruleSets],
  );

  const searchTab = state.tabs.find((t) => t.info.tabId === state.activeId);
  const activeRuleSet = pickRuleSet(ruleSets, searchTab?.formatId, searchTab?.ruleSetId);
  const activeRules = activeRuleSet?.rules;
  const searchProgress = searchTab ? searchStatus(searchTab) : undefined;
  // A regex runs on the UI thread to highlight the visible rows: only trust it once the engine has
  // run it on the whole file without stalling (a literal can never backtrack).
  const searchQuery =
    searchTab?.search && (!searchTab.search.query.isRegex || (searchProgress?.done && !searchProgress.error)) ? searchTab.search.query : undefined;
  const formats = useMemo<CompiledFormat[]>(() => {
    const byId = new Map<string, LogFormat>(BUILTIN_FORMATS.map((f) => [f.id, f]));
    for (const f of userFormats) byId.set(f.id, f);
    // user formats first: on a tie in detection the more specific, hand-written format wins
    return [...userFormats, ...[...byId.values()].filter((f) => !userFormats.includes(f))].map(compileFormat);
  }, [userFormats]);
  const formatsRef = useRef(formats);
  formatsRef.current = formats;
  useEffect(() => {
    // formats changed (startup, user file edited): detect again, tabs may now match a better format
    for (const tab of stateRef.current.tabs) void detectRef.current(tab.info.tabId);
  }, [formats]);

  const compiled = useMemo(() => {
    // the search highlight comes first so that it wins over the rules on overlapping fragments
    const searchRule: HighlightRule[] = searchQuery
      ? [
          {
            id: "__search",
            name: "",
            scope: "fragment",
            enabled: true,
            bg: "#ffd600",
            fg: "#000000",
            pattern: searchQuery.pattern,
            isRegex: searchQuery.isRegex,
            caseSensitive: searchQuery.caseSensitive,
            wholeWord: searchQuery.wholeWord ?? false,
          },
        ]
      : [];
    return compileRules([...searchRule, ...(activeRules ?? [])]);
  }, [activeRules, searchQuery]);
  const highlight = useCallback((text: string) => highlightLine(text, compiled.compiled), [compiled]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  useFileDrop(openPaths);

  const active = state.tabs.find((t) => t.info.tabId === state.activeId);
  const activeId = active?.info.tabId;

  const runSearch = useCallback(
    async (query: SearchQuery | null) => {
      if (!activeId) return;
      try {
        const engine = await withEngine();
        const { searchId } = await engine.request("search", { tabId: activeId, query });
        if (query && searchId) dispatch({ type: "searchStarted", tabId: activeId, query, id: searchId });
        else dispatch({ type: "searchStopped", tabId: activeId });
      } catch (err) {
        setNotice({ text: t("Recherche : {error}", { error: errorText(err) }), isError: true });
      }
    },
    [activeId, withEngine],
  );

  const findHit = useCallback(
    async (dir: "next" | "prev") => {
      const tab = active;
      const searchId = tab?.search?.id;
      if (!tab || !searchId) return;
      const tabId = tab.info.tabId;
      const top = topLine(tabId) ?? 0;
      const from = tab.search?.current?.row ?? (dir === "next" ? top - 1 : top);
      try {
        const engine = await withEngine();
        if (isFilteredNow(tab, runtimes.current.get(tabId))) {
          // the search covers the whole file: hits on lines the filter hides are skipped
          const filterId = tab.filterId!;
          const found = await nextVisibleHit(
            (fromRow, d) => engine.request("searchNext", { tabId, searchId, fromRow, dir: d }),
            (row) => engine.request("filterLocate", { tabId, filterId, row }),
            from,
            dir,
          );
          if (!found) {
            setNotice({ text: t("Aucune occurrence dans les lignes affichées par le filtre."), isError: false });
            return;
          }
          if (tab.pausedAt?.matches !== undefined && found.position >= tab.pausedAt.matches) dispatch({ type: "resumed", tabId });
          dispatch({ type: "searchHit", tabId, row: found.hit.row!, ordinal: found.hit.ordinal });
          setReveal({ row: found.position, nonce: ++revealNonce.current, forKey: viewKeyOf(tabId, filterId) });
          return;
        }
        const hit = await engine.request("searchNext", { tabId, searchId, fromRow: from, dir });
        if (hit.row === null) return;
        if (hit.row < tab.clearedBefore) dispatch({ type: "unclear", tabId });
        if (tab.pausedAt && hit.row >= tab.pausedAt.total) dispatch({ type: "resumed", tabId });
        dispatch({ type: "searchHit", tabId, row: hit.row, ordinal: hit.ordinal });
        setReveal({ row: hit.row, nonce: ++revealNonce.current, forKey: viewKeyOf(tabId, null) });
      } catch (err) {
        setNotice({ text: t("Recherche : {error}", { error: errorText(err) }), isError: true });
      }
    },
    [active, withEngine, topLine],
  );


  // First results of a new search: jump to the first match after the current position.
  const status = active ? searchStatus(active) : undefined;
  const searchIdNow = active?.search?.id ?? undefined;
  const hasCurrent = !!active?.search?.current;
  useEffect(() => {
    if (searchIdNow && !hasCurrent && (status?.matches ?? 0) > 0 && jumpedFor.current !== searchIdNow) {
      jumpedFor.current = searchIdNow;
      void findHit("next");
    }
  }, [searchIdNow, hasCurrent, status?.matches, findHit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.ctrlKey && e.key.toLowerCase() === "w" && activeId) {
        e.preventDefault();
        closeTab(activeId);
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d" && settingsRef.current.docker.enabled) {
        e.preventDefault();
        setDockerOpen((o) => !o);
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "f" && activeId) {
        e.preventDefault();
        setFilterFocus((n) => n + 1);
      } else if (e.ctrlKey && e.key.toLowerCase() === "f" && activeId) {
        e.preventDefault();
        setSearchFocus((n) => n + 1);
      } else if (e.key === "F3" && activeId) {
        e.preventDefault();
        if (active?.search) void findHit(e.shiftKey ? "prev" : "next");
        else setSearchFocus((n) => n + 1);
      } else if (e.ctrlKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        setRulesTab("rules");
        setRulesOpen(true);
      } else if (e.key === "Pause" && activeId) {
        e.preventDefault();
        togglePauseRef.current();
      } else if (e.ctrlKey && e.key.toLowerCase() === "l" && activeId) {
        e.preventDefault();
        dispatch({ type: "clear", tabId: activeId });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId, active?.search, closeTab, findHit]);

  const onFollowChange = useCallback(
    (follow: boolean) => {
      if (activeId) dispatch({ type: "follow", tabId: activeId, follow });
    },
    [activeId],
  );
  // While the view is frozen, what the viewport reports about following means nothing (it sees a
  // short, finished file): the choice made before the pause comes back on resume.
  const activePaused = !!state.tabs.find((t) => t.info.tabId === activeId)?.pausedAt;
  const onViewFollowChange = useCallback(
    (follow: boolean) => {
      if (!activePaused) onFollowChange(follow);
    },
    [activePaused, onFollowChange],
  );
  const togglePauseRef = useRef<() => void>(() => {});
  const onLeave = useCallback(
    (row: number) => {
      if (activeId) dispatch({ type: "scrollRow", tabId: activeId, row });
    },
    [activeId],
  );

  const onNotice = useCallback((text: string, isError = false) => setNotice({ text, isError }), []);

  // "All" tab (M-01): the file tabs with a recognized timestamp interleaved. It follows the tabs: one
  // opened or closed, a format detected or a box ticked re-merges it (it keeps its place and id).
  const mergeCandidates = useMemo(
    () =>
      state.tabs
        .filter((t) => !t.merged)
        .map((tab, index) => {
          const format = tab.formatId ? formats.find((f) => f.format.id === tab.formatId)?.format : undefined;
          return { tab, color: SOURCE_COLORS[index % SOURCE_COLORS.length]!, format: format?.timestamp ? format : undefined };
        }),
    [state.tabs, formats],
  );
  const mergedTab = state.tabs.find((t) => t.merged);
  const [mergeVersion, setMergeVersion] = useState(0);
  const remerging = useRef(false);
  const mergeFailedKey = useRef("");
  const applyMerge = useCallback(
    async (wanted: { tab: TabState; format: LogFormat }[], existingId?: TabId, window?: number) => {
      const engine = await withEngine();
      const info = await engine.request("openMerged", {
        sources: wanted.map(({ tab, format }) => ({ tabId: tab.info.tabId, label: tabLabel(tab), format })),
        ...(existingId ? { tabId: existingId } : {}),
        ...(window !== undefined ? { window } : {}), // otherwise: the window the tab already has
      });
      runtimes.current.get(info.tabId)?.cache.clear();
      const cache = new PageCache(async (first, count) => (await engine.request("getRows", { tabId: info.tabId, first, count })).rows);
      runtimes.current.set(info.tabId, { cache, total: info.totalRows, pathKey: "merged://all", filterTotal: 0, alertChecked: info.totalRows });
      dispatch(existingId ? { type: "mergedUpdated", info } : { type: "opened", info, index: 0 });
    },
    [withEngine],
  );
  const openAllTab = useCallback(async () => {
    const wanted = mergeCandidates.flatMap((c) => (c.format ? [{ tab: c.tab, format: c.format }] : []));
    if (wanted.length === 0) {
      setNotice({ text: t("Onglet Tout : aucun fichier ouvert n'a un format reconnu avec horodatage."), isError: true });
      return;
    }
    try {
      await applyMerge(wanted);
    } catch (err) {
      setNotice({ text: t("Onglet Tout : {error}", { error: errorText(err) }), isError: true });
    }
  }, [mergeCandidates, applyMerge]);
  useEffect(() => {
    if (!mergedTab?.merged || remerging.current) return;
    if (mergeCandidates.every((c) => !c.format)) {
      closeTab(mergedTab.info.tabId);
      return;
    }
    const hidden = new Set(mergedTab.merged.hidden);
    const wanted = mergeCandidates.flatMap((c) => (c.format && !hidden.has(c.tab.info.tabId) ? [{ tab: c.tab, format: c.format }] : []));
    if (wanted.length === 0) return;
    const keyOf = (list: { tabId: TabId; label: string }[]): string => list.map((s) => `${s.tabId}\u0000${s.label}`).join("\u0001");
    const key = keyOf(wanted.map(({ tab }) => ({ tabId: tab.info.tabId, label: tabLabel(tab) })));
    if (key === keyOf(mergedTab.merged.sources) || key === mergeFailedKey.current) return;
    remerging.current = true;
    applyMerge(wanted, mergedTab.info.tabId)
      .catch((err: unknown) => {
        mergeFailedKey.current = key;
        setNotice({ text: t("Onglet Tout : {error}", { error: errorText(err) }), isError: true });
      })
      .finally(() => {
        remerging.current = false;
        setMergeVersion((v) => v + 1);
      });
  }, [mergedTab, mergeCandidates, mergeVersion, applyMerge, closeTab]);
  /** "Load more history" of the "All" tab: the sources are merged again from further back (×10, then everything). */
  const loadMoreMerged = useCallback(async () => {
    if (!mergedTab?.merged || remerging.current) return;
    const tabId = mergedTab.info.tabId;
    const hidden = new Set(mergedTab.merged.hidden);
    const wanted = mergeCandidates.flatMap((c) => (c.format && !hidden.has(c.tab.info.tabId) ? [{ tab: c.tab, format: c.format }] : []));
    if (wanted.length === 0) return;
    const bigger = mergedTab.merged.window.lines * 10;
    remerging.current = true;
    setLoadingMore((s) => new Set(s).add(tabId));
    try {
      await applyMerge(wanted, tabId, bigger > MERGE_WINDOW_MAX_LINES ? 0 : bigger);
    } catch (err) {
      setNotice({ text: t("Historique : {error}", { error: errorText(err) }), isError: true });
    } finally {
      remerging.current = false;
      setMergeVersion((v) => v + 1);
      setLoadingMore((s) => {
        const next = new Set(s);
        next.delete(tabId);
        return next;
      });
    }
  }, [mergedTab, mergeCandidates, applyMerge]);
  const toggleMergedSource = useCallback(
    (tabId: TabId) => {
      if (!mergedTab?.merged) return;
      const hidden = mergedTab.merged.hidden.includes(tabId) ? mergedTab.merged.hidden.filter((id) => id !== tabId) : [...mergedTab.merged.hidden, tabId];
      // at least one source stays
      if (mergeCandidates.every((c) => !c.format || hidden.includes(c.tab.info.tabId))) return;
      dispatch({ type: "mergedHidden", tabId: mergedTab.info.tabId, hidden });
    },
    [mergedTab, mergeCandidates],
  );

  const runtime = activeId ? runtimes.current.get(activeId) : undefined;
  // the rules editor works on the profile in force for the active tab
  const editedSet = activeRuleSet ?? createWebSphereRuleSet();
  const profileChoice = active?.ruleSetId && ruleSets.some((s) => s.id === active.ruleSetId) ? active.ruleSetId : "auto";
  const chooseProfile = (choice: string): void => {
    if (active) dispatch({ type: "ruleSetChosen", tabId: active.info.tabId, ruleSetId: choice === "auto" ? undefined : choice });
  };
  const autoSet = autoRuleSet(ruleSets, active?.formatId);
  const activeFormat = active?.formatId ? formats.find((f) => f.format.id === active.formatId) : undefined;
  const levelStatus: LevelFilterStatus = active?.merged ? "merged" : activeFormat ? "ok" : active?.formatId === undefined ? "detecting" : "unknown";
  const sampleTabId = rulesOpen && rulesTab === "profile" && !active?.merged ? active?.info.tabId : undefined;
  useEffect(() => {
    setRulesSample(undefined);
    if (sampleTabId === undefined) return;
    let stale = false;
    void withEngine()
      .then((engine) => engine.request("getRows", { tabId: sampleTabId, first: 0, count: DETECT_SAMPLE_LINES }))
      .then(({ rows }) => !stale && setRulesSample(rows.map((r) => r.text)))
      .catch(() => !stale && setRulesSample([]));
    return () => {
      stale = true;
    };
  }, [sampleTabId, withEngine]);
  // The filtered view is shown once the engine has answered with the filter in force.
  const filterProgress = active ? filterStatus(active) : undefined;
  const filterCache = active?.filterId ? runtime?.filterCache : undefined;
  const filtered = isFilteredNow(active, runtime);
  // Loader over the log while the view is being rebuilt (filter or levels changed, scan in progress) or a search runs.
  const viewBusy: "filter" | "search" | undefined =
    active && (filterPending.has(active.info.tabId) || (!!active.filterId && !filterProgress?.done && !filterProgress?.error))
      ? "filter"
      : active?.search?.id && !status?.done && !status?.error
        ? "search"
        : undefined;
  // Copy reads rows the way the viewport shows them: through the filter only while it is in force.
  const copyFilterId = filtered ? active?.filterId : undefined;
  const fetchRows = useCallback(
    async (first: number, count: number): Promise<Row[]> => {
      if (!activeId) return [];
      const engine = await withEngine();
      return (await engine.request("getRows", { tabId: activeId, first, count, ...(copyFilterId ? { filterId: copyFilterId } : {}) })).rows;
    },
    [activeId, copyFilterId, withEngine],
  );
  const pausedAt = active?.pausedAt;
  // Frozen view: the viewport keeps the row counts of the moment of the pause.
  const shownFileRows = pausedAt ? Math.min(active!.total, pausedAt.total) : (active?.total ?? 0);
  const shownMatches = pausedAt?.matches !== undefined ? Math.min(filterProgress?.matches ?? 0, pausedAt.matches) : (filterProgress?.matches ?? 0);
  const pendingLines = pausedAt ? Math.max(0, filtered && pausedAt.matches !== undefined ? (filterProgress?.matches ?? 0) - pausedAt.matches : active!.total - pausedAt.total) : undefined;
  togglePauseRef.current = () => {
    if (!active) return;
    if (active.pausedAt) dispatch({ type: "resumed", tabId: active.info.tabId });
    else dispatch({ type: "paused", tabId: active.info.tabId, total: active.total, ...(filtered ? { matches: filterProgress?.matches ?? 0 } : {}) });
  };
  const currentViewKey = active ? viewKeyOf(active.info.tabId, filtered ? active.filterId : null) : "";
  // the "All" tab shows another view each time its sources change: its viewport starts over
  const viewportKey = currentViewKey + (active?.merged ? `:${active.merged.sources.map((s) => s.tabId).join(",")}` : "");

  // Scrollbar markers: where the matches lie in the file (not in a filtered view, whose rows are not the file's).
  const clearedFirst = active?.clearedBefore ?? 0;
  const matchDensity = useMatchDensity(
    {
      tabId: activeId,
      searchId: searchIdNow,
      disabled: filtered,
      matches: status?.matches ?? 0,
      first: clearedFirst,
      count: (pausedAt ? Math.min(active?.total ?? 0, pausedAt.total) : (active?.total ?? 0)) - clearedFirst,
    },
    withEngine,
  );

  // "Clear" in the filtered view hides the retained lines before the cleared origin.
  const clearedBefore = active?.clearedBefore ?? 0;
  useEffect(() => {
    if (!filtered || !active || clearedBefore === 0 || !active.filterId) {
      setFilterBase(0);
      return;
    }
    let live = true;
    void locate(active.info.tabId, active.filterId, clearedBefore, false)
      .then((where) => live && setFilterBase(where.position))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [filtered, active?.info.tabId, active?.filterId, clearedBefore, filterProgress?.matches, locate]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Switches between the filtered view and the full file (the engine filter follows, the position is kept). */
  const toggleFilterView = useCallback(() => {
    if (!active) return;
    setAnchor(undefined);
    dispatch({ type: "filterSuspended", tabId: active.info.tabId, suspended: !active.filterSuspended });
  }, [active]);

  /** Double-click on a line of the filtered view: the full file around it, the filter kept for later. */
  const showInContext = useCallback(
    (row: Row) => {
      if (!active) return;
      const tabId = active.info.tabId;
      pendingShow.current = { tabId, line: row.lineNo, align: "center" };
      dispatch({ type: "follow", tabId, follow: false });
      dispatch({ type: "filterSuspended", tabId, suspended: true });
      setAnchor({ tabId, line: row.lineNo });
    },
    [active],
  );


  /** "All" tab, double-click on a line: the same line in the tab of its file (M-01c). */
  const openInSource = useCallback((row: Row) => {
    const { tabs } = stateRef.current;
    const merged = tabs.find((t) => t.info.tabId === stateRef.current.activeId)?.merged;
    const sourceTabId = row.source === undefined ? undefined : merged?.sources[row.source]?.tabId;
    const target = tabs.find((t) => t.info.tabId === sourceTabId);
    if (!target || row.sourceLine === undefined) return;
    const tabId = target.info.tabId;
    dispatch({ type: "follow", tabId, follow: false });
    // a filter of that tab could hide the line: show the whole file, the filter stays for later
    if (target.filterId && !target.filterSuspended) dispatch({ type: "filterSuspended", tabId, suspended: true });
    dispatch({ type: "activated", tabId });
    setAnchor({ tabId, line: row.sourceLine });
    setReveal({ row: row.sourceLine, nonce: ++revealNonce.current, align: "center", forKey: viewKeyOf(tabId, null) });
  }, []);

  // Rule notifications (bell of the rules editor): the lines appended to a followed file are tested
  // against the rules of its profile that notify, at most every ALERT_CHECK_MS per tab.
  const alertTimers = useRef(new Map<TabId, ReturnType<typeof setTimeout>>());
  const showAlert = useCallback((tabId: TabId, hit: RuleHit) => {
    const tab = stateRef.current.tabs.find((t) => t.info.tabId === tabId);
    if (!tab || typeof Notification === "undefined") return;
    const { title, body } = alertText(tabLabel(tab), hit);
    const notification = new Notification(title, { body });
    notification.onclick = () => {
      window.cblLog.focusWindow();
      const target = stateRef.current.tabs.find((t) => t.info.tabId === tabId);
      if (!target) return;
      dispatch({ type: "follow", tabId, follow: false });
      if (target.filterId && !target.filterSuspended) dispatch({ type: "filterSuspended", tabId, suspended: true });
      dispatch({ type: "activated", tabId });
      setAnchor({ tabId, line: hit.line });
      setReveal({ row: hit.line, nonce: ++revealNonce.current, align: "center", forKey: viewKeyOf(tabId, null) });
    };
  }, []);
  const checkAlerts = useCallback(
    async (tabId: TabId) => {
      alertTimers.current.delete(tabId);
      const rt = runtimes.current.get(tabId);
      const tab = stateRef.current.tabs.find((t) => t.info.tabId === tabId);
      if (!rt || !tab) return;
      const { first, count } = rowsToCheck(rt.alertChecked, rt.total);
      rt.alertChecked = rt.total;
      if (count === 0 || tab.merged || !settingsRef.current.ruleNotifications) return;
      const rules = notifyingRules(compileRules(pickRuleSet(ruleSetsRef.current, tab.formatId, tab.ruleSetId)?.rules ?? []).compiled);
      if (rules.length === 0) return;
      // the user is looking at this tab: the lines are on screen, no need to pop up
      if (document.hasFocus() && stateRef.current.activeId === tabId) return;
      try {
        const engine = await withEngine();
        const { rows } = await engine.request("getRows", { tabId, first, count });
        for (const hit of matchAlerts(rows, rules)) {
          const now = alertThrottle.current.take(`${tabId}\u0000${hit.ruleId}`, hit, Date.now());
          if (now) showAlert(tabId, now);
        }
      } catch {
        // tab closed meanwhile, engine restarting: nothing to notify
      }
    },
    [withEngine, showAlert],
  );
  scheduleAlertsRef.current = (tabId: TabId) => {
    if (!alertTimers.current.has(tabId)) alertTimers.current.set(tabId, setTimeout(() => void checkAlerts(tabId), ALERT_CHECK_MS));
  };
  // hits held during a cooldown are notified once it is over, even if the file went quiet
  useEffect(() => {
    const timer = setInterval(() => {
      for (const [key, hit] of alertThrottle.current.due(Date.now())) showAlert(key.slice(0, key.indexOf("\u0000")) as TabId, hit);
    }, 5000);
    return () => clearInterval(timer);
  }, [showAlert]);

  /** Double-click on a line of a file that the "All" tab merges: the same line in that tab. */
  const openInAll = useCallback(
    async (row: Row) => {
      const { tabs, activeId: current } = stateRef.current;
      const merged = tabs.find((t) => t.merged);
      if (!merged || !current) return;
      try {
        const engine = await withEngine();
        const { row: mergedRow } = await engine.request("mergedLocate", { tabId: merged.info.tabId, sourceTabId: current, line: row.lineNo });
        if (mergedRow === null) {
          setNotice({ text: t("Cette ligne n'est pas (encore) dans l'onglet Tout : source masquée, ou ligne trop récente."), isError: false });
          return;
        }
        const tabId = merged.info.tabId;
        dispatch({ type: "follow", tabId, follow: false });
        if (merged.filterId && !merged.filterSuspended) dispatch({ type: "filterSuspended", tabId, suspended: true });
        dispatch({ type: "activated", tabId });
        setAnchor({ tabId, line: mergedRow });
        setReveal({ row: mergedRow, nonce: ++revealNonce.current, align: "center", forKey: viewKeyOf(tabId, null) });
      } catch (err) {
        setNotice({ text: t("Onglet Tout : {error}", { error: errorText(err) }), isError: true });
      }
    },
    [withEngine],
  );

  /** Ctrl+G with a time (A-07): bisection on the file's timestamps, answers the line to go to. */
  const gotoTime = useCallback(
    async (text: string): Promise<GotoTimeResult> => {
      if (!active) return { error: t("Aucun fichier ouvert.") };
      const format = active.formatId ? formatsRef.current.find((f) => f.format.id === active.formatId) : undefined;
      if (!format?.format.timestamp) return { error: t("Aller à une heure : ce fichier n'a pas de format reconnu avec horodatage.") };
      const target = parseGotoInput(text);
      if (!target) return { error: t("Heure non reconnue (exemples : 10:02, 10:02:11.204, 2026-10-14 10:02, 14/10/2026 10:02).") };
      try {
        const engine = await withEngine();
        const tabId = active.info.tabId;
        const readTexts = async (first: number, count: number): Promise<string[]> =>
          count <= 0 ? [] : (await engine.request("getRows", { tabId, first, count })).rows.map((r) => r.text);
        const from = active.clearedBefore;
        const to = active.total;
        const reference = wallClockOf(format, await readTexts(Math.min(Math.max(viewRow.current, from), Math.max(from, to - 1)), 64)) ?? wallClockOf(format, await readTexts(from, 64));
        if (reference === undefined) return { error: t("Aller à une heure : aucun horodatage lisible dans ce fichier.") };
        const found = await findRowAtTime({ readTexts, compiled: format, from, to }, resolveTarget(target, reference));
        const line = Math.min(found.row, Math.max(to - 1, from)) + 1;
        const note = found.after ? t("Heure après la dernière ligne du fichier : fin affichée.") : found.before ? t("Heure avant la première ligne du fichier : début affiché.") : undefined;
        return { line, ...(note ? { note } : {}) };
      } catch (err) {
        return { error: t("Aller à une heure : {error}", { error: errorText(err) }) };
      }
    },
    [active, withEngine],
  );

  /** Ctrl+G in the filtered view: the line number is the file's, the view goes to the nearest retained line. */
  const gotoFileLine = useCallback(
    async (line: number) => {
      if (!active?.filterId) return;
      try {
        const where = await locate(active.info.tabId, active.filterId, line - 1, true);
        setReveal({ row: where.position, nonce: ++revealNonce.current, align: "top", forKey: viewKeyOf(active.info.tabId, active.filterId) });
      } catch (err) {
        setNotice({ text: t("Aller à la ligne : {error}", { error: errorText(err) }), isError: true });
      }
    },
    [active, locate],
  );

  // Send the filter of the active tab to the engine whenever it (or what it depends on) changes.
  const activeTab = active;
  useEffect(() => {
    if (activeTab) void applyFilter(activeTab);
  }, [activeTab?.info.tabId, activeTab?.filter, activeTab?.filterSuspended, activeTab?.formatId, formats, applyFilter]); // eslint-disable-line react-hooks/exhaustive-deps
  const onFilterChange = useCallback(
    (filter: FilterSettings) => {
      if (activeId) dispatch({ type: "filterChanged", tabId: activeId, filter });
    },
    [activeId],
  );

  /** Right-click menu of a line: the text joins the include / exclude list of the filter (literal, any case). */
  const onFilterText = (list: "include" | "exclude", text: string): void => {
    if (!active) return;
    onFilterChange(addMatcher(active.filter, list, { pattern: text, isRegex: false, caseSensitive: false }));
    setNotice({ text: t("Filtre : {sign} « {text} »", { sign: list === "include" ? "+" : "−", text }), isError: false });
  };

  return (
    <div className="app">
      {zoom !== undefined && (
        <div className="toast info zoom-indicator" role="status">
          {t("Zoom : {n} %", { n: zoom })}
        </div>
      )}
      {Object.entries(opening).map(([id, o]) => (
        <div key={id} className="toast info opening" role="status">
          <span className="spinner" aria-hidden="true" />
          {t("Ouverture de {name}… {n} %", { name: o.name, n: Math.round(o.progress * 100) })}
        </div>
      ))}
      {active?.merged?.loading && (
        <div className="toast info opening" role="status">
          <span className="spinner" aria-hidden="true" />
          {t("Fusion des fichiers de l'onglet Tout… {n} lignes", { n: fmtNumber(active.total) })}
        </div>
      )}
      {notice && (
        <div className={notice.isError ? "toast" : "toast info"} role="alert" onClick={() => setNotice(undefined)}>
          {notice.text}
        </div>
      )}
      {rulesOpen && (
        <RulesEditor
          tab={rulesTab}
          onTab={setRulesTab}
          format={{
            resetKey: `${active?.info.tabId ?? ""}:${levelStatus}`,
            status: levelStatus,
            formatName: activeFormat?.format.name || activeFormat?.format.id,
            sample: rulesSample,
            takenIds: formats.map((f) => f.format.id),
            onSaved: (id) => {
              // the profile of the tab is proposed for its new format, and the formats are read again (detection follows)
              editRuleSet(editedSet.id, (set) => (set.formats.includes(id) ? set : { ...set, formats: [...set.formats, id] }));
              loadFormatsNow();
              setNotice({ text: t("Format enregistré"), isError: false });
            },
          }}
          sets={ruleSets}
          selectedId={editedSet.id}
          choice={profileChoice}
          autoName={autoSet?.name || autoSet?.id || "—"}
          onChoose={chooseProfile}
          formatOptions={formats.map((f) => ({ id: f.format.id, name: f.format.name || f.format.id }))}
          onToggleFormat={(formatId) =>
            editRuleSet(editedSet.id, (set) => ({
              ...set,
              formats: set.formats.includes(formatId) ? set.formats.filter((f) => f !== formatId) : [...set.formats, formatId],
            }))
          }
          onCreate={(name) => createRuleSet(name, editedSet, (id) => chooseProfile(id))}
          onExport={() => exportRuleSet(editedSet)}
          onImport={() => importRuleSet((id) => chooseProfile(id))}
          rules={editedSet.rules}
          errors={compiled.errors}
          onChange={(rules) => editRuleSet(editedSet.id, (set) => ({ ...set, rules }))}
          onReset={() =>
            editRuleSet(editedSet.id, (set) => ({
              ...set,
              rules: (createBuiltinRuleSets().find((b) => b.id === set.id) ?? createDefaultRuleSet()).rules,
            }))
          }
          onClose={() => setRulesOpen(false)}
        />
      )}
      {feedbackOpen && (
        <FeedbackPanel onClose={() => setFeedbackOpen(false)} onNotice={(text, isError) => setNotice({ text, isError })} />
      )}
      {notesOpen && <ReleaseNotesPanel current={window.cblLog.version} onClose={() => setNotesOpen(false)} />}
      {shortcutsOpen && <ShortcutsPanel onClose={() => setShortcutsOpen(false)} />}
      {settingsOpen && (
        <SettingsPanel
          onClose={() => setSettingsOpen(false)}
          onSaved={(next) => {
            settingsRef.current = next;
            setSettings(next);
            setNotice({ text: t("Configuration enregistrée"), isError: false });
          }}
        />
      )}
      {pendingClose && (
        <ConfirmClosePanel
          names={pendingClose.flatMap((id) => {
            const tab = state.tabs.find((t) => t.info.tabId === id);
            return tab ? [tabLabel(tab)] : [];
          })}
          onCancel={() => setPendingClose(undefined)}
          onConfirm={(dontAskAgain) => {
            for (const id of pendingClose) closeTab(id);
            setPendingClose(undefined);
            if (dontAskAgain) {
              const next: Settings = { ...settingsRef.current, confirmCloseTabs: false };
              settingsRef.current = next;
              setSettings(next);
              void window.cblLog.saveSettings(next).catch(() => undefined);
            }
          }}
        />
      )}
      {updateState && <UpdatePanel state={updateState} onClose={() => setUpdateState(null)} />}
      <div className="workspace">
      {dockerEnabled && dockerOpen && (
        <DockerPanel list={dockerList} openNames={new Set(state.tabs.flatMap((t) => (t.docker ? [t.docker.name] : [])))} onOpen={(names) => void openContainers(names)} onClose={() => setDockerOpen(false)} />
      )}
      <div className="main">
      {!active || !runtime ? (
        <main className="placeholder">
          <h1>cbl-log</h1>
          <p className="welcome-sub">{t("Suivez vos logs en direct")}</p>
          <div className="welcome-cards">
            <button type="button" className="welcome-card" onClick={() => void window.cblLog.openFileDialog().then(openPaths)}>
              <svg viewBox="0 0 64 64" width="72" height="72" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M16 6h24l12 12v38a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
                <path d="M40 6v12h12" />
                <path d="M22 30h20M22 38h20M22 46h12" />
              </svg>
              <span className="welcome-card-title">{t("Ouvrir un fichier…")}</span>
              <span className="welcome-card-hint">{t("Glissez-le ici ou Ctrl+O")}</span>
            </button>
            {dockerEnabled && (
              <button type="button" className="welcome-card" onClick={() => setDockerOpen(true)} disabled={dockerOpen}>
                <svg viewBox="0 0 24 24" width="72" height="72" fill="currentColor" className="welcome-docker" aria-hidden="true">
                  <path d="M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z" />
                </svg>
                <span className="welcome-card-title">{t("Conteneurs Docker…")}</span>
                <span className="welcome-card-hint">{t("Ctrl+Maj+D")}</span>
              </button>
            )}
          </div>
        </main>
      ) : (
        <>
          <TabBar
            tabs={state.tabs}
            activeId={activeId}
            onActivate={(tabId) => dispatch({ type: "activated", tabId })}
            onClose={closeTab}
            onCloseMany={closeMany}
            onRename={renameTab}
            onMove={(tabId, beforeId) => dispatch({ type: "moved", tabId, ...(beforeId ? { beforeId } : {}) })}
            onOpen={() => void window.cblLog.openFileDialog().then(openPaths)}
            docker={dockerEnabled ? { open: dockerOpen, onToggle: () => setDockerOpen((o) => !o) } : undefined}
            onOpenAll={!mergedTab && mergeCandidates.filter((c) => c.format).length >= 2 ? () => void openAllTab() : undefined}
          />
          {active.merged && (
            <MergedLegend
              sources={mergeCandidates.map<LegendSource>((c) => ({
                tabId: c.tab.info.tabId,
                label: tabLabel(c.tab),
                color: c.color,
                shown: !active.merged!.hidden.includes(c.tab.info.tabId),
                unavailable: c.format ? undefined : t("Format sans horodatage reconnu"),
              }))}
              onToggle={toggleMergedSource}
            />
          )}
          <div className="toprow">
            <SearchBar
              tabId={active.info.tabId}
              initial={active.search}
              status={status}
              focusRequest={searchFocus}
              textRequest={searchText}
              onQuery={(q) => void runSearch(q)}
              history={settings.searchHistorySize > 0 ? searchHistory.slice(0, settings.searchHistorySize) : undefined}
              onRemember={rememberSearch}
              onClearHistory={clearSearchHistory}
              onNext={() => void findHit("next")}
              onPrev={() => void findHit("prev")}
            />
            <FilterBar settings={active.filter} onChange={onFilterChange} focusRequest={filterFocus} error={filterProgress?.error} />
            <LevelPills filter={active.filter} status={levelStatus} onChange={onFilterChange} onHelp={() => {
                setRulesTab("profile");
                setRulesOpen(true);
              }} />
          </div>
          {active.state !== "following" && !(active.docker && active.state === "stopped") && (
            <div className={`banner banner-${active.state}`} role="status">
              {active.docker
                ? (active.message ?? (active.state === "waiting" ? t("En attente de Docker…") : t("Erreur de lecture du conteneur.")))
                : active.state === "missing"
                  ? t("Fichier absent, en attente…")
                  : active.message ?? t("Erreur de lecture du fichier.")}
            </div>
          )}
          <LogViewport
            key={viewportKey}
            cache={filtered && filterCache ? filterCache : runtime.cache}
            total={filtered ? shownMatches : shownFileRows}
            base={filtered ? filterBase : active.clearedBefore}
            marks={filtered ? filteredMarks(active.marks) : active.marks}
            highlight={highlight}
            format={activeFormat}
            filtered={filtered}
            reveal={reveal?.forKey === currentViewKey ? reveal : undefined}
            growing={filtered && !filterProgress?.done}
            busy={viewBusy}
            currentMatchRow={active.search?.current?.row}
            matchDensity={matchDensity}
            anchorLine={anchor?.tabId === active.info.tabId && (!filtered || active.filterSuspended) ? anchor.line : undefined}
            onRowDoubleClick={
              active.merged
                ? openInSource
                : filtered && !active.filterSuspended
                  ? showInContext
                  : mergedTab?.merged?.sources.some((s) => s.tabId === active.info.tabId)
                    ? (row) => void openInAll(row)
                    : undefined
            }
            rowActionLabel={active.merged ? t("Ouvrir la ligne dans son fichier") : filtered && !active.filterSuspended ? t("Voir la ligne dans son contexte") : t("Voir la ligne dans l'onglet Tout")}
            onSearchText={(text) => setSearchText((prev) => ({ text, nonce: (prev?.nonce ?? 0) + 1 }))}
            onFilterText={onFilterText}
            onGotoLine={filtered ? (line) => void gotoFileLine(line) : undefined}
            onGotoTime={activeFormat?.format.timestamp ? gotoTime : undefined}
            sources={active.merged?.sources.map((s) => ({ label: s.label, color: mergeCandidates.find((c) => c.tab.info.tabId === s.tabId)?.color ?? "#8e8e93" }))}
            fileRows={active.total}
            viewRowRef={filtered ? filteredViewRow : viewRow}
            fetchRows={fetchRows}
            onNotice={onNotice}
            fontFamily={settings.viewer.fontFamily}
            fontSize={settings.viewer.fontSize}
            showLineNumbers={settings.viewer.showLineNumbers}
            follow={active.follow && !pausedAt}
            initialRow={filtered ? 0 : active.scrollRow}
            onFollowChange={onViewFollowChange}
            onLeave={filtered ? ignoreLeave : onLeave}
          />
          <StatusBar
            tab={active}
            onToggleFollow={() => {
              if (active.pausedAt) dispatch({ type: "resumed", tabId: active.info.tabId });
              onFollowChange(active.pausedAt ? true : !active.follow);
            }}
            pendingLines={pendingLines}
            onTogglePause={() => togglePauseRef.current()}
            onShowShortcuts={() => setShortcutsOpen(true)}
            onClear={() => dispatch({ type: "clear", tabId: active.info.tabId })}
            onUnclear={() => dispatch({ type: "unclear", tabId: active.info.tabId })}
            onEditRules={() => {
              // the red dot of an unknown format leads to where it is described
              setRulesTab(levelStatus === "unknown" ? "profile" : "rules");
              setRulesOpen(true);
            }}
            dark={dark}
            profiles={ruleSets.map((s) => ({ id: s.id, name: s.name }))}
            profileChoice={profileChoice}
            autoProfileName={autoSet?.name || autoSet?.id || "—"}
            onProfileChange={chooseProfile}
            formatName={activeFormat?.format.name || activeFormat?.format.id}
            formatUnknown={levelStatus === "unknown"}
            onToggleTheme={toggleTheme}
            onEncodingChange={(encoding) => void reopenWithEncoding(active.info.tabId, encoding)}
            canFoldTraces={activeFormat?.format.continuation === "not-line"}
            onFilterChange={onFilterChange}
            filterSuspended={!!active.filterSuspended}
            hasFilter={toLineFilter(active.filter, !!activeFormat, activeFormat?.format.continuation === "not-line") !== null}
            onToggleFilterView={toggleFilterView}
            history={
              active.docker
                ? {
                    status: dockerStatusText(active.state, dockerList?.containers.find((c) => c.name === active.docker?.name)),
                    title: `${active.docker.context}/${active.docker.name}\n${t("Copie locale : {path}", { path: active.info.path })}`,
                    moreTitle: t("Remonter plus loin dans l'historique du conteneur (×10 ; la copie locale est reconstruite)"),
                    loading: loadingMore.has(active.info.tabId),
                    onLoadMore: () => void loadMoreHistory(active.info.tabId),
                  }
                : active.merged
                  ? {
                      status: active.merged.window.complete ? t("Tout l'historique des fichiers") : t("Fenêtre : {n} dernières lignes du fichier le plus actif", { n: fmtNumber(active.merged.window.lines) }),
                      title: t("L'onglet Tout démarre à une heure commune à tous les fichiers, pour ne pas les lire en entier"),
                      moreTitle: t("Remonter plus loin dans l'historique (×10, puis tout) : les fichiers sont fusionnés à nouveau"),
                      loading: loadingMore.has(active.info.tabId),
                      ...(active.merged.window.complete ? {} : { onLoadMore: () => void loadMoreMerged() }),
                    }
                  : undefined
            }
            filterShown={filtered && filterProgress ? { matches: filterProgress.matches, done: filterProgress.done } : undefined}
          />
        </>
      )}
      </div>
      </div>
    </div>
  );
}
