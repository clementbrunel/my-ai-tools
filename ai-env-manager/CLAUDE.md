# ai-env-manager

Node/TypeScript CLI. Features, commands and architecture: see `README.md` (one section per command: scan, update, prepare, verify, migrate). Don't duplicate it here.

```bash
npm install && npm run build   # tsc → dist/
npm run dev                    # build + run
npm test                       # vitest run
```

- `prepare`, `verify` and `migrate` all reuse the scan engine's `ScanResult`; don't add separate config readers.
- The install catalogue is reviewed weekly by the `weekly-deps` skill: keep install steps and conflicts accurate.
