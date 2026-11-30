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
  /** Opens files from the file dialog. */
  onOpen(): void;
  /** Docker panel toggle (absent when the feature is disabled). */
  docker?: { open: boolean; onToggle(): void } | undefined;
  /** Opens the "All" tab (absent when it is open or there is nothing to merge). */
  onOpenAll?: (() => void) | undefined;
}

export function TabBar({ tabs, activeId, onActivate, onClose, onCloseMany, onRename, onOpen, docker, onOpenAll }: Props) {
  const [editing, setEditing] = useState<TabId | undefined>(undefined);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | undefined>();
  // bar order: the files, then the pinned "All" tab
  const order = [...tabs.filter((t) => !t.merged), ...tabs.filter((t) => t.merged)].map((t) => t.info.tabId);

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

  const renderTab = (tab: TabState) => {
      const { tabId } = tab.info;
      const path = tabUri(tab);
      const label = tabLabel(tab);
      const defaultName = tab.docker?.name ?? path.split(/[\/]/).pop() ?? path;
      const active = tabId === activeId;
      return (
        <div
          key={tabId}
          role="tab"
          aria-selected={active}
          className={["tab", active && "active", tab.merged && "tab-merged"].filter(Boolean).join(" ")}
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
    <nav className="tabs" role="tablist">
      {docker && (
        <button type="button" className={docker.open ? "tab-docker on" : "tab-docker"} aria-pressed={docker.open} onClick={docker.onToggle} title={t("Conteneurs Docker (Ctrl+Maj+D)")} aria-label={t("Panneau Docker")}>
          <WhaleIcon />
        </button>
      )}
      {tabs.filter((tab) => !tab.merged).map(renderTab)}
      {docker ? (
        <button type="button" className="tab-add" onClick={openAddMenu} title={t("Nouvel onglet : fichier local ou conteneur Docker")} aria-label={t("Nouvel onglet")} aria-haspopup="menu">
          +
        </button>
      ) : (
        <button type="button" className="tab-add" onClick={onOpen} title={t("Ouvrir un fichier (Ctrl+O)")} aria-label={t("Ouvrir un fichier")}>
          +
        </button>
      )}
      {tabs.filter((tab) => tab.merged).map(renderTab)}
      {onOpenAll && (
        <button type="button" className="tab-all" onClick={onOpenAll} title={t("Onglet « Tout » : les fichiers ouverts entrelacés par horodatage")} aria-label={t("Ouvrir l'onglet Tout")}>
          {t("Tout")}
        </button>
      )}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(undefined)} />}
    </nav>
  );
}
