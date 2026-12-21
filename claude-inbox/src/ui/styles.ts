export const CSS = `
:host { all: initial; }
* { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
button { font: inherit; cursor: pointer; }
.toggle {
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483646;
  padding: 6px 12px; border-radius: 999px; border: 1px solid #d6d3cc;
  background: #faf9f5; color: #3d3929; font-size: 13px; box-shadow: 0 2px 8px rgba(0,0,0,.12);
}
.toggle.alert { background: #c96442; border-color: #c96442; color: #fff; font-weight: 600; }
.panel {
  position: fixed; top: 0; right: 0; bottom: 0; width: 380px; max-width: 100vw; z-index: 2147483647;
  display: none; flex-direction: column; background: #faf9f5; color: #3d3929;
  border-left: 1px solid #d6d3cc; box-shadow: -4px 0 16px rgba(0,0,0,.08); font-size: 13px;
}
.panel.open { display: flex; }
header { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px 8px; font-size: 15px; }
.icon { border: 0; background: none; font-size: 20px; line-height: 1; color: #6b6555; }
.tabs { display: flex; gap: 4px; padding: 0 14px; }
.tab { position: relative; flex: 1 1 auto; padding: 6px; white-space: nowrap; border: 1px solid #d6d3cc; border-radius: 6px; background: transparent; color: inherit; }
.tab.active { background: #3d3929; border-color: #3d3929; color: #fff; }
.count {
  position: absolute; top: -8px; right: -3px; min-width: 17px; padding: 0 4px; border-radius: 999px;
  background: #2c84db; color: #fff; font-size: 11px; font-weight: 600; line-height: 17px; text-align: center;
}
.filters { display: flex; gap: 6px; margin: 10px 14px; }
.search, .projects { flex: 1 1 0; min-width: 0; padding: 7px 10px; border: 1px solid #d6d3cc; border-radius: 6px; background: #fff; color: inherit; font: inherit; }
.list { flex: 1; overflow-y: auto; padding: 0 8px 8px; }
.thread { position: relative; display: flex; gap: 10px; padding: 8px; margin-bottom: 4px; border-radius: 6px; border-left: 3px solid transparent; }
.thread:hover { background: #f0eee6; }
.thread.waiting { border-left-color: #c96442; }
.body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.tile { flex: none; width: 28px; height: 28px; border-radius: 7px; display: grid; place-items: center; font-size: 14px; font-weight: 600; background: #8a8270; color: #fff; }
.c0 { background: #2f6fb0; } .c1 { background: #3f7a3a; } .c2 { background: #7a4fb0; } .c3 { background: #a3521f; }
.c4 { background: #1f7a78; } .c5 { background: #b03a6b; } .c6 { background: #7a6a14; } .c7 { background: #4a5568; }
.title { color: inherit; text-decoration: none; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.new .title::before, .run.new::before { content: ''; display: inline-block; flex: none; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: #2c84db; vertical-align: middle; }
.run.new::before { margin-right: 0; }
.title::after { content: ''; position: absolute; inset: 0; }
.project { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 6px; border: 1px solid #d6d3cc; border-radius: 4px; font-size: 11px; font-weight: 600; color: #6b6555; text-decoration: none; }
a.project { position: relative; z-index: 1; }
a.project:hover { color: #c96442; border-color: #c96442; }
.meta { display: flex; gap: 8px; align-items: center; color: #8a8270; font-size: 12px; }
.badge, .time { flex: none; }
.badge { padding: 1px 6px; border-radius: 4px; font-size: 11px; background: #ebe8df; }
.badge.waiting { background: #c96442; color: #fff; }
.badge.unseen { background: #2c84db; color: #fff; }
.badge.working { background: #e8f0e0; color: #3f6b2a; }
.runs-toggle { position: relative; z-index: 1; flex: none; padding: 1px 7px; border: 0; border-radius: 999px; background: #3d3929; color: #fff; font-size: 11px; font-weight: 600; }
.runs { position: relative; z-index: 1; display: flex; flex-direction: column; margin-top: 4px; border-left: 2px solid #d6d3cc; }
.run { display: flex; gap: 8px; align-items: center; padding: 4px 8px; color: #8a8270; font-size: 12px; text-decoration: none; }
.run:hover { color: #c96442; }
.ask { color: #6b6555; font-size: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.empty { padding: 16px 8px; color: #8a8270; line-height: 1.5; }
footer { display: flex; gap: 10px; align-items: center; padding: 8px 14px; border-top: 1px solid #e6e3da; color: #8a8270; font-size: 12px; }
.status { flex: 1; }
.link { border: 0; background: none; color: #6b6555; text-decoration: underline; padding: 0; font-size: 12px; }
@media (prefers-color-scheme: dark) {
  .panel, .toggle:not(.alert) { background: #262624; color: #e8e6dc; border-color: #3e3e38; }
  .tab { border-color: #3e3e38; } .tab.active { background: #e8e6dc; color: #262624; }
  .search, .projects { background: #30302e; border-color: #3e3e38; }
  .thread:hover { background: #30302e; } .ask { color: #b8b4a6; } .badge:not(.waiting, .unseen, .working) { background: #3e3e38; }
  .runs-toggle { background: #e8e6dc; color: #262624; } .runs { border-color: #3e3e38; }
  .project { border-color: #3e3e38; color: #b8b4a6; }
  footer { border-color: #3e3e38; }
}
`;
