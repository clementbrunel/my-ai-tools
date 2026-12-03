import "./RulesEditor.css";
import { useEffect, useRef, useState } from "react";
import type { HighlightRule, RuleSet } from "@cbl-log/shared";
import { compileRules, highlightLine, ruleMatches } from "../highlight/highlight";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { RegexHelp } from "../search/RegexHelp";
import { insertAt } from "../search/regex-help";
import { createRule, moveRuleTo, removeRule, updateRule } from "./rules-edit";
import { FormatAssistant } from "./FormatAssistant";
import { t } from "@cbl-log/shared";

export type RulesEditorTab = "profile" | "rules";

interface Props {
  /** "profile": profile choice, sharing, formats and the "Format du fichier" box; "rules": the highlighting rules. */
  tab: RulesEditorTab;
  onTab(tab: RulesEditorTab): void;
  /** Props of the "Format du fichier" box (level filter of the active tab). */
  format: Parameters<typeof FormatAssistant>[0];
  /** Profiles, the tab's choice ("auto" or an id) and what "auto" means for this tab: the editor edits the tab's profile. */
  sets: readonly RuleSet[];
  selectedId: string;
  choice: string;
  autoName: string;
  onChoose(choice: string): void;
  /** Log formats a profile can be proposed for. */
  formatOptions: readonly { id: string; name: string }[];
  onToggleFormat(formatId: string): void;
  onCreate(name: string): void;
  /** Sharing between colleagues: the edited profile to a file, a file to a new (or replaced) profile. */
  onExport(): void;
  onImport(): void;
  rules: readonly HighlightRule[];
  /** Rule id -> compile error, for rules whose regex is invalid. */
  errors: Record<string, string>;
  onChange(rules: HighlightRule[]): void;
  onReset(): void;
  onClose(): void;
}

/** Modal editor: edits apply to the open tabs immediately; the parent persists them. */
export function RulesEditor({ tab, onTab, format, sets, selectedId, choice, autoName, onChoose, formatOptions, onToggleFormat, onCreate, onExport, onImport, rules, errors, onChange, onReset, onClose }: Props) {
  const selected = sets.find((s) => s.id === selectedId);
  const [naming, setNaming] = useState(false);
  const [newName, setNewName] = useState("");

  const patch = (id: string, change: Partial<HighlightRule>): void => onChange(updateRule(rules, id, change));

  // one help panel at a time, under the rule being edited; `sample` lets people try their rules
  const [helpFor, setHelpFor] = useState<string | undefined>();
  const [sample, setSample] = useState("");
  const patternInputs = useRef(new Map<string, HTMLInputElement>());
  const pendingCursor = useRef<{ id: string; cursor: number } | undefined>(undefined);
  useEffect(() => {
    const pending = pendingCursor.current;
    if (!pending) return;
    pendingCursor.current = undefined;
    const input = patternInputs.current.get(pending.id);
    input?.focus();
    input?.setSelectionRange(pending.cursor, pending.cursor);
  });
  const insertInto = (rule: HighlightRule, text: string): void => {
    const input = patternInputs.current.get(rule.id);
    const done = insertAt(rule.pattern, input?.selectionStart ?? rule.pattern.length, input?.selectionEnd ?? rule.pattern.length, text);
    pendingCursor.current = { id: rule.id, cursor: done.cursor };
    patch(rule.id, { pattern: done.value, isRegex: true });
  };
  // drag & drop reordering: only the grip starts a drag (so text fields stay selectable)
  const [dragId, setDragId] = useState<string | undefined>();
  const [overId, setOverId] = useState<string | undefined>();
  const endDrag = (): void => {
    setDragId(undefined);
    setOverId(undefined);
  };
  const dragIndex = rules.findIndex((r) => r.id === dragId);
  const overIndex = rules.findIndex((r) => r.id === overId);
  const dropClass = (id: string, index: number): string => {
    if (dragId === undefined || overId !== id || id === dragId) return "";
    return index > dragIndex ? " drop-after" : " drop-before";
  };
  const preview = sample === "" ? undefined : highlightLine(sample, compileRules(rules).compiled);

  return (
    <Modal title={t("Profils et surlignage")} className="rules-editor" onClose={onClose}>
      <div className="editor-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "profile"} className={tab === "profile" ? "on" : ""} onClick={() => onTab("profile")}>
          {t("Profil")}
          {format.status === "unknown" && <span className="tab-warn" title={t("Format non reconnu : filtre par niveau grisé")}>!</span>}
        </button>
        <button type="button" role="tab" aria-selected={tab === "rules"} className={tab === "rules" ? "on" : ""} onClick={() => onTab("rules")}>
          {t("Surlignage")}
        </button>
      </div>
      {tab === "profile" ? (
        <>
          <div className="profile-bar">
            <label title={t("Même réglage que « Profil » dans la barre d'état ; « Auto » choisit le profil d'après le format du fichier")}>
              {t("Profil utilisé par cet onglet")}
              <select value={choice} onChange={(ev) => onChoose(ev.target.value)}>
                <option value="auto">{t("Auto ({name})", { name: autoName })}</option>
                {sets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name || s.id}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <section className="profile-card">
            <div className="profile-card-head">
              <h3>{t("Profil « {name} »", { name: selected?.name || selectedId })}</h3>
              {naming ? (
                <form
                  className="profile-new"
                  onSubmit={(ev) => {
                    ev.preventDefault();
                    if (newName.trim()) onCreate(newName.trim());
                    setNaming(false);
                    setNewName("");
                  }}
                >
                  <input autoFocus value={newName} onChange={(ev) => setNewName(ev.target.value)} placeholder={t("Nom du nouveau profil")} onKeyDown={(ev) => ev.key === "Escape" && setNaming(false)} />
                  <Button type="submit">{t("Créer")}</Button>
                </form>
              ) : (
                <Button onClick={() => setNaming(true)} title={t("Crée un nouveau profil, en copiant les règles de surlignage de celui-ci")}>
                  {t("Nouveau profil…")}
                </Button>
              )}
              <span className="profile-share">
                <Button onClick={onExport} title={t("Enregistre ce profil dans un fichier .json à envoyer à vos collègues")}>
                  {t("Exporter…")}
                </Button>
                <Button onClick={onImport} title={t("Ajoute un profil reçu d'un collègue (fichier .json exporté depuis cbl-log)")}>
                  {t("Importer…")}
                </Button>
              </span>
            </div>
            <p className="profile-formats-label">{t("Choisi automatiquement (onglets en Auto) pour les fichiers au format :")}</p>
            <div className="profile-formats" role="group" aria-label={t("Formats")}>
              {formatOptions.map((f) => {
                const on = selected?.formats.includes(f.id) ?? false;
                return (
                  <button key={f.id} type="button" role="checkbox" aria-checked={on} className={`format-chip${on ? " on" : ""}`} onClick={() => onToggleFormat(f.id)}>
                    <span className="format-chip-mark" aria-hidden="true">
                      {on ? "✓" : ""}
                    </span>
                    {f.name}
                  </button>
                );
              })}
            </div>
          </section>
          <FormatAssistant key={format.resetKey} {...format} />
        </>
      ) : (
        <>
          <p className="hint">
            {t("Les règles ci-dessous sont celles du profil")} <strong>{selected?.name || selectedId}</strong>
            {t(", appliqué à l'onglet affiché. La première règle « ligne » qui correspond colore la ligne ; pour les fragments, la règle placée plus haut l'emporte.")}
          </p>
          <div className="rules-sample">
            <label>
              {t("Ligne d'exemple (collez une vraie ligne de log pour voir ce que vos règles en font)")}
              <input value={sample} onChange={(e) => setSample(e.target.value)} placeholder="2026-10-18 10:02:11 ERROR something failed" />
            </label>
            {preview && (
              <div className="sample-preview" style={{ backgroundColor: preview.lineBg, color: preview.lineFg }}>
                {preview.segments.map((seg, n) => (
                  <span key={n} style={{ backgroundColor: seg.bg, color: seg.fg }}>
                    {seg.text}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="rules-list">
            {rules.map((rule, index) => (
              <div
                key={rule.id}
                className={`rule-row${errors[rule.id] ? " invalid" : ""}${dragId === rule.id ? " dragging" : ""}${dropClass(rule.id, index)}`}
                onDragOver={(e) => {
                  if (dragId === undefined) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (overId !== rule.id) setOverId(rule.id);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragId !== undefined && overIndex !== -1 && dragId !== rule.id) onChange(moveRuleTo(rules, dragId, index));
                  endDrag();
                }}
              >
                <span
                  className="rule-grip"
                  draggable
                  role="img"
                  aria-label={t("Glisser pour réordonner")}
                  title={t("Glisser-déposer pour changer la priorité")}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", rule.id);
                    const row = e.currentTarget.parentElement;
                    if (row) e.dataTransfer.setDragImage(row, 12, 12);
                    setDragId(rule.id);
                  }}
                  onDragEnd={endDrag}
                >
                  ⠿
                </span>
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={(e) => patch(rule.id, { enabled: e.target.checked })}
                  title={t("Activer / désactiver")}
                  aria-label={t("Activée")}
                />
                <input
                  className="rule-pattern"
                  ref={(el) => {
                    if (el) patternInputs.current.set(rule.id, el);
                    else patternInputs.current.delete(rule.id);
                  }}
                  value={rule.pattern}
                  placeholder={t("motif")}
                  onChange={(e) => patch(rule.id, { pattern: e.target.value })}
                  title={errors[rule.id] ?? ""}
                  aria-label={t("Motif")}
                />
                {sample !== "" && rule.pattern !== "" && !errors[rule.id] && (
                  <span className={ruleMatches(rule, sample) ? "sample-hit" : "sample-miss"} title={ruleMatches(rule, sample) ? t("Cette règle correspond à la ligne d'exemple") : t("Cette règle ne correspond pas à la ligne d'exemple")}>
                    {ruleMatches(rule, sample) ? "✓" : "✗"}
                  </span>
                )}
                <button type="button" className={helpFor === rule.id ? "help-toggle on" : "help-toggle"} onClick={() => setHelpFor(helpFor === rule.id ? undefined : rule.id)} title={t("Aide à la saisie des expressions régulières")} aria-label={t("Aide à la saisie")} aria-expanded={helpFor === rule.id}>
                  ?
                </button>
                <label title={t("Expression régulière")}>
                  <input type="checkbox" checked={rule.isRegex} onChange={(e) => patch(rule.id, { isRegex: e.target.checked })} /> {t("regex")}
                </label>
                <label title={t("Mot entier : ERROR ne trouve pas ERRORS ni MYERROR")}>
                  <input type="checkbox" checked={rule.wholeWord} onChange={(ev) => patch(rule.id, { wholeWord: ev.target.checked })} /> {t("Mot")}
                </label>
                <label title={t("Respecter la casse")}>
                  <input type="checkbox" checked={rule.caseSensitive} onChange={(e) => patch(rule.id, { caseSensitive: e.target.checked })} /> Aa
                </label>
                <label className="rule-notify" title={t("Notification Windows quand une nouvelle ligne d'un fichier suivi correspond (réglage Alertes de la Configuration)")}>
                  <input type="checkbox" checked={rule.notify === true} onChange={(e) => patch(rule.id, { notify: e.target.checked || undefined })} /> 🔔
                </label>
                <select value={rule.scope} onChange={(e) => patch(rule.id, { scope: e.target.value as HighlightRule["scope"] })} aria-label={t("Portée")}>
                  <option value="line">{t("ligne")}</option>
                  <option value="fragment">{t("fragment")}</option>
                </select>
                <ColorField label={t("texte")} value={rule.fg} onChange={(fg) => patch(rule.id, { fg })} />
                <ColorField label={t("fond")} value={rule.bg} onChange={(bg) => patch(rule.id, { bg })} />
                <Button variant="ghost" onClick={() => onChange(removeRule(rules, rule.id))} aria-label={t("Supprimer")}>
                  🗑
                </Button>
                {errors[rule.id] && <span className="rule-error">{errors[rule.id]}</span>}
                {helpFor === rule.id && (
                  <div className="rule-help">
                    <RegexHelp
                      pattern={rule.pattern}
                      isRegex={rule.isRegex}
                      onInsert={(text) => insertInto(rule, text)}
                      onPreset={(pattern) => {
                        pendingCursor.current = { id: rule.id, cursor: pattern.length };
                        patch(rule.id, { pattern, isRegex: true });
                      }}
                      onEnableRegex={() => patch(rule.id, { isRegex: true })}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
          <footer>
            <Button onClick={() => onChange([...rules, createRule(rules)])}>
              {t("Ajouter une règle")}
            </Button>
            <Button onClick={onReset}>
              {t("Rétablir les règles par défaut")}
            </Button>
          </footer>
        </>
      )}
    </Modal>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string | undefined; onChange(value: string | undefined): void }) {
  return (
    <span className="color-field" title={t("Couleur : {what}", { what: label })}>
      <input type="color" value={value ?? "#808080"} onChange={(e) => onChange(e.target.value)} aria-label={t("Couleur : {what}", { what: label })} className={value ? "" : "unset"} />
      <Button variant="ghost" onClick={() => onChange(undefined)} disabled={!value} aria-label={t("Aucune couleur : {what}", { what: label })}>
        ∅
      </Button>
    </span>
  );
}
