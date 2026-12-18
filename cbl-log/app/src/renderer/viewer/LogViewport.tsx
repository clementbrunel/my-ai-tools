import "./LogViewport.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import type { CompiledFormat, Row } from "@cbl-log/shared";
import type { GotoTimeResult } from "../formats/goto-time";
import { computeRowLevels } from "../formats/row-levels";
import type { HighlightResult } from "../highlight/highlight";
import type { PageCache } from "./page-cache";
import { marksByRow, rollMarkLabel, type RollMark } from "./roll-mark";
import { ContextMenu, type MenuItem } from "./ContextMenu";
import { MatchMarkers } from "./MatchMarkers";
import { comparePos, containsPos, formatRows, isCollapsed, isMultiline, MAX_COPY_ROWS, ordered, rowCount, rowSpan, selectionText, splitSegments, type TextPos, type TextSelection } from "./selection";
import { columnAt, wordAt } from "./text-target";
import { selectionStopsFollow, shouldPinToEnd } from "./follow";
import { isAtBottom, isScaled, contentHeight, rowToScrollTop, scrollTopToRow, scrollTopToRowFloat, visibleRange } from "./viewport-math";
import { DEFAULT_FONT_SIZE, fmtNumber, fontStack, rowHeightFor } from "@cbl-log/shared";
import { t } from "@cbl-log/shared";

// Rows rendered beyond the viewport on each side: the window scrolls natively with the content, so a
// generous margin keeps the edges covered between two React renders.
const OVERSCAN = 40;
const COPY_CHUNK = 2000;

interface Props {
  cache: PageCache;
  /** Real number of rows in the file. */
  total: number;
  /** Rows before this one are hidden ("clear"); line numbers stay those of the file. */
  base: number;
  marks: readonly RollMark[];
  /** Detected log format: gives each row a level marker (continuation lines inherit it). */
  format?: CompiledFormat | undefined;
  /**
   * The rows are those of a filtered view: `total` counts the retained lines, a row's position is not
   * its line number (`row.lineNo`, shown in the gutter) and its level comes with it from the engine.
   */
  filtered?: boolean | undefined;
  /** Colors a line according to the active highlighting rules. */
  highlight(text: string): HighlightResult;
  follow: boolean;
  /**
   * Scroll to `row` (a row of this view) whenever `nonce` changes: centered (search results) or put at
   * the top (keeping the position when the view changes).
   */
  reveal?: { row: number; nonce: number; align?: "center" | "top" } | undefined;
  /**
   * The view is still growing from its start (filter scan in progress): a reveal beyond its current end
   * waits for the row to arrive instead of landing on the end (which would switch follow mode on and pin
   * the view to the scan front, blank until the scan ends).
   */
  growing?: boolean | undefined;
  /** The view is being rebuilt by a filter ("filter") or a search is running ("search"): a loader is shown over the rows. */
  busy?: "filter" | "search" | undefined;
  /** Line number of the current search match (outlined). */
  currentMatchRow?: number | undefined;
  /**
   * Matches found so far in equal slices of the whole view, top to bottom: drawn as markers over the
   * scrollbar, so that one sees where the occurrences lie in the file.
   */
  matchDensity?: readonly number[] | undefined;
  /** Line number the user asked to see in context (outlined). */
  anchorLine?: number | undefined;
  /** Double-click on the gutter of a line / "context" entry of its menu (e.g. filtered view: show it among the others). */
  onRowDoubleClick?: ((row: Row) => void) | undefined;
  /** Label of that action in the right-click menu. */
  rowActionLabel?: string | undefined;
  /** Right-click menu: search this text (the search bar takes it, literally). */
  onSearchText?: ((text: string) => void) | undefined;
  /** Right-click menu: add this text to the include / exclude list of the filter. */
  onFilterText?: ((list: "include" | "exclude", text: string) => void) | undefined;
  /** Filtered view: go to a line number of the file (the view finds where it falls). */
  onGotoLine?: ((line: number) => void) | undefined;
  /** "Go to" accepts a time too when the format has timestamps: resolves to the 1-based line of the file. */
  onGotoTime?: ((text: string) => Promise<GotoTimeResult>) | undefined;
  /** "All" tab: label and colour of each source, indexed by `Row.source`. */
  sources?: { label: string; color: string }[] | undefined;
  /** Number of lines of the file, for the "go to line" range of a filtered view. */
  fileRows?: number | undefined;
  /** Receives the first visible row, so the search can start from where the user is. */
  viewRowRef?: { current: number };
  /** First row to show (relative to `base`) when the viewport mounts with follow off. */
  initialRow: number;
  onFollowChange(follow: boolean): void;
  /** Called when the viewport is left (tab switch / close) with its first visible row (relative to `base`). */
  onLeave(row: number): void;
  /** Reads rows straight from the engine, for copying selections that are not in the page cache. */
  fetchRows(first: number, count: number): Promise<Row[]>;
  onNotice(text: string, isError?: boolean): void;
  /** Font of the rows (settings.viewer); absent = Consolas. */
  fontFamily?: string | undefined;
  /** Font size of the rows in px (settings.viewer); the row height follows. */
  fontSize?: number | undefined;
  /** Line numbers in the gutter (settings.viewer); default shown. */
  showLineNumbers?: boolean | undefined;
}

/** Virtualized, fixed-height-row view of a tab's lines. Follow mode keeps the end in view. */
export function LogViewport({ cache, total: realTotal, base, marks, format, filtered = false, highlight, follow, reveal, growing = false, busy, currentMatchRow, matchDensity, anchorLine, onRowDoubleClick, rowActionLabel, onSearchText, onFilterText, onGotoLine, onGotoTime, sources, fileRows, viewRowRef, initialRow, onFollowChange, onLeave, fetchRows, onNotice, fontFamily, fontSize = DEFAULT_FONT_SIZE, showLineNumbers = true }: Props) {
  const rowHeight = rowHeightFor(fontSize);
  // Following a growing file: show only the rows the cache can already give. The new lines are being
  // fetched; rendering them now would paint blank rows at the bottom that fill in a moment later.
  const shownTotal = follow ? cache.readableEnd(realTotal) : realTotal;
  const total = Math.max(0, shownTotal - base);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  /** Size of the native scrollbars, to lay the match markers over the vertical one. */
  const [bars, setBars] = useState({ w: 0, h: 0 });
  const [gotoOpen, setGotoOpen] = useState(false);
  /** Ctrl+A: every row of the view is selected (for copying; text selection itself is the browser's). */
  const [allSelected, setAllSelected] = useState(false);
  /**
   * Text selection (mouse drag, double / triple click), kept as row/column positions rather than as the
   * browser's DOM selection: rows leave the DOM as they scroll out of the virtualized window, which
   * would lose a native selection — it could then never extend beyond the visible lines.
   */
  const [selection, setSelectionState] = useState<TextSelection | undefined>();
  const selectionRef = useRef<TextSelection | undefined>(undefined);
  const setSelection = useCallback((next: TextSelection | undefined) => {
    const prev = selectionRef.current;
    if (prev === next || (prev && next && comparePos(prev.anchor, next.anchor) === 0 && comparePos(prev.focus, next.focus) === 0)) return;
    selectionRef.current = next;
    setSelectionState(next);
  }, []);
  /** Mouse drag in progress: last pointer position (outside the viewport, it scrolls toward it). */
  const drag = useRef<{ x: number; y: number; frame: number } | undefined>(undefined);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | undefined>();
  /** Bumped on every cache change, so that pages the cache dropped (invalidated in flight) are asked again. */
  const [cacheVersion, rerender] = useReducer((n: number) => n + 1, 0);
  /** Real scroll position, updated on every scroll event (the `scrollTop` state only moves when the window must). */
  const scrollTopRef = useRef(0);
  const renderedRow = useRef(0);
  /** The user scrolled away from the bottom; follow mode must not pull the view back before React catches up. */
  const userUnpinned = useRef(false);
  const wasFollowing = useRef(follow);
  const latest = useRef({ viewportHeight: 0, total, follow, initialRow, allSelected, base, realTotal, filtered, rowHeight });
  latest.current = { viewportHeight, total, follow, initialRow, allSelected, base, realTotal, filtered, rowHeight };

  /** Re-render the window around `top` (programmatic scrolls, and native scrolls that cross a row). */
  const commitScroll = useCallback((top: number) => {
    scrollTopRef.current = top;
    const { viewportHeight: vh, total: count, rowHeight: rh } = latest.current;
    renderedRow.current = scrollTopToRow(top, vh, count, rh);
    setScrollTop(top);
  }, []);
  const restored = useRef(false);
  const markAt = useMemo(() => marksByRow(marks), [marks]);

  useEffect(() => cache.subscribe(rerender), [cache]);

  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const measure = (): void => {
      setViewportHeight(el.clientHeight);
      setBars({ w: el.offsetWidth - el.clientWidth, h: el.offsetHeight - el.clientHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      const { viewportHeight: vh, total: count, rowHeight: rh } = latest.current;
      if (vh === 0) return; // never measured (StrictMode probe): keep the remembered row
      onLeave(scrollTopToRow(scrollTopRef.current, vh, count, rh));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Selected text (drag, double / triple click, right-click on a word) holds the view: follow is
  // switched off so that the button says so, and pressing it again goes back to the end.
  useEffect(() => {
    if (selectionStopsFollow(selection, latest.current.follow)) onFollowChange(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection]);

  // "Clear" moves the origin: the old selection no longer means anything.
  useEffect(() => {
    setAllSelected(false);
    setSelection(undefined);
  }, [base, cache, setSelection]);

  const range = visibleRange(scrollTop, viewportHeight, total, OVERSCAN, rowHeight);
  const levels = filtered
    ? Array.from({ length: range.count }, (_, i) => cache.getRow(base + range.first + i)?.level)
    : computeRowLevels(format, (row) => cache.getRow(row)?.text, base + range.first, range.count);
  if (viewRowRef) viewRowRef.current = base + scrollTopToRow(scrollTop, viewportHeight, total, rowHeight);

  /** A reveal whose row the growing view does not hold yet: applied once the row arrives. */
  const pendingReveal = useRef<{ row: number; align?: "center" | "top" | undefined } | undefined>(undefined);
  /** Scrolls to a reveal target; false (nothing done) while the row is beyond the end of a growing view. */
  const applyReveal = useCallback(
    (target: { row: number; align?: "center" | "top" | undefined }, canWait: boolean): boolean => {
      const el = scrollerRef.current;
      if (!el) return false;
      const { viewportHeight: vh, total: count, base: origin, rowHeight: rh } = latest.current;
      const wanted = Math.max(target.row - origin, 0);
      if (canWait && wanted >= count) return false;
      const relative = Math.min(wanted, Math.max(0, count - 1));
      const top = target.align === "top" ? relative : Math.max(0, relative - Math.floor(vh / rh / 2));
      el.scrollTop = rowToScrollTop(top, vh, count, rh);
      commitScroll(el.scrollTop);
      return true;
    },
    [commitScroll],
  );
  /** The user takes over the scroll position: a reveal still waiting must not yank the view later. */
  const dropPendingReveal = useCallback(() => {
    pendingReveal.current = undefined;
  }, []);

  // Reveal request: center the row (search hit) or put it at the top (view change).
  const revealNonce = reveal?.nonce;
  useLayoutEffect(() => {
    if (reveal === undefined) return;
    const target = { row: reveal.row, align: reveal.align };
    pendingReveal.current = applyReveal(target, growing) ? undefined : target;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealNonce]);

  // The view grew (or finished growing): apply the reveal that was waiting for its row.
  useLayoutEffect(() => {
    const target = pendingReveal.current;
    if (!target || viewportHeight === 0) return;
    if (follow) pendingReveal.current = undefined;
    else if (applyReveal(target, growing)) pendingReveal.current = undefined;
  }, [total, growing, follow, viewportHeight, applyReveal]);

  // New font size: keep the same first visible row (follow mode re-pins the end by itself).
  const previousRowHeight = useRef(rowHeight);
  useLayoutEffect(() => {
    const before = previousRowHeight.current;
    previousRowHeight.current = rowHeight;
    const el = scrollerRef.current;
    if (!el || before === rowHeight || viewportHeight === 0) return;
    const row = scrollTopToRow(scrollTopRef.current, viewportHeight, total, before);
    if (follow && !userUnpinned.current) el.scrollTop = el.scrollHeight - el.clientHeight;
    else el.scrollTop = rowToScrollTop(row, viewportHeight, total, rowHeight);
    commitScroll(el.scrollTop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowHeight]);

  // Keep the pages under the viewport loaded (the cache de-duplicates and prefetches neighbours).
  useEffect(() => {
    cache.request(base + range.first, range.count, realTotal);
  }, [cache, base, range.first, range.count, realTotal, cacheVersion]);

  // Follow mode: stick to the end whenever the content or the viewport size changes. The scroll
  // events this triggers land at the bottom, so they keep follow on instead of switching it off.
  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el || viewportHeight === 0) return;
    const justEnabled = follow && !wasFollowing.current;
    wasFollowing.current = follow;
    if (shouldPinToEnd({ follow, justEnabled, userUnpinned: userUnpinned.current, dragging: !!drag.current })) {
      userUnpinned.current = false;
      el.scrollTop = el.scrollHeight - el.clientHeight;
      commitScroll(el.scrollTop);
    } else if (!follow && !restored.current) {
      el.scrollTop = rowToScrollTop(latest.current.initialRow, viewportHeight, total, rowHeight);
      commitScroll(el.scrollTop);
    }
    restored.current = true;
  }, [follow, total, viewportHeight]);

  const onScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const { viewportHeight: vh, total: count, follow: isFollowing, rowHeight: rh } = latest.current;
    const top = el.scrollTop;
    scrollTopRef.current = top;
    // The window scrolls natively with the content: only re-render when another row comes into view
    // (or in scaled mode, where the window follows the scroll position continuously).
    if (isScaled(count, rh) || scrollTopToRow(top, vh, count, rh) !== renderedRow.current) commitScroll(top);
    const bottom = isAtBottom(top, vh, count, rh);
    userUnpinned.current = !bottom;
    if (bottom !== isFollowing) onFollowChange(bottom);
  }, [onFollowChange, commitScroll]);

  const scrollToRow = useCallback((row: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    pendingReveal.current = undefined;
    const { viewportHeight: vh, total: count, rowHeight: rh } = latest.current;
    el.scrollTop = rowToScrollTop(Math.min(Math.max(row, 0), Math.max(0, count - 1)), vh, count, rh);
  }, []);

  const scrollToEnd = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    pendingReveal.current = undefined;
    onFollowChange(true);
    el.scrollTop = el.scrollHeight - el.clientHeight;
  }, [onFollowChange]);

  /** Rows `[first, first + count)`, from the cache when it has them all, else from the engine. */
  const readRows = useCallback(
    async (first: number, count: number): Promise<Row[]> => {
      const cached: Row[] = [];
      for (let r = first; r < first + count; r++) {
        const row = cache.getRow(r);
        if (!row) break;
        cached.push(row);
      }
      if (cached.length === count) return cached;
      const rows: Row[] = [];
      for (let from = first; from < first + count; from += COPY_CHUNK) {
        rows.push(...(await fetchRows(from, Math.min(COPY_CHUNK, first + count - from))));
      }
      return rows;
    },
    [cache, fetchRows],
  );

  /**
   * Copies rows `[first, first + count)` as `format` writes them, within MAX_COPY_ROWS. The number of
   * lines copied is announced for a whole-view copy, or as soon as there are several.
   */
  const copyRows = useCallback(
    async (first: number, count: number, format: (rows: Row[]) => string, withLineNumbers: boolean, announce: boolean) => {
      if (count <= 0) return;
      if (count > MAX_COPY_ROWS) {
        onNotice(t("Sélection trop grande pour la copie (max {n} lignes).", { n: fmtNumber(MAX_COPY_ROWS) }), true);
        return;
      }
      try {
        const rows = await readRows(first, count);
        await navigator.clipboard.writeText(format(rows));
        if (announce || rows.length > 1) {
          const n = fmtNumber(rows.length);
          onNotice(withLineNumbers ? t("{n} ligne(s) copiée(s) avec numéros.", { n }) : t("{n} ligne(s) copiée(s).", { n }));
        }
      } catch (err) {
        onNotice(t("Copie impossible : {error}", { error: err instanceof Error ? err.message : String(err) }), true);
      }
    },
    [readRows, onNotice],
  );

  /** Copies every row of the view (Ctrl+A then Ctrl+C). */
  const copyAll = useCallback(
    (withLineNumbers: boolean) => {
      const { base: first, realTotal: end } = latest.current;
      return copyRows(first, end - first, (rows) => formatRows(rows, withLineNumbers), withLineNumbers, true);
    },
    [copyRows],
  );

  /** Copies the text selection (with line numbers: each line prefixed with its number and a tab). */
  const copySelection = useCallback(
    (withLineNumbers: boolean) => {
      const sel = selectionRef.current;
      if (!sel || isCollapsed(sel)) return Promise.resolve();
      return copyRows(ordered(sel).start.row, rowCount(sel), (rows) => selectionText(sel, rows, withLineNumbers), withLineNumbers, false);
    },
    [copyRows],
  );

  /**
   * Text position under a point. The point is first brought back inside the viewport: while dragging
   * outside it, the selection extends to the edge row (which the auto-scroll keeps moving).
   */
  const posAt = useCallback(
    (x: number, y: number): TextPos | undefined => {
      const el = scrollerRef.current;
      const { total: count, base: origin } = latest.current;
      if (!el || count <= 0) return undefined;
      const box = el.getBoundingClientRect();
      const cx = Math.min(Math.max(x, box.left + 1), box.left + el.clientWidth - 1);
      const cy = Math.min(Math.max(y, box.top + 1), box.top + el.clientHeight - 1);
      const rowEl = document.elementFromPoint(cx, cy)?.closest<HTMLElement>(".log-row");
      if (!rowEl || !el.contains(rowEl)) {
        // No row drawn there: below the last line, or (fast auto-scroll) rows React has not rendered
        // yet. The scroll position tells which row it is.
        const { viewportHeight: vh, rowHeight: rh } = latest.current;
        const at = scrollTopToRowFloat(el.scrollTop, vh, count, rh) + (cy - box.top) / rh;
        if (at >= count) {
          const last = origin + count - 1;
          return { row: last, col: cache.getRow(last)?.text.length ?? 0 };
        }
        return { row: origin + Math.max(0, Math.floor(at)), col: 0 };
      }
      const row = Number(rowEl.dataset.row);
      const length = cache.getRow(row)?.text.length ?? 0;
      const logText = rowEl.querySelector(".log-text");
      if (!logText) return { row, col: 0 };
      const col = columnAt(cx, cy, logText);
      if (col !== undefined) return { row, col: Math.min(col, length) };
      // gutter, or past the end of the line
      return { row, col: cx < logText.getBoundingClientRect().left ? 0 : length };
    },
    [cache],
  );

  /** Word (double click) or whole line (triple click) around a position. */
  const unitAt = useCallback(
    (pos: TextPos, clientX: number, clientY: number, detail: number): TextSelection => {
      const length = cache.getRow(pos.row)?.text.length ?? 0;
      if (detail >= 3) return { anchor: { row: pos.row, col: 0 }, focus: { row: pos.row, col: length } };
      const logText = scrollerRef.current?.querySelector(`.log-row[data-row="${pos.row}"] .log-text`);
      const bounds = logText ? wordAt(clientX, clientY, logText) : undefined;
      return bounds ? { anchor: { row: pos.row, col: bounds[0] }, focus: { row: pos.row, col: bounds[1] } } : { anchor: pos, focus: pos };
    },
    [cache],
  );

  const stopDrag = useCallback(() => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = undefined;
  }, []);
  useEffect(() => stopDrag, [stopDrag]);

  /** Mouse down on a row's text: starts a selection, which the drag extends, scrolling past the viewport edges. */
  const onMouseDown = (e: React.MouseEvent): void => {
    dropPendingReveal(); // the user takes over (click, scrollbar drag)
    if (allSelected) setAllSelected(false);
    if (e.button !== 0) return;
    const target = e.target as Element;
    if (!target.closest(".log-row") || target.closest(".log-gutter")) return;
    const el = scrollerRef.current;
    if (!el) return;
    // the browser's own selection would be lost with the rows leaving the window: ours replaces it
    e.preventDefault();
    window.getSelection()?.removeAllRanges();
    el.focus({ preventScroll: true });
    const pos = posAt(e.clientX, e.clientY);
    if (!pos) return;
    const current = selectionRef.current;
    if (e.shiftKey && current) setSelection({ anchor: current.anchor, focus: pos });
    else if (e.detail >= 2) setSelection(unitAt(pos, e.clientX, e.clientY, e.detail));
    else setSelection({ anchor: pos, focus: pos });
    if (e.detail >= 2 && !e.shiftKey) return; // word / line: no drag

    stopDrag();
    const state = { x: e.clientX, y: e.clientY, frame: 0 };
    drag.current = state;
    const extend = (): void => {
      const sel = selectionRef.current;
      const focus = posAt(state.x, state.y);
      if (sel && focus) setSelection({ anchor: sel.anchor, focus });
    };
    // Auto-scroll while the pointer is beyond an edge, faster the further it is.
    const tick = (): void => {
      if (drag.current !== state) return;
      const box = el.getBoundingClientRect();
      const speed = (beyond: number): number => (beyond <= 0 ? 0 : Math.min(Math.ceil((beyond * beyond) / 60) + 2, 5000));
      const dy = speed(state.y - (box.top + el.clientHeight)) - speed(box.top - state.y);
      const dx = speed(state.x - (box.left + el.clientWidth)) - speed(box.left - state.x);
      if (dy !== 0) el.scrollTop += dy;
      if (dx !== 0) el.scrollLeft += dx;
      // pointer still inside: mousemove already extends, no need to hit-test every frame
      if (dy !== 0 || dx !== 0) extend();
      state.frame = requestAnimationFrame(tick);
    };
    const onMove = (ev: MouseEvent): void => {
      // button released where no mouseup reached us (outside the window): end the drag
      if (ev.buttons === 0) return onUp();
      state.x = ev.clientX;
      state.y = ev.clientY;
      extend();
    };
    function onUp(): void {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (drag.current === state) stopDrag();
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    state.frame = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const inInput = e.target instanceof HTMLInputElement;
      if (e.ctrlKey && e.key === "End") {
        e.preventDefault();
        scrollToEnd();
      } else if (e.ctrlKey && e.key === "Home") {
        e.preventDefault();
        scrollToRow(0);
      } else if (e.key === "End" && !e.ctrlKey && !e.altKey && !inInput) {
        e.preventDefault();
        scrollToEnd();
      } else if (e.ctrlKey && e.key.toLowerCase() === "g") {
        e.preventDefault();
        setGotoOpen(true);
      } else if (e.ctrlKey && e.key.toLowerCase() === "c" && !inInput && latest.current.allSelected) {
        e.preventDefault();
        void copyAll(e.shiftKey);
      } else if (e.ctrlKey && (e.key.toLowerCase() === "c" || e.key === "Insert") && !inInput && !isCollapsed(selectionRef.current) && !window.getSelection()?.toString()) {
        e.preventDefault();
        void copySelection(e.shiftKey);
      } else if (e.ctrlKey && e.key.toLowerCase() === "a" && !inInput) {
        e.preventDefault();
        const { base: origin, realTotal: end } = latest.current;
        window.getSelection()?.removeAllRanges();
        setSelection(undefined);
        if (end > origin) setAllSelected(true);
      } else if (e.key === "Escape" && !inInput) {
        setAllSelected(false);
        setSelection(undefined);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scrollToEnd, scrollToRow, copyAll, copySelection, setSelection]);

  const closeMenu = useCallback(() => setMenu(undefined), []);
  /** Right-click: aim at the text selection or the word under the pointer (highlighted), and offer what to do with it. */
  const onContextMenu = (e: React.MouseEvent): void => {
    const rowEl = (e.target as Element).closest<HTMLElement>(".log-row");
    if (!rowEl) return;
    e.preventDefault();
    const pos = posAt(e.clientX, e.clientY);
    let target = selectionRef.current;
    // text of a one-line selection: its row is under the pointer, so in the cache
    const lineText = (sel: TextSelection): string => {
      const row = cache.getRow(sel.anchor.row);
      return row ? selectionText(sel, [row]) : "";
    };
    const blank = !!target && !isMultiline(target) && lineText(target).trim() === "";
    if (!pos || isCollapsed(target) || blank || !containsPos(target!, pos)) {
      // no selection under the pointer: aim at the word there (and highlight it)
      const word = pos ? unitAt(pos, e.clientX, e.clientY, 2) : undefined;
      target = word && !isCollapsed(word) ? word : undefined;
      setSelection(target);
    }
    const row = cache.getRow(Number(rowEl.dataset.row));
    const items: MenuItem[] = [];
    if (target) {
      const multiline = isMultiline(target);
      const text = multiline ? "" : lineText(target);
      const oneLine = multiline ? t("Réservé à une sélection sur une seule ligne") : undefined;
      items.push({ label: t("Copier"), onSelect: () => void copySelection(false) });
      if (onSearchText) items.push({ label: t("Rechercher"), disabled: multiline, title: oneLine, onSelect: () => onSearchText(text) });
      if (onFilterText) {
        items.push({ label: t("Inclure dans le filtre"), disabled: multiline, title: oneLine, onSelect: () => onFilterText("include", text) });
        items.push({ label: t("Exclure du filtre"), disabled: multiline, title: oneLine, onSelect: () => onFilterText("exclude", text) });
      }
    }
    if (row && onRowDoubleClick) {
      if (items.length > 0) items.push("separator");
      items.push({ label: rowActionLabel ?? t("Voir la ligne dans son contexte"), onSelect: () => onRowDoubleClick(row) });
    }
    if (items.length > 0) setMenu({ x: e.clientX, y: e.clientY, items });
  };

  const rows = [];
  for (let i = range.first; i < range.first + range.count; i++) {
    const lineRow = base + i;
    const row = cache.getRow(lineRow);
    const mark = filtered ? undefined : markAt.get(lineRow);
    const colored = row ? highlight(row.text) : undefined;
    const classes = ["log-row"];
    if (mark) classes.push("roll-start");
    if (allSelected) classes.push("selected");
    const lineNo = filtered ? row?.lineNo : lineRow;
    // a row not loaded yet has no line number: it must not pass for an absent match / anchor
    if (lineNo !== undefined && lineNo === currentMatchRow) classes.push("current-match");
    if (lineNo !== undefined && lineNo === anchorLine) classes.push("anchor");
    const level = levels[i - range.first];
    if (level) classes.push(`lvl-${level}`);
    const span = row ? rowSpan(selection, lineRow, row.text.length) : undefined;
    const pieces = colored ? (span ? splitSegments(colored.segments, span.from, span.to) : colored.segments) : [];
    rows.push(
      <div
        className={classes.join(" ")}
        key={lineRow}
        data-row={lineRow}
        style={{
          height: rowHeight,
          ...(colored?.lineBg ? { backgroundColor: colored.lineBg } : {}),
          ...(colored?.lineFg ? { color: colored.lineFg } : {}),
        }}
      >
        <span
          className="log-gutter"
          {...(onRowDoubleClick ? { title: t("Double-clic : voir la ligne dans son contexte"), onDoubleClick: () => row && onRowDoubleClick(row) } : {})}
        >
          {row?.source !== undefined && sources?.[row.source] && (
            <span className="log-source" style={{ color: sources[row.source]!.color, boxShadow: `inset 3px 0 0 ${sources[row.source]!.color}` }}>
              {sources[row.source]!.label}
            </span>
          )}
          <span className="log-level">{level?.toUpperCase()}</span>
          {showLineNumbers && (filtered ? (row ? row.lineNo + 1 : "") : lineRow + 1)}
        </span>
        <span className={span?.eol ? "log-text sel-eol" : "log-text"}>
          {pieces.map((seg, n) =>
            "selected" in seg && seg.selected ? (
              <span key={n} className="sel" style={{ color: seg.fg }}>
                {seg.text}
              </span>
            ) : seg.fg || seg.bg ? (
              <span key={n} style={{ color: seg.fg, backgroundColor: seg.bg }}>
                {seg.text}
              </span>
            ) : (
              seg.text
            ),
          )}
          {row?.truncated ? <span className="log-ellipsis">…</span> : null}
          {row?.folded ? (
            <span className="fold-badge" title={t("Lignes repliées sous celle-ci (double-clic : voir le détail)")}>
              {row.folded > 1 ? t("▸ +{n} lignes", { n: fmtNumber(row.folded) }) : t("▸ +{n} ligne", { n: fmtNumber(row.folded) })}
            </span>
          ) : null}
        </span>
        {mark && <span className="roll-label">{rollMarkLabel(mark)}</span>}
      </div>,
    );
  }

  return (
    <div className="viewport-wrap">
      {busy && (
        <div className={`viewport-busy viewport-busy-${busy}`} role="status" aria-label={t("Chargement…")}>
          <span className="viewport-busy-spinner" aria-hidden="true" />
        </div>
      )}
      <div
        ref={scrollerRef}
        className={showLineNumbers ? "viewport" : "viewport no-line-numbers"}
        style={{ fontFamily: fontStack(fontFamily), fontSize, lineHeight: `${rowHeight}px` }}
        tabIndex={0} onScroll={onScroll} onContextMenu={onContextMenu} onWheel={dropPendingReveal} onKeyDown={dropPendingReveal} onMouseDown={onMouseDown}>
        <div className="viewport-spacer" style={{ height: contentHeight(total, rowHeight) }}>
          <div className="viewport-window" style={{ transform: `translateY(${range.top}px)` }}>
            {rows}
          </div>
        </div>
      </div>
      {matchDensity && <MatchMarkers density={matchDensity} bars={bars} />}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={closeMenu} />}
      {gotoOpen && (
        <GotoLine
          min={filtered ? 1 : base + 1}
          max={filtered ? Math.max(fileRows ?? 1, 1) : Math.max(realTotal, base + 1)}
          onClose={() => {
            setGotoOpen(false);
            scrollerRef.current?.focus();
          }}
          onGoto={(line) => {
            onFollowChange(false);
            if (filtered) onGotoLine?.(line);
            else scrollToRow(line - 1 - base);
          }}
          {...(onGotoTime ? { onGotoTime } : {})}
          onNotice={onNotice}
        />
      )}
    </div>
  );
}

function GotoLine({
  min,
  max,
  onGoto,
  onGotoTime,
  onNotice,
  onClose,
}: {
  min: number;
  max: number;
  onGoto(line: number): void;
  onGotoTime?: (text: string) => Promise<GotoTimeResult>;
  onNotice(text: string, isError?: boolean): void;
  onClose(): void;
}) {
  const [value, setValue] = useState("");
  return (
    <form
      className="goto"
      onSubmit={(e) => {
        e.preventDefault();
        if (onGotoTime && !/^\d*$/.test(value.trim())) {
          void onGotoTime(value).then((result) => {
            if ("line" in result) {
              onGoto(Math.min(Math.max(result.line, min), max));
              if (result.note) onNotice(result.note);
            } else onNotice(result.error, true);
          });
        } else {
          const line = Number.parseInt(value, 10);
          if (Number.isFinite(line)) onGoto(Math.min(Math.max(line, min), max));
        }
        onClose();
      }}
    >
      <label>
        {t("Aller à la ligne ({min}–{max})", { min, max })}
        {onGotoTime ? t(" ou à l'heure (10:02, 2026-10-14 10:02:11)") : ""}
        <input
          autoFocus
          inputMode={onGotoTime ? "text" : "numeric"}
          value={value}
          onChange={(e) => setValue(onGotoTime ? e.target.value : e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
          }}
          onBlur={onClose}
        />
      </label>
    </form>
  );
}
