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


## Native Android and iOS preparation

The `mobile-prep` branch adds a Capacitor wrapper around the existing Vite app. The web app remains on `main`; the native preparation is isolated until it is ready to merge.

- App ID: `com.puzzleclub.app`
- App name: `Puzzle Club`
- Android and iOS builds use relative web asset paths so the bundled app works inside the native WebView.
- Pushes to `mobile-prep` run the native build workflow. You can also start it manually from GitHub Actions.
- The workflow uploads an Android debug APK and an unsigned iOS Simulator app as build artifacts.

### Local native development

Use Node.js 20+, Android Studio with an Android SDK and JDK 17 for Android. iOS development and App Store packaging require macOS with Xcode.

```bash
npm install
npm run mobile:sync
npm run mobile:add:android
npm run mobile:add:ios
```

After the platform folders have been generated, use `npm run mobile:sync` after web changes, then open the projects with `npm run mobile:open:android` or `npm run mobile:open:ios`.

### Store release requirements

The CI artifacts are for testing, not store submission. Google Play needs a signed Android App Bundle and a protected upload key. App Store distribution needs an Apple Developer account, signing certificates, provisioning profiles and App Store Connect configuration. Those credentials must be stored as GitHub Actions secrets; never commit them to the repository.


## Puzzle generation and database

Sudoku puzzles are stored in the local puzzle database module at `src/puzzleDatabase.ts`. Each record has a stable `id`, a `difficulty`, a `showInApp` boolean and lifecycle `tags`. Shipped puzzles are tagged `default`; generated puzzles are tagged `generated`. Generated records are stored in localStorage on the current device and are not shown in the library unless `showInApp` is set to `true`.

The parameterized generator is in `src/generator.ts`. Call `generateAndStorePuzzle({ difficulty: 'Medium', kind: 'classic' })` to generate, validate and save a puzzle. The generator supports `classic` and `killer`, optional clue ranges, cage-size ranges, deterministic seeds and attempt limits. Difficulty presets define the clue and cage-size targets.

Every generated puzzle is checked for a valid reference solution, valid cage structure and exactly one solution before it is stored. The current difficulty analysis reports a parameter-based estimate (clue density and, for Killer Sudoku, average cage size); it is not yet a full human-solving-technique rating. The analysis explicitly exposes this basis so the estimate is not mistaken for a proven logical difficulty.
