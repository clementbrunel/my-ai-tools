export const CSS = `
:host {
  all: initial;
  --bg: #faf9f5; --fg: #3d3929; --on-fg: #fff; --soft: #6b6555; --muted: #8a8270;
  --line: #d6d3cc; --rule: #e6e3da; --hover: #f0eee6; --field: #fff; --chip: #ebe8df;
  --accent: #c96442; --new: #2c84db;
}
@media (prefers-color-scheme: dark) {
  :host {
    --bg: #262624; --fg: #e8e6dc; --on-fg: #262624; --soft: #b8b4a6;
    --line: #3e3e38; --rule: #3e3e38; --hover: #30302e; --field: #30302e; --chip: #3e3e38;
  }
}
* { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
button { font: inherit; cursor: pointer; }
.toggle {
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483646;
  padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line);
  background: var(--bg); color: var(--fg); font-size: 13px; box-shadow: 0 2px 8px rgba(0,0,0,.12);
}
.toggle.alert { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }
.panel {
  position: fixed; top: 0; right: 0; bottom: 0; width: 380px; max-width: 100vw; z-index: 2147483647;
  display: none; flex-direction: column; background: var(--bg); color: var(--fg);
  border-left: 1px solid var(--line); box-shadow: -4px 0 16px rgba(0,0,0,.08); font-size: 13px;
}
.panel.open { display: flex; }
header { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px 8px; font-size: 15px; }
.sandglass { display: grid; margin: 0 auto 0 4px; padding: 4px; border: 0; border-radius: 6px; background: none; }
.sandglass:hover { background: var(--hover); }
.sandglass:disabled { cursor: progress; }
.sandglass[hidden] { display: none; }
.sandglass svg { grid-area: 1 / 1; width: 24px; height: 18px; fill: var(--accent); fill-rule: evenodd; }
.sandglass svg:first-child { opacity: .25; }
.icon { border: 0; background: none; font-size: 20px; line-height: 1; color: var(--soft); }
.icon svg { display: block; width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
.icon[aria-expanded=true] { color: var(--accent); }
.settings {
  display: grid; grid-template-columns: 1fr 170px; gap: 8px 10px; align-items: center;
  margin: 0 14px 12px; padding: 12px; border: 1px solid var(--line); border-radius: 6px;
}
.settings[hidden], .settings [hidden] { display: none; }
.settings select, .shortcut { width: 100%; padding: 6px 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); color: inherit; font: inherit; }
.shortcut.recording { border-color: var(--accent); color: var(--accent); }
.hint { grid-column: 1 / -1; margin: 0; color: var(--muted); font-size: 12px; }
.settings .link { grid-column: 1 / -1; justify-self: start; }
.tabs { display: flex; gap: 4px; padding: 0 14px; }
.tab { position: relative; flex: 1 1 auto; padding: 6px; white-space: nowrap; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: inherit; }
.tab.active { background: var(--fg); border-color: var(--fg); color: var(--on-fg); }
.count {
  position: absolute; top: -8px; right: -3px; min-width: 17px; padding: 0 4px; border-radius: 999px;
  background: var(--new); color: #fff; font-size: 11px; font-weight: 600; line-height: 17px; text-align: center;
}
.filters { display: flex; gap: 6px; margin: 10px 14px; }
.search, .projects { flex: 1 1 0; min-width: 0; padding: 7px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); color: inherit; font: inherit; }
.list:focus, .tabs:focus { outline: none; }
.list { flex: 1; overflow-y: auto; padding: 0 8px 8px; }
.thread { position: relative; display: flex; gap: 10px; padding: 8px; margin-bottom: 4px; border-radius: 6px; border-left: 3px solid transparent; }
.thread:hover { background: var(--hover); }
.thread.waiting { border-left-color: var(--accent); }
.body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.tile { flex: none; width: 28px; height: 28px; border-radius: 7px; display: grid; place-items: center; font-size: 14px; font-weight: 600; background: #8a8270; color: #fff; }
.tile.own { color: #262624; }
.tile svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.c0 { background: #2f6fb0; } .c1 { background: #3f7a3a; } .c2 { background: #7a4fb0; } .c3 { background: #a3521f; }
.c4 { background: #1f7a78; } .c5 { background: #b03a6b; } .c6 { background: #7a6a14; } .c7 { background: #4a5568; }
.title { color: inherit; text-decoration: none; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.new .title::before, .run.new::before { content: ''; display: inline-block; flex: none; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: var(--new); vertical-align: middle; }
.run.new::before { margin-right: 0; }
.title::after { content: ''; position: absolute; inset: 0; }
.project { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 6px; border: 1px solid var(--line); border-radius: 4px; font-size: 11px; font-weight: 600; color: var(--soft); text-decoration: none; }
a.project { position: relative; z-index: 1; }
a.project:hover { color: var(--accent); border-color: var(--accent); }
.meta { display: flex; gap: 8px; align-items: center; color: var(--muted); font-size: 12px; }
.badge, .time { flex: none; }
.badge { padding: 1px 6px; border-radius: 4px; font-size: 11px; background: var(--chip); }
.badge.waiting { background: var(--accent); color: #fff; }
.badge.working { background: #e8f0e0; color: #3f6b2a; }
.runs-toggle { position: relative; z-index: 1; flex: none; padding: 1px 7px; border: 0; border-radius: 999px; background: var(--fg); color: var(--on-fg); font-size: 11px; font-weight: 600; }
.runs { position: relative; z-index: 1; display: flex; flex-direction: column; margin-top: 4px; border-left: 2px solid var(--line); }
.run { display: flex; gap: 8px; align-items: center; padding: 4px 8px; color: var(--muted); font-size: 12px; text-decoration: none; }
.run:hover { color: var(--accent); }
.ask { color: var(--soft); font-size: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.section { display: block; width: 100%; padding: 8px; border: 0; background: none; color: var(--soft); font-size: 12px; font-weight: 600; text-align: left; }
.pinned { margin-bottom: 8px; border-bottom: 1px solid var(--line); }
.empty { padding: 16px 8px; color: var(--muted); line-height: 1.5; }
footer { display: flex; gap: 10px; align-items: center; padding: 8px 14px; border-top: 1px solid var(--rule); color: var(--muted); font-size: 12px; }
.status { flex: 1; }
.link { border: 0; background: none; color: var(--soft); text-decoration: underline; padding: 0; font-size: 12px; }
`;
