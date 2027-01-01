# Puzzle Club

A mobile-first, offline-capable puzzle PWA. SomSudoku is the first playable game.

## Run locally

- Install Node.js 20 or newer.
- Run `npm install`.
- Run `npm run dev` for local development.
- Run `npm test` for tests and `npm run build` for a production build.

## MVP scope

- English interface, responsive mobile-first layout.
- Ten fixed SomSudoku puzzle entries across five difficulty labels.
- 9×9 Sudoku constraints and sum-cage model.
- Local autosave, restart confirmation, undo, hints and candidate notes.
- PWA installability and offline app-shell caching.

Progress and settings are stored locally in the browser. No account or server is required.

## Puzzle data note

The initial puzzle set is a development seed. Before public release, each puzzle must be run through a uniqueness validator and the cage layout should be visually rendered with explicit dashed boundaries and cage target labels. The current UI exposes the rule explanation but is an early playable scaffold, not a fully validated production puzzle pack.
