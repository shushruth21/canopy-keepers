# Canopy Keepers

[![CI](https://github.com/shushruth21/canopy-keepers/actions/workflows/ci.yml/badge.svg)](https://github.com/shushruth21/canopy-keepers/actions/workflows/ci.yml)

An educational, offline-first forest restoration game built for a **FIRST LEGO League (FLL)** innovation project. Players rebuild damaged woodland ecosystems, grow native trees across ecological canopy layers, rescue endangered wildlife through habitat restoration, answer cited nature trivia, and learn why biodiversity matters.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Being Solved](#problem-being-solved)
- [Main Features](#main-features)
- [Technology Stack](#technology-stack)
- [Architecture Overview](#architecture-overview)
- [Project Directory Structure](#project-directory-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Local Development](#local-development)
- [Environment Variables](#environment-variables)
- [Production Build](#production-build)
- [Testing & Quality Checks](#testing--quality-checks)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)
- [Acknowledgements](#acknowledgements)

---

## Project Overview

**Canopy Keepers** runs as a fast, zero-backend browser application with two cleanly separated experiences:

1. **Classic Whispering Woods MVP (`/`)** — The complete, playtest-ready vertical slice built around a pure deterministic ecology engine, 12 ecological soil plots, 3 native tree species (_Serviceberry_, _Paper Birch_, _White Oak_), a 30-question offline _Nature Trivia_ mini-game, _Eastern Box Turtle_ (_Terrapene carolina_, IUCN Vulnerable) habitat rescue, one-time restoration milestones, and an isolated `2×` **Judge Demo Mode** for FLL presentations.
2. **Landscape Forest Guardian Preview (`/?preview=guardian`)** — An interactive 16:9 landscape woodland exploration preview featuring 60 freeform restoration spaces across six connected zones (_Forest Edge_, _Fern Hollow_, _Creekside Refuge_, _Wildflower Glade_, _Oak Ridge_, _Deep Woodland Sanctuary_), 8 native & conservation tree species, an inclusive customizable young Forest Ranger avatar, real 30-second per-tree watering cooldowns, a 3-tab visual _Forest Field Guide_, and active-play _Ranger Alerts_.

---

## Problem Being Solved

Environmental education tools for children often feel like static quizzes or rely on random "loot-box" mobile-game mechanics that obscure real ecological relationships. **Canopy Keepers** makes core conservation science tangible through play:

- **Biodiversity over monoculture**: Planting only one tree species cannot reach the `80%` Ecosystem Health threshold—players must build layered understory, mid-story, and canopy habitats.
- **Habitat-driven wildlife rescue**: Endangered wildlife return only when real ecological prerequisites (mature shelter, food plants, cleared litter, and clean streams) are satisfied—never through random gambling mechanics.
- **Offline-reliable FLL demonstrations**: All educational facts, citations, trivia questions, and original visual assets are locally bundled so live judge demos work even without school/venue Wi-Fi.

---

## Main Features

### Classic Whispering Woods MVP (`/`)

- **Deterministic Forest Ecology Engine**: Pure TypeScript simulation (`src/simulation/`) modeling tree growth across 4 stages, preferred vs. non-preferred soil zones (`1.2×` / `0.8×` speed, zero tree death), vitality, canopy cover, anti-monoculture biodiversity, and Ecosystem Health (`0–100%`).
- **Transparent Marketplace**: Earn and spend **Treelings** on individual native seeds or the guaranteed 3-species _Woodland Diversity Bundle_ (zero loot boxes, zero real-money monetization).
- **Offline Nature Trivia**: 30 Zod-validated questions across 6 conservation categories with authoritative source citations (`USDA Forest Service`, `IUCN`, `USFWS`, `EPA`, `NOAA`, `NASA`, `NPS`) and deterministic session-capped rewards.
- **Eastern Box Turtle Rescue & Victory**: Deterministic habitat checklist, cited conservation card, local Phaser roaming turtle after rescue, one-time milestone rewards (`25%`, `50%`, `80%`), and Victory Summary.
- **Isolated `2×` Judge Demo Mode**: Dedicated in-memory repository (`InMemoryDemoRepository`) with `2×` growth speed and instant reset that never alters or overwrites normal player saves in `localStorage`.
- **Accessibility First**: Full keyboard-accessible plot controls (`AccessiblePlotPanel`), `>= 44×44 px` touch targets, modal focus traps & Escape return, non-color-only indicators, and `prefers-reduced-motion` support.

### Landscape Forest Guardian Preview (`/?preview=guardian`)

- **6 Connected Woodland Zones (60 Freeform Spaces)**: Drag-to-pan landscape exploration (`2800 × 1760` world) with a permanently free Shovel to clear natural obstacles (`brush`, `stump`, `rocks`, `fallen_wood`), camera zoom/Return-to-Guardian controls, and a friendly `"Rotate to explore Whispering Woods"` prompt on portrait phones.
- **Inclusive Young Ranger Avatar**: Customizable skin tones, hairstyles, hair colors, field outfits, hats, and backpacks with animated `idle`, `walking`, `digging`, `watering`, `celebrating`, and `alert` reactions.
- **Real Timed Tree Care**: 5-stage (`25` waterings) growth with immediate first watering, exact `30s` per-tree cooldowns persisted across reloads, circular water-and-clock countdowns, and a floating Selected-Tree Care Card.
- **Visual Forest Field Guide**: Categorized _Trees_ (_Pioneer_, _Canopy_, _Wildlife Food & Shelter_, _Conservation / Special_), _Wildlife_ (_Visitors_, _Residents_, _Protected Species_), and _Discoveries_ (_Zone Badges_, _Rescued Assets_, _Collectibles_, _Cosmetics_).
- **Active-Play Ranger Alerts & Recovery**: Alternating _Poacher_ and _Illegal Logger_ alerts every 5 minutes of active gameplay (never ticking offline), 3-question Rapid Ranger Challenge (`+50 Treelings`), and non-punitive 5-question Recovery Challenge so progress is never permanently lost.

---

## Technology Stack

| Layer                 | Technology                                                |
| :-------------------- | :-------------------------------------------------------- |
| **UI Framework**      | React 19 + TypeScript 5.8 (strict mode)                   |
| **Game Renderer**     | Phaser 3.88 (canvas-only visual layer, non-authoritative) |
| **State Management**  | Zustand 5 (`subscribeWithSelector`)                       |
| **Schema Validation** | Zod 3.24 (content catalogs & save envelopes)              |
| **Build Tool**        | Vite 6                                                    |
| **Testing**           | Vitest 3 + React Testing Library + JSDOM                  |
| **Code Quality**      | ESLint 9 + Prettier 3.5                                   |
| **Hosting**           | Static SPA deployment on Vercel (`vercel.json`)           |

---

## Architecture Overview

Canopy Keepers enforces strict one-way boundaries between pure domain simulation, shared state, React UI, and Phaser rendering:

- **`src/simulation/`** — Pure TypeScript rules with zero React, Phaser, Zustand, DOM, `localStorage`, or `Date.now()` imports. Every time-dependent transition accepts explicit timestamps for deterministic testing.
- **`src/content/`** — Locally bundled, Zod-validated static catalogs (biome plots, tree species, animal species, marketplace items, and 30-question trivia bank).
- **`src/persistence/`** — Versioned `localStorage` repository (`LocalStorageSaveRepository`) and isolated `InMemoryDemoRepository` with strict Zod validation.
- **`src/store/`** — Zustand coordination layer routing actions to pure simulation and persistence without duplicating derived ecological metrics.
- **`src/game/`** — Phaser 3 scenes and original visual renderers that read derived state and emit user intent only; Phaser never owns economy, ecology, or storage logic.
- **`src/ui/`** — Accessible React HUD, modals, dialogs, and keyboard-equivalent plot controls.
- **`src/preview/`** — Isolated Landscape Forest Guardian Preview domain data, store, and separate `localStorage` persistence key.

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md), [docs/GDD.md](./docs/GDD.md), and [docs/DECISIONS.md](./docs/DECISIONS.md) for full technical specifications and ADRs.

---

## Project Directory Structure

```text
canopy-keepers/
├── .github/                  # Issue templates, PR template, and GitHub Actions CI
├── docs/                     # GDD, Architecture, ADRs, Roadmap, and Playtest Protocol
├── public/assets/guardian/   # Original locally bundled 2.5D woodland art & sprites
├── src/
│   ├── app/                  # Root React App shell & mode switch
│   ├── content/              # Static data catalogs & Zod schemas
│   ├── game/                 # Phaser host components, scenes, renderers & gesture utils
│   ├── persistence/          # Versioned LocalStorage & InMemoryDemo repositories
│   ├── preview/              # Landscape Forest Guardian Preview data, store & storage
│   ├── simulation/           # Pure deterministic ecology, growth, economy & trivia rules
│   ├── store/                # Classic MVP Zustand store
│   ├── styles/               # Responsive & accessible global CSS
│   ├── types/                # Shared domain primitives
│   └── ui/                   # Accessible React HUD, modals & preview UI components
├── tests/
│   ├── architecture/         # Integration, accessibility, lifecycle, content & preview tests
│   └── simulation/           # Pure simulation unit tests
├── CREDITS.md                # Original art & educational citation policy
├── index.html                # Vite SPA entry point
├── package.json              # Scripts & dependencies
├── tsconfig.json             # Strict TypeScript config
├── vercel.json               # Static Vite SPA rewrite & build config
└── vite.config.ts            # Vite + Vitest configuration
```

---

## Prerequisites

- **Node.js** `20.x` or newer (LTS recommended)
- **npm** `10.x` or newer

---

## Installation

```bash
git clone https://github.com/shushruth21/canopy-keepers.git
cd canopy-keepers
npm ci
```

---

## Local Development

Start the Vite development server:

```bash
npm run dev
```

- Classic Whispering Woods MVP: `http://localhost:5173/`
- Landscape Forest Guardian Preview: `http://localhost:5173/?preview=guardian`

---

## Environment Variables

**No environment variables are required.**

Canopy Keepers is a 100% client-side, offline-first educational application with no backend server, no database, and no external API keys. All player progress is persisted locally in the browser via `localStorage` (`canopy_keepers_save_v1` for Classic MVP; `canopy_keepers_guardian_preview_v2` for Forest Guardian Preview).

---

## Production Build

Run TypeScript verification and build the optimized static bundle into `dist/`:

```bash
npm run build
```

Preview the production bundle locally:

```bash
npm run preview
```

---

## Testing & Quality Checks

```bash
# Run all unit and architecture tests (Vitest)
npm run test

# Run tests in interactive watch mode
npm run test:watch

# Run strict TypeScript typecheck
npm run typecheck

# Run ESLint across the entire repository
npm run lint

# Format source files with Prettier
npm run format
```

---

## Deployment

The project includes a preconfigured [vercel.json](./vercel.json) for static Vite SPA hosting on Vercel:

- **Framework Preset**: Vite
- **Install Command**: `npm ci`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Fallback Rewrite**: `/(.*) -> /index.html`

Connect the GitHub repository in the Vercel dashboard (or run `vercel --prod` with the Vercel CLI) to deploy automatically on every push to `main` and generate preview deployments on pull requests.

---

## Known Limitations

- **Human Playtesting Pending (Phase 3D.2)**: Technical QA and accessibility hardening are complete; formal 3-participant FLL team/coach playtesting using [docs/PLAYTEST_PROTOCOL.md](./docs/PLAYTEST_PROTOCOL.md) is still pending.
- **No Backend / Cloud Sync**: Progress is stored locally per browser via `localStorage` (by design for offline FLL demos and children's privacy).
- **Mini-Game Previews in Guardian Mode**: _Nature Trivia_ is fully playable in Classic MVP; _Nature Scramble_, _Wildlife Matching_, and _Canopy Climb_ are currently preview cards in Guardian Preview and planned for Phase 5.
- **Cross-Browser Screen Reader QA**: Automated JSDOM accessibility checks and Chromium testing have been executed; manual VoiceOver, NVDA, Safari, and Firefox checks remain recommended before final competition presentation.

---

## Roadmap

See [docs/ROADMAP.md](./docs/ROADMAP.md) for the complete milestone tracker:

- **Phases 1–3D.1**: Complete (GDD, Architecture, Deterministic Simulation, Phaser Forest, Marketplace, Nature Trivia, Box Turtle Rescue, Judge Demo Mode, Accessibility & Offline Hardening, plus Landscape Forest Guardian Preview).
- **Phase 3D.2**: 3-person team/coach playtest & usability feedback.
- **Phases 4–8**: Full inventory/decorations, remaining mini-games (_Nature Scramble_, _Wildlife Matching_, _Canopy Climb_), multi-biome unlocks (_Emerald Rainforest_, _Mangrove Coast_), audio polish, and competition packaging.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) and abide by our [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).

---

## Security

Please do **not** report security vulnerabilities in public GitHub issues. Follow our responsible disclosure process in [SECURITY.md](./SECURITY.md).

---

## License

This project is licensed under the **MIT License** — see [LICENSE](./LICENSE) for details. All original art and educational citation rules are documented in [CREDITS.md](./CREDITS.md).

---

## Acknowledgements

- Built for the **FIRST LEGO League (FLL)** Innovation Project.
- Conservation facts and species statuses cite public educational resources from the **IUCN Red List**, **USDA Forest Service**, **U.S. Fish & Wildlife Service**, **National Park Service**, **EPA**, **NOAA**, and **NASA Climate Kids** (see [CREDITS.md](./CREDITS.md)).
