---
name: puzzle-quality
description: Use whenever adding, changing, generating, importing, classifying, or publishing a puzzle, puzzle generator, solver, validator, or puzzle catalogue. Establishes mandatory quality gates for correctness, uniqueness, difficulty, solvability, regression tests, and CI.
---

# Puzzle quality engineering

## Purpose

Treat every puzzle as production data. A puzzle must not enter a shipped catalogue merely because the generator produced a valid-looking solution. Every game must have explicit rules, an independent validator, a trustworthy solution counter, a calibrated difficulty classifier, and tests that run in CI.

## Required player experience: multi-puzzle levels

Every puzzle game should follow the established Killer Sudoku experience rather than opening directly into one endlessly regenerated puzzle.

- **Game landing screen:** selecting a game opens its own overview/level-selection screen, with a clear title, short rules/instructions, and visible difficulty choices.
- **Multiple puzzles per difficulty:** each difficulty contains a catalogue or sequence of multiple distinct puzzles. A difficulty is not just a generator setting that changes one puzzle when the player presses Next.
- **Level selection screen:** show the available puzzle levels for the selected difficulty. Each level must have a stable identity and its own puzzle content/seed, so players can select a specific puzzle and return to it later.
- **Mandatory shared level-list UI:** reuse the exact established puzzle-selection pattern already used by Classic Sudoku and Killer Sudoku: one `puzzle-select` container, difficulty sections using `puzzle-level`, and level rows using `puzzle-options` + `puzzle-option` (including the same progress/status treatment and responsive layout). Do not invent a separate grid, card style, or navigation pattern for new games. New game level selection must visually and behaviorally match this established pattern; differences require an explicit documented product decision.
- **Progression and status:** show which levels are completed, in progress, locked (if progression is used), or not yet played. Completion of one puzzle must update the corresponding level without resetting progress in other levels or difficulties.
- **Consistent play flow:** selecting a level opens that exact puzzle. Provide a clear way back to the level list, and preserve the player's progress when leaving and returning. Restart resets only the active puzzle; it must not regenerate or replace the level.
- **Difficulty separation:** keep separate puzzle sets and progress for every difficulty. Difficulty labels must follow the quality and calibration rules below; do not treat a level number alone as proof of difficulty.
- **Catalogue integrity:** all levels shown to the player must come from a deterministic, versioned catalogue whose entries pass the validation, uniqueness, solvability, and difficulty checks below. Do not silently substitute a different puzzle when a level is reopened.

Use Killer Sudoku as the product and navigation reference for the overall structure: game overview → difficulty selection → level selection → puzzle play. New games should reuse this flow and visual conventions unless a deliberate product decision documents a different experience.

- **Standardized in-game controls:** all puzzle games must reuse the established Sudoku/Futoshiki control language wherever the action is equivalent. Number pads must share the same dimensions, spacing, selected/disabled states, typography, and responsive breakpoints; toolbars must use consistent iconography, labels, button height, border radius, focus/pressed/disabled states, and action hierarchy. Use the existing shared control classes/components instead of game-specific one-off buttons. Primary actions (such as next puzzle) must be visually distinct in the same way across games; secondary actions (undo, hint, solver, restart, back) must match existing puzzle controls. Do not mix unrelated dark/purple game-specific controls into a game whose surrounding app uses the Sudoku palette. Any necessary game-specific interaction must still inherit the shared control tokens and accessibility behavior.
- **Board visual conventions:** Calcudoku/KenKen boards must follow the visual grammar of the existing Killer Sudoku board: square cell geometry, clear thin cell grid, strong outer frame, visible cage boundaries drawn as a continuous dashed/dotted overlay (not merely thicker cell edges), small but legible cage operation labels anchored consistently in the top-left of each cage, and a distinct active-cell treatment matching Sudoku. Darts must read immediately as a physical dartboard: circular board, 20 radial scoring sectors, alternating traditional black/cream and red/green scoring bands, concentric double/triple/bull rings, legible sector values, and obvious selected-sector state. Do not use a generic pie chart or rectangular ring selector as a substitute.
- **Responsive and accessible interaction:** all custom board regions must be keyboard operable as well as touch/click operable, have descriptive accessible names, visible focus indication, and preserve the same minimum numeric legibility as Killer Sudoku. Test at narrow mobile width and desktop.

- **Consistent game logos/icons:** every game logo or tile icon shown in the game-selection interface must use the same rendered dimensions as the Killer Sudoku logo. Do not scale individual game logos smaller or larger. Apply a visible outer border around each logo/icon container, matching the Killer Sudoku treatment. Keep the image centered and consistently fitted within that bordered area; preserve its aspect ratio and avoid cropping. Apply the same sizing and border rules across all games and responsive breakpoints.
- **Readable puzzle digits:** use Killer Sudoku as the minimum legibility reference for all numeric puzzle boards. Digits in Pyramid, Darts, Calcudoku, and future number games must never render smaller than the minimum digit size used in Killer Sudoku cells at the equivalent viewport. Scale boards to preserve that minimum rather than shrinking digits to fit a larger board. Keep clue labels subordinate but readable, and check the smallest supported mobile viewport as well as desktop.

## Mandatory workflow for every new or changed puzzle game

1. **Write down the rules first.**
   - Define the board, legal states, adjacency/region rules, arithmetic constraints, and completion condition.
   - Make the rule definition independent of UI copy.
   - Add positive and negative examples, including boundary cases.
   - Ensure the UI completion predicate calls the same domain validator used by tests. Never use visual clue completion alone as proof of success.

2. **Validate puzzle data.**
   - Check dimensions, ranges, integer values, references, duplicate constraints, disconnected/overlapping regions, and consistency of every clue with the reference solution.
   - Reject malformed input before invoking expensive search.
   - Validators return explicit errors; they must not silently repair malformed puzzle data.

3. **Prove solution count.**
   - Count solutions up to two (0 = unsatisfiable, 1 = unique, 2 = multiple).
   - The search must be exhaustive until either a second solution is found or the search space is completely exhausted.
   - A timeout/node-budget cutoff is **unknown**, never unique. Represent this separately (for example, a discriminated result with `count` and `complete`) and reject unknown results from production catalogues.
   - Test known zero-, one-, and multiple-solution fixtures.
   - For each imported puzzle, store a verified solution and prove uniqueness. Do not infer uniqueness from row/column totals or from the existence of one supplied solution.
   - For each generated puzzle, prove uniqueness after generation and before publishing.

4. **Check human solvability separately from uniqueness.**
   - Uniqueness does not mean a human can solve the puzzle without guessing.
   - Implement a deterministic, documented technique-based solver for the intended audience. Return solved / stuck / contradiction and, ideally, a technique trace.
   - Define the allowed technique set per difficulty. If the solver gets stuck, do not claim the puzzle is logically solvable.
   - Keep uniqueness search and human-technique solving as separate checks.

5. **Calibrate difficulty using evidence.**
   - Do not label a puzzle using only its requested generation preset.
   - Use measurable features plus a technique-based solve trace: clue count, candidate density, cage/region structure, constraint density, forced-move counts, hardest technique required, and number of logical steps.
   - Make the classifier deterministic and explainable. Store both requested difficulty and measured difficulty if they differ.
   - Calibrate thresholds against a reviewed benchmark set per game and board size. Test that levels are ordered and that representative puzzles land in their intended bands.
   - Do not present a structural heuristic as a verified human difficulty rating; label it clearly as an estimate until calibrated.

6. **Test the full catalogue, not a sample.**
   - Validate every shipped and imported record.
   - Prove exact uniqueness for every record; never test only a representative puzzle.
   - Verify IDs are unique, solution strings are not reused across games when that is a product rule, and every visible record has a supported difficulty.
   - Verify generator determinism for a fixed seed, output validity, uniqueness, difficulty classification, and bounded failure behavior.
   - Add regression fixtures for every discovered bug.
   - Include malformed inputs, edge sizes, sparse/dense clues, and constraints at board boundaries.
   - Keep expensive property/fuzz tests in a separate CI job if necessary, but retain a fast mandatory quality gate on every pull request.

7. **Generation and publishing must fail closed.**
   - A failed validator, non-unique puzzle, unknown solution count, unclassified difficulty, or incomplete test run blocks catalogue publication.
   - Never commit a partial catalogue after a generation/test failure.
   - Record seed, generator version, rule version, measured difficulty, validation result, and solution-count result with generated artefacts where practical.
   - Make generation reproducible and reviewable. Do not generate puzzles in the player's browser.

8. **Verify the app experience.**
   - Test that the UI completion state agrees with the domain validator.
   - Test that imported and generated puzzles can be started, saved, resumed, reset, and completed.
   - Check accessibility labels, keyboard/touch input, responsive layout, and progress status.

## Current repository audit (2027-01-02)

This is a baseline assessment of the existing implementation, not a certification that every current puzzle is production-verified.

### Sudoku / Killer Sudoku
- `src/generator.ts` creates valid patterned Sudoku solutions and removes clues while preserving a unique solution. Killer cages are generated as connected regions.
- `validatePuzzle` and `countSolutions` provide structural and uniqueness checks; standard Killer puzzles also pass `isLogicallySolvable`.
- **Gap:** `analyzeDifficulty` primarily scores clue count and average cage size. Its `basis` is correctly named `configured-generation-parameters`; it is not a human-solving difficulty rating.
- `solveKillerWithTechniques` now performs candidate-based cage-combination propagation, naked/hidden singles, and contradiction-tested forcing assumptions without reading the stored solution. It returns a step trace and forcing depth. This is a solver diagnostic, not yet a calibrated human difficulty rating; any branch-dependent completion must be reported as requiring forcing/search rather than pure deduction.
- **Fixed in this implementation:** `tests/generator.test.ts` now runs exhaustive solution counting for every shipped Sudoku and Killer Sudoku record. The mandatory CI quality gate runs this check on every push and pull request.

### Number puzzles (Pyramid, Darts, Calcudoku)
- `src/numberGames.tsx` provides seeded generators, validators/solvers for the three new puzzle families and five named difficulty presets.
- `tests/numberGames.test.ts` checks deterministic generation, pyramid arithmetic, darts target totals, Calcudoku cage coverage, and solver-produced valid boards for every difficulty.
- **Fixed in this implementation:** the three games now have interactive cell/ring input, seeded difficulty selection, timer, local save/resume, restart, hints, undo where supported, solver actions, and validator-based completion for Calcudoku and Darts. Pyramid completion checks every adjacent sum.
- Darts generation now selects targets with exactly one ring combination, and tests assert the solver returns the generated choices uniquely.
- Calcudoku solutions are varied deterministically by seed while preserving Latin row/column constraints; cage coverage and solver validity are tested.
- **Remaining gaps:** Calcudoku's generated clues are not yet exhaustively uniqueness-proved; pyramid generation does not yet prove that its given values yield a unique fill; difficulty presets are structural parameters, not calibrated human difficulty. UI-level save/resume and accessibility behavior still need automated tests.

### Futoshiki
- `src/futoshikiGenerator.ts` creates Latin-square solutions, generates adjacent inequalities, removes clues while checking uniqueness, and validates all shipped records.
- `analyzeFutoshikiDifficulty` is explicitly a structural heuristic based on clues and inequality coverage.
- **Gap:** there is no technique-trace solver, so the five labels are structural estimates, not proven human difficulty tiers. Benchmark the classifier against actual solve traces and player-reviewed examples.

### Octos / Clouds
- `src/cloudGenerator.ts` generates rectangle layouts and derives row/column totals. It has a bounded solution counter.
- **Fixed in this audit:** `countCloudSolutions` now returns `-1` (unknown/incomplete) when its node budget is exhausted before it can prove the requested count. A regression test forces a tiny budget and verifies the fail-closed behavior. This is a numeric sentinel for compatibility; a discriminated result type would be clearer in a future API revision.
- **Fixed in this implementation:** the full Octos catalogue test now counts solutions for every imported and generated record. Imported magazine records must also prove exactly one solution; 0, 2, or -1 (budget exhausted/unknown) blocks CI. The records still do not carry a stored reference solution, so their uniqueness is proven from clues but the app does not have a persisted editorial solution.
- **Gap:** the generated difficulty presets vary board size and number/size of rectangles. That does not yet demonstrate that the actual puzzle-solving difficulty increases monotonically. Calibrate with a solver/benchmark set.
- **Gap:** the UI currently validates the player's selected cells using rectangle and clue rules, which is good; keep that same validator as the single source of truth for completion.

### CI and catalogue workflow
- `npm test` and `npm run build` already run in `.github/workflows/ci.yml`.
- The catalogue workflow runs tests and build before committing generated files.
- **Fixed in this implementation:** `npm run test:quality` is an explicit CI gate covering all Sudoku/Killer, Futoshiki, and Octos catalogue records. It runs before the complete test suite and production build. Catalogue generation already runs tests and build before its commit step, so any failed quality assertion blocks publication.

## Definition of done for a new puzzle type

- [ ] Rules and completion predicate documented.
- [ ] Independent data validator with malformed-input tests.
- [ ] Exhaustive solution counter with explicit incomplete/unknown status.
- [ ] Known 0/1/2-solution fixtures.
- [ ] Human-technique solver or an honest statement that human solvability is not certified. Branch-dependent solving must be distinguished from deduction-only solving.
- [ ] Difficulty features, trace, calibration data, and truthful labels.
- [ ] Every shipped/imported/generated puzzle validated and uniqueness-proved.
- [ ] Deterministic seeded generator and regression tests.
- [ ] CI blocks catalogue publication on any failed or incomplete check.
- [ ] UI completion, save/resume, and accessibility tests.

## Required reporting language

Use precise terms:
- “Valid” means the rule validator accepts the puzzle and reference solution.
- “Unique” means exhaustive search completed and found exactly one solution.
- “Human-solvable with the supported techniques” means the technique solver completed without guessing.
- “Difficulty estimate” means a heuristic or uncalibrated classifier.
- “Unknown” means a search budget/time limit prevented a proof.

Never describe a puzzle set as fully verified if any of these checks are skipped or inconclusive.
