# Airport Code Hunt Agent Guide

A React single-page app built with Vite+ (the `vp` CLI: Vite, Vitest, Oxlint, Oxfmt). Players photograph three letters in the wild that make an airport code and score points by how obscure the airport is. See `README.md` for the game rules, scoring and how a turn works. Vite+ ships its docs at `node_modules/vite-plus/docs`.

## Commands

```sh
npm i
npm run dev        # vp dev
npm run build      # vp build → dist/
npm run preview    # vp preview, serves dist/ on port 4173
npm run check      # vp check: format, lint and type check
npm run fix        # vp check --fix: format and apply lint fixes
npm test           # Vitest unit tests in src/
npm run test:e2e   # Playwright suite in e2e/
```

Run `npm run check` and `npm test` before committing. `check` must pass with no warnings. Lint, format and test settings live in `vite.config.ts` (`lint`, `fmt` and `test` blocks); there are no separate `.oxlintrc` or `.oxfmtrc` files. The `lint` block also loads React Doctor (`oxlint-plugin-react-doctor`) as a JS plugin with its recommended rules, minus its copies of Oxlint's native `react` and `jsx-a11y` rules. Fix what it reports; if a rule is wrong for this codebase, turn it off in the `lint` block with a comment saying why, never with an inline disable comment.

`npm run test:e2e` builds the app, serves it with `vp preview` on port 4173, and runs on desktop and mobile Chromium. Set `E2E_BASE_URL` to run it against a deployed site instead. Install the browser once with `npx playwright install chromium`.

npm scripts must not use `&&` or inline env vars, because they need to run under any `script-shell`, including Windows PowerShell.

`package.json` `overrides` alias `vite` to the Vite+ core and pin `vitest` to the version Vite+ bundles. Keep them in step with the `vite-plus` version when upgrading. `oxlint-plugin-react-doctor` is pinned exactly; after upgrading either it or `vite-plus`, check that the Oxlint bundled with Vite+ still loads it (`npm run check` reports `react-doctor(...)` findings on code that breaks its rules).

## Deploying

The site is live at https://airports.micmcgrorty.dev. Netlify builds and hosts it (`netlify.toml`): `npm run build` publishes `dist/` using Node 24, and the build writes the commit SHA to `/version.txt`. There's one page, so Netlify's default routing is enough: anything that isn't a file in `dist/` gets a 404. Files in `/assets/` are fingerprinted by Vite, so they're cached for a year. Each PR gets a deploy preview, and the "Deploy preview" workflow waits for the preview to serve the PR's commit, checks status codes and asset caching, then runs the e2e suite against it. It needs the repository variable `NETLIFY_SITE_NAME`.

### Link preview

`index.html` has Open Graph and Twitter card tags, so a shared link shows a card. Their URLs must be absolute, so they name the live domain; change them if it moves. The card's image is `public/social-preview.png` (1200×630, PNG, since most sites won't show SVG), rendered once with Playwright from a page in the app's style, like the icons. It shows real airports and their tiers' points, so check it if the tiers change. The service worker doesn't precache it, because the app never shows it.

## Airport data

`public/airports.json` is every airport with an IATA code, keyed by code, converted once by hand from [OurAirports](https://ourairports.com/data/)' public-domain `airports.csv`. It's fetched at runtime, not bundled. To refresh it, convert a new download with the same rules and commit the result:

- Keep rows whose `iata_code` is three letters A–Z, and leave out `type` `closed` (closed airports don't count). Stop if a code appears twice.
- Write `{ ident, name, city, country, type, scheduled, lat, lon }` from `ident`, `name`, `municipality` (left out when empty), `iso_country`, `type`, `scheduled_service` (`"yes"` → `true`), and the coordinates rounded to 4 decimal places.
- Sort by code and write one airport per line.

`src/airports/airports-data.test.ts` checks the file against these rules.

## OCR files

Tesseract's worker, core and English model are served from our own origin at `/ocr/tesseract-<version>-eng-<version>/`, never a CDN. The path names the package versions (`src/scan/ocr-path.ts`), so an upgrade gets new URLs and Netlify caches the files for a year. `src/scan/ocr-files.ts` is a Vite plugin that serves them from `node_modules` in dev and copies them into `dist/ocr/` at build. `tesseract.js`, `tesseract.js-core` and `@tesseract.js-data/eng` are pinned exactly; after upgrading, check the file names in `ocr-files.ts` still exist (the build fails if they don't) and run the e2e suite, which checks the reader makes no requests to other sites.

## Offline

`vite-plugin-pwa` (configured in `vite.config.ts`) makes the app installable (manifest, icons in `public/icons/`, rendered from `public/favicon.svg`) and generates a Workbox service worker. It precaches the app shell and `airports.json`, and caches the OCR files the first time they're used, so after one scan online the game works offline. A new version takes over at once (`skipWaiting`, `clientsClaim`). The service worker isn't used in dev. E2E tests that fail requests with `page.route` must block service workers (`test.use({ serviceWorkers: "block" })`), because `page.route` can't see requests the service worker answers.

## Layout

`src/` is organised by feature, with tests beside the code they test.

- `app/`: the shell. `main.tsx` mounts the app, `app.tsx` shows the screen for the turn's stage, `turn.ts` is the turn as a store (`createTurn`, read with `useSyncExternalStore`) that moves it through its stages (snap → crop → read → …). It owns the turn's async work and images: it drops results that arrive after the player has moved on, ignores calls it can't act on (so a double tap records once), and releases each image once it stops showing it. The scanner, the object URLs (`object-urls.ts`) and recording a sighting are ports, so its tests use fakes, `global.css` holds the design tokens (a departure hall: signage yellow on dark, split-flap tiles, boarding passes) and base styles, `fonts.css` the three typefaces (Latin subsets of Inter, Space Grotesk and JetBrains Mono from `@fontsource-variable`, bundled and precached so they work offline), `buttons.module.css` the kinds of button, `flaps.tsx` text on split-flap tiles (with a label for screen readers, since the tiles are decoration), `icons.tsx` the line icons, and `load-boundary.tsx` the error boundary that offers Try again when something read with `use()` fails to load.
- `collection/`: what the player has spotted. `collection.tsx` is the home screen's total score and its board of the five airports that have scored most, each linking to its OurAirports page. `collection-screen.tsx` is every airport spotted, 20 at a time, which `browse.ts` searches (by code, name, place or country), sorts and splits into tiers.
- `airports/`: the airport data. `airports.ts` defines `Airport`, `fetchAirports` (loads `/airports.json` and finds an airport by code), `loadAirports` (fetches once for the whole app; components read it with `use()` inside `Suspense` and a `LoadBoundary`, and a failure is kept until `reloadAirports()`) and `countryName`.
- `sightings/`: what the player has spotted. `sightings.ts` records a sighting (scoring it then, so its points never change) and, in the same step, updates its airport's summary (`AirportSightings`: count, points and the latest sighting). The app reads only the summaries, never every sighting, and totals and ranks them. Storage is passed in: `idb-storage.ts` keeps sightings and summaries in IndexedDB on the device (version 2 of the database added the summaries, building them once from the sightings already stored), and tests use a `Map` or `fake-indexeddb`. It's the one place to change for a backend later. `store.ts` is the app's one store, and `thumbnail.ts` shrinks the crop to the small JPEG a sighting keeps, as a data URL so it can be shown with no object URL to manage.
- `scoring/`: points. `tiers.ts` is the one table of tiers and points (balancing the game means changing it only), `score-airport.ts` picks an airport's tier, and `tierRank` says where a tier ranks ("Tier 5 of 8").
- `scan/`: turning a photo into a code. `snap-button.tsx` takes the photo with a file input (`capture="environment"` opens the rear camera), `turn-progress.tsx` shows where a turn is (snap, crop, check), `crop-screen.tsx` lets the player drag a box around the letters (`crop-box.ts` turns the drag into photo pixels, `crop-image.ts` cuts it out), `scanner.ts` turns a crop into a guess at its code: it cleans the crop up, reads it (again as a raw line if finding the line doesn't give a code), and rejects only with a `ScanError` saying whether the reader couldn't be loaded or the crop couldn't be read. It takes both halves as ports, so its tests use fakes: `prepare-crop.ts` cleans the crop up on a canvas using the pure pixel functions in `clean-up.ts`, and `ocr.ts` is the Tesseract.js engine (in its own web worker, warmed up as soon as a photo is picked). `app-scanner.ts` makes the app's one scanner. `reading-screen.tsx` shows the crop while it's read, `confirm-screen.tsx` shows the letters read on tiles the player can correct, with the airport they spell and its score as a boarding pass, `unreadable-screen.tsx` says why the crop doesn't give a code: the letters read aren't one, or the crop couldn't be read (`describe-guess.ts` words it), `scored-screen.tsx` shows the points won and the new total, with a button to snap another straight away, and `guess-code.ts` reads OCR text as exactly one three-letter word, or says why it doesn't count.

## Conventions

- E2E tests are the behaviour contract, so they must not depend on the framework. Locate by role and text, never by class or DOM shape.
- Style with CSS modules and the tokens in `global.css`.
- E2E photos are fake signs in `e2e/fixtures/`, rendered with Playwright, not photos of real places.
- Write each e2e test with plain Playwright calls; don't add shared helper modules. Helpers local to a spec file are fine. Test user flows, not CSS.
