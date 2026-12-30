# apps

Personal mobile web apps (PWA), all in one repo and published to GitHub Pages.

| App | Folder |
|---|---|
| Gimchop (gym) — workout routine, weight/reps log and per-exercise progress charts | `gym/` |
| Mis Viajes — countries, trips, day-by-day itineraries, place guides and travel diary | `viajes/` |
| Mi biblioteca — reading diary: books by year, reviews, favourite quotes, wish list and statistics | `biblioteca/` |

## Local development

```
npm install
npm run dev
npm test
```

## Gimchop (gym)

- Needs an account (username + password; Supabase gets a hidden `username@diegosanchez17.github.io` email). Each person's data lives in Supabase, one JSON row per store (`user_stores`), protected by Row Level Security; only the public key is in the app.
- The phone keeps a copy per account and works offline; changes go up about 2 s later, or when the connection comes back («Ajustes» shows «Pendiente de subir» until then).
- Two phones or tabs never overwrite each other. An upload only goes over the version of the cloud the phone knows (`updated_at`) and a save only over what the tab last read; otherwise both copies are joined from the last one they had in common (`shared/storage.ts`, rules in `gym/store-merge.ts`). Coming back to the app brings what other phones saved.
- Supabase keeps 30 days of earlier versions, to give back a lost workout by hand (`supabase/versions.sql`, steps in `supabase/README.md`).
- One-time setup (project, auth settings, SQL, GitHub variables): [`supabase/README.md`](supabase/README.md). Locally, `.env.local` holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- No emails yet: a forgotten password is changed by hand in Supabase → Authentication → Users.
- The picture of a workout or a month (`gym/share-image.ts`) and the spreadsheet with every set (`gym/workouts-csv.ts`) are made on the phone and handed to its share sheet; the app uploads neither.
- The exercise sheets show an animated figure instead of photos: the videos in `gym/moves/`, recorded by `npm run figure` (`scripts/gym-figure/README.md`). The figure derives from [Écorché](https://github.com/Charleeh/ecorche), BodyParts3D and Z-Anatomy, so those videos are CC BY-SA 4.0 (`gym/moves/LICENSE.md`), and so is the body of the muscle maps, taken from the same figure by `npm run figure:body` (`gym/body/LICENSE.md`).

## Mis Viajes

- Everything (data and photos) lives in IndexedDB in the browser; nothing is sent anywhere. Photos are shrunk on the device (1600 px, WebP) before saving.
- `viajes/data/repo.ts` is the only door to the data, so a sync backend can replace `db.ts` later without touching the screens.
- Ajustes → «Exportar copia» downloads one file with data and photos; «Importar copia» loads it on another device.
- On iPhone, install it from Safari's share menu («Añadir a pantalla de inicio»): Safari can clear data of websites not opened for 7 days.
- Maps use OpenStreetMap tiles and need a connection; the world map works offline.

## Mi biblioteca

- Independent from the other apps: no account, no server and no database. Books, reviews, quotes and uploaded covers live in this browser (IndexedDB); only catalogue searches, covers and synopses use the network.
- «Copia de seguridad» downloads one file with everything, covers included, and loads it on another device.
- A book (`books`) and what I think of it (`entries`, `quotes`) are separate rows, joined by the newest change, so two open tabs never overwrite each other.
- Synopses are always in Spanish: the catalogue's own, else translated by [MyMemory](https://mymemory.translated.net) (free, about 5000 characters a day), else the start of the book's page in the Spanish Wikipedia (`biblioteca/data/synopses.ts`). Only the book's title, author and catalogue text are sent, never reviews or quotes.
- Books come from [Open Library](https://openlibrary.org/developers/api) (`biblioteca/data/catalog.ts`), free and without a key. Google Books answers «quota exceeded» without a key of your own; to use it, restrict the key to this site's address and to that API, because it can be read in the page.
- Rules live in `biblioteca/data/` (tested), screens in `biblioteca/views/`.
- Design notes: `docs/superpowers/specs/2026-12-22-biblioteca-design.md`.

## Adding a new app

1. Create `<name>/index.html` and `<name>/main.ts` (reuse `shared/` for styles, storage, motion helpers, toasts, icons and readable text on colours).
2. Register `<name>` in the `APPS` list of `vite.config.ts`.
3. Add its `manifest.webmanifest`, icons and `sw.js` under `public/<name>/`.
4. Link it from the portal in `index.html`.

Every push to `main` builds and deploys the site (`.github/workflows/deploy.yml`).

Mis Viajes and Mi biblioteca store data only in each device's browser and have export/import for backups; the gym app keeps it in each person's account.
