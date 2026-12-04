# Airport Code Hunt

A mobile game: spot three letters out in the world that make an airport code, photograph them, and score points based on how obscure the airport is.

Play it at [airports.micmcgrorty.dev](https://airports.micmcgrorty.dev). Add it to your phone's home screen to play it like an app, offline included.

## Game rules

- The three letters must be **a single word on their own**: exactly three letters, nothing attached either side. A sign reading "EDINBURGH" does not count as EDI.
- **Spaced-out letters count** as one word: "G L A" on a sign is GLA.
- All three letters must be in **the same typeface**.
- **Closed airports don't count**: only airports that are open and have an IATA code.
- The same airport can be scored **any number of times**. It's about spotting codes in the wild: EDI on a shop sign one day and on a number plate the next are two separate sightings.
- No anti-cheat. It's played on trust.

## How a turn works

1. **Snap:** take a photo. On a phone, this opens the rear camera.
2. **Crop:** drag a box tightly around the three letters. A tight crop makes the biggest difference to OCR accuracy. The crop is cut out scaled down to at most 240 pixels tall, which is all reading it needs.
3. **Clean up:** the crop is scaled to a set height and turned black and white, flipped if its edge is dark (so the letters are dark on light), sheared upright if the letters slant, and given a white margin.
4. **Read:** Tesseract.js reads the crop as one line of capital letters, first finding the line in it and, if that doesn't give three letters, reading the whole crop as the line (each reads some letters the other misses). It starts loading as soon as a photo is picked, so it's usually ready by the time the crop is.
5. **Check the word:** only exactly one three-letter word counts. Anything else (a longer word, too few letters, more than one word, nothing at all) is explained rather than guessed at, with the option to crop again or retake the photo.
6. **Confirm:** the letters show on three split-flap tiles, with the airport they spell, where it is, and what it scores. Tap a tile to fix a misread letter. Letters that aren't an airport code can't be recorded.
7. **Score:** record the sighting. It keeps the points it scored then and a small thumbnail of the crop. The score screen shows the points won and the new total, and Snap another goes straight back to the camera.

The home screen shows the total score and a board of the five airports that have scored most ("EDI ×3"), each linking to its OurAirports page. The full collection lists every airport spotted, 20 at a time, to search by code, name or place and sort by rarest, most recent, most seen or code.

## Scoring

Points depend on how obscure the airport is, using OurAirports' `type` and `scheduled_service` fields:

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

The whole table lives in `src/scoring/tiers.ts`, so balancing is a single-file change. A sighting keeps the points it scored when it was recorded, so rebalancing never changes past scores. The tiers are rough: Barra, with its beach runway, counts as a medium airport and scores only 50.

## Airport data

- Source: [OurAirports](https://ourairports.com/data/) `airports.csv`, which is public domain.
- Converted **once by hand** to `public/airports.json`, keyed by code, and committed. It rarely changes, so there's no build script; [AGENTS.md](AGENTS.md) has the conversion rules for refreshing it, and a test checks the file against them.
- 9,054 open airports with a three-letter IATA code, so about half of all 17,576 three-letter combinations are real codes.
- Each airport keeps its OurAirports ident (for linking to its page), name, city, country, type, whether it has scheduled airline service, and its position.

## Stack

- React 19, in TypeScript, as a client-only single-page app: no backend, no accounts
- CSS modules, with design tokens as CSS custom properties, and Inter, Space Grotesk and JetBrains Mono served from the site itself
- [Vite+](https://viteplus.dev): Vite for dev and build, Vitest for unit tests, Oxlint and Oxfmt for linting and formatting
- [Tesseract.js](https://tesseract.projectnaptha.com) for OCR, with its worker, core and English model served from the site itself
- `vite-plugin-pwa` (Workbox) for the manifest and service worker
- Playwright for end-to-end tests on desktop and mobile Chromium, using generated photos of signs
- GitHub Actions for CI, and Netlify for hosting and deploy previews

## How it works

- **The camera is a file input** (`capture="environment"`), not `getUserMedia`: it needs no camera permission, gives the camera's full resolution and works on every phone.
- **OCR runs in a web worker**, so the page stays responsive while it reads. The first scan downloads about 7 MB (the core build the browser supports and a 2.9 MB English model); after that it's cached. The files' path names the Tesseract package versions, so they're cached for good and an upgrade gets new URLs.
- **Sightings are stored on the device** in IndexedDB, behind one small module, so it can be swapped for an API later. Beside them it keeps a summary of each airport's (count, points, the latest sighting), updated in the same step as each new sighting, so the app reads one entry per airport instead of every sighting and its thumbnail.
- **It works offline.** The service worker precaches the app and the airport data, and caches the OCR files the first time they're used, so after one scan online the whole game works without a connection.
- **Failures are recoverable.** If the text reader or the airport data can't load (say, offline before the first scan), the app says so and offers Try again.
- **Tests come first.** The logic (reading OCR text as a code, scoring, sightings, the crop maths, the image clean-up, the stages of a turn) has unit tests. The e2e suite plays whole turns against generated photos of signs, including real OCR, failures and offline play.

## Not yet

- OCR has only been tested on generated signs. The next step is a field test with real photos, then tuning the clean-up (and the points table) against them.
- Cropping needs a touch screen or a mouse; there's no keyboard way to draw the box.

## Later (v2)

- Backend: accounts, synced history, leaderboards.
- Store photos server-side; strip GPS data (EXIF) unless the player opts into a "where I found it" map.
- Better OCR for stylised or angled text, e.g. a vision model behind an API.
- A finer obscurity measure, such as route counts or passenger numbers on a log scale.

## Development

Needs Node 24.3 or later.

```sh
npm i
npm run dev        # start the dev server
npm run check      # format, lint and type check
npm test           # unit tests
npm run test:e2e   # end-to-end tests (first: npx playwright install chromium)
```

See [AGENTS.md](AGENTS.md) for the layout and conventions.
