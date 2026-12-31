# my-ai-tools

A personal collection of AI development tools for inspecting, diagnosing, and optimizing AI-assisted coding environments.

## Tools

| Tool                                  | Description                                                                                                                | Status |
|---------------------------------------|----------------------------------------------------------------------------------------------------------------------------|--------|
| [`ai-env-manager`](./ai-env-manager/) | Scans and diagnoses your Claude Code / AI environment, checks for tool updates, manages a catalogue of recommended tools with guided or automated installation, verifies afterwards that the requested tools really work in the target folder, and migrates the environment to a Mistral configuration | active |
| [`mistral-chat`](./mistral-chat/)     | Interactive CLI REPL to chat with an enterprise Mistral instance, authenticating via Chrome/Edge browser session cookies   | deprecated |
| [`mottaret-watch`](./mottaret-watch/) | Python script (Docker + NAS Task Scheduler) that scrapes rental availability for Méribel Mottaret Les Bleuets and sends email alerts via Resend | deprecated |
| [`prono-core`](./prono-core/)         | Full-stack Ligue 1 and Formula 1 betting app for friends — Java/Spring Boot + React, deployed via private Docker registry on NAS  | active |
| [`my-house`](./my-house/)             | Home Assistant setup guide (NAS Docker or Raspberry Pi 3B+ HAOS) with Somfy RTS (RFXCOM) and Zigbee integration   | wip |
| [`my-money-hub`](./my-money-hub/)     | Personal account aggregator — Java/Spring Boot + React, self-hosted alternative to Linxo (Enable Banking API for Boursorama/N26/Revolut, woob scraping for BNP Paribas) | wip |
| [`showcase`](./showcase/) | Static FR/EN catalogue page promoting my public apps (BienvenueBébé, prono-core, cbl-log, ai-env-manager, Forever Companion, CBL Scores, CBL Media Droid) — Vite + React | active |
| [`cbl-log`](./cbl-log/) | Real-time Windows log viewer — modern, customizable take on BareTail with rolling-file support (Electron + TypeScript + React). v2.0.0 | active |
| [`spec-merger`](./spec-merger/) | Merges a project's Word specification with its JWAY JXML source into a single, editable, version-tracked markdown — Java/Spring Boot + React + Postgres | active |
| [`claude-inbox`](./claude-inbox/) | Chrome extension adding a cross-project inbox of Claude Code threads waiting for your answer to claude.ai — passive, local-only, no extra requests | wip |
| [`cbl-media-droid`](./cbl-media-droid/) | Minimal Android TV app to browse the photos and videos of a USB drive with the remote — Kotlin, APK built by GitHub Actions | active |
| [`board-scores`](./board-scores/) | Board game score sheet with one theme per game (Odin, Sea Salt & Paper, Flip 7, 7 Wonders, Pili Pili) — installable offline PWA (Vite + React) | active |
| [`wow-companion`](./wow-companion/) | WoW Forever companion PWA — dungeon tier list, talent calculator, world map, character gear via Blizzard armory (React/Vite PWA + Java/Spring Boot) | wip |

## Roadmap

Future tools to be added to this collection:

- **ai-env-diff** — Compare AI environment configurations between branches or projects
- **ai-context-lint** — Validate and lint CLAUDE.md files for best practices
- **ai-mcp-test** — Run health checks against live MCP server connections

## License

MIT
