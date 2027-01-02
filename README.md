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

Puzzle generation is intentionally kept outside the app. It is triggered manually from GitHub Actions via **Actions → Generate puzzle catalogue → Run workflow**. Choose Classic or Killer Sudoku, difficulty, quantity and whether the generated puzzles should immediately be visible in the app.

The workflow runs the generator in `scripts/generate-puzzles.ts`, validates each puzzle (including a unique solution), runs the test suite and production build, then commits the generated records to `src/generatedPuzzles.ts`. Git is the source of truth: the app only reads the committed catalogue and never generates or edits puzzles on a player's device.

Each puzzle record has an `id`, `difficulty`, `showInApp` boolean and `tags`. Existing shipped puzzles are tagged `default`; generated puzzles are tagged `generated`. Set `showInApp` to `false` to keep a generated puzzle in the repository but out of the app library. The workflow input controls this at generation time.

The parameterized generator is in `src/generator.ts`. Difficulty presets currently target these clue counts: Beginner 42–48, Easy 36–41, Medium 31–35, Hard 27–30 and Expert 23–26. Killer Sudoku also uses configured cage-size ranges. Automatic validation checks the reference solution, cage structure and that exactly one solution exists. Difficulty analysis is currently parameter-based, not a full human-solving-technique rating.


## Puzzle quality skill

Use the repository skill at [`skills/puzzle-quality/SKILL.md`](skills/puzzle-quality/SKILL.md) whenever adding or modifying a puzzle type, generator, difficulty classifier, validator, or catalogue. It defines the required quality gates and records the current audit findings, including the remaining uniqueness and difficulty-calibration gaps.
