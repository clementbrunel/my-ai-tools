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
.tab { flex: 1 1 auto; padding: 6px; white-space: nowrap; border: 1px solid #d6d3cc; border-radius: 6px; background: transparent; color: inherit; }
.tab.active { background: #3d3929; border-color: #3d3929; color: #fff; }
.search { margin: 10px 14px; padding: 7px 10px; border: 1px solid #d6d3cc; border-radius: 6px; background: #fff; color: inherit; font: inherit; }
.list { flex: 1; overflow-y: auto; padding: 0 8px 8px; }
section { margin-bottom: 10px; }
.project { display: block; padding: 6px 6px 4px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: #8a8270; text-decoration: none; }
a.project:hover { color: #c96442; }
.thread { display: flex; flex-direction: column; gap: 3px; padding: 8px; border-radius: 6px; color: inherit; text-decoration: none; }
.thread:hover { background: #f0eee6; }
.thread.waiting { border-left: 3px solid #c96442; }
.title { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.meta { display: flex; gap: 8px; align-items: center; color: #8a8270; font-size: 12px; }
.badge { padding: 1px 6px; border-radius: 4px; font-size: 11px; background: #ebe8df; }
.badge.waiting { background: #c96442; color: #fff; }
.badge.unseen { background: #2c84db; color: #fff; }
.badge.working { background: #e8f0e0; color: #3f6b2a; }
.ask { color: #6b6555; font-size: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.empty { padding: 16px 8px; color: #8a8270; line-height: 1.5; }
footer { display: flex; gap: 10px; align-items: center; padding: 8px 14px; border-top: 1px solid #e6e3da; color: #8a8270; font-size: 12px; }
.status { flex: 1; }
.link { border: 0; background: none; color: #6b6555; text-decoration: underline; padding: 0; font-size: 12px; }
@media (prefers-color-scheme: dark) {
  .panel, .toggle:not(.alert) { background: #262624; color: #e8e6dc; border-color: #3e3e38; }
  .tab { border-color: #3e3e38; } .tab.active { background: #e8e6dc; color: #262624; }
  .search { background: #30302e; border-color: #3e3e38; }
  .thread:hover { background: #30302e; } .badge { background: #3e3e38; }
  footer { border-color: #3e3e38; }
}
`;
