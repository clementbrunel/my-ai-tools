// Static preview of the sidebar with fictitious data, for the "aperçu de main" artifact.
// Mounts the real sidebar (src/ui) without chrome.* APIs: no storage, no page hook, no claude.ai.
import type { InboxData, Project, Task, Thread } from '../src/core/types';
import { emptyInbox } from '../src/core/types';
import { DEFAULT_SETTINGS, type Settings } from '../src/core/settings';
import { mountSidebar } from '../src/ui/sidebar';

declare const PREVIEW_COMMIT: string;
declare const PREVIEW_BUILT: string;

const MIN = 60_000;
const now = Date.now();
const ago = (minutes: number) => now - minutes * MIN;

const projects: Project[] = [
  { id: 'chan_DemoJardin', name: 'Potager connecté', icon: 'Atom', color: 'green', seenAt: now },
  { id: 'chan_DemoBlog', name: 'Blog de recettes', icon: 'CoffeeCup', color: 'red', seenAt: now },
  { id: 'chan_DemoCompta', name: 'Compta associative', icon: 'Chart', color: 'blue', seenAt: now },
];

const threads: Thread[] = [
  {
    id: 'session_Demo01', projectId: 'chan_DemoJardin', title: 'Ajouter un capteur d\u2019humidité',
    bucket: 'blocked', needsAction: 'Quel modèle de capteur veux-tu utiliser : capacitif ou résistif ?', updatedAt: ago(95), seenAt: now,
  },
  {
    id: 'session_Demo02', projectId: 'chan_DemoBlog', title: 'Corriger la mise en page mobile',
    bucket: 'blocked', needsAction: 'La PR est prête : je la fusionne ?', updatedAt: ago(40), seenAt: now,
  },
  {
    id: 'session_Demo03', projectId: 'chan_DemoCompta', title: 'Importer les relevés de novembre',
    bucket: 'blocked', needsAction: 'Deux lignes n\u2019ont pas de catégorie, lesquelles choisir ?', updatedAt: ago(12), seenAt: now,
  },
  { id: 'session_Demo04', projectId: 'chan_DemoJardin', title: 'Planifier l\u2019arrosage du soir', bucket: 'working', updatedAt: ago(3), seenAt: now },
  { id: 'chan_DemoJardin', projectId: 'chan_DemoJardin', updatedAt: ago(18), lastVisitedAt: ago(10), seenAt: now },
  // Main chat of a project claude.ai flags as unread: shows in « Actifs ».
  { id: 'chan_DemoCompta', projectId: 'chan_DemoCompta', unread: true, updatedAt: ago(8), seenAt: now },
  { id: 'session_Demo05', projectId: 'chan_DemoBlog', title: 'Rédiger la recette du mois', bucket: 'done', updatedAt: ago(30), lastVisitedAt: ago(90), seenAt: now },
  { id: 'session_Demo06', projectId: 'chan_DemoCompta', title: 'Exporter le bilan annuel', bucket: 'done', updatedAt: ago(60 * 26), lastVisitedAt: ago(60 * 20), seenAt: now },
  { id: 'session_Demo07', title: 'Question rapide sur les regex', bucket: 'done', updatedAt: ago(60 * 50), lastVisitedAt: ago(60 * 49), seenAt: now },
  // Runs of scheduled tasks: one entry per task, at the top of its tab; a run waiting on the user also shows in « En attente ».
  ...[1, 2, 3].map((day): Thread => ({
    id: `session_DemoVeille${day}`, projectId: 'chan_DemoBlog', title: '⚡ Veille hebdo des recettes de saison', origin: 'scheduled_trigger',
    triggerId: 'trig_DemoVeille', bucket: 'done', updatedAt: ago(60 * 24 * 7 * day), lastVisitedAt: ago(60 * 24 * 7 * day - 60), seenAt: now,
  })),
  {
    id: 'session_DemoReleve', projectId: 'chan_DemoJardin', title: '⚡ Relevé quotidien des capteurs', origin: 'scheduled_trigger',
    triggerId: 'trig_DemoReleve', bucket: 'blocked', needsAction: 'Le capteur 3 ne répond plus : je le retire du relevé ?', updatedAt: ago(25), seenAt: now,
  },
  {
    id: 'session_DemoReleveHier', projectId: 'chan_DemoJardin', title: '⚡ Relevé quotidien des capteurs', origin: 'scheduled_trigger',
    triggerId: 'trig_DemoReleve', bucket: 'done', updatedAt: ago(60 * 24), seenAt: now,
  },
  // Its task is switched off below: folded under « Tâches désactivées ».
  {
    id: 'session_DemoRappel', projectId: 'chan_DemoCompta', title: '⚡ Rappel mensuel des cotisations', origin: 'scheduled_trigger',
    triggerId: 'trig_DemoRappel', bucket: 'done', updatedAt: ago(60 * 24 * 20), lastVisitedAt: ago(60 * 24 * 19), seenAt: now,
  },
  { id: 'session_Demo08', projectId: 'chan_DemoBlog', title: 'Ancienne refonte du thème', status: 'archived', updatedAt: ago(60 * 24 * 12), seenAt: now },
];

const tasks: Task[] = [
  { id: 'trig_DemoVeille', name: 'Veille hebdo des recettes de saison', enabled: true, seenAt: now },
  { id: 'trig_DemoReleve', name: 'Relevé quotidien des capteurs', enabled: true, seenAt: now },
  { id: 'trig_DemoRappel', name: 'Rappel mensuel des cotisations', enabled: false, seenAt: now },
];

function demoData(): InboxData {
  return {
    ...emptyInbox(),
    threads: Object.fromEntries(threads.map((t) => [t.id, t])),
    projects: Object.fromEntries(projects.map((p) => [p.id, p])),
    tasks: Object.fromEntries(tasks.map((t) => [t.id, t])),
  };
}

// The extension refills the little Claude at each refresh of the projects.
let { refreshMs } = DEFAULT_SETTINGS;
let timer: number | undefined;
function refill() {
  window.clearTimeout(timer);
  ui.countDown(refreshMs || Infinity);
  if (refreshMs) timer = window.setTimeout(refill, refreshMs);
}

// Forgotten with the page: there is no storage here.
function configure(settings: Settings) {
  ({ refreshMs } = settings);
  ui.configure(settings);
  refill();
}

// Open on first load; afterwards the sidebar remembers the visitor's choice (when storage works).
const ui = mountSidebar(
  {
    // Handled below, with every other kind of click.
    open: () => {},
    reset: () => ui.render(demoData()),
    refresh: refill,
    saveSettings: configure,
    diagnostic: () => JSON.stringify({ version: 'preview', shapes: [] }, null, 2),
  },
  { defaultOpen: true },
);
ui.render(demoData());

refill();

const root = document.getElementById('claude-inbox-root')!.shadowRoot!;

// On claude.ai the installed extension draws its own button over this page, at the bottom right: keep the demo's clear of it.
const style = document.createElement('style');
style.textContent = '.toggle { right: auto; left: 16px; }';
root.append(style);

// And name it apart from the real one. The sidebar rewrites the label at each render, hence the observer.
const toggle = root.querySelector('.toggle')!;
function markAsMock() {
  const label = toggle.textContent ?? '';
  if (!label.includes('(Mock)')) toggle.textContent = label.replace('Inbox', 'Inbox (Mock)');
}
new MutationObserver(markAsMock).observe(toggle, { childList: true });
markAsMock();

// Links point at fictitious claude.ai threads: keep the visitor on the preview.
const notice = document.getElementById('notice')!;
root.addEventListener('click', (e) => {
  const link = (e.target as Element).closest('a');
  if (!link) return;
  e.preventDefault();
  notice.textContent = `Dans l\u2019extension, ce lien ouvrirait : ${link.textContent ?? ''}`;
});

const version = document.getElementById('version')!;
version.textContent = PREVIEW_COMMIT ? `main ${PREVIEW_COMMIT.slice(0, 7)} · ${PREVIEW_BUILT.slice(0, 10)}` : 'build local';
