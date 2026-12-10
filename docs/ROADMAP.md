# Canopy Keepers — Development Roadmap

> **Companion to**: [docs/GDD.md](./GDD.md) and [docs/DECISIONS.md](./DECISIONS.md)  
> **Current Phase**: **Phase 3C.1 — Compact Marketplace, Nature Trivia & Reward Integrity** (Completed & Verified; Phase 3C.2, 3D, and overall Phase 3 remain In Progress)  
> **Next Phase**: **Phase 3C.2 — Eastern Box Turtle Rescue, Victory Flow & Judge Demo Mode** (Do not begin until explicitly authorized)

---

## Roadmap Overview

```text
[Phase 1: Product Definition]  (Complete)
        |
        v
[Phase 2: Architecture & Project Setup]  (Local Foundation & Browser Spike Verified)
        |
        v
[Phase 3: Playable Vertical Slice (MVP)]  <-- IN PROGRESS
   ├── Phase 3A: MVP Domain, Ecology, Content & Persistence   (Complete & Verified)
   ├── Phase 3B: Phaser Forest Interactions & Growth Visuals  (Complete & Verified)
   ├── Phase 3C.1: Compact Marketplace & Nature Trivia        (Complete & Verified)
   ├── Phase 3C.2: Wildlife Rescue, Victory & Judge Demo Mode <-- NEXT (Awaiting Authorization)
   └── Phase 3D: End-to-End Polish & Playtesting
        |
        v
[Phase 4: Marketplace, Inventory, Wildlife & Progression]
        |
        v
[Phase 5: Remaining Mini-Games & Biomes]
        |
        v
[Phase 6: Environmental Threats & Conservation Missions]
        |
        v
[Phase 7: UI Polish, Sound, Animation, Accessibility & Balancing]
        |
        v
[Phase 8: Testing, Deployment & FLL Presentation]
```

---

## MVP Vertical Slice Gate (Delivered at End of Phase 3)

Before expanding breadth, the team will deliver a tight, genuinely joyful, 100% playable vertical slice:

- [ ] **1 Biome**: _Whispering Woods_ (Temperate Woodland, 12 ecological plots — 2 initially blocked by litter, 10 empty; 10 target plots for Canopy Cover; 3 visual restoration tiers).
- [ ] **3 Native Tree Species**: _Serviceberry_ (Understory, 12s, 20T), _Paper Birch_ (Mid-story, 16s, 25T), _White Oak_ (Canopy, 24s, 45T). _(Eastern White Pine deferred to Phase 4.)_
- [ ] **Core Loop**: Start with `150T` + `2` starter seeds (1 Serviceberry, 1 Paper Birch); clear 2 litter piles → plant seeds → water trees (max 2 waterings, -35% remaining time each) → watch 4 growth stages → earn Treelings.
- [ ] **Ecology Engine**: Ecosystem Health (`0–100%`) + Anti-Monoculture Biodiversity Index + Timestamp persistence across tab refresh.
- [x] **Treelings & Compact Marketplace**: `150T` start, buy the 3 native MVP seeds (`20T / 25T / 45T`) and the guaranteed **Woodland Diversity Bundle** (`1 Serviceberry + 1 Paper Birch + 1 White Oak = 75T`, saving `15T`). _(Decorations deferred to Phase 4.)_
- [x] **1 Mini-Game**: **Nature Trivia** (30 vetted offline questions across 6 categories, immediate non-color-only explanations, deterministic rewards with 3-round full cap & 35% practice tier, keyboard + touch accessible).
- [ ] **1 Wildlife Rescue**: **Eastern Box Turtle (IUCN VU)** with deterministic habitat checklist, Rescue Screen, and animated roaming presence.
- [ ] **Demo & Victory State**: `localStorage` auto-save, 1-click Demo Mode (`2×` growth + instant Reset), and **"Whispering Woods Restored!"** victory summary at `80%` Health + Box Turtle rescued.

---

## Phase-by-Phase Execution Plan

### Phase 1 — Product Definition _(Current Phase)_

- **Objective**: Finalize coherent game design, educational integrity rules, economy math, technical architecture, MVP scope, and FLL demo plan before writing code.
- **Deliverables**:
  - `docs/GDD.md`
  - `docs/DECISIONS.md`
  - `docs/ROADMAP.md`
- **Dependencies**: None.
- **Acceptance Criteria**: All sections A–R specified with concrete numbers, rules, formulas, screen flows, and zero internal contradictions.
- **Major Risks**: Unresolved open questions causing rework during Phase 2.
- **Exit Conditions**: User approves Phase 1 docs and confirms Open Questions (`OQ-01` through `OQ-05`).

### Phase 2 — Architecture & Project Setup _(Verified Locally — Pending Remote Vercel Deploy)_

- **Objective**: Initialize clean repository structure, toolchain, simulation core skeleton, Zustand store, Phaser-React bridge, and automated content/unit tests.
- **Deliverables**:
  - [x] Vite + React + TypeScript + Phaser 3 + Zustand + Vitest + Zod project scaffold (`package.json`, strict `tsconfig.json`, ESLint, Prettier).
  - [x] Clean module boundaries (`src/simulation/`, `src/store/`, `src/content/`, `src/persistence/`, `src/game/`, `src/ui/`, `src/app/`) documented in `docs/ARCHITECTURE.md`.
  - [x] Offline-safe styling with zero external runtime CDN dependencies (system font stack baseline; custom local display font files deferred to Phase 7).
  - [x] Runtime Zod schema validation (`src/content/schemas/treeSpeciesSchema.ts`) verified on sample content (`Serviceberry`).
  - [x] Minimal Phaser-React-Zustand spike proving zero-desync communication, responsive resizing, and clean StrictMode / unmount-remount teardown (verified via Vitest + live Chromium browser run on `http://localhost:4173/`).
  - [x] Static production build (`npm run build`) and Vercel config (`vercel.json`) verified locally.
  - [ ] Remote Vercel preview deployment smoke test _(Not executed: no Vercel credentials or remote Git repo configured in local workspace)_.
- **Dependencies**: Phase 1 sign-off.
- **Acceptance Criteria**:
  - [x] `npm run typecheck`, `npm run lint`, `npm run test` (22/22 passing), and `npm run build` succeed cleanly.
  - [x] Phaser canvas reacts to Zustand store actions without React frame-rate re-renders and cleans up listeners/canvases on unmount.
  - [x] App loads and operates offline via `vite preview`.
- **Major Risks**: Phaser lifecycle memory leaks under React StrictMode (mitigated & verified); Phaser module-load `canvas.getContext('2d')` check in JSDOM (mitigated via explicit module mock in unit tests + real browser verification).
- **Exit Conditions**: Local architecture foundation is verified in Chromium with 22 passing automated tests; cross-browser Safari/Firefox manual checks and remote Vercel deployment remain to be executed once a remote Git repository and Vercel project are connected.

### Phase 3 — Playable Vertical Slice (MVP) _(In Progress — Technical Hardening 3D.1 Complete; Human Playtesting 3D.2 Pending)_

- **Objective**: Implement the complete end-to-end MVP defined above in four focused sub-phases so the team has a demo-ready game early in the season.
- **Sub-Phase Breakdown**:
  - **Phase 3A — MVP Domain, Ecology, Content & Persistence Foundation** _(Completed & Verified)_:
    - [x] Locked MVP documentation alignment (ADR-10: 3 species, 12 plots / 2 litter piles, 2 starter seeds, target 10 plots, IUCN _Terrapene carolina_ VU & _Danaus plexippus plexippus_ VU distinction).
    - [x] Zod-validated Whispering Woods MVP catalog (`src/content/data/whisperingWoodsMvp.ts` + cross-record validator).
    - [x] Pure deterministic simulation core (`clearLitter`, `purchaseSeed`, `plantSeed`, `waterTree`, `hydrateForestState`, Ecosystem Health `0–100%`, Anti-Monoculture Biodiversity `0–30`, Mature Habitat Tags, Eastern Box Turtle eligibility, MVP Victory check).
    - [x] Versioned `LocalStorageSaveRepository` + strict Zod save envelope + fail-safe reload hydration with one-time maturity payout and zero offline decay.
    - [x] Zustand MVP store integration preserving the Phase 2 Phaser lifecycle spike.
  - **Phase 3B — Phaser Forest Interactions & Growth Visuals** _(Completed & Verified)_:
    - [x] Replaced placeholder scene with `WhisperingWoodsScene` rendering all 12 zone-typed plots (`upland`, `fertile_loam`, `riparian`), 2 clearable litter piles with debris-clearing FX, and 3 visual restoration tiers (`damaged`, `sprouting`, `restored`) driven by derived ecology.
    - [x] Distinct original Phaser Graphics silhouettes for _Serviceberry_, _Paper Birch_, and _White Oak_ across all 4 growth stages (`Seed Mound → Sprout → Sapling → Mature`).
    - [x] React-owned Forest Action Bar (seed selector + Watering Can, no auto-buy, no dev cheat buttons) + unified exact-plot `interactWithPlot(plotId)` flow + preferred/slower soil-match feedback.
    - [x] Local 300ms timestamp-driven live growth updates + `visibilitychange` sync + one-time maturity hydration guard (`evaluateAndSyncMaturity`) with zero per-frame Zustand writes.
    - [x] Synchronized keyboard-accessible 12-plot controls (`AccessiblePlotPanel`, static `tabOrder` 1–12, ≥ 44×44px touch targets) + verified Chromium live run & 36/36 automated tests.
  - **Phase 3C.1 — Compact Marketplace, Nature Trivia & Reward Integrity** _(Completed & Verified)_:
    - [x] ADR-11 locking the 3-species **Woodland Diversity Bundle** (`75T` for 1 Serviceberry + 1 Paper Birch + 1 White Oak, saving `15T`, guaranteed non-randomized) and deferring decorations to Phase 4.
    - [x] Zod-validated Compact Marketplace catalog (`src/content/data/mvpMarketplace.ts`), pure atomic `purchaseSeedBundle`, and accessible React `MarketplaceModal` with Escape-to-close, live inventory sync, and persistence round-trip.
    - [x] 30 offline Zod-validated Nature Trivia questions across all 6 required categories (`src/content/data/natureTriviaBank.ts`) with authoritative citations and `YYYY-MM-DD` review dates.
    - [x] Accessible React `NatureTriviaModal` (5 unique questions, immediate non-color-only feedback + explanations, keyboard `1–4`/`Enter`/`Escape` with exit confirmation, deterministic reward formula, single-claim guard, 3-round full / 35% session-only practice cap).
    - [x] Modal pointer isolation (`isModalOpen` locking Phaser canvas input while modals are open) verified in Chromium with 48/48 automated tests.
  - **Phase 3C.2 — Eastern Box Turtle Rescue, Victory Flow & Judge Demo Mode** _(Completed & Verified)_:
    - [x] Deterministic `rescueAnimal` transition (`+75T` once, rejects unmet prereqs or duplicate rescue), non-intrusive `"Habitat Ready!"` banner, and accessible `TurtleRescueModal` (scientific name _Terrapene carolina_, IUCN Red List Vulnerable `VU` badge, ecological role, cited fact, non-color-only habitat checklist with reasons, confirmation checkbox + Release action).
    - [x] Non-authoritative Phaser `Graphics` _Eastern Box Turtle_ rendered locally near understory habitat after rescue (`prefers-reduced-motion`-safe, non-interactive so it never blocks plot hit-zones, full cleanup on `SHUTDOWN`/`DESTROY`).
    - [x] Pure one-time restoration milestones (`25% -> +50T`, `50% -> +100T`, `80% -> +200T`) persisted strictly via `claimedMilestoneIds` with multi-milestone hydration safety and zero duplicate payouts.
    - [x] Accessible `VictorySummaryModal` (`"Whispering Woods Restored!"`, triggered once per session at `≥ 80%` Ecosystem Health + rescued _Eastern Box Turtle_, zero extra arbitrary victory payout, does not re-pop on reload of an already-victorious save).
    - [x] Isolated `2×` **Judge Demo Mode** (ADR-12): deliberate `DemoModeConfirmModal`, dedicated `InMemoryDemoRepository` with zero `localStorage` mutation, fresh locked MVP start (`150T`, `1 Serviceberry`, `1 Paper Birch`), `"Judge Demo Mode • 2× Growth"` banner, `"Reset Demo"` (demo-only), and `"Exit Demo Mode"` restoring the untouched normal save.
    - [x] Verified via 61/61 automated Vitest tests, production build, and live Chromium end-to-end run (normal rescue → 84% Victory → reload zero-duplication → isolated 2× Demo Mode → exit to untouched normal save; `1` `<canvas>`, `0` console/page errors).
  - **Phase 3D.1 — Accessibility, Responsive Polish, Offline Reliability & Playtest Readiness** _(Technical Hardening Complete)_:
    - [x] Keyboard-only audit & fixes: unified `useDialogAccessibility` `Tab`/`Shift+Tab` focus trapping across all 5 modals (`MarketplaceModal`, `NatureTriviaModal`, `TurtleRescueModal`, `VictorySummaryModal`, `DemoModeConfirmModal`), Trivia exit-confirm & summary focus handoff, Victory/Demo enter & exit focus return, background `aria-hidden` + scroll lock, skip link, and checkbox focus ring.
    - [x] Semantic & visual clarity audit: updated `<title>` (`Canopy Keepers — Whispering Woods Restoration`), removed dev phase label from player header, added `aria-describedby` across modals and `aria-atomic="true"` on status banners, raised disabled/empty button contrast, and verified zero color-only state cues.
    - [x] Responsive & touch QA verified in Chromium across `1280×720`, `1024×768`, `768×1024`, and `390×844` mobile portrait (`0` horizontal overflow, `0` buttons below `44×44 px`, responsive Phaser `statusBadge` word wrap, scrollable mobile modals).
    - [x] Offline runtime audit: `0` network APIs in `src/` and `0` external/CDN resource requests in live Chromium preview (`100%` `http://localhost:4173/*`).
    - [x] Timed fresh-player technical walkthrough completed in `48.1s` (`< 5 min`) with reload zero-duplication and isolated `2×` Judge Demo Mode verification.
    - [x] Created anonymized 3-person team/coach playtest guide in [docs/PLAYTEST_PROTOCOL.md](./PLAYTEST_PROTOCOL.md).
  - **Phase 3D.2 — Real-Team Playtesting & Phase 3 Sign-Off** _(User-Owned — Pending)_:
    - [ ] Conduct 3 real human playtests (FLL team members, coaches, or peers) using [docs/PLAYTEST_PROTOCOL.md](./PLAYTEST_PROTOCOL.md).
    - [ ] Record anonymized observations, enjoyment ratings, and feedback in `docs/PLAYTEST_PROTOCOL.md`.
    - [ ] Implement any usability/clarity fixes surfaced by human playtesters and run optional Safari/Firefox/VoiceOver manual checks.
- **Dependencies**: Phase 2 architecture verified.
- **Acceptance Criteria (Full Phase 3 MVP)**:
  - [x] Fresh player completes full technical loop (clear → plant → water → Trivia → rescue Box Turtle → 80% Health) in `< 5` minutes _(Verified in Phase 3D.1 live Chromium walkthrough: `48.1s` technical run; human playtest timing pending in 3D.2)_.
  - [x] Refreshing browser tab mid-growth preserves trees and advances elapsed time accurately without error _(Verified in simulation tests and live Chromium browser runs in Phases 3B, 3C.2, and 3D.1)_.
  - [x] Planting only 1 tree species visibly caps Biodiversity and prevents reaching 80%, proving the educational core works _(Verified in Phase 3A pure simulation tests: 12-plot monoculture caps at 79%)_.
  - [ ] Playtested end-to-end by ≥ 3 real team members, coaches, or peers with anonymized feedback recorded _(Pending — Phase 3D.2)_.
- **Major Risks**: Waiting for final artwork delaying engineering (mitigated using crisp stylized vector placeholders first); real-user confusion during first-minute onboarding (to be validated in Phase 3D.2 playtests).
- **Exit Conditions**: Technical Phases 3A–3D.1 are complete; overall Phase 3 remains **incomplete** until Phase 3D.2 (three real human playtests, recorded anonymized results, and any resulting fixes) is completed.

### Phase 4 — Marketplace, Inventory, Wildlife & Progression

- **Objective**: Expand MVP into a rich single-biome progression experience with full Marketplace, Inventory, Wildlife Collection, Field Guide, Profile, and Achievements.
- **Deliverables**:
  - Full Marketplace separating **Functional** (Seeds, Bundles, Eco-Tools: Rain Barrel, Compost Kit) and **Cosmetic** (Decorations, Avatars, Accessories, Companion Pets).
  - Tabbed Inventory drawer with live Decoration Placement & Relocation in Phaser.
  - Remaining 3 _Whispering Woods_ wildlife (**Migratory Monarch Butterfly [_Danaus plexippus plexippus_, VU]**, **Barred Owl [LC]**, **Red Wolf [CR]**) + Eastern White Pine expansion + Wildlife Collection screen.
  - Illustrated **Field Guide (Nature Encyclopedia)** with dynamic unlock states and citation footnotes.
  - Player Profile, Keeper Rank progression, and Achievements wall.
  - _Optional_: Supabase sync adapter (strictly gated on Open Question `OQ-02`).
- **Dependencies**: Phase 3 MVP signed off.
- **Acceptance Criteria**: All 4 Biome 1 wildlife species unlock deterministically; decorations place/store cleanly; atomic ledger tests verify zero negative balance or duplicate cosmetic purchase exploits.
- **Major Risks**: Modal/drawer navigation clutter; economy inflation as more reward sources activate.
- **Exit Conditions**: Biome 1 (_Whispering Woods_) is 100% content-complete and balanced.

### Phase 5 — Remaining Mini-Games & Biomes

- **Objective**: Deliver the remaining 3 mini-games and 2 core biomes (_Emerald Canopy_ Rainforest and _Tidal Roots_ Mangrove).
- **Deliverables**:
  - **Nature Scramble** (60+ words across 3 difficulty tiers, clue/letter hints, Relaxed untimed mode, keyboard + tile controls).
  - **Wildlife Matching** (4 ecological match modes, 4/6/8 pair grids, Face-Up Connect accessibility mode).
  - **Canopy Climb** (10–12 prompts, 500+ curated aliases, deterministic normalization + Levenshtein typo forgiveness, Knowledge Depth Tiers 1–3, duplicate `canonicalId` lock, local Suggestion Logger).
  - **Biome Map** screen with unlock flow.
  - **Biome 2: Emerald Canopy** (4 native trees, 4 Amazonian wildlife, Shade Synergy mechanic).
  - **Biome 3: Tidal Roots** (4 coastal mangroves, 4 mangrove/marine wildlife, Living Water Filtration visual meter).
- **Dependencies**: Phase 4 progression framework complete.
- **Acceptance Criteria**: All 4 mini-games run 100% offline with full keyboard/touch support; Canopy Climb deterministic test suite passes (normalization, fuzzy match, duplicate block, fallback); Biome 1 → 2 → 3 progression feels smooth without repetitive grinding.
- **Major Risks**: Large content curation workload for Canopy Climb and 2 new biomes; maintaining biogeographical accuracy across 12 species.
- **Exit Conditions**: Full 3-biome, 4-mini-game experience playable end-to-end with schema-validated JSON content packs.

### Phase 6 — Environmental Threats & Conservation Missions

- **Objective**: Complete all 7 non-punitive environmental threat mechanics and the structured Conservation Mission storyline.
- **Deliverables**:
  - Interactive threat systems across biomes: Pollution, Illegal Logging (Community Ranger Post), Poaching Snares, Habitat Fragmentation (Corridor graph check), Invasive Species, Wildfire Risk (brush clearing + hydration), and Water Contamination (riparian/mangrove filtration).
  - Conservation Mission Board (10+ curated missions + HUD pinning + educational takeaways + local Daily Educational Challenge).
- **Dependencies**: Phase 5 biomes & progression complete.
- **Acceptance Criteria**: Every threat has clear visual cues, zero punitive destruction of player progress, and verified educational tooltips; Habitat Corridor graph accurately detects connected plots.
- **Major Risks**: Threat states cluttering smaller screens; kids misunderstanding corridor placement without visual highlights.
- **Exit Conditions**: Peer playtesters (ages 8–14) understand and resolve all 7 threat types intuitively without verbal hints.

### Phase 7 — UI Polish, Sound, Animation, Accessibility & Balancing

- **Objective**: Polish the game to cohesive cozy-indie visual, audio, and accessibility quality.
- **Deliverables**:
  - Final "Sunlit Field Journal" art pass (warm parchment UI, consistent tree/wildlife sprites, health-tier lighting & stream color transitions, sunbeams/fireflies).
  - Adaptive multi-layer ambient audio (wind → leaves → birdsong → music) + cozy Foley SFX + Master/Music/Ambient/SFX sliders & HUD Mute.
  - Full WCAG 2.1 AA accessibility pass: contrast check, complete keyboard navigation, `44×44px` touch targets, `prefers-reduced-motion` + toggle, Dyslexia-friendly spacing toggle, Relaxed Untimed Mini-Game toggle, visual audio cues.
  - Economy & pacing rebalance pass using playtest logs.
- **Dependencies**: Phase 6 feature-complete build.
- **Acceptance Criteria**: Lighthouse Accessibility ≥ 95; core loop completable via keyboard only; zero layout clipping on `1280×720`, tablet, and mobile viewports; smooth 60 FPS on school Chromebooks.
- **Major Risks**: Browser audio autoplay blocks before first user click; late art replacements shifting Phaser hitboxes.
- **Exit Conditions**: Feature freeze declared; Polish & Accessibility Checklist 100% passed.

### Phase 8 — Testing, Deployment & FLL Presentation

- **Objective**: Harden quality, finalize 3 Judge Demo Presets, verify offline reliability, conduct classroom impact testing, and rehearse the 3–5 minute live demo.
- **Deliverables**:
  - Complete unit test suite (simulation formulas, economy ledger, Canopy Climb validator) + E2E happy-path smoke tests.
  - **FLL Judge Demo Mode** with 3 Presets (_4-Min Live Walkthrough_, _Ready-to-Rescue_, _3-Biome Showcase_) and `Shift+R` instant reset.
  - Offline PWA / local `vite preview` verification (10 consecutive runs with Wi-Fi disabled).
  - Final educational fact-check audit & `CREDITS.md` license manifest.
  - Classroom/peer pre- and post-play learning summary (for FLL Innovation Project documentation).
  - Production Vercel deployment + printed booth QR code + rehearsed 4-minute script.
- **Dependencies**: Phase 7 feature freeze.
- **Acceptance Criteria**: Zero critical/high bugs; passes offline Airplane Mode rehearsal cleanly; demo hits all 8 presentation beats comfortably inside 3–5 minutes.
- **Exit Conditions**: Competition-ready release signed off by team and coaches.
