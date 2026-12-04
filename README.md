# apps

Personal mobile web apps (PWA), all in one repo and published to GitHub Pages.

| App | Folder |
|---|---|
| Gimnasio — workout routine and weight/reps log | `gym/` |

## Local development

```
npm install
npm run dev
```

## Adding a new app

1. Create `<name>/index.html` and `<name>/main.ts` (reuse `shared/` for styles and storage).
2. Register `<name>` in the `APPS` list of `vite.config.ts`.
3. Add its `manifest.webmanifest`, icons and `sw.js` under `public/<name>/`.
4. Link it from the portal in `index.html`.

Every push to `main` builds and deploys the site (`.github/workflows/deploy.yml`).

Data is stored only in each device's browser; each app has export/import for backups.
