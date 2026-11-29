import { useState } from 'react';
import type { Race } from '@/types';
import { formatDate } from '@/utils/dates';

export type AdminResultsTab = 'course' | 'qualifs';

interface RaceSyncPanelProps {
  races: Race[];
  selectedRaceId: number | null;
  selectedRace: Race | undefined;
  /** Full detail of the selected race (qualifying grid, results) — only `getRace(id)` carries
   *  it, the list endpoint that fills `races` doesn't, so this backs the status chips. */
  raceDetail: Race | null;
  onSelectRace: (raceId: number) => void;
  isSyncing: boolean;
  onSync: () => void;
  isResyncingGrid: boolean;
  onResyncQualifying: () => void;
  isResyncingResults: boolean;
  onResyncResults: () => void;
  onDeleteRace: () => void;
  notifyByEmail: boolean;
  onNotifyByEmailChange: (checked: boolean) => void;
  /** Result being entered below (race classification or starting grid) — the forced resync
   *  offered under "Actions avancées" is the one for that tab. */
  activeTab: AdminResultsTab;
  onTabChange: (tab: AdminResultsTab) => void;
}

/**
 * Race picker + the jolpica sync/resync/delete admin actions for one race, plus the
 * Course / Qualifs tabs — each tab carries its status (grid validated? results settled?) and
 * scopes the force-resync button to the result being edited below. Those are corrections, not the routine flow (pick a race,
 * hit the jolpica sync, review, validate) — tucked under "Actions avancées" so they don't crowd it.
 *
 * Render with `key={selectedRaceId}` from the parent: switching races should reset the
 * "advanced" disclosure, and remounting is simpler than lifting yet another piece of state.
 */
const RaceSyncPanel: React.FC<RaceSyncPanelProps> = ({
  races, selectedRaceId, selectedRace, raceDetail, onSelectRace,
  isSyncing, onSync, isResyncingGrid, onResyncQualifying,
  isResyncingResults, onResyncResults, onDeleteRace,
  notifyByEmail, onNotifyByEmailChange, activeTab, onTabChange,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const qualifyingPassed = selectedRace ? new Date(selectedRace.qualifyingDate) <= new Date() : false;
  const qualifsImported = (raceDetail?.qualifyingResults?.length ?? 0) > 0;
  const qualifsDraft = qualifsImported && raceDetail?.qualifyingDraft === true;
  const racePassed = selectedRace ? new Date(selectedRace.raceDate) <= new Date() : false;
  const resultsSettled = selectedRace?.status === 'FINISHED';
  const resultsDraft = !resultsSettled && raceDetail?.resultsDraft === true;

  return (
    <div className="card space-y-3">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3">
        <select
          className="input-field w-full sm:!w-auto"
          value={selectedRaceId ?? ''}
          onChange={(e) => onSelectRace(Number(e.target.value))}
        >
          {races.map((race) => (
            <option key={race.id} value={race.id}>
              {/* Leading checkmark: native <option> can't be styled, and a trailing one wrapped onto its own line on mobile. */}
              {race.status === 'FINISHED' ? '✓ ' : ''}
              R{race.round} · {race.name} — {formatDate(race.raceDate)}
            </option>
          ))}
        </select>
        <button
          onClick={onSync}
          disabled={isSyncing}
          className="btn-gold w-full sm:w-auto sm:ml-auto"
          title="Action de routine après un GP : importe calendrier, grille et résultats depuis jolpica-f1 pour toute la saison. Les résultats importés restent à valider avant le règlement des paris"
        >
          {isSyncing ? 'Import en cours…' : '🔄 Importer les résultats (jolpica)'}
        </button>
      </div>

      {selectedRace && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1" role="tablist">
            {([
              {
                id: 'course' as const,
                label: '🏁 Course',
                status: resultsSettled ? 'réglée ✓' : resultsDraft ? 'à valider' : racePassed ? 'à importer' : 'à venir',
                tone: resultsSettled ? 'ok' : resultsDraft || racePassed ? 'todo' : 'idle',
              },
              {
                id: 'qualifs' as const,
                label: '⏱ Qualifs',
                status: qualifsDraft ? 'à valider' : qualifsImported ? 'validée ✓' : qualifyingPassed ? 'à importer' : 'à venir',
                tone: qualifsImported && !qualifsDraft ? 'ok' : qualifsDraft || qualifyingPassed ? 'todo' : 'idle',
              },
            ]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-gray-600 shadow text-gray-900 dark:text-white'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
                <span
                  className={`font-semibold px-1.5 py-0.5 rounded-full text-[10px] ${
                    tab.tone === 'ok'
                      ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300'
                      : tab.tone === 'todo'
                        ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                        : 'bg-gray-200 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {tab.status}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="ml-auto text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 underline decoration-dotted underline-offset-2"
          >
            {showAdvanced ? 'Masquer les actions avancées ▴' : 'Actions avancées ▾'}
          </button>
        </div>
      )}

      {showAdvanced && selectedRace && (
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
          {activeTab === 'qualifs' && (
            <button
              onClick={onResyncQualifying}
              disabled={isResyncingGrid}
              className="btn-secondary w-full sm:w-auto"
              title="Force le re-import de la grille de qualifs de cette course depuis jolpica, même si elle est déjà terminée ou la grille déjà validée (utile après une pénalité sur grille confirmée après coup) — écrase les corrections manuelles"
            >
              {isResyncingGrid ? 'Import…' : '⏱ Resync grille qualifs'}
            </button>
          )}
          {activeTab === 'course' && (
            <button
              onClick={onResyncResults}
              disabled={isResyncingResults}
              className="btn-secondary w-full sm:w-auto"
              title="Force le re-import du classement de cette course depuis jolpica et re-règle les paris, même si elle est déjà terminée (utile après une pénalité post-course confirmée après coup)"
            >
              {isResyncingResults ? 'Import…' : '🏁 Resync résultats course'}
            </button>
          )}
          {activeTab === 'course' && resultsSettled && (
            <label
              className="flex items-center gap-1.5 text-xs cursor-pointer whitespace-nowrap"
              title="Un recalcul (réenregistrement ou resync résultats) ne prévient plus les joueurs par email par défaut, pour éviter de les spammer — coche pour renvoyer l'email du jour (gage/récap) malgré tout"
            >
              <input
                type="checkbox"
                checked={notifyByEmail}
                onChange={(e) => onNotifyByEmailChange(e.target.checked)}
                className="accent-wc-green w-4 h-4"
              />
              Prévenir les joueurs par email
            </label>
          )}
          <button
            onClick={onDeleteRace}
            className="btn-secondary w-full sm:w-auto text-red-600 dark:text-red-400 sm:ml-auto"
            title="Supprime la course sélectionnée — refusé si des pronostics existent déjà dessus (l'avoir juste ouverte aux paris n'empêche pas la suppression)"
          >
            🗑 Supprimer la course
          </button>
        </div>
      )}
    </div>
  );
};

export default RaceSyncPanel;
