import { contextBridge, ipcRenderer, webUtils } from "electron";
import type { CblLogApi } from "./api";

const api: CblLogApi = {
  version: "3.6.0",
  openFileDialog: () => ipcRenderer.invoke("dialog:open-files") as Promise<string[]>,
  onOpenFiles: (cb) => {
    const listener = (_event: unknown, paths: string[]): void => cb(paths);
    ipcRenderer.on("files:open", listener);
    return () => {
      ipcRenderer.off("files:open", listener);
    };
  },
  getPathForFile: (file) => webUtils.getPathForFile(file),
  notifyReady: () => ipcRenderer.send("renderer:ready"),
  addRecentFile: (path) => ipcRenderer.invoke("recent:add", path) as Promise<string | undefined>,
  renameRecentFile: (path, name) => ipcRenderer.invoke("recent:rename", path, name) as Promise<void>,
  focusWindow: () => ipcRenderer.send("window:focus"),
  loadSearchHistory: () => ipcRenderer.invoke("search-history:get") as ReturnType<CblLogApi["loadSearchHistory"]>,
  saveSearchHistory: (list) => ipcRenderer.invoke("search-history:set", list) as Promise<void>,
  showFileContextMenu: (path) => ipcRenderer.invoke("file:context-menu", path) as Promise<void>,
  onArchiveDesignated: (cb) => {
    const listener = (_event: unknown, path: string, archive: string): void => cb(path, archive);
    ipcRenderer.on("archive:designated", listener);
    return () => {
      ipcRenderer.off("archive:designated", listener);
    };
  },
  loadRuleSets: () => ipcRenderer.invoke("rules:load") as ReturnType<CblLogApi["loadRuleSets"]>,
  saveRuleSet: (set) => ipcRenderer.invoke("rules:save", set) as Promise<void>,
  exportRuleSet: (set) => ipcRenderer.invoke("rules:export", set) as ReturnType<CblLogApi["exportRuleSet"]>,
  importRuleSet: () => ipcRenderer.invoke("rules:import") as ReturnType<CblLogApi["importRuleSet"]>,
  loadSettings: () => ipcRenderer.invoke("settings:load") as ReturnType<CblLogApi["loadSettings"]>,
  saveSettings: (settings) => ipcRenderer.invoke("settings:save", settings) as Promise<void>,
  readSettingsText: () => ipcRenderer.invoke("settings:read-text") as ReturnType<CblLogApi["readSettingsText"]>,
  saveSettingsText: (text) => ipcRenderer.invoke("settings:save-text", text) as ReturnType<CblLogApi["saveSettingsText"]>,
  revealSettingsFile: () => ipcRenderer.invoke("settings:reveal") as Promise<void>,
  onOpenSettings: (cb) => {
    const listener = (): void => cb();
    ipcRenderer.on("settings:open", listener);
    return () => {
      ipcRenderer.off("settings:open", listener);
    };
  },
  loadSession: () => ipcRenderer.invoke("session:load") as ReturnType<CblLogApi["loadSession"]>,
  saveSession: (session) => ipcRenderer.invoke("session:save", session) as Promise<void>,
  loadFormats: () => ipcRenderer.invoke("formats:load") as ReturnType<CblLogApi["loadFormats"]>,
  saveFormat: (format) => ipcRenderer.invoke("formats:save", format) as ReturnType<CblLogApi["saveFormat"]>,
  revealFormatsFolder: () => ipcRenderer.invoke("formats:reveal") as ReturnType<CblLogApi["revealFormatsFolder"]>,
  onOpenFeedback: (cb) => {
    const listener = (): void => cb();
    ipcRenderer.on("feedback:open", listener);
    return () => {
      ipcRenderer.off("feedback:open", listener);
    };
  },
  feedbackStatus: () => ipcRenderer.invoke("feedback:status") as ReturnType<CblLogApi["feedbackStatus"]>,
  submitFeedback: (draft) => ipcRenderer.invoke("feedback:submit", draft) as ReturnType<CblLogApi["submitFeedback"]>,
  onOpenReleaseNotes: (cb) => {
    const listener = (): void => cb();
    ipcRenderer.on("notes:open", listener);
    return () => {
      ipcRenderer.off("notes:open", listener);
    };
  },
  onOpenShortcuts: (cb) => {
    const listener = (): void => cb();
    ipcRenderer.on("shortcuts:open", listener);
    return () => {
      ipcRenderer.off("shortcuts:open", listener);
    };
  },
  onUpdateState: (cb) => {
    const listener = (_event: unknown, state: Parameters<typeof cb>[0]): void => cb(state);
    ipcRenderer.on("update:state", listener);
    return () => {
      ipcRenderer.off("update:state", listener);
    };
  },
  updateAction: (action) => ipcRenderer.send("update:action", action),
  onZoomChanged: (cb) => {
    const listener = (_event: unknown, percent: number): void => cb(percent);
    ipcRenderer.on("zoom:changed", listener);
    return () => {
      ipcRenderer.off("zoom:changed", listener);
    };
  },
  onConfigChanged: (cb) => {
    const listener = (_event: unknown, kind: "settings" | "rules" | "formats"): void => cb(kind);
    ipcRenderer.on("config:changed", listener);
    return () => {
      ipcRenderer.off("config:changed", listener);
    };
  },
};

contextBridge.exposeInMainWorld("cblLog", api);
// Interface language, read by @cbl-log/shared/i18n before any module of the page runs.
contextBridge.exposeInMainWorld("cblLogLang", ipcRenderer.sendSync("language:get") as string);

// contextBridge cannot transfer a MessagePort: relay it to the page with window.postMessage.
ipcRenderer.on("engine-port", (event) => {
  window.postMessage({ type: "cbl-log:engine-port" }, "*", event.ports);
});
