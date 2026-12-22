# Changelog

## [Unreleased]

### Added
- Side panel on claude.ai listing Claude Code threads across all projects latest activity first, each with its project's icon and tag, with « En attente », « Actifs » and « Archivés » tabs, search, a project filter, and the question the thread is waiting on.
- « Tâches planifiées » tab: threads started by a scheduled task are listed there instead of « Actifs », one entry per task with its number of runs, switched-off tasks folded under « Désactivées ». Those waiting for you still show in « En attente ».
- The main chat of each project is listed too, under the project's name with a « Fil principal » label, and threads move up as soon as a message goes by.
- A project's thread opens beside its project's chat instead of full page.
- Following a link keeps the panel as it was: tab, search, project filter, unfolded entries and scroll position.
- Floating « Inbox · n » button with the number of threads waiting for you; Alt+Shift+I toggles the panel.
- Threads marked as resolved in a project are listed under « Archivés ».
- Threads with activity since your last visit are marked with a blue dot, and each tab shows how many it holds.
- After the extension is updated or reloaded, open claude.ai tabs offer to reload instead of failing silently.
- « Diagnostic » button copying the field names the extension saw (no values, except project icons and colours without the project), to adjust detection.
