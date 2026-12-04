import "./FormatAssistant.css";
import { useMemo, useState } from "react";
import { DETECT_SAMPLE_LINES, t, type Level } from "@cbl-log/shared";
import { Button } from "../ui/Button";
import type { LevelFilterStatus } from "../filter/LevelPills";
import { buildFormat, coverage, formatId, guessLevel, levelLabels, levelParts, lineRegex, tokenize } from "../formats/format-wizard";

interface Props {
  /** Changes with the active tab and its format status: the box starts over (fresh assistant, open if unknown). */
  resetKey: string;
  /** Where the level filter of the active tab stands (it depends on the log format, not on the rules). */
  status: LevelFilterStatus;
  formatName?: string | undefined;
  /** First lines of the active tab (undefined while read). */
  sample?: readonly string[] | undefined;
  /** Ids already used by a format. */
  takenIds: readonly string[];
  /** The format file was written: the parent links it to the profile and reloads the formats. */
  onSaved(id: string): void;
}

const LEVEL_CHOICES: { level: Level; label: string }[] = [
  { level: "fatal", label: "FATAL" },
  { level: "error", label: "ERROR" },
  { level: "warn", label: "WARN" },
  { level: "info", label: "INFO" },
  { level: "debug", label: "DEBUG" },
  { level: "trace", label: "TRACE" },
];

/** "Format du fichier" box of the Profil tab: is the level read, and a 3-step assistant to describe the format when it is not. */
export function FormatAssistant({ status, formatName, sample, takenIds, onSaved }: Props) {
  const [open, setOpen] = useState(status === "unknown");
  /** Format just written: the assistant is closed (a second click would write a copy). */
  const [saved, setSaved] = useState<{ id: string; name: string } | undefined>();
  // While the tab is still unknown, the saved format is either not loaded yet or does not fit its lines
  // (once it fits, the status turns "ok" and the parent starts the box over).
  const pending = status === "unknown" && saved !== undefined;
  const loaded = pending && takenIds.includes(saved.id);
  const working = status === "ok" || status === "merged";
  const detecting = status === "detecting" || (pending && !loaded);
  return (
    <section className={`format-box ${status}`}>
      <h3>{t("Format du fichier (niveaux)")}</h3>
      {status === "ok" && <p>✓ {t("Niveaux lus avec le format « {name} » : le filtre ERROR / WARN / INFO… fonctionne pour cet onglet.", { name: formatName ?? "" })}</p>}
      {status === "merged" && <p>✓ {t("Onglet « Tout » : chaque fichier garde le format avec lequel ses niveaux sont lus.")}</p>}
      {status === "detecting" && <p>{t("Détection du format en cours (sur les {n} premières lignes du fichier)…", { n: DETECT_SAMPLE_LINES })}</p>}
      {status === "unknown" && !pending && <p className="format-ko">✗ {t("Format non reconnu : le filtre par niveau est grisé pour cet onglet.")}</p>}
      {pending && !loaded && <p>{t("Format « {name} » enregistré, détection en cours…", { name: saved.name })}</p>}
      {pending && loaded && (
        <p className="format-ko">✗ {t("Le format « {name} » est enregistré mais ne reconnaît pas assez de lignes de ce fichier : le filtre par niveau reste grisé.", { name: saved.name })}</p>
      )}
      {!working && <p className="format-note">{t("Les niveaux viennent du format du fichier, pas des règles de surlignage de l'onglet Surlignage.")}</p>}
      {/* nothing to create while a detection runs: it may well find a format */}
      {status !== "merged" && !detecting &&
        (open ? (
          <Assistant
            sample={sample}
            takenIds={takenIds}
            onSaved={(id, name) => {
              setOpen(false);
              setSaved({ id, name });
              onSaved(id);
            }}
          />
        ) : (
          <button type="button" className="link-btn" onClick={() => setOpen(true)}>
            {pending && loaded ? t("Réessayer avec une autre ligne ou un autre niveau…") : t("Décrire un autre format…")}
          </button>
        ))}
    </section>
  );
}

function Assistant({ sample, takenIds, onSaved }: Pick<Props, "sample" | "takenIds"> & { onSaved(id: string, name: string): void }) {
  const lines = useMemo(() => (sample ?? []).filter((l) => l.trim() !== ""), [sample]);
  const [lineNo, setLineNo] = useState(0);
  const [levelIndex, setLevelIndex] = useState<number | undefined>();
  const [meaning, setMeaning] = useState<Record<string, Level | "">>({});
  const [name, setName] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [folderError, setFolderError] = useState<string | undefined>();

  if (sample === undefined) return <p className="format-note">{t("Lecture du fichier…")}</p>;
  if (lines.length === 0) return <p className="format-note">{t("Le fichier est vide : l'assistant aura besoin d'au moins une ligne.")}</p>;

  const line = lines[Math.min(lineNo, lines.length - 1)]!;
  const tokens = tokenize(line);
  const regex = levelIndex === undefined ? undefined : lineRegex(tokens, levelIndex);
  const labels = regex ? levelLabels(regex, lines) : [];
  const levelOf = (label: string): Level | "" => meaning[label] ?? guessLevel(label) ?? "";
  const chosen = Object.fromEntries(labels.map((l) => [l, levelOf(l)]));
  const anyLevel = labels.some((l) => levelOf(l) !== "");
  const finalName = name.trim() || t("Mon format");
  const format = regex ? buildFormat(formatId(finalName, takenIds), finalName, regex, chosen) : undefined;
  const covered = format ? coverage(format, lines) : undefined;

  const pick = (index: number): void => {
    setLevelIndex(index);
    setMeaning({});
    setError(undefined);
  };
  const save = async (): Promise<void> => {
    if (!format) return;
    setSaving(true);
    const result = await window.cblLog.saveFormat(format);
    setSaving(false);
    if (result.ok) onSaved(format.id, format.name);
    else setError(result.error);
  };

  return (
    <div className="format-assistant">
      <div className="format-step">
        <span className="step-no">1</span>
        <div>
          <p>{t("Cliquez sur le niveau dans cette ligne du fichier :")}</p>
          <div className="format-tokens">
            {tokens.map((tok, i) => {
              const usable = levelParts(tok.text) !== undefined;
              return (
                <button key={i} type="button" className={`format-token${i === levelIndex ? " picked" : ""}`} disabled={!usable} onClick={() => pick(i)}>
                  {tok.text}
                </button>
              );
            })}
          </div>
          {lines.length > 1 && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setLineNo((lineNo + 1) % Math.min(lines.length, 20));
                setLevelIndex(undefined);
              }}
            >
              {t("Autre ligne")}
            </button>
          )}
        </div>
      </div>

      <div className={`format-step${regex ? "" : " pending"}`}>
        <span className="step-no">2</span>
        <div>
          <p>{t("Ce que veut dire chaque niveau trouvé dans le fichier :")}</p>
          {labels.length > 0 && (
            <div className="format-levels">
              {labels.map((label) => (
                <label key={label} className={`format-level lvl-${levelOf(label) || "none"}`}>
                  <code>{label}</code> →
                  <select value={levelOf(label)} onChange={(e) => setMeaning({ ...meaning, [label]: e.target.value as Level | "" })}>
                    <option value="">{t("(sans niveau)")}</option>
                    {LEVEL_CHOICES.map((c) => (
                      <option key={c.level} value={c.level}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          {covered && (
            <p className="format-note">
              {t("{matched} lignes sur {total} avec un niveau (les autres, comme les stack traces, suivent la ligne au-dessus).", covered)}
            </p>
          )}
        </div>
      </div>

      <div className={`format-step${anyLevel ? "" : " pending"}`}>
        <span className="step-no">3</span>
        <div className="format-save">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Mon format")} aria-label={t("Nom du format")} />
          <Button variant="primary" disabled={!format || !anyLevel || saving} onClick={() => void save()}>
            {t("Créer le format")}
          </Button>
          <button type="button" className="link-btn" onClick={() => void window.cblLog.revealFormatsFolder().then(({ error: failed }) => setFolderError(failed))} title={t("Les formats sont des fichiers .json modifiables à la main")}>
            {t("Dossier des formats")}
          </button>
        </div>
      </div>
      {error && <p className="format-ko">{error}</p>}
      {folderError && <p className="format-ko">{t("Impossible d'ouvrir le dossier des formats : {error}", { error: folderError })}</p>}
    </div>
  );
}
