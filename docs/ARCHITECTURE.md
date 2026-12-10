# Canopy Keepers — Technical Architecture

> **Status**: Phase 3D.1 — Technical Hardening Complete (Accessibility, Responsive Polish, Offline Reliability & Playtest Readiness)  
> **Companion Documents**: [docs/GDD.md](./GDD.md), [docs/DECISIONS.md](./DECISIONS.md), [docs/ROADMAP.md](./ROADMAP.md)

---

## 1. Architectural Overview

**Canopy Keepers** uses a strict layered web architecture designed to keep ecological rules deterministic, UI accessible, rendering smooth, and offline FLL demonstrations completely reliable.

```mermaid
flowchart TD
    subgraph UI["React UI Layer (src/app, src/ui)"]
        Hud["ForestHud, Action Bar & Demo/Habitat Banners"]
        Plots["AccessiblePlotPanel (Plots 1–12)"]
        Market["MarketplaceModal (3 Seeds + 1 Bundle)"]
        Trivia["NatureTriviaModal (5-Q Offline Quiz)"]
        Rescue["TurtleRescueModal, VictorySummaryModal & DemoModeConfirmModal"]
    end

    subgraph State["Shared State Store (src/store)"]
        Zustand["Zustand Store (subscribeWithSelector + Mode Routing)"]
    end

    subgraph Sim["Pure TypeScript Simulation (src/simulation)"]
        Actions["Immutable Forest, Bundle, Rescue, Milestone & Hydration Actions"]
        Econ["Economy Validation (Treelings)"]
        Growth["Deterministic Timestamp Growth (1× Normal / 2× Demo)"]
        Ecology["Derived Ecology, Biodiversity, Eligibility & Victory"]
        TriviaSim["Deterministic Trivia Selector & Reward Engine"]
    end

    subgraph Content["Static Content Layer (src/content)"]
        Zod["Zod Cross-Record Validators"]
        Data["Whispering Woods, Marketplace & 30-Q Trivia Bank"]
    end

    subgraph Game["Phaser 3 Canvas Layer (src/game)"]
        Host["PhaserGame.tsx Lifecycle Host"]
        Scene["WhisperingWoodsScene (300ms Tick + Local Turtle Layer)"]
        Art["whisperingWoodsArt.ts (Pure Graphics + Box Turtle)"]
        Sync["growthSync.ts (One-Time Maturity & Milestone Guard)"]
    end

    subgraph Persist["Local-First & Demo Persistence (src/persistence)"]
        Repo["LocalStorageSaveRepository (Normal Mode)"]
        DemoRepo["InMemoryDemoRepository (Isolated 2× Judge Demo)"]
        SaveSchema["Strict Zod SaveEnvelope Validator"]
    end

    Hud -->|"Tool Select, Mode & Modal Triggers"| Zustand
    Plots -->|"setFocusedPlotId / interactWithPlot"| Zustand
    Market -->|"buySeed / buySeedBundle"| Zustand
    Trivia -->|"claimTriviaRoundReward (Once on Q5)"| Zustand
    Rescue -->|"rescueWildlife / enterDemoMode / resetDemoMode"| Zustand
    UI -->|"Computes Derived Ecology, Eligibility & Victory Purely"| Ecology
    Zustand -->|"Delegates Atomic Rules"| Actions
    Zustand -->|"Delegates Reward Calculation"| TriviaSim
    Zustand -->|"Normal Mode Save/Load"| Repo
    Zustand -->|"Demo Mode Save/Load (Zero localStorage)"| DemoRepo
    Repo --> SaveSchema
    DemoRepo --> SaveSchema
    SaveSchema -->|"Cross-checks Catalog"| Data
    Zustand -->|"subscribe(selector) & isModalOpen Input Lock"| Scene
    Scene -->|"Click Intent -> interactWithPlot(plotId)"| Zustand
    Scene --> Sync
    Sync -->|"hydrateNow() ONLY on Newly Matured Tree or Unclaimed Milestone"| Zustand
    Scene --> Art
    Host -->|"Mounts / Resizes / Destroys"| Scene
```

---

## 2. Module Boundaries & Responsibilities

| Directory              | Layer                      | Strict Responsibility                                                                                                                                                                           | Must NOT Depend On                                                                        |
| :--------------------- | :------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| `src/simulation/`      | Pure Domain Core           | Authoritative MVP state types, economy validation, bundle purchase, Trivia selection/reward math, `rescueAnimal`, one-time restoration milestones, `1×`/`2×` growth, derived ecology & victory. | React, Phaser, Zustand, DOM, `localStorage`, `Date.now()`                                 |
| `src/content/`         | Static Content & Schemas   | Locked _Whispering Woods_ MVP catalog, Compact Marketplace catalog, 30-question offline Trivia bank, and cross-record Zod schemas.                                                              | React, Phaser, Zustand, network APIs                                                      |
| `src/persistence/`     | Local-First & Demo Storage | Versioned `SaveEnvelope`, strict Zod save validation, `LocalStorageSaveRepository`, isolated `InMemoryDemoRepository`, and `loadOrCreateHydratedState`.                                         | React, Phaser, Zustand                                                                    |
| `src/store/`           | Coordination Store         | Typed Zustand store (`subscribeWithSelector`) owning authoritative `gameState`, normal/demo repository routing, `growthSpeedMultiplier`, session-only UI/Trivia/Victory flags, and persistence. | Phaser scene objects, duplicating derived ecology metrics                                 |
| `src/game/`            | Phaser 3 Rendering Layer   | `WhisperingWoodsScene`, original Graphics silhouettes & Box Turtle (`whisperingWoodsArt.ts`), `growthSync.ts`, modal-locked plot hit-zones.                                                     | Owning authoritative economy/ecology/rescue/victory state; reading/writing `localStorage` |
| `src/ui/` & `src/app/` | React Application Layer    | `ForestHud`, `AccessiblePlotPanel`, `MarketplaceModal`, `NatureTriviaModal`, `TurtleRescueModal`, `VictorySummaryModal`, `DemoModeConfirmModal`, shared `useDialogAccessibility` focus trap.    | Direct mutation of Phaser scene internals; direct `localStorage` calls                    |
| `src/types/`           | Shared Primitives          | Lightweight cross-layer types (`CanopyLayer`, `SoilZone`, `GrowthStage`, `VisualRestorationTier`, `IucnStatus`).                                                                                | Any runtime framework                                                                     |

---

## 3. State Classification: Static vs. Persistent vs. Session-Only vs. Derived

| Category                                            | Examples                                                                                                                                                                                                                                                                                                   | Stored in `localStorage`?                     | Stored in Zustand?                                                          |
| :-------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------- | :-------------------------------------------------------------------------- |
| **Static Game Content**                             | 12 Whispering Woods plots, 3 MVP trees, _Eastern Box Turtle_, 4 Marketplace items, 30 Nature Trivia questions with citations.                                                                                                                                                                              | **No** (bundled offline)                      | **No**                                                                      |
| **Authoritative Persistent State (`MvpGameState`)** | `treelings`, `biomeId`, `clearedLitterPlotIds[]`, `seedInventory`, `plantedTrees[]`, `rescuedAnimalIds[]`, `claimedMilestoneIds[]`, `lastHydratedAtMs`.                                                                                                                                                    | **Yes** (`SaveEnvelope` v1; normal mode only) | **Yes** (`state.gameState`)                                                 |
| **Session-Only UI, Mode, Victory & Trivia State**   | `activeMode` (`'normal' \| 'demo'`), `growthSpeedMultiplier` (`1 \| 2`), `hasAnnouncedVictoryInSession`, `selectedTool`, `focusedPlotId`, `isModalOpen`, `lastPlotFeedback`, `completedTriviaRoundsInSession`, `claimedTriviaRoundIds[]`, active modal visibility, active Trivia question order & answers. | **No** (never persisted)                      | Store-level session fields in Zustand; active modal/round UI state in React |
| **Derived State**                                   | Growth progress/stage (`0..3`), Ecosystem Health (`0–100%`), Biodiversity (`0–30`), Visual Restoration Tier, Mature Habitat Tags, Box Turtle eligibility, MVP Victory status.                                                                                                                              | **Never** (`.strict()` Zod rejects)           | **Never** (computed purely on demand)                                       |

---

## 4. Marketplace Data & Atomic Purchase Flow

- **Static Schema-Validated Catalog (`src/content/schemas/marketplaceSchema.ts` & `src/content/data/mvpMarketplace.ts`)**:
  - Enforces a discriminated union (`'seed' | 'seed_bundle'`).
  - Cross-checks every seed price against `MvpContentBundle.treesById`, rejects duplicate `itemId`s, rejects species outside the active MVP catalog, requires `isRandomized: false` on every bundle, and verifies bundle cost does not exceed individual seed sum.
  - Locked MVP items (ADR-11): `Serviceberry Seed (20T)`, `Paper Birch Seed (25T)`, `White Oak Seed (45T)`, and `Woodland Diversity Bundle (75T)` guaranteeing `1 Serviceberry + 1 Paper Birch + 1 White Oak`.
- **Atomic Pure Transitions (`purchaseSeed` & `purchaseSeedBundle`)**:
  - `purchaseSeedBundle` validates every `guaranteedContents` species and quantity _before_ calling `spendTreelings`, preventing partial inventory mutations or negative balances.
  - Zustand immediately persists the updated `MvpGameState` after successful purchases and preserves state with an accessible explanation on insufficient funds.
- **Modal Input Isolation**: Opening any of the five React modals (`MarketplaceModal`, `NatureTriviaModal`, `TurtleRescueModal`, `VictorySummaryModal`, `DemoModeConfirmModal`) sets session-only `isModalOpen = true` in `App.tsx`, which immediately sets `WhisperingWoodsScene.input.enabled = false` and guards plot pointer handlers so clicks over modals never bleed through onto forest plots behind the backdrop. Focus is trapped inside open modals (`useDialogAccessibility`) and restored to the invoking trigger upon close.

---

## 5. Wildlife Rescue, Milestone Integrity, Victory & Judge Demo Mode

### Rescue State vs. Derived Eligibility Boundaries

- **Pure Eligibility (`evaluateAnimalEligibility`)**: Computes all five deterministic _Eastern Box Turtle_ prerequisites (`≥ 1` mature _Serviceberry_, `≥ 2` mature mid-story/canopy trees, both litter piles cleared, `≥ 45%` Ecosystem Health, required mature habitat tags) directly from `MvpGameState` + static content. Neither React nor Phaser duplicates these rules, and eligibility is **never persisted**.
- **Pure Rescue Transition (`rescueAnimal`)**: Re-validates all prerequisites at runtime, rejects invalid animals (`INVALID_ANIMAL`), unmet criteria (`PREREQUISITES_NOT_MET`), or repeat claims (`ALREADY_RESCUED`), awards exact `+75 Treelings` via `earnTreelings`, and appends `'eastern_box_turtle'` to `rescuedAnimalIds`. Zustand persists the resulting state immediately.

### One-Time Restoration Milestone Reward Integrity

- **Thresholds (`MVP_RESTORATION_MILESTONES`)**: `health_25` (`≥ 25%`, `+50T`), `health_50` (`≥ 50%`, `+100T`), and `health_80` (`≥ 80%`, `+200T`).
- **Persistence & Deduplication**: Only `claimedMilestoneIds` is persisted inside `MvpGameState` (validated by strict Zod schema rejecting duplicates or unknown IDs); derived health is never stored.
- **Evaluation**: `claimEligibleRestorationMilestones` runs after every state-changing forest action (`clearLitter`, `plantSeed`, `waterTree`, `rescueAnimal`) and inside `hydrateForestState`. If multiple thresholds are crossed in a single hydration (e.g., offline growth jumping from `24%` to `79%`), every newly crossed threshold is awarded once atomically; subsequent hydrations or reloads award `0`.
- **Victory Condition (`evaluateMvpVictory`)**: True strictly when `ecosystemHealth >= 80` AND `rescuedAnimalIds.includes('eastern_box_turtle')`. Victory awards **no arbitrary extra payout** beyond the `80%` milestone (`+200T`) and rescue (`+75T`). `hasAnnouncedVictoryInSession` prevents re-triggering the Victory Summary modal within a session or when reloading an already-victorious save.

### Judge Demo Mode Repository Isolation & Reload Behavior (ADR-12)

- **Dedicated In-Memory Storage (`src/persistence/InMemoryDemoRepository.ts`)**: Implements `SaveRepository<MvpGameState>` with the same strict Zod validation as `LocalStorageSaveRepository` while storing envelopes solely in JavaScript memory (`currentEnvelope`). While `activeMode === 'demo'`, all Zustand saves/resets target `demoRepository`; `localStorage` is never written, mutated, or cleared.
- **Locked Demo Start & `2×` Growth**: `enterDemoMode` and `resetDemoMode` initialize the locked fresh MVP state (`150T`, `1 Serviceberry`, `1 Paper Birch`, `0` planted, `2` litter piles) with `growthSpeedMultiplier = 2` threaded through `evaluatePlantedTreeGrowth`, `evaluateForestEcology`, `evaluateAndSyncMaturity`, and `hydrateForestState`.
- **Safe Reload & Exit**: Clicking **Exit Demo Mode** switches back to `activeMode = 'normal'` (`growthSpeedMultiplier = 1`) and reloads the untouched `LocalStorageSaveRepository` save. Reloading the browser tab drops in-memory Demo Mode cleanly and reloads the untouched normal save.

### Phaser Box Turtle Rendering Ownership

- `WhisperingWoodsScene` subscribes selectively to `gameState.rescuedAnimalIds`. Before rescue, no full turtle sprite is drawn (only subtle non-interactive tracks appear when `≥ 2` habitat checks are met).
- After rescue, `WhisperingWoodsScene` draws an original Phaser `Graphics` _Eastern Box Turtle_ (`drawBoxTurtle`) on a dedicated non-interactive layer (`depth: 8`) anchored near mature understory habitat—guaranteeing it never blocks plot hit-zones.
- Turtle patrol step index (`turtleStepIndex`) and the `1200ms` local `turtleRoamTimer` live strictly inside Phaser (never persisted or stored in Zustand). When `prefers-reduced-motion: reduce` is active, `turtleRoamTimer` is not created and the turtle rests gently in place. All turtle timers, graphics, and subscriptions are cleared on `SHUTDOWN`/`DESTROY`.

---

## 6. Nature Trivia: Content Validation, Why React Owns It, & Reward Integrity

### Why React Owns Nature Trivia (Not Phaser)

- Nature Trivia is text-, choice-, keyboard-, and screen-reader-centric. Implementing it in React guarantees crisp typography, native `role="dialog"` / `aria-modal="true"` semantics, `1–4` and `Tab`/`Enter`/`Escape` keyboard controls, clean responsive reflow on tablets/phones, and zero duplication or remounting of the Phaser `<canvas>` underneath.

### Static Content Validation Rules (`src/content/schemas/triviaSchema.ts`)

- Enforces **≥ 30 questions** across all **6 required categories** (`forest_ecosystems`, `biodiversity`, `native_trees_habitats`, `wildlife`, `climate_threats`, `conservation_actions`).
- Validates unique `snake_case` IDs, exactly 4 case-insensitively distinct choices, integer `correctIndex` (`0–3`), educational explanation (≥ 20 chars), authoritative `sourceTitle`, stable `sourceRef`, and `YYYY-MM-DD` `reviewedDate`.
- Runs 100% offline with zero runtime network requests or generative AI grading.

### Deterministic Reward Integrity Model (`src/simulation/trivia/natureTrivia.ts`)

- **Testable Question Selection**: `selectTriviaRoundQuestions(bank, 5, rng)` accepts an injectable PRNG and uses a non-mutating Fisher-Yates shuffle to guarantee 5 unique questions per round.
- **No Per-Answer Payouts**: Rewards are calculated and awarded strictly once after completing question 5. Abandoning an incomplete round prompts for confirmation and awards `0` Treelings.
- **Formula**:
  $$\text{fullReward} = 10_{\text{base}} + \sum_{\text{correct}} (\text{easy}: 6,\; \text{medium}: 9,\; \text{hard}: 12) + (\text{5/5 correct} \mathbin{?} 10 : 0)$$
- **Session Cap & Single-Claim Guard**:
  - First **3 completed rounds** in a session earn `100%` (`fullReward`).
  - Round **4+** in the same session earns `Math.floor(fullReward * 0.35)` (`35%` practice reward).
  - `completedTriviaRoundsInSession` and `claimedTriviaRoundIds` live strictly in session memory (never persisted to `localStorage`). Attempting to claim the same `roundId` twice is rejected (`ALREADY_CLAIMED`).
  - Currency is awarded via pure `awardTriviaReward` → `earnTreelings` and persisted once.

---

## 7. Phaser Update Cadence, Canvas Accessibility & Lifecycle Cleanup

- **Local `300ms` Growth Cadence**: `WhisperingWoodsScene` evaluates growth and milestones via `evaluateAndSyncMaturity` (`src/game/systems/growthSync.ts`), passing `growthSpeedMultiplier` (`1×` normal / `2×` demo) and calling `hydrateNow(nowMs)` strictly once when an unclaimed tree matures or an unclaimed milestone threshold is crossed. Zero per-frame store writes.
- **Canvas Accessibility Alternative**: `AccessiblePlotPanel` renders all 12 plots in static `tabOrder` (`1–12`) with `≥ 44×44px` hit targets, synchronized `focusedPlotId`, and unified `interactWithPlot(plotId)`.
- **StrictMode & Unmount Teardown**: `PhaserGame` (`React.memo`) destroys `Phaser.Game` via `destroy(true)` on unmount; `WhisperingWoodsScene` cleans up all Zustand subscriptions (including `rescuedAnimalIds`, `growthSpeedMultiplier`, and `isModalOpen`), `growthTimer`, `turtleRoamTimer`, `turtleGraphics`, resize/visibility listeners, tweens, and all 12 plot hit-zones on `SHUTDOWN`/`DESTROY`. Opening/closing React modals never unmounts or duplicates the canvas.

---

## 8. Verified Accessibility, Responsive & Offline Guarantees (Phase 3D.1)

- **Keyboard-Only Navigation & Focus Management**:
  - Skip link (`Skip to keyboard-accessible forest plots`), semantic landmarks (`<header>`, `<main>`, `<h1>`/`<h2>`), and player-facing document title (`Canopy Keepers — Whispering Woods Restoration`).
  - All five modals (`MarketplaceModal`, `NatureTriviaModal`, `TurtleRescueModal`, `VictorySummaryModal`, `DemoModeConfirmModal`) share `useDialogAccessibility` for strict `Tab`/`Shift+Tab` focus trapping and `Escape` dismissal, mark background content `aria-hidden="true"` + lock body scroll while open, and return focus cleanly to the triggering control on close (plus focus handoff into `NatureTriviaModal`'s exit-confirm `alertdialog`, round-complete summary, and Judge Demo Mode enter/exit controls).
  - All interactive controls meet `≥ 44×44 px` minimum touch targets (verified live in Chromium: `0` buttons below `44×44 px`), with visible high-contrast `:focus-visible` outlines on buttons, plot cards, and checkboxes.
  - No essential game state relies on color alone (soil match, no seeds, Trivia correctness, Turtle checklist `Met`/`Needed`, IUCN `VU` text badge, and restoration tier labels all include explicit text/symbols).
- **Reduced Motion**:
  - CSS `@media (prefers-reduced-motion: reduce)` disables button/plot/progress transitions and active scale bounce.
  - `WhisperingWoodsScene` suppresses canopy sway, feedback particle bursts, and `turtleRoamTimer` under `prefers-reduced-motion: reduce` while keeping stationary status toasts and React `role="status"` live announcements intact (verified via unit test; OS-level live browser emulation remains manual in environments without Playwright media emulation).
- **Responsive Breakpoints Verified (Chromium)**:
  - Zero horizontal overflow (`scrollWidth <= innerWidth`) and full canvas/plot/modal usability verified at `1280×720`, `1024×768`, `768×1024`, and `390×844` mobile portrait, including responsive Phaser canvas status-badge `wordWrap` and scrollable mobile modals.
- **Offline Runtime Boundary**:
  - Production bundle (`dist/`) contains zero external font, image, audio, CDN, or analytics requests (`0` `fetch`/`XMLHttpRequest`/`WebSocket` calls in `src/`; live Chromium `performance.getEntriesByType('resource')` verified 100% `http://localhost:4173/*`). Static educational citations in `natureTriviaBank.ts` are bundled display metadata only.

---

## 9. Remaining Phase 3 Exit Gate (Phase 3D.2 — Human Playtesting)

- **User-Owned Requirement**: Execute [docs/PLAYTEST_PROTOCOL.md](./PLAYTEST_PROTOCOL.md) with **three real FLL team members, coaches, or peers**, record anonymized results, and apply any resulting usability fixes before marking Phase 3 overall complete.
