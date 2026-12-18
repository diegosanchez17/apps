# apps

Personal mobile web apps (PWA), all in one repo and published to GitHub Pages.

| App | Folder |
|---|---|
| Gimchop (gym) — workout routine, weight/reps log and per-exercise progress charts | `gym/` |
| Mis Viajes — countries, trips, day-by-day itineraries, place guides and travel diary | `viajes/` |

## Local development

```
npm install
npm run dev
npm test
```

## Gimchop (gym)

- Needs an account (username + password; Supabase gets a hidden `username@diegosanchez17.github.io` email). Each person's data lives in Supabase, one JSON row per store (`user_stores`), protected by Row Level Security; only the public key is in the app.
- The phone keeps a copy per account and works offline; changes go up about 2 s later, or when the connection comes back («Ajustes» shows «Pendiente de subir» until then).
- One-time setup (project, auth settings, SQL, GitHub variables): [`supabase/README.md`](supabase/README.md). Locally, `.env.local` holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- No emails yet: a forgotten password is changed by hand in Supabase → Authentication → Users.

## Mis Viajes

- Everything (data and photos) lives in IndexedDB in the browser; nothing is sent anywhere. Photos are shrunk on the device (1600 px, WebP) before saving.
- `viajes/data/repo.ts` is the only door to the data, so a sync backend can replace `db.ts` later without touching the screens.
- Ajustes → «Exportar copia» downloads one file with data and photos; «Importar copia» loads it on another device.
- On iPhone, install it from Safari's share menu («Añadir a pantalla de inicio»): Safari can clear data of websites not opened for 7 days.
- Maps use OpenStreetMap tiles and need a connection; the world map works offline.

## Adding a new app

1. Create `<name>/index.html` and `<name>/main.ts` (reuse `shared/` for styles, storage, motion helpers, toasts, icons and readable text on colours).
2. Register `<name>` in the `APPS` list of `vite.config.ts`.
3. Add its `manifest.webmanifest`, icons and `sw.js` under `public/<name>/`.
4. Link it from the portal in `index.html`.

Every push to `main` builds and deploys the site (`.github/workflows/deploy.yml`).

Mis Viajes stores data only in each device's browser and has export/import for backups; the gym app keeps it in each person's account.
