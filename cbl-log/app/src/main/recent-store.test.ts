import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadRecent, recentLabel, recentName, saveRecent, withoutRecentFile, withRecentFile, withRecentName } from "./recent-store";
import { withRecentSearch } from "@cbl-log/shared";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tempDir = (): string => {
  const d = mkdtempSync(join(tmpdir(), "cbl-log-recent-"));
  dirs.push(d);
  return d;
};

const f = (path: string, customName?: string) => (customName ? { path, customName } : { path });

describe("recent files list", () => {
  it("puts the newest file first", () => {
    expect(withRecentFile([f("C:\\a.log"), f("C:\\b.log")], "C:\\c.log")).toEqual([f("C:\\c.log"), f("C:\\a.log"), f("C:\\b.log")]);
  });

  it("moves an already listed file to the head, ignoring case, keeping its name", () => {
    expect(withRecentFile([f("C:\\a.log"), f("C:\\b.log", "Prod")], "c:\\B.LOG")).toEqual([f("c:\\B.LOG", "Prod"), f("C:\\a.log")]);
  });

  it("caps the list", () => {
    expect(withRecentFile([f("a"), f("b"), f("c")], "d", 3)).toEqual([f("d"), f("a"), f("b")]);
  });

  it("removes a file", () => {
    expect(withoutRecentFile([f("C:\\a.log"), f("C:\\b.log")], "c:\\A.log")).toEqual([f("C:\\b.log")]);
  });

  it("names a file in place, and forgets the name when it is cleared", () => {
    const named = withRecentName([f("C:\\a.log"), f("C:\\b.log")], "c:\\b.LOG", "  Prod ");
    expect(named).toEqual([f("C:\\a.log"), f("C:\\b.log", "Prod")]);
    expect(recentName(named, "C:\\B.log")).toBe("Prod");
    expect(withRecentName(named, "C:\\b.log", "")).toEqual([f("C:\\a.log"), f("C:\\b.log")]);
    expect(withRecentName(named, "C:\\other.log", "X")).toEqual(named);
  });

  it("labels a named file with its path beside the name", () => {
    expect(recentLabel(f("C:\\a.log"))).toBe("C:\\a.log");
    expect(recentLabel(f("C:\\a.log", "Prod"))).toBe("Prod   (C:\\a.log)");
  });
});

describe("withRecentSearch", () => {
  const e = (pattern: string, isRegex = false) => ({ pattern, isRegex, caseSensitive: false, wholeWord: false });
  it("puts the search first without duplicates, capped", () => {
    expect(withRecentSearch([e("a"), e("b"), e("c")], e("b"), 3)).toEqual([e("b"), e("a"), e("c")]);
    expect(withRecentSearch([e("a"), e("b")], e("c"), 2)).toEqual([e("c"), e("a")]);
  });
  it("keeps the same text with other options apart", () => {
    expect(withRecentSearch([e("a")], e("a", true), 5)).toEqual([e("a", true), e("a")]);
  });
  it("keeps nothing when the history is disabled", () => {
    expect(withRecentSearch([e("a")], e("b"), 0)).toEqual([]);
  });
});

describe("recent store", () => {
  it("is empty when there is no file", async () => {
    expect(await loadRecent(tempDir())).toEqual({ value: { schemaVersion: 1, files: [], searches: [] } });
  });

  it("round-trips the list and the search history", async () => {
    const dir = tempDir();
    const searches = [{ pattern: "ERROR", isRegex: false, caseSensitive: true, wholeWord: false }];
    const files = [f("C:\\a.log", "Prod"), f("C:\\b.log")];
    await saveRecent(dir, { schemaVersion: 1, files, searches });
    expect((await loadRecent(dir)).value).toEqual({ schemaVersion: 1, files, searches });
  });

  it("reads a recent.json written before the names were kept", async () => {
    const dir = tempDir();
    writeFileSync(join(dir, "recent.json"), JSON.stringify({ schemaVersion: 1, files: ["C:\\a.log", "docker://default/api"] }));
    expect((await loadRecent(dir)).value.files).toEqual([f("C:\\a.log"), f("docker://default/api")]);
  });

  it("reads a recent.json written before the search history", async () => {
    const dir = tempDir();
    writeFileSync(join(dir, "recent.json"), JSON.stringify({ schemaVersion: 1, files: ["C:\\a.log"] }));
    expect((await loadRecent(dir)).value.searches).toEqual([]);
  });

  it("ignores an invalid file with a warning", async () => {
    const dir = tempDir();
    writeFileSync(join(dir, "recent.json"), "{ nope");
    const loaded = await loadRecent(dir);
    expect(loaded.value.files).toEqual([]);
    expect(loaded.warning).toMatch(/^recent\.json/);
  });
});
