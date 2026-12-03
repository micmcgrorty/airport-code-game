# Airport Code Hunt

A mobile game: spot three letters out in the world that make an airport code, photograph them, and score points based on how obscure the airport is.

> Status: planning. No code yet.

## Game rules

- The three letters must be **a single word on their own**: exactly three letters, nothing attached either side. A sign reading "EDINBURGH" does not count as EDI.
- All three letters must be in **the same typeface**.
- The same airport can be scored **any number of times**. It's about spotting codes in the wild: EDI on a shop sign one day and on a number plate the next are two separate sightings.
- No anti-cheat. It's played on trust.

**Open question:** do spaced-out letters, like "G L A" on a sign, count as one word?

## How a turn works

1. **Snap:** take a photo with the phone's rear camera.
2. **Crop:** drag a box tightly around the three letters. A tight crop makes the biggest difference to OCR accuracy.
3. **Clean up:** scale the crop to a consistent height, convert to greyscale, boost the contrast, flip light-on-dark signs, and add a white margin.
4. **Read:** run OCR on the crop with Tesseract.js (`A–Z` only, single-line mode).
5. **Check the word:** accept only an exact three-letter word. If the OCR finds a longer word, say why it doesn't count rather than guessing.
6. **Confirm:** show the result on three editable letter tiles so the player can fix a misread letter.
7. **Score:** look up the code and record the sighting with its points.

## Tech decisions

- **React + TypeScript + Vite**, as a client-only single-page app for v1. No backend, no database.
- **PWA**, so it can be installed to the home screen and works offline (`vite-plugin-pwa`):
  - The service worker precaches the app shell and the airport data.
  - Tesseract's worker, WASM core and English model are served from our own origin, not a CDN, and cached on first use.
- **OCR runs in a web worker.** It's no slower, but it keeps the UI responsive while it reads. The slow part is the first scan, which downloads the text reader (~7 MB), so start that download as soon as a photo is picked.
- **Sightings are stored on the device** in IndexedDB, behind one small module so it can be swapped for an API later.
- **Tests come first** (Vitest + Testing Library), especially for the code-guessing, scoring and sightings logic.

## Airport data

- Source: [OurAirports](https://ourairports.com/data/) `airports.csv`, which is public domain.
- Converted **once by hand**: keep only rows with a valid three-letter IATA code, write them as JSON keyed by code, and commit the file. It rarely changes, so no build script is needed.
- Fields to keep: code, OurAirports ident (for linking to the airport's page), name, city, country, type, whether it has scheduled airline service, and lat/lon.
- About 9,000 airports, so roughly half of all 17,576 three-letter combinations are real codes.

## Scoring

Points depend on how obscure the airport is, using OurAirports' `type` and `scheduled_service` fields. A starting point to tune once it's being played:

| Tier                                          | Points |
| --------------------------------------------- | ------ |
| Major hub (large airport, scheduled service)  | 10     |
| Large airport, no scheduled service           | 25     |
| Regional (medium, scheduled)                  | 50     |
| Quiet regional (medium, no scheduled service) | 100    |
| Small airport with airline service            | 150    |
| Airstrip (small, no scheduled service)        | 250    |
| Seaplane base                                 | 400    |
| Heliport                                      | 500    |
| Balloonport                                   | 1000   |

Keep all the numbers in one table so balancing is a single-file change. The tiers are rough: Barra, with its beach runway, counts as a medium airport and would score only 50.

## Build plan

1. **Setup:** Vite + React + TypeScript, Vitest, `vite-plugin-pwa`, Tesseract.js, and `idb-keyval` for IndexedDB.
2. **Airport data:** hand-convert the OurAirports CSV to `public/airports.json` and commit it.
3. **Core logic, test-first:**
   - `guessCode`: raw OCR text to a three-letter word, or a reason it doesn't count.
   - `scoreAirport`: tier and points for an airport.
   - `recordSighting`: add a sighting. Total score is the sum of all sightings.
4. **Game flow:** snap, crop, clean up, OCR, confirm, score. Add a collection screen grouped by airport, with a count per airport ("EDI ×3").
5. **Offline:** precache the app and data; serve and cache the OCR files from our own origin.

## Later (v2, not now)

- Backend: accounts, synced history, leaderboards.
- Store photos server-side; strip GPS data (EXIF) unless the player opts into a "where I found it" map.
- Better OCR for stylised or angled text, e.g. a vision model behind an API.
- A finer obscurity measure, such as route counts or passenger numbers on a log scale.
