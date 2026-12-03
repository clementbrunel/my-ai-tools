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

/** Tooltip of the whole group when the pills cannot act (each pill has its own when they can). */
const UNAVAILABLE_TITLE: Partial<Record<LevelFilterStatus, string>> = {
  detecting: t("Filtre par niveau : détection du format de log en cours…"),
  unknown: t("Filtre par niveau indisponible : format de log non reconnu (cliquez pour le décrire)"),
};

/** Tooltip of one usable pill: what it shows now and what a click does. */
function pillTitle(label: string, on: boolean): string {
  const state = on
    ? t("Lignes {level} affichées : cliquez pour les masquer.", { level: label })
    : t("Lignes {level} masquées : cliquez pour les afficher.", { level: label });
  return `${state}\n${t("Les lignes de suite (stack traces…) suivent le niveau de leur enregistrement.")}`;
}

/**
 * Level toggles of the command bar: a level switched off hides its lines (continuation lines follow their
 * record). Without a known format they stay greyed out, but a click explains why instead of doing nothing.
 */
export function LevelPills({ filter, status, onChange, onHelp }: Props) {
  const enabled = status === "ok" || status === "merged";
  return (
    <span className="level-pills" role="group" aria-label={t("Niveaux affichés")} title={UNAVAILABLE_TITLE[status]}>
      {LEVEL_PILLS.map((pill) => {
        const on = pillActive(filter.levels, pill);
        return (
          <button
            key={pill.id}
            type="button"
            role="checkbox"
            aria-checked={on}
            aria-disabled={!enabled}
            title={enabled ? pillTitle(pill.levels.length > 1 ? t("{level} et FATAL", { level: pill.label }) : pill.label, on) : undefined}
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
