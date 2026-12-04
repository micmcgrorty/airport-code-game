# Airport Code Hunt Agent Guide

A React single-page app built with Vite+ (the `vp` CLI: Vite, Vitest, Oxlint, Oxfmt). Players photograph three letters in the wild that make an airport code and score points by how obscure the airport is. See `README.md` for the game rules and build plan. Vite+ ships its docs at `node_modules/vite-plus/docs`.

## Commands

```sh
npm i
npm run dev        # vp dev
npm run build      # vp build → dist/
npm run preview    # vp preview, serves dist/ on port 4173
npm run check      # vp check: format, lint and type check
npm run fix        # vp check --fix: format and apply lint fixes
npm test           # Vitest unit tests in src/
```

Run `npm run check` and `npm test` before committing. `check` must pass with no warnings. Lint, format and test settings live in `vite.config.ts` (`lint`, `fmt` and `test` blocks); there are no separate `.oxlintrc` or `.oxfmtrc` files. The `lint` block also loads React Doctor (`oxlint-plugin-react-doctor`) as a JS plugin with its recommended rules, minus its copies of Oxlint's native `react` and `jsx-a11y` rules. Fix what it reports; if a rule is wrong for this codebase, turn it off in the `lint` block with a comment saying why, never with an inline disable comment.

npm scripts must not use `&&` or inline env vars, because they need to run under any `script-shell`, including Windows PowerShell.

`package.json` `overrides` alias `vite` to the Vite+ core and pin `vitest` to the version Vite+ bundles. Keep them in step with the `vite-plus` version when upgrading. `oxlint-plugin-react-doctor` is pinned exactly; after upgrading either it or `vite-plus`, check that the Oxlint bundled with Vite+ still loads it (`npm run check` reports `react-doctor(...)` findings on code that breaks its rules).

## Deploying

Netlify builds and hosts the site (`netlify.toml`): `npm run build` publishes `dist/` using Node 24. There's one page, so Netlify's default routing is enough: anything that isn't a file in `dist/` gets a 404. Files in `/assets/` are fingerprinted by Vite, so they're cached for a year.

## Layout

`src/` is organised by feature, with tests beside the code they test.

- `app/`: the shell. `main.tsx` mounts the app and `app.tsx` is the top-level component.
- `scan/`: turning a photo into a code. `guess-code.ts` reads OCR text as exactly one three-letter word, or says why it doesn't count.
