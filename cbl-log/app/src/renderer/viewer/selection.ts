import type { Row } from "@cbl-log/shared";

/** Most rows one copy may fetch (guards against Ctrl+A on a multi-million-line file). */
export const MAX_COPY_ROWS = 200_000;

/** Clipboard text: one line per row, optionally prefixed with the 1-based line number and a tab. */
export function formatRows(rows: readonly Row[], withLineNumbers: boolean): string {
  return rows.map((row) => (withLineNumbers ? `${row.lineNo + 1}\t${row.text}` : row.text)).join("\n");
}

/**
 * A place in the text of the view: a row (of the cache, `base` included) and a column (offset in the
 * row's text, `0..length`, a caret position between two characters).
 */
export interface TextPos {
  row: number;
  col: number;
}

/**
 * Text selection of the viewer. It is kept as positions rather than as a DOM range, because the view
 * is virtualized: rows scrolled out of the window leave the DOM, and a browser selection anchored in
 * them would be lost (no selecting beyond the visible lines).
 */
export interface TextSelection {
  /** Where the selection started (mouse down). */
  anchor: TextPos;
  /** Where it ends (follows the pointer while dragging). */
  focus: TextPos;
}

export function comparePos(a: TextPos, b: TextPos): number {
  return a.row - b.row || a.col - b.col;
}

/** Start and end of a selection, in reading order. */
export function ordered(sel: TextSelection): { start: TextPos; end: TextPos } {
  return comparePos(sel.anchor, sel.focus) <= 0 ? { start: sel.anchor, end: sel.focus } : { start: sel.focus, end: sel.anchor };
}

export function isCollapsed(sel: TextSelection | undefined): boolean {
  return !sel || comparePos(sel.anchor, sel.focus) === 0;
}

export function isMultiline(sel: TextSelection): boolean {
  return sel.anchor.row !== sel.focus.row;
}

/** The position lies inside the selection (bounds included). */
export function containsPos(sel: TextSelection, pos: TextPos): boolean {
  const { start, end } = ordered(sel);
  return comparePos(start, pos) <= 0 && comparePos(pos, end) <= 0;
}

/**
 * Part of `row` the selection covers: columns `[from, to)` of its text, and `eol` when the selection
 * goes on to the next row (its line break is selected). Undefined when the row has nothing selected.
 */
export function rowSpan(sel: TextSelection | undefined, row: number, length: number): { from: number; to: number; eol: boolean } | undefined {
  if (isCollapsed(sel)) return undefined;
  const { start, end } = ordered(sel!);
  if (row < start.row || row > end.row) return undefined;
  const from = row === start.row ? Math.min(start.col, length) : 0;
  const to = row === end.row ? Math.min(end.col, length) : length;
  const eol = row < end.row;
  return from < to || eol ? { from, to: Math.max(from, to), eol } : undefined;
}

/** Number of rows a selection spans. */
export function rowCount(sel: TextSelection): number {
  const { start, end } = ordered(sel);
  return end.row - start.row + 1;
}

/**
 * Selected text. `rows` are the rows from the start row to the end row of the selection; with line
 * numbers, each line is prefixed with its 1-based line number and a tab (as a whole-row copy is).
 */
export function selectionText(sel: TextSelection, rows: readonly Row[], withLineNumbers = false): string {
  const { start } = ordered(sel);
  return rows
    .map((row, i) => {
      const span = rowSpan(sel, start.row + i, row.text.length);
      const text = span ? row.text.slice(span.from, span.to) : "";
      return withLineNumbers ? `${row.lineNo + 1}\t${text}` : text;
    })
    .join("\n");
}

/** Cuts colored segments at the selection bounds `[from, to)`, flagging the selected pieces. */
export function splitSegments<T extends { text: string }>(segments: readonly T[], from: number, to: number): (T & { selected: boolean })[] {
  const out: (T & { selected: boolean })[] = [];
  let at = 0;
  for (const seg of segments) {
    const segEnd = at + seg.text.length;
    const cuts = [at, Math.min(Math.max(from, at), segEnd), Math.min(Math.max(to, at), segEnd), segEnd];
    for (let k = 0; k < 3; k++) {
      const a = cuts[k]!;
      const b = cuts[k + 1]!;
      if (b > a) out.push({ ...seg, text: seg.text.slice(a - at, b - at), selected: k === 1 });
    }
    at = segEnd;
  }
  return out;
}
