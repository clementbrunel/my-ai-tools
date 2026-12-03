import "./LevelHelp.css";
import { useState } from "react";
import { FORMAT_TEMPLATE, t } from "@cbl-log/shared";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

/** Why the level pills are greyed out (no known log format) and the one thing the user can do. */
export function LevelHelp({ onClose }: { onClose(): void }) {
  const [copied, setCopied] = useState(false);
  const copyTemplate = (): void => {
    void navigator.clipboard.writeText(FORMAT_TEMPLATE).then(() => setCopied(true), () => undefined);
  };
  return (
    <Modal title={t("Filtre par niveau indisponible")} onClose={onClose} className="level-help-modal">
      <div className="level-help-body">
        <p>{t("cbl-log ne reconnaît pas le format de ce fichier : il ne sait pas où lire le niveau (ERROR, WARN…) de chaque ligne.")}</p>
        <p>{t("Pour l'activer, ajoutez la description de ce format dans le dossier des formats (un fichier .json, pris en compte sans redémarrer).")}</p>
      </div>
      <footer>
        <Button onClick={copyTemplate}>{copied ? t("Modèle copié ✓") : t("Copier un modèle")}</Button>
        <Button onClick={() => void window.cblLog.revealFormatsFolder()}>{t("Ouvrir le dossier des formats")}</Button>
        <Button variant="primary" onClick={onClose}>
          {t("Fermer")}
        </Button>
      </footer>
    </Modal>
  );
}
