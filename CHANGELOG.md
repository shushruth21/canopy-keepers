# Changelog

All notable changes to **Canopy Keepers** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). No prior public releases exist before the initial repository publication.

---

## [Unreleased]

### Added — Existing Core Application (Classic Whispering Woods MVP)

- **Game Design & Architecture Documentation**: Complete Game Design Document (`docs/GDD.md`), Architecture Decision Records (`docs/DECISIONS.md`), Technical Architecture (`docs/ARCHITECTURE.md`), Roadmap (`docs/ROADMAP.md`), Playtest Protocol (`docs/PLAYTEST_PROTOCOL.md`), and Credits (`CREDITS.md`).
- **Pure Deterministic Simulation Core (`src/simulation/`)**: Atomic Treelings economy, litter clearing, planting, watering (`max 2`, `-35%` remaining growth time), preferred/non-preferred soil speed modifiers (`1.2×` / `0.8×`), timestamp-based 4-stage growth, anti-monoculture biodiversity & Ecosystem Health (`0–100%`), one-time restoration milestones (`25%`, `50%`, `80%`), _Eastern Box Turtle_ rescue eligibility, and MVP victory evaluation.
- **Offline Zod-Validated Content (`src/content/`)**: 12-plot _Whispering Woods_ biome, 3 locked MVP tree species (_Serviceberry_, _Paper Birch_, _White Oak_), _Eastern Box Turtle_ (_Terrapene carolina_, IUCN VU), compact Marketplace with guaranteed _Woodland Diversity Bundle_, and 30 cited offline _Nature Trivia_ questions across 6 categories.
- **Interactive Phaser 3 Forest & Accessible React UI**: Live timestamp-driven growth visuals, 3 environmental restoration tiers, synchronized keyboard-accessible 12-plot controls (`AccessiblePlotPanel`), modal focus traps & input isolation, `prefers-reduced-motion` support, and isolated `2×` **Judge Demo Mode** (`InMemoryDemoRepository`).
- **Local-First Persistence (`src/persistence/`)**: Versioned `LocalStorageSaveRepository` with strict Zod validation and safe reload hydration without duplicate payouts or offline decay.

### Added — Landscape Forest Guardian Preview (`?preview=guardian`)

- **Wide 16:9 Freeform 6-Zone Woodland Map**: `2800 × 1760` connected landscape world with 60 natural spaces across _Forest Edge_, _Fern Hollow_, _Creekside Refuge_, _Wildflower Glade_, _Oak Ridge_, and _Deep Woodland Sanctuary_, plus drag-safe 2D camera panning, zoom controls, `Return to Guardian`, and a portrait phone `"Rotate to explore Whispering Woods"` screen.
- **Inclusive Young Forest Ranger Avatar**: Customizable skin tones, hairstyles, hair colors, field outfits, hats, and backpacks with animated `idle`, `walking`, `digging`, `watering`, `celebrating`, and `alert` poses.
- **8 Native & Conservation Tree Species + Visual Field Guide**: Categorized _Trees_ (_Pioneer_, _Canopy_, _Wildlife Food & Shelter_, _Conservation / Special_), _Wildlife_ (_Visitors_, _Residents_, _Protected Species_), and _Discoveries_ (_Zone Habitat Badges_, _Rescued Assets_, _Collectibles_, _Cosmetics_).
- **Real 30-Second Per-Tree Timed Care & Free Shovel**: Immediate first watering, exact `30s` per-tree lockout persisted in isolated preview storage (`canopy_keepers_guardian_preview_v2`), circular water-and-clock countdowns, floating Selected-Tree Care Card, and free obstacle clearing (`brush`, `stump`, `rocks`, `fallen_wood`).
- **Active-Play Ranger Alerts & 5-Question Recovery**: Alternating _Poacher_ and _Illegal Logger_ alerts every 5 minutes of active gameplay, 3-question Rapid Ranger Challenge (`+50 Treelings`), and non-punitive 5-question Recovery Challenge.

### Added — Public Release & Repository Engineering

- Added `README.md`, `LICENSE` (MIT), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, and `CHANGELOG.md`.
- Updated `.gitignore` and added `.gitattributes`, GitHub issue/PR templates, and GitHub Actions CI workflow (`.github/workflows/ci.yml`).
- Replaced local `file://` documentation links in `docs/` with portable relative Markdown links.

### Known Issues

- 3-person team/coach human playtesting (`docs/PLAYTEST_PROTOCOL.md`) has not yet been completed.
- _Nature Scramble_, _Wildlife Matching_, and _Canopy Climb_ are preview cards in Guardian Preview; only _Nature Trivia_ is currently playable end-to-end.

### Planned

- Complete Phase 3D.2 human playtesting and usability refinements.
- Implement Phases 4–8: full inventory/decorations, remaining mini-games, multi-biome expansions (_Emerald Canopy Rainforest_, _Sunlit Mangrove Coast_), and final audio/art polish.
