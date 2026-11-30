import "./TabBar.css";
import { useRef, useState } from "react";
import type { TabId } from "@cbl-log/shared";
import { WhaleIcon } from "../docker/DockerPanel";
import { ContextMenu, type MenuItem } from "../viewer/ContextMenu";
import { tabsToClose, type CloseKind } from "./tab-close";
import { tabLabel, tabUri, type TabState } from "./tabs-reducer";
import { t } from "@cbl-log/shared";

interface Props {
  tabs: TabState[];
  activeId: TabId | undefined;
  onActivate(tabId: TabId): void;
  onClose(tabId: TabId): void;
  /** Right-click menu: closes several tabs at once (the app may ask for a confirmation). */
  onCloseMany(tabIds: TabId[]): void;
  /** Gives the tab a custom name (empty = back to the file name). */
  onRename(tabId: TabId, name: string): void;
  /** Drag & drop: puts the tab before `beforeId` (absent = after the last file tab). */
  onMove(tabId: TabId, beforeId: TabId | undefined): void;
  /** Opens files from the file dialog. */
  onOpen(): void;
  /** Docker panel toggle (absent when the feature is disabled). */
  docker?: { open: boolean; onToggle(): void } | undefined;
  /** Opens the "All" tab (absent when it is open or there is nothing to merge). */
  onOpenAll?: (() => void) | undefined;
}

export function TabBar({ tabs, activeId, onActivate, onClose, onCloseMany, onRename, onMove, onOpen, docker, onOpenAll }: Props) {
  const [editing, setEditing] = useState<TabId | undefined>(undefined);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | undefined>();
  // bar order: the files, then the pinned "All" tab
  const fileTabs = tabs.filter((t) => !t.merged);
  const mergedTabs = tabs.filter((t) => t.merged);
  const fileIds = fileTabs.map((t) => t.info.tabId);
  const order = [...fileIds, ...mergedTabs.map((t) => t.info.tabId)];

  const openMenu = (e: React.MouseEvent, tabId: TabId): void => {
    e.preventDefault();
    const many = (kind: CloseKind) => {
      const ids = tabsToClose(order, tabId, kind);
      return { disabled: ids.length === 0, onSelect: () => onCloseMany(ids) };
    };
    setMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { label: t("Renommer"), onSelect: () => setEditing(tabId) },
        "separator",
        { label: t("Fermer"), onSelect: () => onClose(tabId) },
        { label: t("Fermer les autres onglets"), ...many("others") },
        { label: t("Fermer les onglets à droite"), ...many("right") },
        { label: t("Fermer tous les onglets"), ...many("all") },
      ],
    });
  };
  // "+" with Docker enabled: the same choice as the welcome screen, a local file or a Docker container
  const openAddMenu = (e: React.MouseEvent<HTMLButtonElement>): void => {
    if (!docker) return;
    const r = e.currentTarget.getBoundingClientRect();
    setMenu({
      x: r.left,
      y: r.bottom + 2,
      items: [
        { label: t("Fichier local…"), title: t("Ouvrir un fichier (Ctrl+O)"), onSelect: onOpen },
        { label: t("Conteneur Docker…"), title: t("Conteneurs Docker (Ctrl+Maj+D)"), disabled: docker.open, onSelect: docker.onToggle },
      ],
    });
  };
  const cancelled = useRef(false);

  // Drag & drop reordering of the file tabs (the "All" tab stays pinned at the end).
  const [dragId, setDragId] = useState<TabId | undefined>(undefined);
  const [drop, setDrop] = useState<{ tabId: TabId; side: "before" | "after" } | undefined>(undefined);
  const navRef = useRef<HTMLElement>(null);
  const endDrag = (): void => {
    setDragId(undefined);
    setDrop(undefined);
  };
  /** Tab the dragged one would be put before, from the drop marker (undefined = at the end). */
  const dropBefore = (target: { tabId: TabId; side: "before" | "after" }): TabId | undefined =>
    target.side === "before" ? target.tabId : fileIds[fileIds.indexOf(target.tabId) + 1];
  /** The drop marker, or undefined when dropping there would not move the tab. */
  const visibleDrop = (() => {
    if (!dragId || !drop) return undefined;
    const from = fileIds.indexOf(dragId);
    const before = dropBefore(drop);
    const to = before === undefined ? fileIds.length : fileIds.indexOf(before);
    return to === from || to === from + 1 ? undefined : drop;
  })();

  const renderTab = (tab: TabState) => {
      const { tabId } = tab.info;
      const path = tabUri(tab);
      const label = tabLabel(tab);
      const defaultName = tab.docker?.name ?? path.split(/[\/]/).pop() ?? path;
      const active = tabId === activeId;
      return (
        <div
          key={tabId}
          data-tab-id={tabId}
          role="tab"
          aria-selected={active}
          className={[
            "tab",
            active && "active",
            tab.merged && "tab-merged",
            dragId === tabId && "dragging",
            visibleDrop?.tabId === tabId && `drop-${visibleDrop.side}`,
          ]
            .filter(Boolean)
            .join(" ")}
          draggable={!tab.merged && editing !== tabId}
          onDragStart={(e) => {
            e.dataTransfer.setData("application/x-cbl-log-tab", tabId);
            e.dataTransfer.effectAllowed = "move";
            setDragId(tabId);
          }}
          onDragEnd={endDrag}
          onDragOver={(e) => {
            if (!dragId || tab.merged) return;
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = "move";
            const rect = e.currentTarget.getBoundingClientRect();
            const side = e.clientX < rect.left + rect.width / 2 ? "before" : "after";
            if (drop?.tabId !== tabId || drop.side !== side) setDrop({ tabId, side });
          }}
          title={tab.message ? `${path}\n${tab.message}` : path}
          onDoubleClick={() => setEditing(tabId)}
          onClick={() => onActivate(tabId)}
          onContextMenu={(e) => openMenu(e, tabId)}
          onAuxClick={(e) => {
            if (e.button === 1) onClose(tabId);
          }}
          onMouseDown={(e) => {
            if (e.button === 1) e.preventDefault(); // no autoscroll cursor on middle click
          }}
        >
          {tab.state !== "following" && <span className={`dot dot-${tab.state}`} aria-label={tab.state} />}
          {editing === tabId ? (
            <input
              className="tab-rename"
              autoFocus
              defaultValue={label}
              aria-label={t("Nom de l'onglet")}
              onFocus={(e) => e.currentTarget.select()}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              onBlur={(e) => {
                const name = e.currentTarget.value.trim();
                if (!cancelled.current) onRename(tabId, name === defaultName ? "" : name);
                cancelled.current = false;
                setEditing(undefined);
              }}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") e.currentTarget.blur();
                else if (e.key === "Escape") {
                  cancelled.current = true;
                  setEditing(undefined);
                }
              }}
            />
          ) : (
            <span className="tab-name">
              {tab.docker && <WhaleIcon />} {label}
            </span>
          )}
          {!active && tab.unseen > 0 && <span className="badge">{tab.unseen > 999 ? "999+" : tab.unseen}</span>}
          <button
            type="button"
            className="tab-close"
            aria-label={t("Fermer l'onglet")}
            onClick={(e) => {
              e.stopPropagation();
              onClose(tabId);
            }}
          >
            ×
          </button>
        </div>
      );
  };

  return (
    <nav
      ref={navRef}
      className="tabs"
      role="tablist"
      onDragOver={(e) => {
        if (!dragId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        // past the last file tab (on "+" or the empty strip): drop at the end
        const last = fileIds[fileIds.length - 1];
        const lastEl = last && navRef.current?.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(last)}"]`);
        if (last && lastEl && e.clientX > lastEl.getBoundingClientRect().right && (drop?.tabId !== last || drop.side !== "after")) {
          setDrop({ tabId: last, side: "after" });
        }
      }}
      onDragLeave={(e) => {
        // out of the bar: no marker (dropping elsewhere does nothing)
        if (dragId && !e.currentTarget.contains(e.relatedTarget as Node | null)) setDrop(undefined);
      }}
      onDrop={(e) => {
        if (!dragId) return;
        e.preventDefault();
        if (drop) onMove(dragId, dropBefore(drop));
        endDrag();
      }}
    >
      {docker && (
        <button type="button" className={docker.open ? "tab-docker on" : "tab-docker"} aria-pressed={docker.open} onClick={docker.onToggle} title={t("Conteneurs Docker (Ctrl+Maj+D)")} aria-label={t("Panneau Docker")}>
          <WhaleIcon />
        </button>
      )}
      {fileTabs.map(renderTab)}
      {docker ? (
        <button type="button" className="tab-add" onClick={openAddMenu} title={t("Nouvel onglet : fichier local ou conteneur Docker")} aria-label={t("Nouvel onglet")} aria-haspopup="menu">
          +
        </button>
      ) : (
        <button type="button" className="tab-add" onClick={onOpen} title={t("Ouvrir un fichier (Ctrl+O)")} aria-label={t("Ouvrir un fichier")}>
          +
        </button>
      )}
      {mergedTabs.map(renderTab)}
      {onOpenAll && (
        <button type="button" className="tab-all" onClick={onOpenAll} title={t("Onglet « Tout » : les fichiers ouverts entrelacés par horodatage")} aria-label={t("Ouvrir l'onglet Tout")}>
          {t("Tout")}
        </button>
      )}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(undefined)} />}
    </nav>
  );
}
