import { describe, expect, it } from "vitest";
import { containsPos, formatRows, isCollapsed, ordered, rowSpan, selectionText, splitSegments } from "./selection";

const row = (lineNo: number, text: string) => ({ lineNo, text, truncated: false });

describe("selection", () => {
  it("formats rows without line numbers", () => {
    expect(formatRows([row(0, "a"), row(1, "b")], false)).toBe("a\nb");
  });

  it("formats rows with 1-based line numbers and a tab", () => {
    expect(formatRows([row(41, "a"), row(42, "b")], true)).toBe("42\ta\n43\tb");
  });

  it("returns an empty string for no rows", () => {
    expect(formatRows([], true)).toBe("");
  });
});

describe("text selection model", () => {
  const sel = (ar: number, ac: number, fr: number, fc: number) => ({ anchor: { row: ar, col: ac }, focus: { row: fr, col: fc } });

  it("keeps a selection dragged upwards in reading order", () => {
    expect(ordered(sel(5, 2, 1, 3))).toEqual({ start: { row: 1, col: 3 }, end: { row: 5, col: 2 } });
  });

  it("covers the part of each row between the bounds, line breaks included", () => {
    const s = sel(10, 4, 12, 2);
    expect(rowSpan(s, 9, 20)).toBeUndefined();
    expect(rowSpan(s, 10, 20)).toEqual({ from: 4, to: 20, eol: true });
    expect(rowSpan(s, 11, 0)).toEqual({ from: 0, to: 0, eol: true });
    expect(rowSpan(s, 12, 20)).toEqual({ from: 0, to: 2, eol: false });
    expect(rowSpan(sel(3, 1, 3, 1), 3, 20)).toBeUndefined();
  });

  it("extracts the text of a selection spanning rows far beyond any viewport", () => {
    const rows = Array.from({ length: 1000 }, (_, i) => row(i, `line ${i}`));
    const text = selectionText(sel(999, 4, 0, 5), rows);
    expect(text.startsWith("0\nline 1\n")).toBe(true);
    expect(text.endsWith("line 998\nline")).toBe(true);
    expect(text.split("\n")).toHaveLength(1000);
  });

  it("prefixes line numbers on demand", () => {
    expect(selectionText(sel(0, 2, 1, 3), [row(7, "abcdef"), row(8, "ghijkl")], true)).toBe("8\tcdef\n9\tghi");
  });

  it("tells whether a position lies in the selection", () => {
    expect(containsPos(sel(2, 5, 4, 1), { row: 3, col: 99 })).toBe(true);
    expect(containsPos(sel(2, 5, 4, 1), { row: 2, col: 4 })).toBe(false);
    expect(isCollapsed(sel(1, 1, 1, 1))).toBe(true);
    expect(isCollapsed(undefined)).toBe(true);
  });

  it("cuts colored segments at the selection bounds", () => {
    const out = splitSegments([{ text: "abc", fg: "red" }, { text: "def" }], 2, 4);
    expect(out).toEqual([
      { text: "ab", fg: "red", selected: false },
      { text: "c", fg: "red", selected: true },
      { text: "d", selected: true },
      { text: "ef", selected: false },
    ]);
  });
});
