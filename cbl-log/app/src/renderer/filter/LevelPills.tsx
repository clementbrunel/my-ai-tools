import "./LevelPills.css";
import type { FilterSettings } from "@cbl-log/shared";
import { LEVEL_PILLS, pillActive, togglePill } from "./filter-state";
import { t } from "@cbl-log/shared";

/** Why the level filter can (or cannot) act on the active tab: the levels come from the log format. */
export type LevelFilterStatus = "ok" | "merged" | "detecting" | "unknown";

interface Props {
  filter: FilterSettings;
  status: LevelFilterStatus;
  onChange(filter: FilterSettings): void;
  /** Opens the "Profil" tab of the rules editor, where the format of the file can be described. */
  onHelp(): void;
}

const TITLE: Record<LevelFilterStatus, string> = {
  ok: t("Niveaux affichés (les lignes de suite suivent leur enregistrement)"),
  merged: t("Niveaux affichés (les lignes de suite suivent leur enregistrement)"),
  detecting: t("Filtre par niveau : détection du format de log en cours…"),
  unknown: t("Filtre par niveau indisponible : format de log non reconnu (cliquez pour le décrire)"),
};

/**
 * Level toggles of the command bar: a level switched off hides its lines (continuation lines follow their
 * record). Without a known format they stay greyed out, but a click explains why instead of doing nothing.
 */
export function LevelPills({ filter, status, onChange, onHelp }: Props) {
  const enabled = status === "ok" || status === "merged";
  return (
    <span className="level-pills" role="group" aria-label={t("Niveaux affichés")} title={TITLE[status]}>
      {LEVEL_PILLS.map((pill) => {
        const on = pillActive(filter.levels, pill);
        return (
          <button
            key={pill.id}
            type="button"
            role="checkbox"
            aria-checked={on}
            aria-disabled={!enabled}
            className={`level-pill lvl-${pill.levels[pill.levels.length - 1]}${on ? " on" : ""}${enabled ? "" : " unavailable"}`}
            onClick={() => (enabled ? onChange({ ...filter, levels: togglePill(filter.levels, pill) }) : status === "unknown" && onHelp())}
          >
            <span className="level-dot" aria-hidden="true" />
            {pill.label}
          </button>
        );
      })}
      {status === "unknown" && (
        <button type="button" className="level-help" onClick={onHelp} title={t("Pourquoi ?")} aria-label={t("Pourquoi le filtre par niveau est-il indisponible ?")}>
          ?
        </button>
      )}
    </span>
  );
}
