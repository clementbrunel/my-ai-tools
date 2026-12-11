import { describe, expect, it } from "vitest";
import { selectionStopsFollow, shouldPinToEnd } from "./follow";

const ctx = { follow: true, justEnabled: false, userUnpinned: false, dragging: false };
const word = { anchor: { row: 3, col: 2 }, focus: { row: 3, col: 8 } };
const caret = { anchor: { row: 3, col: 2 }, focus: { row: 3, col: 2 } };

describe("shouldPinToEnd", () => {
  it("never pins when follow is off", () => {
    expect(shouldPinToEnd({ ...ctx, follow: false })).toBe(false);
    expect(shouldPinToEnd({ ...ctx, follow: false, justEnabled: true })).toBe(false);
  });

  it("pins incoming lines while following", () => {
    expect(shouldPinToEnd(ctx)).toBe(true);
  });

  it("does not pull the view back once the user scrolled away", () => {
    expect(shouldPinToEnd({ ...ctx, userUnpinned: true })).toBe(false);
  });

  it("does not move the rows under a mouse selection in progress", () => {
    expect(shouldPinToEnd({ ...ctx, dragging: true })).toBe(false);
  });

  it("always pins when follow is switched on explicitly", () => {
    expect(shouldPinToEnd({ ...ctx, justEnabled: true, userUnpinned: true })).toBe(true);
    expect(shouldPinToEnd({ ...ctx, justEnabled: true, dragging: true })).toBe(true);
  });
});

describe("selectionStopsFollow", () => {
  it("switches follow off for a selected word or block", () => {
    expect(selectionStopsFollow(word, true)).toBe(true);
  });

  it("keeps follow for a plain click (empty selection) or no selection", () => {
    expect(selectionStopsFollow(caret, true)).toBe(false);
    expect(selectionStopsFollow(undefined, true)).toBe(false);
  });

  it("does nothing when follow is already off", () => {
    expect(selectionStopsFollow(word, false)).toBe(false);
  });
});
