# claude-inbox

Chrome extension that adds an inbox to [claude.ai](https://claude.ai/code): every Claude Code thread
waiting for your answer, across all your projects, in one side panel.

Everything still runs on Anthropic's side. The extension only adds a panel on top of the web app.

## What it does

- A floating **Inbox · n** button (bottom right) shows how many threads are waiting for you.
- **Alt+Shift+I** (or the button; you can change the shortcut in the settings) opens the panel:
  - **En attente**: threads blocked on you, with the question they asked;
  - **Actifs**: threads waiting for you, running, or with new activity since your last visit;
  - **Terminés**: finished threads you have seen. New activity brings them back to **Actifs**;
  - **Archivés**: archived threads, and those marked as resolved in their project;
  - a blue number on **En attente** and **Actifs** counts what is new in it: threads that finished or asked you something
    since you last opened them, and running threads you have not opened yet, each marked with a blue dot;
  - **Tâches planifiées**, at the top of each tab: your scheduled tasks. The runs of a task are one entry with their number
    (**×12**): it opens the latest run, and the number lists them all (in **En attente**, each waiting run is listed on its own).
    A task is in **Terminés** when all its runs are finished and you have opened the latest one, else in **Actifs**.
    Switched-off tasks are folded under **Tâches désactivées**, at the bottom of the tab, and never count as new; open claude.ai's
    scheduled tasks page once so the extension knows which ones they are;
  - every tab is one list across projects, latest activity first; each thread
    shows its project as a tile (its icon and colour, or its initial when the icon is not known) and a tag that links to the project;
  - a drop-down that filters every tab by project;
  - a search box over thread titles, project names and pending questions.
- The sliders button in the panel's header opens the settings, which apply at once in every claude.ai tab:
  - how often projects are refreshed: every 30 seconds, 1 (default), 2, 5 or 10 minutes, or only when you click the little Claude;
  - the shortcut that opens and closes the panel: click it, then type the new one (Alt + a key, or Ctrl/Cmd + Shift + a key).
- A click opens the thread in the current tab, without reloading claude.ai (Ctrl/Cmd-click: new tab): beside its project's chat when it belongs to a
  project, else full page. A project's thread also opens full page until the project has been opened once.

## How it knows (and its limits)

claude.ai has no public API for this, so the extension reads what the web app loads:

1. `page-hook.js` runs in the page and copies the JSON responses **the web app already receives**
   (same origin, JSON, live streams included). It never changes a response. It sends a single
   request of its own: the web app's request for your project list, again, once a minute (see the settings) while the panel is open in a
   visible tab, or when you click the little Claude. It gives up after three failures, until claude.ai loads the list again or you follow a link of the panel.
2. `content.js` looks in that JSON for anything shaped like a thread (`session_…`/`cse_…` ids) or a
   project (`chan_…` ids) and keeps its title, project, status, last activity and pending question.
3. It also records the URL and time of each thread you open, so the link goes back to where you were and
   the blue dot means « activity since your last visit ».

So the inbox only knows threads the web app has loaded in your browser. **Open your project list (and each
project once) to populate it.** After that it stays up to date while you browse claude.ai.
Threads outside projects update live. claude.ai only loads the project list with the page, so the extension asks for it
again every minute, or as often as you set it: the little Claude at the top of the panel empties until the next time, and a click on it
refreshes at once.

Links go through claude.ai's own router (TanStack Router, `window.__TSR_ROUTER__`), so only the content of the page
changes. If claude.ai stops exposing it, or it does not know the page, links still work but load the whole page.

All data stays in `chrome.storage.local`. Nothing is sent anywhere.

### When detection misses threads

The web app's internal JSON is undocumented and may change. If threads are missing or have the wrong status:

1. Browse your projects for a minute, then click **Diagnostic** in the panel footer. It copies the endpoints
   (ids masked) and **field names** the extension saw, plus the icons and colours of your projects
   (without their names). It copies no other value.
2. Paste that into a Claude Code session on this repo and ask to adjust `src/core/extract.ts` /
   `src/core/classify.ts`.

## Install

The extension is not on the Chrome Web Store. You build it from source and load it as an
**unpacked extension**. It works in Chrome 111+ and in Chromium-based browsers (Edge, Brave, Arc, Opera).

### 1. Prerequisites

- [Node.js](https://nodejs.org/) 22.18 or later (`node -v` to check) and npm, which comes with it.
- [Git](https://git-scm.com/), or download the repository as a ZIP from GitHub (**Code → Download ZIP**).

### 2. Get the code

```bash
git clone https://github.com/clementbrunel/my-ai-tools.git
cd my-ai-tools/claude-inbox
```

### 3. Build

```bash
npm install
npm run build
```

This creates `claude-inbox/dist/`, the folder Chrome loads. Keep it where it is: Chrome reads the extension
from that folder each time it starts, so moving or deleting it removes the extension.

### 4. Load it in the browser

1. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`).
2. Turn on **Developer mode** (top-right toggle; in Edge, in the left sidebar).
3. Click **Load unpacked** and select the `claude-inbox/dist` folder.
4. **Claude Inbox** appears in the list. Optional: pin it from the puzzle icon in the toolbar. The extension
   has no popup, so pinning it only lets you see that it is installed.

### 5. First use

1. Open (or refresh) [claude.ai/code](https://claude.ai/code). The **Inbox** button appears at the bottom right.
2. Open your project list, then each project once, so the inbox learns your threads (see
   [How it knows](#how-it-knows-and-its-limits)).
3. Press **Alt+Shift+I** or click the button.

### Update

```bash
cd my-ai-tools
git pull
cd claude-inbox
npm install
npm run build
```

Then, on `chrome://extensions`, click the **reload** icon (↻) on the Claude Inbox card and refresh your claude.ai
tabs. Your saved threads are kept.

### Uninstall

On `chrome://extensions`, click **Remove** on the Claude Inbox card. This also deletes its stored data. You can
then delete the folder.

### Troubleshooting

| Symptom | Fix |
|---|---|
| `npm run build` fails with *Unknown file extension ".ts"* | Your Node.js is older than 22.18, which cannot run `build.ts` directly: update it. |
| **Load unpacked** says *Manifest file is missing* | You picked `claude-inbox/` instead of `claude-inbox/dist/`, or the build was not run. |
| No **Inbox** button on claude.ai | Refresh the tab after loading or reloading the extension. Check that the card on `chrome://extensions` is enabled and shows no **Errors** button. |
| The button says **Inbox · recharger l'onglet** | The extension was reloaded or updated while the tab was open: click it to reload the tab. |
| The button shows but the list is empty | The inbox only knows what the web app has loaded: open your project list and your projects. If it stays empty, send the **Diagnostic** export (see above). |
| Alt+Shift+I does nothing | Another extension or the OS uses the shortcut: click the button instead, and choose another shortcut in the settings. |
| Chrome warns about developer-mode extensions at startup | This is expected for unpacked extensions. Dismiss it; the extension stays installed. |

## Development

```bash
npm run watch       # rebuild on change
npm run typecheck
npm test
npm run build:preview   # static demo page with fictitious data → dist-preview/
```

| File | Role |
|---|---|
| `public/manifest.json` | MV3 manifest: two content scripts on `https://claude.ai/*`, `storage` permission only |
| `build.ts` | Build script, run directly by Node.js (type-checked by `tsconfig.node.json`); puts the version of `package.json` in the manifest |
| `src/page-hook.ts` | Page-world script: forwards JSON responses with `postMessage`, opens the panel's links through claude.ai's router |
| `src/content.ts` | Isolated script: extraction → storage, URL tracking, mounts the panel |
| `src/storage.ts` | The only reader and writer of the stored inbox, shared by all tabs |
| `src/core/` | Pure logic: `extract` (shape matching), `classify` (waiting/working/…), `store` (merge rules), `list` (what each tab shows), `messages` (what the two scripts tell each other), `refresh`, `settings`, `project`, `navigate`, `url` |
| `src/ui/` | Panel in a shadow root (`sidebar.ts`), its tabs (`tabs.ts`), filters (`filters.ts`) and list (`entries.ts`), its settings (`settings.ts`), its pure helpers (`format.ts`), project icons and colours (`icons.ts`, mostly from [Lucide](https://lucide.dev), see `public/LICENSE-lucide.txt`), what it remembers (`memory.ts`) and styles |
| `preview/` | Static demo page: mounts the real panel on fictitious threads, no `chrome.*` API (the « aperçu de main » artifact) |
