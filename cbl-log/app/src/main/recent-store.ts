// recent.json in the user data folder: files opened lately, most recent first. Kept apart from
// settings.json so that adding a file does not look like a settings edit. Never fatal: an unusable
// file is reported and ignored.
import { join } from "node:path";
import { emptyRecent, MAX_RECENT_FILES, parseRecent, type Recent, type RecentFile } from "@cbl-log/shared";
import { pathKey } from "../renderer/files/path-key";
import { loadJson, type Loaded } from "./config-store";
import { writeJsonAtomic } from "./json-file";

export const loadRecent = (dir: string): Promise<Loaded<Recent>> => loadJson(join(dir, "recent.json"), "recent.json", parseRecent, emptyRecent);

export const saveRecent = (dir: string, recent: Recent): Promise<string> => writeJsonAtomic(join(dir, "recent.json"), recent);

/** `path` moved (or added) at the head of `files`, without duplicates (Windows paths are case-insensitive); its name is kept. */
export function withRecentFile(files: readonly RecentFile[], path: string, max = MAX_RECENT_FILES): RecentFile[] {
  const key = pathKey(path);
  const name = files.find((f) => pathKey(f.path) === key)?.customName;
  return [{ path, ...(name ? { customName: name } : {}) }, ...files.filter((f) => pathKey(f.path) !== key)].slice(0, max);
}

export function withoutRecentFile(files: readonly RecentFile[], path: string): RecentFile[] {
  const key = pathKey(path);
  return files.filter((f) => pathKey(f.path) !== key);
}

/** The name the user gave to `path` (empty = back to the file name), in place; a file not listed is left out. */
export function withRecentName(files: readonly RecentFile[], path: string, name: string): RecentFile[] {
  const key = pathKey(path);
  const trimmed = name.trim();
  return files.map((f) => {
    if (pathKey(f.path) !== key) return f;
    const { customName: _previous, ...rest } = f;
    return trimmed ? { ...rest, customName: trimmed } : rest;
  });
}

export const recentName = (files: readonly RecentFile[], path: string): string | undefined => {
  const key = pathKey(path);
  return files.find((f) => pathKey(f.path) === key)?.customName;
};

/** Label of a recent file in the menu: the user's name with the path beside it, else the path. */
export function recentLabel(file: RecentFile): string {
  return file.customName ? `${file.customName}   (${file.path})` : file.path;
}
