# apps

Personal mobile web apps (PWA), all in one repo and published to GitHub Pages.

| App | Folder |
|---|---|
| Gimnasio — workout routine, weight/reps log and per-exercise progress charts | `gym/` |
| Mis Viajes — countries, trips, day-by-day itineraries, place guides and travel diary | `viajes/` |

## Local development

```
npm install
npm run dev
```

## Adding a new app

1. Create `<name>/index.html` and `<name>/main.ts` (reuse `shared/` for styles, storage, motion helpers, toasts, icons and readable text on colours).
2. Register `<name>` in the `APPS` list of `vite.config.ts`.
3. Add its `manifest.webmanifest`, icons and `sw.js` under `public/<name>/`.
4. Link it from the portal in `index.html`.

Every push to `main` builds and deploys the site (`.github/workflows/deploy.yml`).

Data is stored only in each device's browser; each app has export/import for backups.
