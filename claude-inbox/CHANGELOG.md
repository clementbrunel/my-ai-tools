# Changelog

## [Unreleased]

### Added
- Side panel on claude.ai listing Claude Code threads across all projects latest activity first, each with its project's icon and tag, with « En attente », « Actifs », « Terminés » (finished and seen) and « Archivés » tabs, search, a project filter, and the question the thread is waiting on.
- Threads started by a scheduled task are one entry per task, with its number of runs, pinned at the top of each tab. A task is in « Terminés » once all its runs are finished and you have opened the latest, else in « Actifs »; switched-off tasks are folded under « Tâches désactivées ».
- The main chat of each project is listed too, under the project's name with a « Fil principal » label, and threads move up as soon as a message goes by.
- A project's thread opens beside its project's chat instead of full page.
- A project flagged as unread by claude.ai, main chat or threads, shows in « Actifs ».
- Settings, from a button in the panel's header: how often projects are refreshed (or only on a click), and the shortcut that opens the panel.
- Projects are refreshed every minute while the panel is open; a little Claude empties like a sandglass until the next time, and refreshes at once when clicked.
- Every icon and colour claude.ai offers for a project is known, instead of the project's initial for most icons.
- Following a link changes claude.ai's page without reloading it, and keeps the panel as it was: tab, search, project filter, unfolded entries and scroll position.
- Floating « Inbox · n » button with the number of threads waiting for you; Alt+Shift+I toggles the panel.
- Threads marked as resolved in a project are listed under « Archivés ».
- Threads with activity since your last visit, and running or waiting threads you have not opened yet, are marked with a blue dot, and « En attente » and « Actifs » show how many they hold.
- After the extension is updated or reloaded, open claude.ai tabs offer to reload instead of failing silently.
- « Diagnostic » button copying the field names the extension saw (no values, except project icons and colours without the project), to adjust detection.
