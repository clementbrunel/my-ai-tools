# showcase

Static FR/EN catalogue page (Vite + React), deployed to GitHub Pages. Structure and how to add an app: see `README.md`.

```bash
npm install
npm run dev
npm run build   # tsc + vite build; must pass before a PR
```

- Cards come from `src/apps.ts`; every user-visible text needs both FR and EN.
- Keep `base: './'` in the Vite config.
