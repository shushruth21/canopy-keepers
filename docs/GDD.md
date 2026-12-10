# Canopy Keepers — Game Design Document (GDD)

> **Project**: FLL Forest Restoration Game (Working Title)  
> **Recommended Final Title**: **Canopy Keepers**  
> **Document Phase**: Phase 1 — Product Definition & Game Design Document  
> **Status**: Implementation-Ready Specification (Pending Team Sign-Off on Open Questions)  
> **Document Version**: 1.0

---

## Table of Contents

- [Executive Summary](#executive-summary)
- [A. Game Identity](#a-game-identity)
- [B. Core Gameplay Loop](#b-core-gameplay-loop)
- [C. Complete Screen Architecture](#c-complete-screen-architecture)
- [D. Forest Restoration Mechanics](#d-forest-restoration-mechanics)
- [E. Wildlife Rescue](#e-wildlife-rescue)
- [F. Treelings Economy](#f-treelings-economy)
- [G. Four Mini-Games](#g-four-mini-games)
- [H. Biome Progression](#h-biome-progression)
- [I. Environmental Threats and Missions](#i-environmental-threats-and-missions)
- [J. Marketplace and Inventory](#j-marketplace-and-inventory)
- [K. User Experience and Visual Design](#k-user-experience-and-visual-design)
- [L. Technology Evaluation & Architecture](#l-technology-evaluation--architecture)
- [M. Game Data and Domain Model](#m-game-data-and-domain-model)
- [N. Educational Integrity](#n-educational-integrity)
- [O. FLL Presentation and Demonstration](#o-fll-presentation-and-demonstration)
- [P. MVP Definition](#p-mvp-definition)
- [Q. Development Roadmap](#q-development-roadmap)
- [R. Risks and Technical Decisions](#r-risks-and-technical-decisions)

---

## Executive Summary

**Canopy Keepers** is a cozy, 2D educational forest restoration simulation and mini-game adventure designed as a FIRST LEGO League (FLL) Innovation Project software showcase. Players step into the boots of a young Forest Steward tasked with reviving damaged ecosystems—clearing pollution, planting diverse native tree species, nurturing rapid 10–30 second growth cycles, restoring ecological balance, playing four distinct nature mini-games, and rescuing endangered wildlife once suitable habitats return.

Rather than disguising a quiz worksheet as a game, Canopy Keepers puts a living, visually evolving forest diorama at the center of every screen. Real ecological principles—such as why monocultures fail, how canopy layers support different wildlife, how riparian trees filter contaminated water, and what IUCN Red List statuses actually mean—are embedded directly into gameplay rules rather than relegated to walls of text.

The architecture is deliberately scoped for a student engineering team: a local-first web application powered by **React, TypeScript, Phaser 3, and Zustand**, hosted on **Vercel** with optional **Supabase (PostgreSQL)** cloud sync, and featuring a rock-solid **100% offline Judge Demo Mode** built to run flawlessly during a 3–5 minute FLL demonstration.

---

## A. Game Identity

### A.1 Title Exploration & Recommendation

| Option              | Title                        | Strengths                                                                                                                                                                                                       | Trade-offs                                                                                   |
| :------------------ | :--------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| **1 (Recommended)** | **Canopy Keepers**           | Evocative, warm, and heroic yet gentle; sounds like a genuine indie game; signals active stewardship of forests and wildlife; connects directly to the _Canopy Climb_ mini-game and multi-layer forest ecology. | Does not explicitly contain the word "forest" or "tree" (mitigated by subtitle or logo art). |
| **2**               | **Wildroot: Forest Revival** | Cozy indie adventure feel; explicitly communicates forest restoration; memorable root imagery.                                                                                                                  | Slightly longer; "Wildroot" is a common fantasy gaming motif.                                |
| **3**               | **Sprout & Shelter**         | Immediately communicates the twin pillars of growing trees and protecting wildlife; cozy and child-friendly.                                                                                                    | Feels slightly younger-skewing (ages 6–9) than older FLL peers/judges.                       |
| **4**               | **Grovebound**               | Punchy, modern, one-word indie title; easy to brand and remember.                                                                                                                                               | Less immediately descriptive of the conservation/wildlife rescue focus.                      |
| **5**               | **Treeling Trails**          | Directly incorporates the proposed **Treelings** currency; playful and whimsical.                                                                                                                               | Sounds slightly more like a board game or casual runner than an ecosystem simulator.         |

**Recommendation**: Adopt **Canopy Keepers** (optional display subtitle for FLL signage: _Canopy Keepers: An Ecosystem Restoration Adventure_).

### A.2 Core Product Pillars

| Dimension                            | Specification                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| :----------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Genre**                            | Cozy 2D Eco-Restoration Simulation & Educational Mini-Game Adventure.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Target Audience**                  | **Primary**: Children and tweens aged 8–14 (FLL Challenge age range and classroom peers).<br>**Secondary**: Teachers, parents, and FLL judges evaluating the game during brief 3–5 minute live demonstrations.                                                                                                                                                                                                                                                                                                                                                                          |
| **Core Fantasy**                     | Being a young ecological steward who walks into silent, scarred landscapes and visibly, audibly brings trees, clear rivers, and endangered wildlife back to life through smart environmental choices.                                                                                                                                                                                                                                                                                                                                                                                   |
| **Player Motivations**               | 1. **Nurturing & Transformation**: Immediate visual gratification watching a brown, quiet plot turn green and alive.<br>2. **Mastery & Strategy**: Solving habitat puzzles (mixing canopy layers, matching soil zones, clearing threats) to push Ecosystem Health to 100%.<br>3. **Discovery & Collection**: Unlocking real wildlife and filling out the illustrated Field Guide.<br>4. **Curiosity & Competence**: Feeling smart when real nature knowledge earns rewards in mini-games.<br>5. **Self-Expression**: Decorating restored sanctuaries and customizing the Keeper avatar. |
| **Unique Selling Proposition (USP)** | Combines **tactile, fast-paced 10–30 second visual forest evolution** with **deterministic, ecologically accurate wildlife habitat mechanics** (zero gacha/loot boxes), **four distinct offline-ready mini-games**, and a **dedicated FLL Judge Demo Mode**.                                                                                                                                                                                                                                                                                                                            |
| **Emotional Experience**             | Opens with _quiet hope_ (never grim or punishing) → builds _tactile delight_ as sprouts pop up and streams clear → sparks _wonder_ when an endangered animal returns → culminates in _pride and environmental agency_.                                                                                                                                                                                                                                                                                                                                                                  |
| **Session Duration**                 | **Demo Slice**: 3–5 minutes (FLL booth / judge walkthrough).<br>**Standard Play Session**: 10–20 minutes (restore a biome zone, play 2–3 mini-games, rescue 1–2 animals).<br>**Core v1 Completion**: 2.5–4 hours across all 3 core biomes and 12 wildlife species.                                                                                                                                                                                                                                                                                                                      |

### A.3 Educational Objectives

By playing Canopy Keepers, players will demonstrably learn and apply six real-world ecological concepts:

1. **Biodiversity Over Monoculture**: Planting a single tree species cannot restore a healthy ecosystem; forests require native species diversity across canopy, mid-story, and understory layers.
2. **Habitat Prerequisites & Niche Ecology**: Wildlife cannot simply be "bought"—animals return only when their specific food, shelter, water quality, and corridor requirements are restored.
3. **Human Threats & Active Solutions**: Pollution, invasive species, poaching snares, illegal logging, habitat fragmentation, wildfire fuel buildup, and water contamination each require distinct restoration responses.
4. **Conservation Literacy**: Understanding real IUCN Red List categories (_Least Concern, Near Threatened, Vulnerable, Endangered, Critically Endangered_) and why species face decline.
5. **Biome Specificity**: Temperate woodlands, tropical rainforests, and coastal mangroves have distinct native flora, fauna, and ecosystem services (e.g., mangroves filtering runoff and buffering storm surges).
6. **Ecological Vocabulary**: Retaining accurate terminology (_keystone species, riparian zone, corridor, pollinator, native vs. invasive_) through interactive mini-games and contextual tooltips.

### A.4 Visual Identity & Audio Direction

- **Visual Identity ("Sunlit Field Journal")**: Warm, hand-illustrated 2D storybook vector art inspired by modern cozy indie games (_Dorfromantik_, _A Short Hike_, _Terra Nil_ simplified for crisp 2D readability). Soft organic shapes, expressive foliage silhouettes, paper-textured botanical UI cards, and rich environmental lighting that shifts organically from desaturated amber-grey to vibrant emerald-gold as Ecosystem Health rises.
- **Audio Direction (Adaptive Ecosystem Soundscape)**:
  - **Dynamic Ambient Layers**: Audio tracks Ecosystem Health in real time. At 0–25% health: soft wind only. At 26–50%: rustling leaves and gentle stream trickle. At 51–75%: distant songbirds and light acoustic marimba/guitar motif. At 76–100%: full warm woodland chorus with subtle species calls for rescued animals.
  - **Tactile SFX**: Crisp, cozy Foley sounds—soft soil pat on planting, sparkling water pour, gentle wooden chime on tree maturity, paper page-turn in the Field Guide, celebratory woodwind flourish on wildlife rescue.
  - **Controls**: Independent Master, Music, Ambient, and SFX volume sliders plus 1-click Mute in the HUD for noisy FLL competition halls.

### A.5 Single-Player vs. Multiplayer Scope

- **Confirmed Approach**: **Single-player first** for all v1 development. Real-time multiplayer (networking, synchronization, chat moderation for children, server costs, anti-cheat) adds massive complexity that threatens student team delivery without strengthening core educational value.
- **Deferred Lightweight Social Scope (Post-v1)**: Asynchronous, child-safe community features only—such as exporting a PNG **"Restored Sanctuary Postcard"** with restoration stats for classroom boards, or an optional opt-in classroom code where students compare aggregate trees planted (zero chat, zero personal identifiers).

### A.6 What Makes Canopy Keepers Memorable & Achievable

- **Memorable**: The forest itself visibly heals before the player's eyes in under 30 seconds; wildlife physically moves into the trees the player chose; and _Canopy Climb_ rewards genuine depth of nature knowledge transparently offline.
- **Achievable**: By rejecting procedural 3D terrain, real-time multiplayer, AI-generated runtime content, and complex economy trading, a student team can build a clean, rock-solid 2D game with high polish on a realistic schedule.

---

## B. Core Gameplay Loop

### B.1 Loop Structure

Canopy Keepers operates on three interlocking loops designed to keep minute-to-minute play tactile while giving players clear medium- and long-term goals.

#### 1. Primary Gameplay Loop (30 seconds – 2 minutes): _Nurture & Grow_

1. **Inspect** a damaged plot or environmental hazard in the forest diorama.
2. **Prepare / Clear** minor debris or invasive weeds (earning immediate small Treelings + freeing the plot).
3. **Plant** a native tree seed matching the plot's soil/moisture zone.
4. **Water & Nurture** the sprout to accelerate its 10–30 second growth cycle and maximize vitality.
5. **Harvest Ecological Progress**: Tree matures → forest visually greens → Ecosystem Health & Biodiversity rise → player earns **Treelings** and advances active missions.

#### 2. Secondary Gameplay Loop (3 – 10 minutes): _Learn, Diversify & Rescue_

1. **Play Mini-Games** (_Nature Trivia, Nature Scramble, Wildlife Matching, Canopy Climb_) or **Complete Conservation Missions** to earn bonus Treelings and build ecological knowledge.
2. **Visit Marketplace** to purchase diverse native tree seeds, functional eco-tools, or optional sanctuary decorations.
3. **Build Targeted Habitats** by combining canopy layers, clean water zones, and wildlife corridors.
4. **Rescue & Unlock Wildlife** as deterministic habitat checklists complete, welcoming animated animals into the forest and unlocking their Field Guide entries.

#### 3. Long-Term Progression Loop (20+ minutes): _Expand, Master & Customize_

1. **Achieve Biome Restoration Milestone** (≥ 80% Ecosystem Health + required native wildlife rescued).
2. **Earn Achievements & Milestone Rewards**, celebrating measurable environmental recovery.
3. **Unlock New Biomes** (_Emerald Canopy_ Rainforest, _Tidal Roots_ Mangrove) with new species, threats, and ecological mechanics.
4. **Customize & Perfect Sanctuaries** with cosmetic decorations, Keeper outfits, and 100% Field Guide mastery.

### B.2 Gameplay Loop Diagram

```text
+===========================================================================+
|                         LONG-TERM PROGRESSION LOOP                        |
|  [Restore Biome >= 80%] --> [Earn Achievements] --> [Unlock Next Biome]   |
|            ^                                                 |            |
|            |                                                 v            |
|  [Customize Sanctuaries & Field Guide] <------- [Discover New Ecosystems] |
+===========================================================================+
                                     ^
                                     |
+---------------------------------------------------------------------------+
|                         SECONDARY GAMEPLAY LOOP                           |
|                                                                           |
|   +-----------------------+     Treelings     +-----------------------+   |
|   |  Play 4 Mini-Games /  | ----------------> |   Visit Marketplace   |   |
|   |  Clear Eco Threats    |                   | (Seeds, Tools, Decor) |   |
|   +-----------------------+                   +-----------+-----------+   |
|               ^                                           |               |
|               | Knowledge &                               | New Species   |
|               | Missions                                  v               |
|   +-----------+-----------+                   +-----------------------+   |
|   | Complete Conservation | <---------------- |  Build Diverse Multi- |   |
|   | Missions & Rescue     |  Habitat Prereqs  |  Layer Habitats       |   |
|   | Endangered Wildlife   |        Met        +-----------+-----------+   |
|   +-----------------------+                               |               |
+-----------------------------------------------------------|---------------+
                                                            v
+...........................................................................+
:                    PRIMARY GAMEPLAY LOOP (30s - 2 min)                    :
:                                                                           :
:  [Explore Damaged Plot] -> [Plant Native Seed] -> [Water & Nurture]       :
:            ^                                              |               :
:            |                                        (10 - 30 sec)         :
:            |                                              v               :
:  [Earn Treelings & Rise in Ecosystem Health] <--- [Tree Matures Visually] :
+...........................................................................+
```

### B.3 Preventing Repetitive Grinding & Managing Complexity

- **Anti-Grind Design**:
  - **Multiple Fun Income Paths**: Players never have to grind one activity. Planting new species, clearing threats, completing missions, rescuing wildlife, and playing any of 4 distinct mini-games all grant meaningful Treelings.
  - **First-Time Discovery Bonuses**: Planting a species for the first time in a biome yields a +100% bonus payout, rewarding experimentation over repetition.
  - **Zero Energy Gates or Hard Cooldowns**: Players are never locked out by stamina bars or real-world hour-long timers.
  - **Generous Pacing**: A player can earn enough Treelings to buy 2–3 new seeds within 90 seconds of gameplay.
- **Controlled Complexity**:
  - The simulation distills rich ecology into **3 intuitive meters** (Canopy Cover, Biodiversity, Habitat Health) rolling up into a single headline **Ecosystem Health (0–100%)** ring.
  - New mechanics introduce progressively: Biome 1 teaches planting, watering, diversity, and litter; Biome 2 adds canopy tiers and corridors; Biome 3 adds coastal water filtration.

---

## C. Complete Screen Architecture

### C.1 Design Principle: Forest-First Navigation

Canopy Keepers avoids the feel of a multi-page enterprise dashboard. Once inside gameplay, the **Forest Gameplay Screen** acts as the persistent visual anchor. Secondary views (Marketplace, Inventory, Wildlife Collection, Missions, Field Guide, Settings) open as crisp, translucent botanical drawers or centered modal cards _over_ the live forest canvas (pausing canvas input cleanly while keeping the lush world framed in the background). Full-screen transitions are reserved only for the Splash Screen, Main Menu, Biome Map, and active Mini-Games.

### C.2 Navigation Hierarchy

```text
[1. Splash / Loading Screen]
        |
        v
[2. Main Menu] <----------------------------------------------+
   |   |   |   \                                              |
   |   |   |    +--> [18. Offline / Judge Demo Launcher] -----+--> (Loads Preset directly into Forest)
   |   |   +-------> [14. Settings]                           |
   |   +-----------> [3. Player Profile]                      |
   |                                                          |
   v                                                          |
[4. Forest Gameplay Screen] (Persistent Core Hub)             |
   |-- [17. Pause Menu] --------------------------------------+ (Return to Main Menu / Demo Reset)
   |-- [5. Forest Selection / Biome Map] <--> (Switch Biome)
   |-- [6. Marketplace] <--> [7. Inventory]
   |-- [8. Wildlife Collection] <--> [9. Animal Info & Rescue Screen]
   |-- [10. Mini-Game Selection]
   |       |-- [11a. Nature Scramble] ---> [16. Results & Rewards]
   |       |-- [11b. Nature Trivia] -----> [16. Results & Rewards]
   |       |-- [11c. Wildlife Matching] -> [16. Results & Rewards]
   |       +-- [11d. Canopy Climb] ------> [16. Results & Rewards]
   |-- [12. Missions & Objectives] ------> [16. Results & Rewards]
   |-- [13. Achievements]
   |-- [14. Settings]
   +-- [15. Educational Nature Encyclopedia (Field Guide)]
```

### C.3 Detailed Screen Specifications

#### 1. Splash / Loading Screen

- **Main Content**: Animated _Canopy Keepers_ emblem (a sprouting leaf unfolding), brief asset preload progress bar, and one rotating vetted nature fun fact.
- **Primary Actions**: None (auto-transitions upon asset readiness, minimum 0.8s, target < 2.0s).
- **Secondary Actions**: Optional "Skip" tap if animation lingers.
- **Navigation Destinations**: Main Menu (or directly to Forest if launched via `?demo=1` URL parameter).
- **Important UI Elements**: Logo, animated leaf progress bar, fun-fact footer, offline-ready indicator.
- **Feedback & Animation**: Smooth leaf-unfold SVG/CSS transition and gentle fade into Main Menu.
- **Responsive Layout**: Centered vertically and horizontally across desktop, tablet, and mobile viewports.

#### 2. Main Menu

- **Main Content**: Full-bleed live animated scenic backdrop of a thriving sunlit forest, title logo, primary navigation stack, and subtle version/offline badge.
- **Primary Actions**: **Continue Forest** (if save exists) / **Start New Restoration**, **FLL Judge Demo Mode** (prominent secondary pill for presentations).
- **Secondary Actions**: Player Profile, Settings, Field Guide Preview, Audio Mute toggle.
- **Navigation Destinations**: Forest Gameplay Screen, Offline/Demo Launcher, Player Profile, Settings.
- **Important UI Elements**: Hero CTA button, Demo Mode button, save summary chip (Biome name + Ecosystem Health %), Sound toggle.
- **Feedback & Animation**: Drifting pollen particles, gentle parallax tree sway, spring-scale hover states on wooden/leaf buttons.
- **Responsive Layout**: Left-aligned or centered card stack on desktop (16:9); centered vertical stack on portrait tablets/phones.

#### 3. Player Profile

- **Main Content**: Keeper Avatar portrait (with equipped accessories & companion pet), Keeper display name (local nickname—no real name/PII required), cumulative restoration stats (Total Trees Planted, Biomes Restored, Wildlife Rescued, Mini-Games Won, Accuracy Rate), and optional Cloud Sync status.
- **Primary Actions**: Customize Avatar/Accessories (links to Inventory Wardrobe), Edit Display Name.
- **Secondary Actions**: Export "Sanctuary Summary Card" (PNG), Manage Local Save (Reset Progress with double confirmation), Optional Sign-In for Cloud Sync.
- **Navigation Destinations**: Main Menu, Forest Gameplay Screen, Inventory (Wardrobe tab), Achievements.
- **Important UI Elements**: Avatar preview stage, stat tiles, Keeper Rank badge (e.g., _Seedling Scout_ → _Grove Guardian_ → _Master Canopy Keeper_).
- **Feedback & Animation**: Avatar idle bounce animation; sparkle effect when equipping accessories.
- **Responsive Layout**: Two-column card (avatar left, stats right) on desktop/tablet; stacked vertically on narrow screens.

#### 4. Forest Gameplay Screen (Core Hub)

- **Main Content**: Interactive 2D Phaser forest canvas occupying 100% of the viewport with floating, minimal perimeter HUD elements. Displays damaged/restoring terrain, clickable ecological plots, growing/mature trees, active threats, water streams, decorations, and roaming rescued wildlife.
- **Primary Actions**: Click/tap plot to Clear Threat / Plant Seed / Water Tree / Inspect Tree; click roaming wildlife to observe; open quick-seed planting bar; launch Mini-Games, Marketplace, Wildlife, Missions, or Biome Map.
- **Secondary Actions**: Camera pan/zoom (mouse drag/wheel, pinch, or +/- buttons), Mute audio, Pause Menu, Field Guide, Demo Controls (when Demo Mode active).
- **Navigation Destinations**: All gameplay overlays (Screens 5–18).
- **Important UI Elements**:
  - **Top-Left**: Biome name chip + **Ecosystem Health Ring (0–100%)** (clickable to expand 3 sub-metrics: Canopy, Biodiversity, Habitat Health).
  - **Top-Center**: Active Mission tracker pill (collapsible, shows 1 pinned objective).
  - **Top-Right**: **Treelings counter** (animated rolling number), Sound toggle, Pause button.
  - **Bottom-Center**: **Quick Action Dock** — Seed Hotbar (shows owned seeds for current biome + Watering Can tool) so planting takes 1 click!
  - **Bottom-Left / Right**: Compact circular icon pills for Biome Map, Marketplace, Wildlife, Mini-Games, Missions, Field Guide, Inventory.
- **Feedback & Animation**: Floating "+15 Treelings" popups, water splash particles, soil dust puff, tree stage growth burst, subtle glow rings around actionable plots, environmental color/lighting shifts.
- **Responsive Layout**: Perimeter HUD uses safe-area insets; on narrow viewports, secondary icon pills collapse into a tidy "Toolkit" drawer while keeping Health, Treelings, Seed Hotbar, and Watering Can always reachable.

#### 5. Forest Selection / Biome Map

- **Main Content**: Illustrated ecological world map displaying the 3 core biomes (_Whispering Woods_, _Emerald Canopy_, _Tidal Roots_) plus teased "Coming Soon" silhouettes for future expansions. Each node displays restoration percentage, wildlife rescued (e.g., `2/4`), and lock/unlock requirements.
- **Primary Actions**: Enter Unlocked Biome; Unlock New Biome (when prerequisites + Treelings met).
- **Secondary Actions**: Inspect locked biome preview (native species teaser & conservation theme).
- **Navigation Destinations**: Forest Gameplay Screen (selected biome).
- **Important UI Elements**: Illustrated map pins, progress rings around each biome, clear requirement checklist tooltip on locked biomes, "Travel Here" CTA.
- **Feedback & Animation**: Animated dotted trail connecting biomes; celebratory canopy unfurl animation upon unlocking a new biome.
- **Responsive Layout**: Wide illustrated horizontal map on desktop/landscape tablet; scrollable vertical biome cards on mobile portrait.

#### 6. Marketplace

- **Main Content**: Warm "Ranger Outpost & Nursery" overlay organized into clear tabs separating **Functional** items (_Seeds_, _Seed Bundles_, _Eco-Tools_) from **Cosmetic** items (_Decorations_, _Keeper Cosmetics_).
- **Primary Actions**: Purchase Seed (x1 or x5), Purchase Bundle, Purchase Tool/Decoration/Cosmetic.
- **Secondary Actions**: Filter by Canopy Layer or Biome, View Seed Ecological Card (growth time, preferred zone, wildlife supported), Switch to Inventory.
- **Navigation Destinations**: Forest Gameplay Screen, Inventory.
- **Important UI Elements**: Treelings balance header, category tabs, item cards with clear price tag, owned count badge, "Best for [Biome]" tag, explicit "Bundle Contents" list (zero mystery boxes).
- **Feedback & Animation**: Coin-spend animation, crisp chime, brief "Added to Inventory!" toast; unaffordable items show muted button with exact Treelings needed.
- **Responsive Layout**: 3–4 column card grid on desktop, 2-column on tablet, 1–2 column compact cards on mobile.

#### 7. Inventory

- **Main Content**: Player's "Field Satchel" organized into 4 tabs: **Seeds**, **Decorations**, **Keeper Wardrobe** (Avatars, Accessories, Companion Pets), and **Collectibles/Tools**.
- **Primary Actions**: Select Seed to plant (closes overlay and primes Quick Hotbar), Place Decoration in forest, Equip/Unequip Cosmetic, Store placed decoration back to inventory.
- **Secondary Actions**: Navigate to Marketplace to buy more seeds.
- **Navigation Destinations**: Forest Gameplay Screen (in placement mode), Marketplace, Player Profile.
- **Important UI Elements**: Tab strip, item quantity badges, "Equipped" indicator, quick ecological summary per seed.
- **Feedback & Animation**: Smooth drawer slide; clicking "Plant" or "Place" gracefully transitions directly to forest plot highlight mode.
- **Responsive Layout**: Drawer/modal grid adapting from 4 columns (desktop) to 2 columns (mobile).

#### 8. Wildlife Collection

- **Main Content**: Illustrated Wildlife Sanctuary board organized by biome. Displays all species in three clear states: **Undiscovered Silhouette** (with habitat clue), **Ready to Rescue** (pulsing golden highlight!), and **Rescued** (full color illustration + habitat status).
- **Primary Actions**: Click any Ready-to-Rescue animal to open the Rescue flow; click any Rescued animal to read full Animal Info or "Locate in Forest."
- **Secondary Actions**: Filter by Biome or IUCN Status.
- **Navigation Destinations**: Animal Information & Rescue Screen, Forest Gameplay Screen (cameras pans to animal).
- **Important UI Elements**: Progress bar (`4 / 12 Species Rescued`), IUCN conservation badge on every card, glowing "Rescue Available!" banner.
- **Feedback & Animation**: Card flip/shimmer on newly rescued animals; subtle badge pulse when habitat prerequisites are met.
- **Responsive Layout**: 4-card row per biome on desktop; 2-column scrollable grid on tablet/mobile.

#### 9. Animal Information & Rescue Screen

- **Main Content**: Split-panel field journal spread. Left side: animated high-detail illustration of the animal, scientific name, official IUCN Red List badge, ecological role, and current habitat checklist (with green checkmarks for met prerequisites). Right side: real conservation story, diet, threats, fun fact, and Rescue Action panel.
- **Primary Actions**: **Complete Rescue** (when all habitat prerequisites are met — triggers a short, meaningful rescue interaction such as removing a snare, releasing into restored trees, or confirming 1 quick conservation insight), **Visit in Forest** (post-rescue).
- **Secondary Actions**: Play animal sound call, Navigate to missing prerequisite hints (e.g., "Need 1 more Serviceberry — Go to Marketplace").
- **Navigation Destinations**: Wildlife Collection, Forest Gameplay Screen, Marketplace.
- **Important UI Elements**: Deterministic Habitat Checklist (e.g., `[✓] 2 Mature Canopy Trees`, `[✓] Clean Stream`, `[ ] 1 Understory Shrub`), IUCN scale bar, Rescue CTA button.
- **Feedback & Animation**: Celebratory release animation showing the animal stepping into the forest, confetti-like floating leaves, Treelings reward banner, and Field Guide stamp.
- **Responsive Layout**: Two-page open-journal layout on desktop/landscape tablet; single scrollable card on portrait mobile.

#### 10. Mini-Game Selection

- **Main Content**: "Ranger Academy" hub displaying the 4 playable mini-games (_Nature Scramble, Nature Trivia, Wildlife Matching, Canopy Climb_) as illustrated activity cards with difficulty selector, personal best score, and current session Treelings reward indicator.
- **Primary Actions**: Select Difficulty (Easy / Medium / Hard) and click **Play**.
- **Secondary Actions**: View "How to Play" 3-bullet quick guide, view educational topic tags, see daily/session bonus status.
- **Navigation Destinations**: Screens 11a–11d, Forest Gameplay Screen.
- **Important UI Elements**: 4 distinct illustrated game cards, difficulty pills, Best Score badge, Reward Preview (e.g., `Up to 60 Treelings`), Accessibility quick-toggle (Relaxed/Untimed Mode).
- **Responsive Layout**: 2×2 card grid on desktop/tablet; vertical card stack on mobile.

#### 11. Individual Mini-Game Screens (11a–11d)

All four mini-games share a **Unified Mini-Game Shell** (Top bar: Game Title, Progress/Round counter, Score, Streak badge, Timer or "Relaxed Mode" pill, Audio toggle, Exit/Pause button; Bottom/Center: interactive game stage; Post-turn: concise Educational Explanation card).

- **11a. Nature Scramble**: Large clickable/typeable letter tiles, target answer slots, ecological clue banner, Hint button, Skip/Pass button, streak firefly counter.
- **11b. Nature Trivia**: Category & difficulty pill, clear question card, 4 large accessible A/B/C/D answer buttons (hotkeys `1–4`), instant color+icon feedback, mandatory "Did You Know?" explanation card with "Next Question" CTA.
- **11c. Wildlife Matching**: Clean card grid (4/6/8 pairs) or Accessible Side-by-Side Pair Connect layout, mode badge (e.g., _Animal ↔ Habitat_), move counter, brief ecological fact toast on each match.
- **11d. Canopy Climb**: Split screen—Left: animated vertical giant tree cross-section with the Keeper mascot climbing up altitude markers (0m → 100m Canopy Crown) as leaves rustle; Right: Prompt card (e.g., _"Name a Pollinator"_), text input box with Submit button, used-answers chip list, Knowledge Depth Tier feedback popup (+10m Common / +20m Uncommon / +35m Specialist), and instant ecological fact for the submitted word.
- **Navigation Destinations**: Results & Rewards Screen (16), Mini-Game Selection (10), Forest Gameplay Screen (4).
- **Responsive Layout**: Canopy Climb stacks tree progress meter as a compact horizontal/slim side gauge on mobile portrait; all touch targets ≥ 44×44px; full keyboard support across all four games.

#### 12. Missions & Objectives

- **Main Content**: "Conservation Board" categorized into **Active Biome Missions**, **Environmental Threat Missions**, and **Daily Educational Challenge** (optional 1/day local task). Each mission shows clear step progress (e.g., `Plant 3 distinct native tree species: 2/3`), Treelings payout, and a 1-line ecological takeaway.
- **Primary Actions**: **Claim Reward** (for completed missions), **Pin to HUD** (displays chosen mission in top-center of Forest screen).
- **Secondary Actions**: View completed mission archive.
- **Navigation Destinations**: Forest Gameplay Screen, Results & Rewards Screen (on major mission completion).
- **Important UI Elements**: Mission cards, progress bars, "Claim!" glowing button, Pin toggle, conservation topic badge.
- **Feedback & Animation**: Satisfying wax-seal / leaf-stamp "COMPLETED" animation + Treelings flying toward top-right balance counter.
- **Responsive Layout**: 2-column grid on desktop; single column on mobile.

#### 13. Achievements

- **Main Content**: Trophy & Badge Wall celebrating long-term restoration milestones across categories (_Master Planter, Biodiversity Champion, Wildlife Guardian, Eco-Scholar, Biome Pioneer_).
- **Primary Actions**: Claim unclaimed achievement Treelings/badges; inspect unlock criteria.
- **Secondary Actions**: Filter by Unlocked / In Progress.
- **Navigation Destinations**: Forest Gameplay Screen, Player Profile.
- **Important UI Elements**: Illustrated wooden/botanical medallion badges, progress counters (e.g., `12/25 Trees Matured`), reward chip.
- **Feedback & Animation**: Non-intrusive top-center toast notification whenever an achievement unlocks live during gameplay; medallion shine animation on claim.
- **Responsive Layout**: 4-column badge grid on desktop, 2-column on mobile.

#### 14. Settings

- **Main Content**: Clean, single-panel configuration screen covering **Audio** (Master, Music, Ambient, SFX sliders + Mute), **Accessibility** (Reduced Motion, High-Contrast UI, Relaxed/Untimed Mini-Games, Dyslexia-Friendly Font Spacing, Keyboard Shortcuts reference), **Gameplay** (Tooltip verbosity), and **Save & Demo Tools** (Export/Import JSON Save backup, Reset Save, Toggle Judge Demo Mode).
- **Primary Actions**: Toggle preferences (saved immediately to `localStorage`).
- **Secondary Actions**: View Credits & Educational Sources, Reset to Defaults.
- **Navigation Destinations**: Returns to previous screen (Main Menu or Forest Gameplay Screen).
- **Important UI Elements**: Accessible toggle switches, sliders with numeric percentages, clear "About & Sources" accordion.
- **Feedback & Animation**: Instant live preview of reduced-motion, font, contrast, and volume changes.
- **Responsive Layout**: Centered single-column container (max-width 680px) across all screen sizes.

#### 15. Educational Nature Encyclopedia ("Field Guide")

- **Main Content**: Browsable, illustrated reference book automatically enriched as players discover content. Four tabs: **Trees & Plants**, **Wildlife**, **Biomes & Ecology**, and **Environmental Threats & Solutions**. Undiscovered entries appear with intriguing silhouettes and "Discover in [Biome]" hints; discovered entries show complete vetted science facts and citation references.
- **Primary Actions**: Search/filter entries, browse tabs, read detailed ecological spreads.
- **Secondary Actions**: Click "Source & Fact Verification" footnote to show judges where conservation facts originate.
- **Navigation Destinations**: Forest Gameplay Screen, Animal Info Screen.
- **Important UI Elements**: Tabbed botanical book UI, search input, completion tracker (`18 / 36 Entries Discovered`), IUCN legend, vocabulary glossary tooltips.
- **Feedback & Animation**: Gentle page-flip transition (respects Reduced Motion), "NEW" leaf ribbon on recently unlocked entries.
- **Responsive Layout**: Open-book two-column index + detail view on desktop; list → detail drilldown on mobile.

#### 16. Results & Rewards Screens

- **Main Content**: Reusable celebratory summary modal used after Mini-Games, Major Conservation Missions, and Biome Restorations. Displays score breakdown, Treelings earned, streak/accuracy highlights, newly unlocked achievements/entries, and a **"What You Learned" summary** (e.g., missed trivia facts or example Specialist answers from Canopy Climb).
- **Primary Actions**: **Return to Forest**, **Play Again** (for mini-games), **Next Biome** (for biome restoration).
- **Secondary Actions**: Open Marketplace (if player can now afford a new seed/biome).
- **Navigation Destinations**: Forest Gameplay Screen, Mini-Game Selection, Biome Map, Marketplace.
- **Important UI Elements**: Animated Treelings tally, star/tier visual, compact learning recap box, clear primary CTA.
- **Feedback & Animation**: Counting-up score animation, leaf/confetti burst (disabled in Reduced Motion), cheerful woodwind chord.
- **Responsive Layout**: Centered modal card (max-width 560px) with scrollable learning recap on small screens.

#### 17. Pause Menu

- **Main Content**: Lightweight translucent overlay pausing active forest simulation timers (and mini-game clocks) cleanly.
- **Primary Actions**: **Resume**, **Settings**, **Save & Exit to Main Menu**.
- **Secondary Actions**: **Restart Demo Scenario** (visible only in Judge Demo Mode), Quick Keyboard Controls cheat sheet.
- **Navigation Destinations**: Current Screen (Resume), Settings, Main Menu.
- **Important UI Elements**: Clear "Paused" header, large Resume button (`Esc` hotkey toggles Pause).
- **Feedback & Animation**: Soft backdrop blur; immediate timer freeze/unfreeze with zero time drift.
- **Responsive Layout**: Compact centered vertical modal across all devices.

#### 18. Offline / Demo Mode (FLL Presentation Launcher & Control Bar)

- **Main Content**: Accessible from Main Menu ("FLL Judge Demo Mode") or via URL flag (`?demo=1`). Offers **3 Curated Presentation Presets** (1. _Start-to-Finish 4-Min Live Demo_, 2. _Ready-to-Rescue Wildlife Showcase_, 3. _Fully Restored 3-Biome Showcase_), plus a discreet collapsible top-edge **Presenter Control Pill** during gameplay (Speed: 2x Growth, Instant Reset, Jump to Preset, Toggle Presenter Notes).
- **Primary Actions**: Launch Demo Preset, One-Click Reset Demo State (wipes demo sandbox without touching a normal player's saved game!).
- **Secondary Actions**: Toggle offline indicator badge, switch growth multiplier (1x Normal / 2x Demo).
- **Navigation Destinations**: Forest Gameplay Screen (loaded with selected isolated demo snapshot).
- **Important UI Elements**: Preset cards with estimated demo duration, isolated "Demo Sandbox Active" subtle corner tag, emergency Reset button (`Shift+R` hotkey).
- **Feedback & Animation**: Instantaneous snapshot hydration (< 200ms) with zero network requests.
- **Responsive Layout**: Clean 3-card launcher on desktop laptops (primary FLL booth device) and tablets.

---

## D. Forest Restoration Mechanics

### D.1 Initial Forest Condition

When entering a newly unlocked biome (e.g., _Whispering Woods_), the forest starts in a **Degraded but Hopeful** state—never bleak or destroyed beyond repair:

- **Ecosystem Health**: Starts degraded (`0%` in pure empty MVP start before clearing litter/planting, or `12%` in full multi-biome showcase presets with 1 anchor tree).
- **Visual State**: Muted ochre soil, sparse brownish-olive grass, clearable plastic litter (`2` initial litter piles on the 12-plot MVP biome; expanding to 4–6 threats in full Phase 6 release), murky dull-grey stream, soft overcast sky tint, quiet wind-only audio.
- **Starting Resources**: `150 Treelings` + `2 Starter Seeds` (1 Serviceberry, 1 Paper Birch for MVP) + Watering Can tool so the player can clear a plot, plant, and water within their first 15 seconds.

### D.2 Forest Placement System: Organic Ecological Plot-Nodes

Instead of a rigid spreadsheet grid (which looks artificial) or freeform pixel placement (which creates overlap bugs, hit-testing issues, and accessibility barriers), each biome uses **16–18 Hand-Crafted Ecological Plot-Nodes** positioned naturally across a stylized 2D diorama:

- **Plot Zone Types**:
  - **Upland / Dry Loam** (well-drained sunny hills — ideal for pines, oaks, buttonwood).
  - **Fertile Woodland Loam** (balanced mid-forest — ideal for birch, serviceberry, cacao, Brazil nut).
  - **Riparian / Wetland Edge** (along streams or tidal shore — ideal for water-filtering trees and mangroves).
- **Plot States**: `Blocked (Threat/Debris)` → `Empty (Ready)` → `Occupied (PlantedTree)` or `Decorated (Decoration)`.
- **Accessibility & Engineering Benefit**: Every plot has deterministic `(x, y)` coordinates, a clean Tab-order index for keyboard navigation, and crisp hover/selection rings for mouse and touch.

### D.3 Tree Species, Planting, Watering & Growth Stages

#### Planting & Watering Flow

1. Select a seed in the bottom Quick Seed Hotbar (or click an Empty Plot to open a radial/mini seed picker).
2. Clicking an Empty Plot consumes 1 seed from Inventory, places a **Stage 0: Seed Mound**, and awards a small planting XP/feedback burst.
3. Clicking a growing tree with the **Watering Can** (or clicking the floating water-drop prompt above the tree) hydrates it:
   - Immediately reduces remaining growth duration by **35%** (applicable once per growth stage, max 2 waterings per tree).
   - Sets Tree Vitality to **100%** and grants **+5 Treelings** nurturing reward (once per tree).

#### Growth Stages (4 Distinct Visual States)

| Stage | Name             | Progress Threshold | Visual Appearance                                                                           | Ecological Contribution Weight |
| :---- | :--------------- | :----------------- | :------------------------------------------------------------------------------------------ | :----------------------------- |
| **0** | **Planted Seed** | 0% – 14%           | Fresh dark soil mound with subtle marker stone & shimmer                                    | 0.10                           |
| **1** | **Sprout**       | 15% – 49%          | Tender green stem with 2–4 bright leaves swaying gently                                     | 0.30                           |
| **2** | **Sapling**      | 50% – 99%          | Young woody trunk, developing branches & crown silhouette                                   | 0.65                           |
| **3** | **Mature Tree**  | 100%               | Full lush canopy, species-distinct bark/flowers/fruit, casts soft shade, emits Habitat Tags | 1.00                           |

#### Growth Duration (10–30 Seconds Target)

- **Understory / Pioneer Species** (e.g., Serviceberry, Cecropia, Red Mangrove): **12–16 seconds** (unwatered) → ~8–10s if watered.
- **Mid-Story Species** (e.g., Paper Birch, Wild Cacao, Black/White Mangrove): **16–20 seconds** (unwatered) → ~11–13s if watered.
- **Canopy / Emergent Species** (e.g., White Oak, Eastern White Pine, Kapok, Brazil Nut): **22–28 seconds** (unwatered) → ~14–18s if watered.
- **Demo Mode (2x Multiplier)**: All durations halve cleanly to **6–14 seconds**, allowing judges to witness a full seed-to-mature transformation during a single verbal explanation!

### D.4 Environmental Requirements & Tree Health

- **Zone Matching (Positive Reinforcement, Non-Punitive)**:
  - Planting a species in its **Preferred Zone** (e.g., Serviceberry in Fertile Loam, Red Mangrove in Tidal Shoreline) grants a **+20% Growth Speed Bonus**, **+10% Habitat Bonus**, and a green `"Ideal Soil Match!"` badge.
  - Planting outside its preferred zone still allows the tree to grow (no frustrating tree death!), but at **0.8x speed** with a friendly educational tooltip: _"White Oaks prefer upland soil—they grow a little slower by the stream, though they'll still adapt!"_
- **Tree Vitality (0–100)**:
  - Starts at `85` on planting, rises to `100` when watered.
  - Only dips gently (to a floor of `50`, never dying) if an adjacent **Invasive Species** or **Water Contamination** threat remains uncleared. Visually displays drooping leaves and a water-drop icon; one click of watering or clearing the threat restores `100` vitality.
- **Replanting / Relocating**:
  - Players can gently uproot/replant a plot at any time (with confirmation) to redesign their forest or fix monoculture choices, refunding **50% of the seed's Treelings value** (rounded down) so players can never soft-lock their forest layout or economy.

### D.5 Ecosystem Health, Biodiversity & Restoration Scoring

#### Exact Ecosystem Health Formula (`0–100%`)

$$\text{EcosystemHealth} = \text{CanopyCover}_{0..40} + \text{Biodiversity}_{0..30} + \text{HabitatCleanliness}_{0..20} + \text{TreeVitality}_{0..10}$$

1. **Canopy & Plant Cover (`0–40 pts`)**:
   - $\min\left(40,\; 40 \times \frac{\sum \text{StageWeight}_i}{\text{TargetPlots}}\right)$, where `TargetPlots` = `10` (in MVP 12-plot slice) or `12` (in full 16–18 plot biome). Players do not need to fill every single plot to reach 100%, leaving room for decorations and open meadows!
2. **Biodiversity Index (`0–30 pts`)** — _Anti-Monoculture Engine_:
   - **Species Richness (`0–18 pts`)**: $18 \times \frac{\text{DistinctNativeSpeciesAtStage2Plus}}{\text{TotalBiomeNativeSpecies}}$ (`6 pts` per species in the 3-species MVP; `4.5 pts` per species in 4-species full biomes; max `18 pts`).
   - **Canopy Layer Balance (`0–9 pts`)**: `3 pts` each for having at least one Understory, Mid-Story, and Canopy/Emergent plant (3 × 3 = 9 pts).
   - **Evenness Bonus (`0–3 pts`)**: Awarded if no single species accounts for > 60% of planted trees (once ≥ 4 trees are planted).
   - _Educational Impact_: A player who plants 12 identical cheap trees earns at most `40 + 7.5 + 20 + 10 = 77.5%` in a 4-species biome (or `79%` in the 3-species MVP—below the 80% Restored Ecosystem tier!), naturally teaching why biodiversity is mandatory for a thriving forest!
3. **Habitat Cleanliness / Threat Clearance (`0–20 pts`)**:
   - $20 \times \frac{\text{ClearedThreats}}{\text{TotalBiomeThreats}}$.
4. **Tree Vitality (`0–10 pts`)**:
   - $10 \times \frac{\text{MeanVitalityOfPlantedTrees}}{100}$.

#### Restoration Milestones & Tiers

| Ecosystem Health | Restoration Tier       | Visual & Audio Evolution                                                                                                                  | Milestone Payout |
| :--------------- | :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- | :--------------- |
| **0% – 24%**     | **Damaged Ground**     | Desaturated ground, murky water, stumps/litter, quiet wind audio.                                                                         | —                |
| **25% – 49%**    | **Sprouting Hope**     | Warm sunlight breaks through, grass patches turn soft green, rustling leaves audio fades in.                                              | +50 Treelings    |
| **50% – 79%**    | **Growing Sanctuary**  | Wildflowers bloom automatically, stream turns clear blue, butterflies/pollinators appear, birdsong + gentle music fades in.               | +100 Treelings   |
| **80% – 94%**    | **Restored Ecosystem** | Rich emerald foliage, sunbeams through canopy, rescued wildlife actively roaming, full adaptive music & chorus. **(Unlocks Next Biome!)** | +200 Treelings   |
| **95% – 100%**   | **Thriving Canopy**    | Golden fireflies/pollen sparkles, maximum habitat harmony, Sanctuary Mastery badge unlocked.                                              | +250 Treelings   |

### D.6 Habitat Creation & Tree Interactions

- **Deterministic Habitat Tags**: Every mature tree and cleared environmental feature emits standardized ecological tags into the biome's derived state:
  - Example: Mature _Serviceberry_ emits `berry_food`, `understory_cover`, `pollinator_flowers`.
  - Example: Mature _White Oak_ emits `tall_canopy`, `acorn_food`, `nesting_cavity`.
  - Example: Cleared Stream emits `clean_freshwater`.
  - Example: Two adjacent mature trees across distinct zones emit `wildlife_corridor`.
- **Tree Interactions**: Clicking any mature tree displays a compact floating botanical card showing its species name, ecological services (tags emitted), vitality, and 1 real nature fact. Every mature tree also gently generates a **"Nature Drop"** (+5 Treelings shimmer orb) once per ecosystem milestone upgrade (capped so players aren't forced into clicker-game busywork).

### D.7 Timer Architecture & Tab Refresh / Close Behavior

**Recommended Timing Model**: **UTC Timestamp-Based Elapsed Simulation (`plantedAtMs`, `accumulatedGrowthMs`, `lastUpdatedAtMs`)** with an optional **Demo Multiplier (`1x` Normal / `2x` Judge Demo)**.

- **Why This Model Wins**:
  - Avoids fragile `setInterval` frame-counting drift when browser tabs throttle background timers.
  - Keeps growth snappy (10–30s) without punishing real-time multi-hour idle waits.
  - Fully deterministic and trivial to unit-test by injecting a mock clock.
- **Tab Refresh / Close Behavior**:
  1. Every player action (planting, watering, clearing, purchasing) synchronously commits to `localStorage` via Zustand persistence.
  2. When the Pause Menu is open, `pausedAtMs` is recorded and subtracted upon resume so trees do not jump unexpectedly while paused.
  3. If the player refreshes or closes and reopens the browser tab while trees are growing, the simulation calculates `deltaMs = Math.max(0, Date.now() - lastUpdatedAtMs)` on hydration, advances all active tree growth smoothly up to `100%` (Stage 3 Mature), triggers any newly earned maturity rewards cleanly in a single "Welcome Back! Your trees grew!" toast, and **never decays tree health** while the player was away.

---

## E. Wildlife Rescue

### E.1 Anti-Gambling & Educational Integrity Design

Wildlife in Canopy Keepers is **never** obtained through loot boxes, random eggs, gacha rolls, or direct Treelings purchases. Every animal is unlocked **deterministically** by restoring the exact habitat conditions that real-world species depend on.

**Important Conservation Rule on "Rarity"**:
We deliberately **do not** label real animals with video-game loot rarities (_Common, Rare, Epic, Legendary_). Calling a Critically Endangered species "Legendary" trivializes extinction risk and misleads students. Instead, every animal card displays two honest ecological classifications:

1. **Ecological Role Tier**: _Indicator Species_ → _Keystone Species_ → _Flagship Species_.
2. **Official IUCN Red List Status**: Accurate real-world category (_Least Concern [LC]_, _Near Threatened [NT]_, _Vulnerable [VU]_, _Endangered [EN]_, _Critically Endangered [CR]_) with an accessible color+code badge and legend.

### E.2 Discovery, Habitat Prerequisites & Rescue Flow

1. **Discovery (Tracks & Clues)**:
   - When a biome opens, its 4 native animals appear in the Wildlife Collection as atmospheric silhouettes with visible **Habitat Checklists**.
   - As soon as a player meets at least 50% of an animal's prerequisites, subtle footprints/tracks appear at the forest edge with a gentle tooltip: _"Box Turtle tracks spotted! Plant 1 Serviceberry shrub to welcome it home."_
2. **Habitat Prerequisites (Deterministic)**:
   - Each species requires a specific combination of Mature Trees/Habitat Tags, Threat Clearance, and Minimum Ecosystem Health (detailed per biome in Section H).
3. **Rescue Action & Notification**:
   - The moment all prerequisites are met, a non-intrusive golden notification banner glides into the top of the screen: **"Habitat Ready! Eastern Box Turtle spotted near the woods — [Meet & Rescue]"**.
   - Clicking opens the **Animal Information & Rescue Screen**, where the player completes a short, tactile **Rescue Step** (e.g., clicking to safely lift a tangled plastic ring or remove a snare, or confirming one simple habitat fact about the animal) to officially welcome it.
4. **Reward & Collection**:
   - Rescuing awards **Treelings (+75 to +200 depending on biome tier)**, unlocks the full Field Guide entry, increments the Wildlife Collection, and immediately spawns the animated animal in the live forest diorama!

### E.3 Wildlife Behavior, Animations & Habitat Suitability

- **Live Forest Presence**: Rescued animals roam or perch naturally in plots matching their habitat tags (e.g., _Eastern Box Turtle_ ambles near understory shrubs; _Barred Owl_ perches in tall White Oaks and occasionally glides between canopies; _Giant River Otter_ swims along the purified stream).
- **Interactive Delight**: Clicking a rescued animal triggers a charming micro-animation (happy hop, wing flutter, bubble splash), plays its gentle sound cue, and pops up a short rotating real-world fact.
- **Dynamic Habitat Suitability**:
  - `Thriving`: All prerequisites met + Ecosystem Health ≥ 80%.
  - `Stable`: All prerequisites met.
  - `Needs Care`: Shown only if the player uprooted a required tree; animal gently rests at the sanctuary edge (never permanently lost!) with a clear hint on what to replant.

---

## F. Treelings Economy

### F.1 Ethical & Pedagogical Guardrails

- **100% Free-to-Play, Zero Monetization**: No real-money transactions, no premium currencies, no loot boxes, no randomized seed packs, no pay-to-win mechanics, and no manipulative FOMO countdown timers.
- **Transparent Bundles**: Seed Packs always list their exact guaranteed contents upfront (e.g., MVP **Woodland Diversity Bundle**: _1 Serviceberry + 1 Paper Birch + 1 White Oak — 75 Treelings [Save 15 Treelings vs. 90T individual total]_).

### F.2 Economy Parameters & Sample Balance Table

- **Starting Balance**: `150 Treelings` (+ 2 free starter seeds in Inventory: 1 Serviceberry, 1 Paper Birch).

| Category         | Item / Action                                                                   | Direction | Cost / Payout (Treelings)               | Cap / Rule                                                                  | Ecological / Design Purpose                                           |
| :--------------- | :------------------------------------------------------------------------------ | :-------- | :-------------------------------------- | :-------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| **Restoration**  | Clear litter / invasive patch / snare                                           | Earn      | `+15` to `+25`                          | Per biome threat (finite)                                                   | Immediate early-game income & cleanup reward.                         |
| **Restoration**  | Water growing tree (first time)                                                 | Earn      | `+5`                                    | 1× per planted tree                                                         | Rewards active nurturing without click-spam exploit.                  |
| **Restoration**  | Tree reaches Stage 3 (Mature)                                                   | Earn      | `+20` to `+45`                          | +100% First-Time Species Bonus                                              | Pays back seed investment + modest surplus on diverse planting.       |
| **Restoration**  | Ecosystem Health Milestones (25/50/80/95%)                                      | Earn      | `+50 / +100 / +200 / +250`              | 1× per biome                                                                | Major progression spikes funding next biome & upgrades.               |
| **Wildlife**     | Rescue Wildlife (Biome 1 / 2 / 3)                                               | Earn      | `+75 / +125 / +200`                     | 1× per species                                                              | Celebrates habitat puzzle mastery.                                    |
| **Missions**     | Conservation Missions (Easy / Med / Hard)                                       | Earn      | `+40 / +80 / +150`                      | 1× per mission                                                              | Guides players organically through mechanics & ecology.               |
| **Achievements** | Milestone Achievements                                                          | Earn      | `+50` to `+200`                         | 1× per achievement                                                          | Long-term aspirational rewards.                                       |
| **Mini-Games**   | Trivia / Scramble / Matching / Canopy Climb                                     | Earn      | `+25` to `+80` per round                | Full payout first 3 rounds/session per game; 35% practice payout thereafter | Keeps mini-games fun and profitable without trivializing forest play. |
| **Daily Task**   | Daily Educational Challenge (Optional)                                          | Earn      | `+60`                                   | 1× per calendar day (local)                                                 | Gentle replay incentive without punitive streak loss.                 |
| **Seeds (B1)**   | Serviceberry / Birch / White Pine / White Oak                                   | Spend     | `20 / 25 / 30 / 45`                     | Stackable consumable                                                        | Low entry barrier; encourages mixing all 4 species.                   |
| **Seeds (B2)**   | Cecropia / Cacao / Brazil Nut / Kapok                                           | Spend     | `35 / 45 / 75 / 85`                     | Stackable consumable                                                        | Scales cleanly with Biome 2 payouts.                                  |
| **Seeds (B3)**   | Red / White / Black Mangrove / Buttonwood                                       | Spend     | `55 / 60 / 65 / 70`                     | Stackable consumable                                                        | Scales with Biome 3 coastal restoration.                              |
| **Seed Bundles** | Curated Biome Diversity Pack (MVP B1: 3 species × 1 = 75T; full B1/B2/B3 later) | Spend     | `75` (MVP B1) / `200` (B2) / `210` (B3) | Unlimited, guaranteed contents (15T MVP discount)                           | Encourages biodiversity over monoculture!                             |
| **Eco-Tools**    | Rain Barrel (+15% water boost), Compost Kit (+10% speed)                        | Spend     | `180` / `260`                           | 1× permanent upgrade                                                        | Meaningful functional progression sinks.                              |
| **Biomes**       | Unlock Emerald Canopy (B2) / Tidal Roots (B3)                                   | Spend     | `600` / `1,200`                         | Requires Health & Wildlife prereqs                                          | Major progression milestones.                                         |
| **Decorations**  | Birdhouse, Wildflower Path, Wooden Bench, Solar Lantern, Pond Stone             | Spend     | `40` to `150`                           | Unlimited / placeable                                                       | Optional creative currency sink.                                      |
| **Cosmetics**    | Keeper Avatars, Hats/Vests, Companion Pets (Sprout Sprite, Barn Dog)            | Spend     | `80` to `350`                           | 1× permanent unlock                                                         | Long-term vanity currency sink for surplus Treelings.                 |

### F.3 Progression Pacing, Inflation & Exploit Prevention

- **First 15-Minute Pacing Curve**:
  - _Minutes 0–2_: Start with 150T + 2 free seeds. Clear 2 litter piles (+30T), plant & water starter seeds (+50T maturity + first-time bonuses) → ~230T.
  - _Minutes 2–6_: Buy Diversity Bundle (100T) + 1 decoration (40T). Play 1 round of Nature Trivia (+50T). Reach 50% Health milestone (+100T) → ~240T.
  - _Minutes 6–12_: Rescue Eastern Box Turtle (+75T), complete 2 missions (+120T), plant remaining diverse species, reach 80% Restored Ecosystem (+200T) → ~635T (ready to unlock Biome 2!).
- **Inflation Prevention**: Cosmetic collections (~2,500T total across outfits, pets, and sanctuary decorations) plus Eco-Tools and Biome unlocks absorb surplus Treelings naturally without making core educational progression feel expensive.
- **Exploit Prevention**:
  1. **No Replant-Farming Loop**: Mature payout is awarded cleanly per growth cycle, while uprooting refunds only 50% of seed cost—planting and immediately uprooting is strictly net-negative (`-50%`), and spamming mature cheap trees yields lower net Treelings/minute than diverse planting or mini-games.
  2. **Mini-Game Soft Diminishing Returns**: Full reward for the first 3 completed rounds per mini-game per session/day; 35% reward thereafter so players can still practice freely without breaking economy pacing.
  3. **Atomic Transaction Validation**: All purchases validate `balance >= totalCost`, `quantity >= 1`, and non-duplicate ownership for unique items inside a single pure reducer function with an append-only `CurrencyLedger`.

---

## G. Four Mini-Games

All four mini-games run **100% client-side and offline** using vetted static JSON content packs, built in React for crisp typography, instant responsiveness, and full WCAG accessibility.

### G.1 Mini-Game 1: Nature Scramble

Players unscramble jumbled letters to form real ecology, wildlife, and forestry terms.

- **Difficulty Levels**:
  - **Easy (Seedling)**: 4–5 letter words (e.g., `PINE`, `FERN`, `ROOTS`, `BIOME`, `OTTER`) — 5 words/round.
  - **Medium (Sapling)**: 6–8 letter words (e.g., `CANOPY`, `HABITAT`, `MANGROVE`, `WETLAND`, `FORESTRY`) — 5 words/round.
  - **Hard (Canopy)**: 9–12 letter words (e.g., `POLLINATOR`, `BIODIVERSITY`, `ECOSYSTEM`, `REFORESTATION`, `CONSERVATION`) — 5 words/round.
- **Word Selection**: Weighted non-repeating random draw from curated JSON word bank (minimum 60 words across 3 tiers), prioritizing words related to the player's currently active biome.
- **Hints**:
  - **Hint 1 (Ecological Clue)**: Displays a kid-friendly definition clue (e.g., _"The leafy top layer of a forest"_) — costs `0` Treelings, reduces word bonus by `15%`.
  - **Hint 2 (Reveal Letter)**: Locks the next unplaced letter into its exact slot — reduces word score by `25%` per letter revealed (max 2 reveals on Easy, 3 on Medium/Hard).
- **Time Limits**: Standard mode allows `45s` (Easy), `55s` (Medium), `65s` (Hard) per word. **Relaxed/Untimed Accessibility Toggle** disables countdowns completely while keeping full learning rewards (omits only the small optional speed bonus).
- **Scoring & Streak Bonuses**:
  - Base Word Score: `100` (Easy) / `150` (Medium) / `200` (Hard).
  - Speed Bonus: `+1 pt` per remaining second (max +30).
  - Streak Multiplier: `1.0x` (1–2), `1.25x` (3), `1.5x` (4), `2.0x` (5 consecutive solved without skip).
- **Rewards**: Converts round score to `25–70 Treelings` (minimum `15 Treelings` participation floor if ≥ 2 words solved so younger players feel encouraged).
- **Accessibility**: Dual input (click/tap tiles OR type directly on keyboard + Backspace/Enter), ARIA live region announcements for placed letters, high-contrast outlines, colorblind-safe icons (checkmark/cross, never red/green alone), Relaxed untimed mode.
- **Educational Explanations**: Solving (or skipping) every word displays a 1–2 sentence verified ecological explanation before advancing.
- **Content Validation**: Static JSON entries validated by build-time schema check (only alphabetic characters A–Z, non-empty clue and explanation, shuffled arrangement guaranteed ≠ original word).

### G.2 Mini-Game 2: Nature Trivia _(MVP Mini-Game)_

Fast, engaging 5-question multiple-choice quiz teaching real-world environmental science.

- **Question Categories (6)**:
  1. Wildlife & Adaptations
  2. Forests & Trees
  3. Biodiversity & Food Webs
  4. Climate & Carbon Cycle
  5. Conservation & Threats
  6. Ecosystems & Biomes
- **Difficulty Tiers**: Easy (Ages 8–10 foundational concepts), Medium (Ages 10–12 applied ecology), Hard (Ages 12–14 deeper conservation science), plus **Mixed Mode** (default for Demo).
- **Format**: 4 multiple-choice options (A, B, C, D) shuffled deterministically per session; keyboard hotkeys `1–4` or arrow+Enter supported.
- **Feedback & Explanation**:
  - **Correct**: Warm chime, green highlight + checkmark icon, immediate `"Why it matters:"` 1–2 sentence educational card.
  - **Incorrect**: Gentle soft wood-tap (never harsh buzzer), encouraging copy (_"Close! Here's what happens in nature..."_), highlights the correct option clearly, and displays the same educational explanation so every mistake teaches something.
- **Score Calculation**:
  - Base Correct: `100` (Easy) / `140` (Medium) / `180` (Hard).
  - Streak Bonus: `+25 pts` per consecutive correct answer.
  - Perfect Round Bonus (5/5): `+100 pts`.
- **Reward Limits**: `30–75 Treelings` based on accuracy and difficulty (`10 Treelings` floor for completing all 5 questions). Full rewards for first 3 rounds/session; 35% practice rewards thereafter.
- **Content Validation & Educational Accuracy**: Minimum **30 curated questions for MVP** (expanding to **90+ for v1**). Every JSON item includes `id`, `category`, `difficulty`, `prompt`, `choices[4]`, `correctIndex`, `explanation`, `sourceRef` (e.g., IUCN / USFS / NASA Climate Kids), and `reviewedDate`. Build-time validator checks unique IDs, valid index `0–3`, and non-empty citations.

### G.3 Mini-Game 3: Wildlife Matching

Tactile ecological pairing game reinforcing relationships between animals and their ecosystems.

- **Match Modes (4)**:
  1. **Animal ↔ Habitat** (e.g., _Hawksbill Sea Turtle_ ↔ _Coastal Mangroves & Reefs_)
  2. **Animal ↔ Footprint / Track** (e.g., _Red Wolf_ ↔ _4-toed canine paw print_)
  3. **Animal ↔ Food Source** (e.g., _Monarch Caterpillar_ ↔ _Milkweed_)
  4. **Animal ↔ Ecological Role** (e.g., _Fiddler Crab_ ↔ _Aerates Mangrove Mud_)
- **Card Mechanics & Difficulty Progression**:
  - **Easy**: 4 pairs (8 cards, 4×2 grid).
  - **Medium**: 6 pairs (12 cards, 4×3 grid).
  - **Hard**: 8 pairs (16 cards, 4×4 grid).
  - Every card features both a **distinct custom icon/illustration** AND a **clear text label** + subtle pair-type badge (e.g., paw icon for Animal, leaf icon for Habitat) so players never rely purely on guesswork.
- **Matching Rules**: Flip 2 cards; matching `pairId` locks them face-up with a golden border and pops a 2-second ecological connection toast (e.g., _"Monarch caterpillars depend exclusively on milkweed!"_). Non-matching cards remain visible for `950ms` (configurable in settings) before flipping smoothly back.
- **Scoring & Time Bonuses**:
  - `+100 pts` per match.
  - **Accuracy Bonus**: Up to `+200 pts` scaled by `OptimalMoves / ActualMoves`.
  - **Optional Time Bonus**: Up to `+100 pts` for finishing under par (`45s / 75s / 110s`); running over par never fails the player.
  - **Rewards**: `30–75 Treelings` scaled by difficulty and accuracy.
- **Educational Explanations**: End-of-round summary screen lists all matched ecological relationships as clickable mini-cards to reinforce memory.
- **Accessibility Options**:
  - **Face-Up "Connect Mode" Toggle**: Shows all cards face-up in two columns (Left: Animals, Right: Matches) for players with visual-memory challenges or younger children.
  - Full arrow-key grid navigation + Enter/Space flip, Reduced-Motion instant card reveal (no 3D spin), screen-reader card state announcements.

### G.4 Mini-Game 4: Canopy Climb

An original, crowd-pleasing word-knowledge climbing game where players climb a giant tree from the Forest Floor (`0m`) to the Canopy Crown (`100m`) by typing valid nature answers to ecological prompts—with deeper, more specific ecological vocabulary climbing higher!

#### Core Gameplay & Prompt Categories

Each run lasts **5 prompts** (or until reaching `100m` Canopy Crown). Sample prompt categories (12 curated prompts at v1):

1. _Name a Tree Species_ (e.g., Oak, Hemlock, Bristlecone Pine)
2. _Name a Woodland Mammal_ (e.g., Deer, Pine Marten, Fisher)
3. _Name a Pollinator_ (e.g., Bee, Hoverfly, Long-Nosed Bat)
4. _Name a Rainforest Animal_ (e.g., Monkey, Harpy Eagle, Glass Frog)
5. _Name a Coastal or Wetland Creature_ (e.g., Crab, Roseate Spoonbill, Mudskipper)
6. _Name a Bird of Prey_ (e.g., Hawk, Osprey, Peregrine Falcon)
7. _Name a Way to Protect Forests_ (e.g., Recycling, Rewilding, Wildlife Corridors)
8. _Name a Renewable Resource or Energy Source_ (e.g., Solar, Geothermal, Tidal)
9. _Name a Part of a Tree or Plant_ (e.g., Leaf, Xylem, Mycorrhiza)
10. _Name a Threatened or Endangered Species_ (e.g., Panda, Vaquita, Eastern Box Turtle)

#### Curated Dataset & Deterministic Validation (No Unrestricted AI Dependency)

- **Why No Unrestricted AI Validation**: Relying on a live LLM API to judge answers would fail offline during FLL demonstrations, add unpredictable latency and API costs, risk hallucinating false ecological facts, and produce inconsistent/unfair scores between players.
- **Deterministic Local Taxonomy Engine**:
  - Each prompt maps to a static, vetted JSON dictionary of **40–80 canonical ecological concepts** (500–800 total verified entries across prompts).
  - Each entry contains: `canonicalId`, `displayName`, `aliases[]` (synonyms & common names, e.g., `["oak", "oak tree", "white oak"]`), `tier` (`1 | 2 | 3`), and `fact` (1-sentence verified note).
  - **Normalization Pipeline**:
    1. Trim whitespace, lowercase, strip punctuation/hyphens, remove trivial filler articles (`"a "`, `"the "`).
    2. Check exact match against `aliases` and simple singular/plural normalization (`-s`, `-es`, `-ies`).
    3. If no exact match and input length ≥ 5 characters, run bounded **Levenshtein fuzzy match (edit distance ≤ 1)** against aliases to forgive honest kid spelling typos (e.g., `"salamnder"` → `"Salamander"`), displaying `"Matched: Salamander!"`.
    4. Block inputs shorter than 3 characters or containing invalid non-alphabetic spam.

#### Knowledge Depth Tiers (Transparent "Rarity")

Rather than opaque algorithms, rarity is a pre-curated, openly documented **Knowledge Depth Tier** assigned during content review based on how commonly a term appears in elementary vs. advanced natural science:

| Tier       | Label                       | Criteria                                                            | Altitude Gain (Base) | Example (_"Name a Tree"_)                     |
| :--------- | :-------------------------- | :------------------------------------------------------------------ | :------------------- | :-------------------------------------------- |
| **Tier 1** | **Forest Floor (Common)**   | Everyday household nature vocabulary                                | `+12m` (`100 pts`)   | Oak, Pine, Maple, Palm                        |
| **Tier 2** | **Mid-Canopy (Uncommon)**   | Specific native species or intermediate ecology terms               | `+22m` (`175 pts`)   | Birch, Cedar, Banyan, Mangrove                |
| **Tier 3** | **Crown Specialist (Rare)** | Specific scientific/regional species or advanced conservation terms | `+34m` (`260 pts`)   | Bristlecone Pine, Kapok, Baobab, Dawn Redwood |

#### Scoring Formula, Fairness & Anti-Exploit Rules

- **Climb Formula**:
  $$\text{AltitudeGain} = \text{BaseTierMeters} \times \text{StreakMultiplier}$$
  where `StreakMultiplier` = `1.0x` (turns 1–2), `1.15x` (turn 3), `1.25x` (turn 4+). Reaching `100m` crowns the climb with a **Canopy Crown Bonus (+15 Treelings)**; total payout ranges from `30–80 Treelings`.
- **Duplicate-Answer Prevention**:
  - The game tracks `usedCanonicalIds` for the entire climb run (and optionally across consecutive same-prompt sessions). Submitting `"oak"` and then `"oak tree"` maps to the same `canonicalId` (`tree_oak`) and politely prompts: _"You already climbed with Oak! Try a different tree."_ (No turn lost on duplicate warning.)
- **Anti-Exploit Rules**:
  - Maximum 2 invalid attempts per prompt before offering a helpful 3-choice **"Field Guide Rescue Hint"** (awards Tier 1 altitude if answered correctly so younger players never get stuck!).
  - Strict alias curation prevents generic umbrella words (e.g., `"animal"`, `"bug"`, `"plant"`, `"green"`) from qualifying.
- **Fallback Behavior for Unlisted Answers**:
  - If a player enters a legitimate but unlisted species (e.g., `"quaking aspen"` if not yet in the JSON), the game never harshly says _"Wrong!"_. Instead it replies transparently:
    > _"Hmm, 'quaking aspen' isn't in our Field Guide list for this prompt yet! Try another answer—no turn lost."_
  - Includes a discreet **"Log Suggestion for Team"** button that appends the prompt+word locally to `localStorage` (`suggestedCanopyEntries`) so our FLL team can review playtester suggestions and expand the vetted dataset in updates—an awesome, transparent engineering feedback loop to highlight to judges!
- **Educational Learning Loop**: After each turn, the player sees a crisp 1-sentence fact about their answer. At the end of the climb, the Results screen showcases **"3 Crown Specialist Answers You Could Try Next Time"** so players actively expand their ecological vocabulary.

---

## H. Biome Progression

### H.1 Scope Strategy: 1 MVP Biome → 3 Core v1 Biomes → 2 Future Expansions

To balance rich variety with realistic student-team scope:

- **MVP (Phase 3)**: **1 Biome** (_Whispering Woods_ — Temperate Woodland).
- **Core v1 Release (Phase 5–8)**: **3 Distinct Biomes** showcasing diverse global forest ecosystems (Temperate, Tropical, Coastal Mangrove).
- **Future Expansions (Post-v1 Backlog)**: 2 additional biomes documented for future growth (_Northern Taiga_ Boreal Forest and _Green City Corridor_ Urban Woodland).

### H.2 Core Biome Specifications

#### Biome 1 (MVP): Whispering Woods — _Temperate Woodland_

- **Unlock Requirements**: Unlocked from start (`0 Treelings`).
- **Visual Theme**: Golden-hour rolling woodland hills, mossy boulders, a winding freshwater creek, dappled deciduous-conifer canopy.
- **Unique Tree Species (3 in MVP; 4 in Full Whispering Woods Expansion)**:
  1. _Serviceberry_ (_Amelanchier arborea_) — Understory, 12s, `20T`, Fertile Loam _(MVP)_. Tags: `berry_food`, `pollinator_flowers`, `understory_cover`.
  2. _Paper Birch_ (_Betula papyrifera_) — Mid-story, 16s, `25T`, Fertile/Riparian _(MVP)_. Tags: `mid_canopy`, `stream_shade`.
  3. _White Oak_ (_Quercus alba_) — Canopy, 24s, `45T`, Upland/Loam _(MVP)_. Tags: `tall_canopy`, `acorn_food`, `nesting_cavity`.
  4. _Eastern White Pine_ (_Pinus strobus_) — Canopy, 22s, `30T`, Upland _(Post-MVP Whispering Woods Expansion)_. Tags: `tall_canopy`, `evergreen_shelter`.
- **Wildlife (1 in MVP; 4 in Full Whispering Woods — Strictly Eastern Temperate Biogeography)**:
  1. **Eastern Box Turtle** (_Terrapene carolina_) — **IUCN: Vulnerable (VU)** _(MVP Wildlife; IUCN Red List assessment)_ — Prereqs: ≥1 Mature Serviceberry, ≥2 Mature Mid/Canopy trees, Both Litter Piles Cleared, Health ≥ 45%.
  2. **Migratory Monarch Butterfly** (_Danaus plexippus plexippus_) — **IUCN: Vulnerable (VU)** _(Phase 4 Expansion; December 2023 IUCN Red List subspecies reassessment for the migratory North American population—distinct from the global species-level assessment)_ — Prereqs: ≥2 Serviceberry/pollinator understory, ≥3 distinct tree species, Invasive Vines cleared, Health ≥ 55%.
  3. **Barred Owl** (_Strix varia_) — **IUCN: Least Concern (LC)** _(Indicator)_ — Prereqs: ≥3 Mature Canopy trees (Oak/Pine), Wildlife Corridor connected, Health ≥ 65%.
  4. **Red Wolf** (_Canis rufus_) — **IUCN: Critically Endangered (CR)** _(Flagship)_ — Prereqs: ≥4 distinct species, All Temperate threats cleared (incl. Poaching Snare), Health ≥ 75%.
- **Environmental Challenges**: Plastic litter piles, invasive kudzu/english ivy patches, dry deadwood wildfire risk, poaching snare.
- **Conservation Lesson**: Biodiversity across canopy layers + why native understory shrubs matter just as much as tall trees.
- **Restoration Objective**: Reach `80%` Ecosystem Health + Rescue ≥ 2 native species (MVP goal: `80%` + Eastern Box Turtle).
- **Gameplay Variation**: Foundational restoration loop with clear visual soil zones and forgiving introduction to threats.

#### Biome 2 (Core v1): Emerald Canopy — _Tropical Rainforest (Neotropical / Amazonian)_

- **Unlock Requirements**: `600 Treelings` + Whispering Woods ≥ `80%` Health + ≥ `2` Wildlife Rescued.
- **Visual Theme**: Misty multi-tiered emerald jungle, rich terracotta riverbanks, dramatic towering emergent trees, rainfall shimmer effects.
- **Unique Tree Species (4)**:
  1. _Cecropia_ (_Cecropia peltata_) — Pioneer Mid-story, 14s, `35T`, Disturbed/Loam. Tags: `pioneer_shade`, `fruit_food`.
  2. _Wild Cacao_ (_Theobroma cacao_) — Shade-loving Understory, 16s, `45T`, Loam (bonus when next to a mature mid/canopy tree!). Tags: `understory_cover`, `pollinator_flowers`.
  3. _Brazil Nut Tree_ (_Bertholletia excelsa_) — Canopy, 28s, `75T`, Upland Loam. Tags: `tall_canopy`, `nut_food`, `deep_roots`.
  4. _Kapok / Ceiba_ (_Ceiba pentandra_) — Emergent Giant, 28s, `85T`, Loam. Tags: `emergent_canopy`, `nesting_platform`.
- **Wildlife (4 — Strictly Neotropical Rainforest Biogeography)**:
  1. **Scarlet Macaw** (_Ara macao_) — **IUCN: Least Concern (LC)** _(Indicator)_ — Prereqs: ≥2 Mature Canopy/Emergent trees, Illegal Logging halted, Health ≥ 45%.
  2. **Jaguar** (_Panthera onca_) — **IUCN: Near Threatened (NT)** _(Keystone Umbrella)_ — Prereqs: Connected Wildlife Corridor spanning 3 zones, Poaching Snares cleared, Health ≥ 60%.
  3. **Harpy Eagle** (_Harpia harpyja_) — **IUCN: Vulnerable (VU)** _(Apex Predator)_ — Prereqs: ≥2 Mature Kapok/Brazil Nut emergent trees, ≥3 distinct species, Health ≥ 70%.
  4. **Giant River Otter** (_Pteronura brasiliensis_) — **IUCN: Endangered (EN)** _(Flagship)_ — Prereqs: River Water Contamination purified, All Rainforest threats cleared, Health ≥ 80%.
- **Environmental Challenges**: Illegal logging stumps & access tracks, habitat fragmentation gap, poaching snares, polluted runoff stream.
- **Conservation Lesson**: Forest succession (pioneer trees shelter shade-loving understory like cacao) & why wildlife corridors prevent habitat fragmentation.
- **Gameplay Variation**: **Shade Synergy Mechanic** — planting _Wild Cacao_ next to a mature pioneer/canopy tree triggers a `"Canopy Shade Bonus"` (+25% growth & vitality).

#### Biome 3 (Core v1): Tidal Roots — _Coastal Mangrove Ecosystem_

- **Unlock Requirements**: `1,200 Treelings` + Emerald Canopy ≥ `80%` Health + ≥ `5` Total Wildlife Rescued.
- **Visual Theme**: Sunlit turquoise-to-emerald coastal estuary, tangled arching prop roots over shimmering tidal flats, gentle coastal waves and pelicans in the distance.
- **Unique Tree Species (4)**:
  1. _Red Mangrove_ (_Rhizophora mangle_) — Shoreline Prop-Root, 16s, `55T`, Intertidal Water. Tags: `underwater_nursery`, `wave_buffer`, `water_filter`.
  2. _Black Mangrove_ (_Avicennia germinans_) — Mid-Tidal, 20s, `65T`, Tidal Mudflat. Tags: `mud_stabilizer`, `salt_tolerant`, `mid_canopy`.
  3. _White Mangrove_ (_Laguncularia racemosa_) — Upper-Tidal, 18s, `60T`, Upper Shore. Tags: `nectar_food`, `water_filter`.
  4. _Buttonwood_ (_Conocarpus erectus_) — Coastal Upland, 22s, `70T`, Dry Coastal Ridge. Tags: `coastal_canopy`, `nesting_branch`.
- **Wildlife (4 — Strictly Atlantic/Caribbean Mangrove Biogeography)**:
  1. **Mangrove Fiddler Crab** (_Minuca pugnax_ / _Uca_ spp.) — **IUCN: Least Concern (LC)** _(Ecosystem Engineer)_ — Prereqs: ≥2 Mature Black/Red Mangroves, Shoreline Plastic cleared, Health ≥ 40%.
  2. **Roseate Spoonbill** (_Platalea ajaja_) — **IUCN: Least Concern (LC)** _(Water Indicator)_ — Prereqs: Water Quality purified (≥2 water-filtering mangroves), ≥3 distinct species, Health ≥ 55%.
  3. **West Indian Manatee** (_Trichechus manatus_) — **IUCN: Vulnerable (VU)** — Prereqs: Clean Estuary + Protected Seagrass/Shoreline buffer, Health ≥ 70%.
  4. **Hawksbill Sea Turtle** (_Eretmochelys imbricata_) — **IUCN: Critically Endangered (CR)** _(Flagship)_ — Prereqs: Full Coastal Buffer (≥3 Red Mangroves), All Pollution & Coastal threats cleared, Health ≥ 80%.
- **Environmental Challenges**: Coastal plastic debris, agricultural water contamination runoff, shoreline erosion / storm surge exposure.
- **Conservation Lesson**: Blue carbon, natural water filtration, and how mangrove roots act as marine nurseries and living storm walls.
- **Gameplay Variation**: **Living Water Filtration Meter** — planting Red & White Mangroves in tidal plots visibly clears murky brown runoff into crystal-clear turquoise water, unlocking marine wildlife.

### H.3 Deferred Expansion Biomes (Post-v1)

- **Biome 4 (Future)**: _Northern Pines (Boreal Taiga)_ — Fire-adapted cones (Jack Pine), peatland carbon storage, Woodland Caribou (VU), Great Gray Owl (LC).
- **Biome 5 (Future)**: _Green City Corridor (Urban Woodland)_ — Cooling urban heat islands, native pocket parks, pollinator roofs.

---

## I. Environmental Threats and Missions

### I.1 Non-Punitive Environmental Challenge Philosophy

Threats create meaningful conservation puzzles rather than punishing setbacks:

- Threats **never** burn down player-planted forests, delete purchased items, or deduct Treelings.
- Instead, unresolved threats occupy plots, slow nearby tree growth (`-20%`), keep water murky, or block sensitive wildlife from arriving until the player resolves them through active ecological solutions.

### I.2 Seven Threat Types & Restoration Mechanics

| Threat                       | Visual Cue                                   | Ecological Impact in Game                                         | Player Solution                                                              | Educational Takeaway                                                                     |
| :--------------------------- | :------------------------------------------- | :---------------------------------------------------------------- | :--------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| **1. Pollution (Litter)**    | Plastic bottles/bags on plot                 | Blocks planting on that plot; lowers Habitat Health               | Click to clean & recycle (2s animation) → opens plot + `+15T`                | Removing plastic debris prevents wildlife entanglement and soil contamination.           |
| **2. Illegal Logging**       | Freshly cut stumps & warning cones           | Fragments canopy; blocks nesting birds                            | Click to install a **Community Ranger Post** + replant 2 native canopy trees | Sustainable forestry and community protection stop deforestation and allow regeneration. |
| **3. Poaching**              | Subtle wire snare icon near habitat edge     | Blocks flagship/predator wildlife from arriving                   | Detect & safely dismantle snare during Rescue/Threat Mission (`+25T`)        | Habitat restoration must be paired with wildlife protection laws and snare removal.      |
| **4. Habitat Fragmentation** | Broken dotted wildlife path between 2 groves | Blocks corridor-dependent wildlife (Owl, Jaguar)                  | Plant native trees in the connecting corridor plots to link zones            | Wildlife corridors allow animals to travel safely for food and mates.                    |
| **5. Invasive Species**      | Tangled purple/reddish invasive vine patch   | Slows adjacent tree growth by 20% & lowers Biodiversity           | Click to clear invasive vines (`+20T`) and replace with native understory    | Native plants support local pollinators; invasive species crowd them out.                |
| **6. Wildfire Risk**         | Dry deadwood brush piles + amber Risk Meter  | Raises biome fire-risk warning (caps Health at 75% until cleared) | Clear dry fuel brush + hydrate surrounding soil with Watering Can            | Healthy hydrated forests and managed brush reduce catastrophic wildfire risk.            |
| **7. Water Contamination**   | Murky brown stream/estuary with runoff pipe  | Blocks aquatic/riparian wildlife (Otter, Manatee, Spoonbill)      | Plant 2 riparian/mangrove filter trees along water-edge plots                | Tree roots naturally filter pollutants and stabilize stream banks.                       |

### I.3 Conservation Mission Catalog (Representative Sample)

| Mission ID | Title                     | Biome    | Objective                                                             | Difficulty | Reward  | Educational Takeaway                                                            |
| :--------- | :------------------------ | :------- | :-------------------------------------------------------------------- | :--------- | :------ | :------------------------------------------------------------------------------ |
| `M-01`     | _First Roots_             | B1 (MVP) | Clear 1 litter pile, plant 1 native seed, and water it to maturity    | Tutorial   | `+40T`  | Every restored forest starts with clean soil and native roots.                  |
| `M-02`     | _Power of Diversity_      | B1 (MVP) | Grow at least 3 distinct native tree species to maturity              | Easy       | `+60T`  | Diverse forests resist pests and support far more wildlife than monocultures.   |
| `M-03`     | _Home for the Box Turtle_ | B1 (MVP) | Meet all habitat needs and rescue the Eastern Box Turtle              | Easy       | `+75T`  | Understory berry shrubs provide vital food and shade for forest-floor wildlife. |
| `M-04`     | _Clear the Vines_         | B1       | Remove 2 invasive vine patches and plant native Serviceberry          | Medium     | `+80T`  | Replacing invasive plants with natives restores pollinator food webs.           |
| `M-05`     | _Safe Passage_            | B1 / B2  | Connect two forest patches with a continuous wildlife corridor        | Medium     | `+100T` | Connected habitats let wide-ranging animals thrive safely.                      |
| `M-06`     | _Fire-Smart Forest_       | B1       | Clear dry brush piles and hydrate 3 trees to lower Wildfire Risk      | Medium     | `+90T`  | Managing dry fuel and keeping soils hydrated protects woodland habitats.        |
| `M-07`     | _Shade & Canopy_          | B2       | Plant Wild Cacao adjacent to a mature Cecropia or Kapok tree          | Medium     | `+110T` | Pioneer trees create shade microclimates that help rainforest plants flourish.  |
| `M-08`     | _Living Water Filter_     | B2 / B3  | Purify contaminated water by maturing 2 riparian/mangrove trees       | Hard       | `+140T` | Roots trap sediment and filter runoff before it harms aquatic wildlife.         |
| `M-09`     | _Coastal Shield_          | B3       | Establish 3 mature Red Mangroves along the intertidal shoreline       | Hard       | `+150T` | Mangrove prop roots buffer coastlines against storms and shelter baby fish.     |
| `M-10`     | _Eco-Scholar_             | Global   | Complete 1 round each of Trivia, Scramble, Matching, and Canopy Climb | Medium     | `+120T` | Environmental stewardship combines hands-on action with scientific knowledge.   |

---

## J. Marketplace and Inventory

### J.1 Functional vs. Cosmetic Distinction

Clearly separating functional gameplay tools from cosmetic expression keeps progression fair, intuitive, and transparent:

| Category               | Classification | Item Types                                                                | Ownership Type       | Examples                                                                            |
| :--------------------- | :------------- | :------------------------------------------------------------------------ | :------------------- | :---------------------------------------------------------------------------------- |
| **Tree Seeds**         | **Functional** | Individual native species seeds (grouped by biome)                        | Stackable Consumable | White Oak Seed (`45T`), Red Mangrove Seed (`55T`)                                   |
| **Seed Bundles**       | **Functional** | Guaranteed multi-species diversity packs (contents listed)                | Stackable Consumable | Whispering Woods Diversity Pack (`100T`)                                            |
| **Eco-Tools & Biomes** | **Functional** | Permanent restoration upgrades & new biome unlocks                        | Unique Permanent     | Rain Barrel (`180T`), Compost Kit (`260T`), Emerald Canopy (`600T`)                 |
| **Forest Decorations** | **Cosmetic**   | Placeable sanctuary items on open plots/meadows                           | Stackable Placeable  | Cedar Birdhouse (`45T`), Stepping-Stone Path (`40T`), Solar Firefly Lantern (`90T`) |
| **Keeper Cosmetics**   | **Cosmetic**   | Avatars, Hats/Vests, Companion Pets (distinct from wild rescued animals!) | Unique Permanent     | Ranger Sunhat (`80T`), Field Binoculars (`110T`), Sprout Sprite Companion (`250T`)  |

### J.2 Purchasing, Placement & Transaction Flows

1. **Purchasing Flow**:
   - Browse tab → inspect item card (displays cost, ecological zone/tags for seeds, and owned count) → click **Buy** (for items ≥ `200T`, a crisp 1-click confirmation modal prevents accidental taps).
   - **Transaction Validation**: Pure atomic check verifies `player.treelings >= item.cost * qty`, `biomeUnlocked` (if biome-locked), and `!alreadyOwned` (for unique unlocks). Debits Treelings, records an entry in `CurrencyLedger`, updates `Inventory`, and triggers a warm chime + floating `"+1 Added"` badge.
2. **Inventory Organization**:
   - Four clean tabs (`Seeds`, `Decorations`, `Wardrobe`, `Tools & Badges`).
   - Seeds belonging to the _currently active biome_ appear at the top with a subtle green leaf tag; seeds for other biomes are grouped cleanly beneath so players never accidentally plant a mangrove in a temperate forest.
3. **Decoration Placement & Relocation**:
   - Selecting a decoration in Inventory enters **Placement Mode** on the forest canvas, highlighting open decorative/meadow nodes.
   - Placed decorations can be moved or returned to Inventory at any time with zero loss.

---

## K. User Experience and Visual Design

### K.1 Art Direction: "Sunlit Field Journal"

Canopy Keepers should look and feel like a beloved modern cozy indie game—**never** a sterile admin dashboard or textbook slide deck.

- **Forest as Centerpiece**: At least **80% of the viewport** during gameplay is unobstructed living forest art. HUD elements float lightly at screen corners as translucent warm-parchment pills with soft drop shadows. No heavy sidebars, no data tables on the main canvas.
- **Environmental Storytelling**: Instead of relying on text alerts to say "Your forest is healthier," the world transforms smoothly—soil darkens with richness, grass waves, stream shaders shift from brown-grey to sparkling turquoise, wildflowers pop up along paths, sunbeams slant across the canopy, and rescued animals animate naturally.

### K.2 Color Palette & Contrast

| Role                     | Token Name      | Hex Code  | Usage & Accessibility Notes                                                 |
| :----------------------- | :-------------- | :-------- | :-------------------------------------------------------------------------- |
| **Primary Forest Green** | `canopy-600`    | `#2D6A4F` | Primary CTA buttons, healthy HUD accents (WCAG AA on white/cream).          |
| **Vibrant Sprout Green** | `sprout-400`    | `#52B788` | Growth progress bars, active sprouts, positive badges.                      |
| **Warm Sunlit Gold**     | `treeling-500`  | `#E9A825` | Treelings currency, Wildlife Rescue alerts, milestone celebrations.         |
| **Parchment Surface**    | `journal-50`    | `#FAF6EE` | Botanical cards, Field Guide pages, modals (warmer than sterile `#FFFFFF`). |
| **Deep Bark Text**       | `bark-900`      | `#1F2D24` | Primary body & heading text (Contrast ratio > 11:1 against Parchment).      |
| **Muted Moss Text**      | `moss-700`      | `#4A5D50` | Secondary labels and captions (Contrast ratio > 6:1 against Parchment).     |
| **Damaged Earth Tone**   | `soil-degraded` | `#9E8C7A` | Early degraded forest ground before restoration.                            |
| **Alert Coral (Soft)**   | `threat-500`    | `#D95D39` | Environmental threats & IUCN Endangered/CR badges (warm, never harsh neon). |
| **Clear Stream Blue**    | `river-400`     | `#3FA7D6` | Watering Can actions, purified streams, Mangrove highlights.                |

### K.3 Typography, Iconography & Motion Language

- **Typography**:
  - **Display / Headings**: `Fredoka` or `Nunito` (rounded, friendly, warm storybook personality).
  - **Body / Educational Copy**: `Lexend` or `Inter` (engineered for high legibility and reading fluency among ages 8–14), using `font-variant-numeric: tabular-nums` for Treelings, timers, and percentages so counters never jitter.
- **Iconography**: Clean rounded 2px-stroke botanical icons paired with text labels for primary navigation (never mystery icons without labels/tooltips).
- **Animation Language**:
  - Organic spring easing (`cubic-bezier(0.34, 1.56, 0.64, 1)`) for sprouts popping up and badges unlocking.
  - Gentle continuous sinusoidal sway on mature tree canopies and floating ambient pollen/leaves.
  - Subtle tactile press compression (`scale(0.96)`) on buttons and plot interactions.

### K.4 Responsive Design & Accessibility Standards

- **Target Viewports**:
  - **Primary Demo Display**: `1280×720` to `1920×1080` laptops/monitors (standard FLL judging table setups).
  - **Secondary Devices**: iPad/Tablets (`1024×768` landscape & portrait) and smartphones (`390×844` responsive drawer collapse).
- **Accessibility Commitments (WCAG 2.1 AA)**:
  1. **Keyboard Navigation**: Every forest plot, HUD button, Marketplace card, and Mini-Game control is fully reachable via `Tab`, `Arrow Keys`, `Enter/Space`, and `Esc`. Quick hotkeys: `1–4` for Seed Hotbar / Trivia answers, `W` for Watering Can, `M` for Map, `P`/`Esc` for Pause.
  2. **Touch Controls**: Minimum `44×44px` hit targets on all buttons and plots; no hover-only critical information.
  3. **Reduced Motion**: Automatically honors OS `prefers-reduced-motion` plus an in-game Settings toggle (disables camera shake, card 3D flips, confetti particles, and continuous leaf sway, replacing with crisp fades).
  4. **Colorblind Safety**: Every status (IUCN badge, soil match, correct/wrong trivia, threats) uses distinct **icons + text labels + patterns** alongside color.
  5. **Reading Comfort**: Optional **Dyslexia-Friendly Spacing** toggle (wider letter/line spacing) and **Relaxed Untimed Mini-Game Mode**.
  6. **Audio Accessibility**: Visual captions/toasts for important audio events (wildlife calls, achievement unlocks) and 1-click Mute.

---

## L. Technology Evaluation & Architecture

### L.1 Stack Evaluation: Proposed Web Stack vs. Alternatives

| Criterion                       | **Proposed: React + TS + Phaser 3 + Zustand + Vercel (+ Optional Supabase)**                                                                                      | **Alternative A: Godot 4 (HTML5 / Web Export)**                                                                                                                      | **Alternative B: Pure React + SVG / HTML5 Canvas (No Phaser)**                                                                                 |
| :------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| **UI & Educational Mini-Games** | **Excellent.** React excels at crisp text, accessible forms, Field Guides, Marketplace, and 4 text/card mini-games with WCAG support.                             | **Weak.** Godot web UI accessibility (screen readers, keyboard focus, crisp responsive text) is significantly harder.                                                | **Excellent** for UI/mini-games.                                                                                                               |
| **2D Living Forest Canvas**     | **Excellent.** Phaser 3 provides smooth 60 FPS WebGL/Canvas sprites, particle emitters (water, leaves, fireflies), camera pan/zoom, and tweens out of the box.    | **Excellent** for 2D game rendering & animations.                                                                                                                    | **Fair.** Complex layered particles, animated wildlife paths, and smooth terrain cross-fades require building custom animation loops manually. |
| **Web / FLL Demo Reliability**  | **Excellent.** Loads in < 2s in any browser; works 100% offline; tiny bundle size compared to WASM engines; zero COOP/COEP SharedArrayBuffer header headaches.    | **Risky on Web.** Godot 4 HTML5 exports have large downloads (20–40MB+), audio autoplay quirks, and `SharedArrayBuffer` header constraints on some browsers/devices. | **Excellent.** Very fast load times.                                                                                                           |
| **Student Team Learning Curve** | **Moderate-Low.** TypeScript + React is widely documented, transferable, and allows splitting work cleanly (UI devs + Forest Canvas devs + Content JSON authors). | **Moderate-High.** Requires learning GDScript + Godot scene tree + separate export debugging.                                                                        | **Low**, but canvas animation code gets messy as polish grows.                                                                                 |
| **Testing & Maintainability**   | **Excellent.** Pure TypeScript simulation layer can be unit-tested with Vitest independently of both React and Phaser.                                            | **Moderate.** Harder to integrate standard web CI/CD and accessibility audits.                                                                                       | **High.**                                                                                                                                      |

**Final Recommended Stack**: **React 18+ / TypeScript / Vite / Phaser 3 / Zustand / Tailwind CSS (or CSS Modules) / Vercel**, with a **Local-First persistence model (`localStorage`)** and **optional Supabase (PostgreSQL)** cloud sync deferred until post-MVP (Phase 4/7).

### L.2 Clean Separation of Responsibilities

```text
+-------------------------------------------------------------------+
|                     REACT UI LAYER (DOM / ARIA)                   |
|  Main Menu | HUD | Marketplace | Inventory | Field Guide | Pause  |
|  Wildlife Collection | Missions | Settings | All 4 Mini-Games     |
+---------------------------------+---------------------------------+
                                  | Reads slices / Dispatches Actions
                                  v
+-------------------------------------------------------------------+
|           PURE TYPESCRIPT SIMULATION & ZUSTAND STORE              |
|  - Single Source of Truth (Forest, Inventory, Economy, Wildlife)  |
|  - Pure Formulas (Ecosystem Health, Biodiversity, Growth Clock)   |
|  - Atomic Validation & Persistence Middleware (localStorage)      |
+---------------------------------+---------------------------------+
                                  | Subscribes to Forest slice / Emits Intents
                                  v
+-------------------------------------------------------------------+
|                  PHASER 3 CANVAS LAYER (WebGL/2D)                 |
|  - 2D Forest Diorama Terrain & Health-Driven Visual Transitions   |
|  - Plot Hitboxes, Tree Growth Sprites, Sway Tweens                |
|  - Particle Effects (Water, Leaves, Fireflies) & Roaming Wildlife |
+-------------------------------------------------------------------+
```

#### What React Handles

- Splash, Main Menu, Biome Map, HUD overlays, Marketplace, Inventory, Wildlife Collection, Animal Rescue Screen, Missions, Achievements, Field Guide, Settings, Pause Menu, Demo Control Bar, and **all 4 Mini-Games**.
- Ensures crisp typography, effortless responsive layout, screen-reader/keyboard accessibility, and rapid iteration.

#### What Phaser 3 Handles

- **Strictly the Interactive 2D Forest Diorama**: Layered terrain visuals, smooth health-tier cross-fades, plot hover/selection highlights, animated tree growth transitions, watering/clearing particle effects, ambient weather/pollen, and roaming rescued wildlife sprites.
- Phaser holds **zero authoritative game state**; it is a reactive visual renderer and spatial input surface.

#### How UI & Game State Communicate (Preventing Desync)

- **Zustand is ideal** here specifically because it is **framework-agnostic**: React components use hooks (`useGameStore(s => s.treelings)`), while Phaser scenes subscribe directly outside React via `useGameStore.subscribe(selector, callback)`—triggering zero React re-renders during Phaser's 60 FPS animation loop!
- User clicks inside Phaser (e.g., clicking Plot #4 while a White Oak seed is selected) simply call a typed store action (`useGameStore.getState().plantSeed('plot_04', 'white_oak')`). Both React HUD and Phaser sprites immediately reflect the single authoritative state change.
- For one-shot visual effects (e.g., `"playWaterSplash(plotId)"` or `"focusCameraOnAnimal(speciesId)"`), a tiny typed `EventEmitter` (`forestEvents`) bridges ephemeral animation cues without polluting persistent state.

### L.3 Persistence, Offline Demo, Hosting & Security

- **Local-First Persistence Strategy**:
  - `localStorage` (versioned JSON schema with migration hook, e.g., `canopy_keepers_save_v1`) acts as the immediate synchronous source of truth.
  - **Demo Mode Isolation**: Judge Demo Mode runs in an **in-memory or separate sessionStorage sandbox** (`canopy_keepers_demo`), so resetting a demo never wipes a student's real saved game!
  - **Optional Supabase (PostgreSQL) Sync**: Deferred to Phase 4/7 as an _optional_ enhancement for players who want cross-device save sync. The game must function **100% identically** if Supabase is disabled, unreachable, or offline.
- **Offline / Venue Failure Proofing**:
  - All game definitions (biomes, species, trivia, scramble words, canopy climb dictionaries, sprites, audio) are bundled locally inside the Vite static build.
  - Adding a lightweight Service Worker (PWA offline cache) or running `npm run preview` locally on the FLL demo laptop guarantees **zero internet dependency** at competition venues.
- **Hosting**: **Vercel** static deployment with automatic Git preview URLs for every PR so team members, coaches, and mentors can test updates easily.
- **Security & Child Privacy (COPPA-Conscious Design)**:
  - **Zero PII Required**: Players choose a fun nickname (e.g., `"ForestRanger42"`). No email, real name, location, or login is required to play.
  - If optional Supabase sync is enabled later, enforce strict **PostgreSQL Row Level Security (RLS)** so users can only access their own save row, validate economy deltas on sync, and keep all API keys restricted to safe public anon keys with rate limiting.

---

## M. Game Data and Domain Model

### M.1 Conceptual Entity Relationships

```text
[Player] 1---1 [Profile]
   |--- 1---* [Forest] *---1 [Biome (Static)]
   |             |--- 1---* [PlantedTree] *---1 [TreeSpecies (Static)]
   |             +--- 1---1 [RestorationProgress (Derived)]
   |--- 1---* [SeedInventory / InventoryItem] *---1 [MarketplaceItem (Static)]
   |--- 1---* [CurrencyLedger]
   |--- 1---* [WildlifeCollection] *---1 [AnimalSpecies (Static)]
   |--- 1---* [PlayerMissionProgress] *---1 [Mission (Static)]
   |--- 1---* [UnlockedAchievement] *---1 [Achievement (Static)]
   +--- 1---* [MiniGameSession]
```

### M.2 Entity Definitions

1. **Player**: `playerId`, `createdAt`, `lastActiveAt`, `treelingsBalance`, `activeBiomeId`, `unlockedBiomeIds[]`, `unlockedToolIds[]`, `mode ('normal' | 'demo')`.
2. **Profile**: `playerId`, `displayName`, `avatarId`, `equippedAccessoryIds[]`, `equippedCompanionId`, `keeperRank`, `settings (audio, accessibility)`.
3. **Biome** _(Static)_: `biomeId`, `name`, `ecosystemType`, `unlockCost`, `unlockRequirements`, `plotDefinitions[]` (id, x, y, zoneType, initialThreatId), `nativeTreeSpeciesIds[]`, `nativeAnimalSpeciesIds[]`, `conservationLesson`.
4. **Forest** _(Player Instance per Biome)_: `forestId`, `biomeId`, `clearedThreatIds[]`, `placedDecorations[]` (`plotId`, `itemId`), `unlockedMilestones[]`, `lastUpdatedAtMs`.
5. **TreeSpecies** _(Static)_: `speciesId`, `biomeId`, `commonName`, `scientificName`, `canopyLayer ('understory' | 'mid' | 'canopy' | 'emergent')`, `preferredZones[]`, `growthDurationSec`, `seedCost`, `maturityPayout`, `habitatTags[]`, `educationalFact`, `sourceRef`.
6. **PlantedTree**: `instanceId`, `forestId`, `plotId`, `speciesId`, `plantedAtMs`, `wateredCount`, `growthBoostMs`, `vitality (0..100)`, `maturityRewardClaimed (boolean)`.
7. **SeedInventory (InventoryItem)**: `itemId`, `category`, `quantity` (for consumables/decorations) or `owned (boolean)` (for unique cosmetics/tools).
8. **CurrencyLedger**: `txId`, `timestampMs`, `delta (+/- integer)`, `balanceAfter`, `sourceType ('plant' | 'mature' | 'water' | 'threat' | 'mission' | 'minigame' | 'wildlife' | 'achievement' | 'purchase' | 'refund')`, `referenceId`.
9. **AnimalSpecies** _(Static)_: `animalId`, `biomeId`, `commonName`, `scientificName`, `iucnStatus ('LC' | 'NT' | 'VU' | 'EN' | 'CR')`, `ecologicalTier ('indicator' | 'keystone' | 'flagship')`, `habitatPrerequisites` (requiredTags, minHealth, clearedThreats), `rescuePayout`, `diet`, `threats`, `funFact`, `sourceRef`.
10. **WildlifeCollection (RescuedAnimal)**: `animalId`, `biomeId`, `discoveredAtMs`, `rescuedAtMs | null`, `rescueInteractionCompleted (boolean)`.
11. **Mission**:
    - _Static Definition_: `missionId`, `biomeId | 'global'`, `title`, `description`, `criteria`, `rewardTreelings`, `educationalTakeaway`.
    - _Player Progress_: `missionId`, `currentProgress`, `targetProgress`, `completedAtMs | null`, `rewardClaimed (boolean)`, `pinned (boolean)`.
12. **Achievement**:
    - _Static Definition_: `achievementId`, `category`, `title`, `criteria`, `rewardTreelings`, `badgeIcon`.
    - _Player Progress_: `achievementId`, `unlockedAtMs | null`, `rewardClaimed (boolean)`.
13. **MiniGameSession**: `sessionId`, `gameType ('scramble' | 'trivia' | 'matching' | 'canopy_climb')`, `difficulty`, `startedAtMs`, `completedAtMs`, `score`, `accuracyPct`, `maxStreak`, `treelingsEarned`, `learningHighlights[]`.
14. **MarketplaceItem** _(Static)_: `itemId`, `name`, `category`, `isFunctional (boolean)`, `costTreelings`, `isUnique (boolean)`, `biomeScope`, `bundleContents[] | null`, `description`.
15. **RestorationProgress** _(Derived)_: `biomeId`, `ecosystemHealth (0..100)`, `canopyCoverScore (0..40)`, `biodiversityScore (0..30)`, `habitatCleanlinessScore (0..20)`, `vitalityScore (0..10)`, `activeHabitatTags (Map<tag, count>)`, `restorationTier`, `eligibleWildlifeIds[]`.

### M.3 Data Classification Matrix

| Data Classification              | Entities / Fields                                                                                                                                                                                                                                 | Storage & Lifecycle                                                                                                                                                            |
| :------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Static Game Content**          | `Biome`, `TreeSpecies`, `AnimalSpecies`, `MarketplaceItem`, `Mission` definitions, `Achievement` definitions, Mini-Game word/trivia/matching/canopy JSON packs                                                                                    | Bundled immutable TypeScript/JSON modules inside the app; version-controlled in Git; zero network dependency.                                                                  |
| **Player-Owned Persistent Data** | `Player`, `Profile`, `Forest`, `PlantedTree`, `SeedInventory`, `CurrencyLedger` (capped rolling last 200 entries + aggregates), `WildlifeCollection`, `PlayerMissionProgress`, `UnlockedAchievement`, Mini-Game high scores & daily reward counts | Saved synchronously to `localStorage` (normal mode) or isolated `sessionStorage` (Demo Mode); optionally synced to Supabase PostgreSQL post-MVP.                               |
| **Session-Only State**           | Selected hotbar tool/seed, active modal/drawer route, active `MiniGameSession` in-progress state, Phaser camera zoom/pan, toast notification queue, `pausedAtMs`, transient animations                                                            | Ephemeral in-memory Zustand / React / Phaser state; cleared cleanly on refresh without corrupting progress.                                                                    |
| **Derived State**                | `RestorationProgress` (`ecosystemHealth`, sub-scores, `activeHabitatTags`), individual `PlantedTree` current stage & `%` progress, Animal habitat checklist status & suitability (`Thriving / Stable / Needs Care`), Shop affordability flags     | Computed deterministically on demand via pure memoized selector functions from Persistent + Static data + current timestamp. **Never stored directly** to prevent state drift! |

---

## N. Educational Integrity

### N.1 Authoritative Sourcing & Fact-Checking Standards

Every biological, geographic, and conservation fact inside Canopy Keepers must adhere to verifiable scientific sources:

- **Primary Reference Authorities**:
  - **IUCN Red List of Threatened Species** (official conservation statuses and threats).
  - **USDA Forest Service / Arbor Day Foundation** (temperate tree traits and forestry practices).
  - **WWF & National Geographic Education** (biome ecology, Amazonian and Mangrove systems).
  - **NOAA / Smithsonian Ocean** (mangrove blue carbon, coastal filtration, marine nurseries).
  - **NASA Climate Kids** (age-appropriate carbon/climate explanations).
- **Content Review Workflow**:
  - Every static content JSON record (`TreeSpecies`, `AnimalSpecies`, Trivia questions, Field Guide articles) includes a mandatory `sourceRef` and `reviewedDate` field.
  - Before release, all content passes a **2-person content check** (team researcher + coach/science mentor or local forester/educator if interviewed for the FLL Innovation Project).

### N.2 Anti-Misconception Guardrails

| Common Educational Pitfall                           | Canopy Keepers Safeguard                                                                                                                |
| :--------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------- |
| Implying "any tree anywhere" fixes deforestation     | Biome-specific native catalogs + soil/moisture zone matching + Biodiversity Index penalizing monocultures.                              |
| Treating endangered status as video-game loot rarity | Strictly separate **Ecological Role** from official **IUCN Red List Status**; zero random animal drops.                                 |
| Mixing species from wrong continents                 | Strict biogeographical curation (Eastern North American Temperate, Neotropical/Amazonian Rainforest, Atlantic/Caribbean Mangroves).     |
| Oversimplifying or talking down to ages 8–14         | Introduce real terms (_riparian, pollinator, fragmentation, keystone_) naturally in gameplay with 1-sentence plain-English definitions. |
| Making conservation feel hopeless or guilt-inducing  | Frame environmental threats as solvable challenges where human stewardship visibly heals ecosystems.                                    |

### N.3 Measuring Learning Outcomes During FLL Testing & Demonstration

> _Note: The following are recommended engineering and outreach validation methods for our team's Innovation Project—they are general best practices, not claims about official FLL judging rubrics._

1. **Classroom / Peer Playtest Pre- & Post-Checks**: Before showcasing at competition, run a brief 5-question ecological quiz with 10–20 peer testers before and after a 15-minute play session to measure concrete knowledge gain (e.g., understanding why monocultures underperform or why mangroves filter water).
2. **In-Game Learning Telemetry (Local Summary)**: Track local session metrics—Trivia accuracy improvement, Canopy Climb Knowledge Depth Tier distribution, Field Guide entries unlocked, and Biodiversity Index achieved—summarized in a judge-friendly "Impact & Learning Stats" panel inside Profile/Demo Mode.
3. **Live Interactive Proof**: During the demo, let a judge answer 1 Trivia question or type a rare species into Canopy Climb to directly experience the educational feedback loop.

---

## O. FLL Presentation and Demonstration

> _Disclaimer: The presentation script and demo features below are practical demonstration recommendations designed to showcase software quality and environmental education effectively. Always cross-check exact presentation timing and room setup guidelines against the official current-season FLL Challenge rules._

### O.1 Compelling 3–5 Minute Live Demonstration Sequence

**Setup**: Launch the laptop directly into **FLL Judge Demo Mode — Preset 1 ("4-Min Live Walkthrough")** running 100% offline with **2× Growth Speed (6–14s)** and Audio at a clear, polite booth level.

| Time            | Demo Beat                                                | On-Screen Action                                                                                                                                                                                                                                                    | Talking Point / Educational Highlight                                                                                                                                     |
| :-------------- | :------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **0:00 – 0:30** | **1. Enter Damaged Forest**                              | Open _Whispering Woods_ at `12%` Health (muted palette, litter piles, murky stream, 1 lone tree).                                                                                                                                                                   | _"Most restoration apps are just quizzes. Here, you immediately see and hear a damaged ecosystem—and your real ecological choices heal it."_                              |
| **0:30 – 1:15** | **2. Plant & Water + 3. Watch Forest Change**            | Click a litter pile to recycle it (`+15T`). Plant a **Serviceberry** (Understory) and **White Oak** (Canopy). Water both. Over 8–12 seconds, watch Sprout → Sapling → Mature Tree live!                                                                             | _"Notice we don't make players wait hours—trees mature in seconds, and our Biodiversity Index rewards mixing canopy layers instead of monoculture."_                      |
| **1:15 – 1:45** | **4. Earn Treelings & Visit Marketplace**                | Collect maturity & milestone Treelings; open Marketplace to show transparent **Diversity Seed Bundle** (zero loot boxes) and plant a **Paper Birch** by the stream.                                                                                                 | _"Our Treelings economy has zero real money and zero gambling. Bundles teach diversity, and riparian planting visibly clears the stream."_                                |
| **1:45 – 2:45** | **5. Play a Mini-Game**                                  | Launch **Nature Trivia** (2 quick questions) OR **Canopy Climb**—invite a judge to name a tree or pollinator and watch the Keeper climb based on Knowledge Depth Tier!                                                                                              | _"All four mini-games run 100% offline using a curated, vetted taxonomy—no unreliable AI calls—and every answer explains real science."_                                  |
| **2:45 – 3:30** | **6. Rescue Wildlife**                                   | Return to Forest (`55%+` Health, wildflowers blooming, stream sparkling). Golden alert pops: **Eastern Box Turtle (IUCN Vulnerable)** habitat ready! Open Animal Rescue Screen, view deterministic checklist, complete rescue, watch turtle appear in the woods.    | _"You can't buy wildlife. Animals return only when their exact real-world food, shelter, and clean-habitat needs are met."_                                               |
| **3:30 – 4:15** | **7. Complete Mission & 8. Show Measurable Improvement** | Claim completed Conservation Mission (`Home for the Box Turtle`), expand the Ecosystem Health Ring (`12% → 62%+`, Canopy/Biodiversity/Habitat breakdown), and optionally click Demo Preset 3 to flash the **Restored Rainforest & Mangrove Biomes** for 15 seconds. | _"In under four minutes, we took a degraded woodland to a thriving habitat with measurable biodiversity gains—and our Field Guide cites real IUCN and forestry sources."_ |

### O.2 Connecting the Game to FLL Research & Innovation Project (No Hardware Needed)

- **Local Field Research in Biome 1**: Incorporate threats discovered during our team's local environmental research (e.g., local invasive plants or watershed litter) directly into _Whispering Woods_ missions and Field Guide notes.
- **Expert Interview Credits**: Add an **"Ask a Ranger / Expert Tip"** callout inside the Field Guide quoting real insights from any arborist, biologist, park ranger, or teacher our team interviews.
- **Iterative Engineering Evidence**: Showcase our **Canopy Climb Suggestion Log** and classroom playtesting metrics (before/after learning checks + balance tweaks documented in `docs/DECISIONS.md`) to demonstrate iterative user-centered design.
- **Zero-Barrier Community Sharing**: Print a QR code on our team trifold linking to the live Vercel web app so judges, teachers, and other teams can play on their own devices immediately.

### O.3 Failure-Proof Presentation Mode ("Judge Demo Mode")

1. **100% Offline Bundle**: Zero external API calls, zero font CDN failures (bundle fonts locally!), zero Supabase auth blockers. Run either via cached PWA or local `vite preview` server on the presentation laptop.
2. **Isolated Sandbox**: Demo Mode never mutates or depends on normal player saves.
3. **One-Key Emergency Reset (`Shift + R`)**: Instantly resets the demo to clean starting state between judging sessions in < 200ms.
4. **3 Instant Checkpoints**:
   - _Preset 1_: Fresh Damaged Woodland (`12%` Health, `150T`, 2x speed) for full live walkthrough.
   - _Preset 2_: Mid-Restoration (`65%` Health, Box Turtle ready to rescue immediately) if running short on time.
   - _Preset 3_: Multi-Biome Showcase (all 3 biomes unlocked at 85–95% Health with roaming wildlife) for Q&A exploration.

---

## P. MVP Definition

### P.1 Smallest Genuinely Playable Vertical Slice

The MVP (completed in **Phase 3**) must feel like a complete, joyful, demo-ready miniature game—small enough for a student team to build, test, and polish with high confidence before adding breadth.

| MVP Component          | Exact MVP Scope                                                                                                                                                                                                          |
| :--------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Biomes**             | **1 Biome**: _Whispering Woods_ (Temperate Woodland).                                                                                                                                                                    |
| **Forest Scene**       | 1 Phaser 3 diorama with **12 ecological plots**, 3 visual restoration tiers (Damaged → Sprouting → Restored), 2 clearable litter piles.                                                                                  |
| **Tree Species**       | **3 Native Species** representing 3 canopy layers: _Serviceberry_ (Understory, 12s), _Paper Birch_ (Mid-story, 16s), _White Oak_ (Canopy, 24s).                                                                          |
| **Core Mechanics**     | Clear litter, plant seed, water tree (-35% remaining time), 4 visual growth stages, timestamp-based persistence across tab refresh, Ecosystem Health (0–100%) + Biodiversity Index.                                      |
| **Currency**           | **Treelings** (`150T` start, earn from cleanup/maturity/milestones/trivia/rescue, spend in Marketplace) with atomic ledger validation.                                                                                   |
| **Marketplace**        | Compact Nursery modal selling strictly the **3 native MVP seeds** (_Serviceberry_ 20T, _Paper Birch_ 25T, _White Oak_ 45T) + **Woodland Diversity Bundle** (1 of each = 75T, save 15T). Decorations deferred to Phase 4. |
| **Mini-Game**          | **1 Mini-Game**: **Nature Trivia** (30 vetted questions across 6 categories, immediate educational explanations, Treelings payouts, keyboard + touch accessible).                                                        |
| **Wildlife Rescue**    | **1 Rescuable Species**: **Eastern Box Turtle (IUCN VU)** with deterministic habitat checklist, Rescue Screen, and animated presence in the restored forest.                                                             |
| **Persistence & Demo** | `localStorage` auto-save + 1-click **Demo Mode** (2x growth speed + instant Reset).                                                                                                                                      |
| **Clear Objective**    | Reach **`80%` Ecosystem Health** + **Rescue the Eastern Box Turtle** → triggers **"Whispering Woods Restored!"** victory & learning summary screen.                                                                      |

### P.2 Explicitly Deferred Post-MVP

To protect schedule and quality, the following are **strictly excluded from MVP** and staged into Phases 4–7:

- Biomes 2 & 3 (_Emerald Canopy_ Rainforest & _Tidal Roots_ Mangrove) → Phase 5.
- Mini-Games 2, 3, and 4 (_Nature Scramble, Wildlife Matching, Canopy Climb_) → Phase 5.
- Remaining 11 wildlife species & full 36-entry Field Guide → Phases 4–5.
- Keeper Avatar Wardrobe, Accessories, and Companion Pets → Phase 4.
- Full 7-threat suite (Poaching Snares, Illegal Logging, Wildfire Risk, Corridors, Water Filtration) → Phase 6.
- Optional Supabase cloud auth/sync → Phase 4 or Phase 7 (only if local-first core is rock solid).
- Adaptive multi-layer soundtrack & advanced shader transitions → Phase 7.
- Post-v1 Expansions (Boreal/Urban biomes, Sanctuary Postcards, Classroom stats) → Deferred Backlog.

---

## Q. Development Roadmap

> _See also [docs/ROADMAP.md](./ROADMAP.md) for the standalone phase tracker and checklist._

### Phase 1 — Product Definition _(Current Phase)_

- **Objective**: Establish complete, coherent game design, educational standards, economy balance, architecture, and MVP boundaries before writing any code.
- **Deliverables**: `docs/GDD.md`, `docs/DECISIONS.md`, `docs/ROADMAP.md`.
- **Dependencies**: None.
- **Acceptance Criteria**: All 18 screens, core loops, formulas, 4 mini-games, 3 biomes, domain model, stack rationale, MVP scope, and open questions are fully specified and internally consistent.
- **Major Risks**: Ambiguous scope or unapproved open questions causing churn in Phase 2.
- **Exit Conditions**: User/team signs off on Phase 1 GDD and resolves the Open Questions in `docs/DECISIONS.md`.

### Phase 2 — Architecture & Project Setup

- **Objective**: Scaffold clean repository, toolchain, pure TypeScript simulation skeleton, Zustand store architecture, Phaser-React bridge, and static content validation pipeline.
- **Deliverables**: Vite + React + TypeScript + Phaser 3 + Zustand + Vitest setup; folder architecture (`src/simulation/`, `src/store/`, `src/content/`, `src/game/`, `src/ui/`); local font bundling; static JSON schema validators; CI lint/test script; initial Vercel deployment smoke test.
- **Dependencies**: Phase 1 sign-off.
- **Acceptance Criteria**: `npm run build` and `npm test` pass; React HUD reads a dummy Treelings value while a Phaser test scene reacts to the same Zustand store without frame-rate drops; works offline on `vite preview`.
- **Major Risks**: Phaser-React lifecycle memory leaks (double-mounting in React StrictMode); over-engineering Supabase prematurely.
- **Exit Conditions**: Verified Phaser-React-Zustand spike with unit tests passing and zero console errors.

### Phase 3 — Playable Vertical Slice (MVP)

- **Objective**: Build the complete, end-to-end playable MVP defined in Section P.
- **Deliverables**: _Whispering Woods_ 12-plot Phaser diorama; 3 native tree species with 4 growth stages & timestamp clock; watering & litter clearing; Ecosystem Health & Biodiversity formulas; Treelings economy & compact Marketplace; **Nature Trivia** (30 vetted questions); **Eastern Box Turtle** habitat checklist, rescue flow & roaming animation; `localStorage` persistence; Basic Demo Mode (2x speed + Reset); Victory summary screen.
- **Dependencies**: Phase 2 architecture complete.
- **Acceptance Criteria**: A fresh player can complete the entire loop—clear litter → plant diverse trees → water → play Trivia → rescue Box Turtle → reach 80% Health—in under 5 minutes, refresh the browser mid-growth with zero data loss, and reset cleanly in Demo Mode.
- **Major Risks**: Art asset bottleneck delaying playable scene (mitigate with clean geometric/vector placeholder sprites first); Biodiversity formula feeling too confusing without clear UI feedback.
- **Exit Conditions**: Playable MVP deployed to Vercel preview URL and playtested end-to-end by at least 3 team members/coaches.

### Phase 4 — Marketplace, Inventory, Wildlife & Progression

- **Objective**: Expand vertical slice into a rich progression system with full Marketplace, Inventory, Wildlife Collection, Field Guide, Achievements, and Player Profile.
- **Deliverables**: Full Marketplace tabs (Functional vs. Cosmetic); Inventory drawer with decoration placement/relocation; Keeper Profile & basic Wardrobe cosmetics; remaining 3 _Whispering Woods_ wildlife (Migratory Monarch Butterfly [_Danaus plexippus plexippus_], Barred Owl, Red Wolf) + Eastern White Pine expansion; Field Guide (Trees & Wildlife tabs with source citations); Achievements & Mission Board; optional Supabase sync layer (only if team opts in).
- **Dependencies**: Phase 3 MVP verified.
- **Acceptance Criteria**: All 4 Biome 1 wildlife species unlock deterministically; decorations place and store cleanly; Field Guide dynamically unlocks entries; economy ledger prevents negative balances or duplicate unique purchases.
- **Major Risks**: UI state complexity across multiple modals; economy imbalance as more payouts enter the game.
- **Exit Conditions**: Biome 1 is 100% content-complete with zero economy exploits in automated store tests.

### Phase 5 — Remaining Mini-Games & Biomes

- **Objective**: Deliver the remaining 3 mini-games and 2 core biomes (_Emerald Canopy_ Rainforest and _Tidal Roots_ Mangrove).
- **Deliverables**: **Nature Scramble** (60+ words); **Wildlife Matching** (4 match modes + Face-Up Connect accessibility mode); **Canopy Climb** (10–12 prompts, 500+ curated aliases, Levenshtein matcher, Knowledge Depth Tiers, Suggestion Logger); **Biome Map**; _Emerald Canopy_ (4 trees, 4 wildlife, Shade Synergy); _Tidal Roots_ (4 mangroves, 4 wildlife, Living Water Filtration).
- **Dependencies**: Phase 4 progression & UI patterns stable.
- **Acceptance Criteria**: Every mini-game runs 100% offline with keyboard + touch support; Canopy Climb blocks duplicate concepts and passes deterministic test suite; players can progress smoothly from Biome 1 → Biome 2 → Biome 3 without tedious grinding.
- **Major Risks**: Content authoring workload for 500+ Canopy Climb entries and 2 new biome art sets; scope creep in biome-specific mechanics.
- **Exit Conditions**: All 4 mini-games and 3 biomes playable end-to-end with validated static JSON content packs.

### Phase 6 — Environmental Threats & Conservation Missions

- **Objective**: Integrate all 7 environmental threat mechanics and the full Conservation Mission storyline across all 3 biomes.
- **Deliverables**: Interactive systems for Pollution, Illegal Logging, Poaching Snares, Habitat Fragmentation Corridors, Invasive Species, Wildfire Risk, and Water Contamination; 10+ structured Conservation Missions with HUD pinning and educational takeaways; Daily Educational Challenge (local calendar).
- **Dependencies**: Phase 5 biomes in place.
- **Acceptance Criteria**: All 7 threats have clear visual cues, non-punitive solutions, and verified educational tooltips; Habitat Corridor detection accurately identifies linked plots; clearing threats updates Ecosystem Health and wildlife eligibility immediately.
- **Major Risks**: Threat interactions feeling cluttered or punishing to younger players; edge cases in corridor graph calculation.
- **Exit Conditions**: Playtesters ages 8–14 can identify and resolve every threat without verbal explanation from developers.

### Phase 7 — UI Polish, Sound, Animation, Accessibility & Balancing

- **Objective**: Elevate the game from "working student prototype" to "polished cozy indie game" with full accessibility and tuned economy.
- **Deliverables**: Final cohesive "Sunlit Field Journal" art assets; adaptive multi-layer ambient audio & Foley SFX + mute/volume controls; smooth health-tier lighting/water transitions; particle effects (water, leaves, fireflies); WCAG 2.1 AA audit (contrast, keyboard nav, screen-reader ARIA, Reduced Motion, Relaxed Untimed mode, Dyslexia-friendly spacing); full economy & pacing rebalance based on playtest telemetry.
- **Dependencies**: Phase 6 feature-complete build.
- **Acceptance Criteria**: Lighthouse Accessibility score ≥ 95; full gameplay loop completable using keyboard only; audio fades smoothly between health tiers; zero visual clipping at `1280×720`, tablet, and mobile viewports.
- **Major Risks**: Audio autoplay browser policies blocking sound until first user gesture; late art swaps breaking Phaser hitboxes.
- **Exit Conditions**: Feature freeze achieved; polish and accessibility checklist 100% signed off.

### Phase 8 — Testing, Deployment & FLL Presentation

- **Objective**: Harden stability, verify educational accuracy, build bulletproof FLL Judge Demo Mode presets, and rehearse the 3–5 minute presentation.
- **Deliverables**: Automated unit tests (simulation, economy, Canopy Climb validator) + E2E smoke tests; 3 Judge Demo Presets + `Shift+R` instant reset; offline PWA / local bundle verification (tested with Wi-Fi completely turned off!); educational fact-check sign-off log; classroom playtesting impact summary; production Vercel deploy + QR code; rehearsed 4-minute demo script.
- **Dependencies**: Phase 7 feature freeze.
- **Acceptance Criteria**: Zero critical/high bugs; passes 10 consecutive full offline demo runs with Wi-Fi disabled; 3–5 minute presentation hits all 8 required demonstration beats smoothly under time.
- **Major Risks**: Venue Wi-Fi failure (eliminated via offline mode); demo laptop browser scaling or audio issues; presenter rushing through visual transitions.
- **Exit Conditions**: Ready for FLL competition judging and public community sharing.

---

## R. Risks and Technical Decisions

### R.1 Initial Risk Register

| Risk                                        | Likelihood            | Impact   | Mitigation Strategy                                                                                                                                                                                                  |
| :------------------------------------------ | :-------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Scope Creep**                          | High                  | High     | Enforce strict MVP gate (Phase 3 = 1 biome, 1 mini-game, 1 wildlife). Park Boreal/Urban biomes and social features in Deferred Backlog until Phase 8 is green.                                                       |
| **2. Complex State Management**             | Medium                | High     | Keep all simulation logic in pure, framework-agnostic TypeScript modules (`src/simulation/`) with derived selectors—never store computed metrics like Ecosystem Health directly.                                     |
| **3. Game / UI Synchronization**            | Medium                | High     | Use Zustand as the single source of truth; Phaser reads Zustand state and dispatches typed actions without owning state; guard React StrictMode double-mount on Phaser canvas initialization.                        |
| **4. Browser Performance**                  | Low-Med               | Medium   | Cap active particle counts, use sprite atlases/compressed WebP/SVG assets, pause Phaser loop when full-screen mini-games or Pause Menu are active, test on school Chromebooks.                                       |
| **5. Database Complexity (Supabase)**       | Medium                | Medium   | Adopt **Local-First (`localStorage`)** architecture. Make Supabase strictly optional and deferred; never block gameplay, startup, or demos on database availability.                                                 |
| **6. Offline Demo Failure at FLL Venue**    | High (if online-only) | Critical | Bundle all assets, JSON packs, and fonts locally; build dedicated **Judge Demo Mode** with zero network calls; test full demo in Airplane Mode + maintain local `vite preview` backup.                               |
| **7. Exploitable Rewards / Broken Economy** | Medium                | Low-Med  | Atomic purchase validation, 50% uproot refund (prevents plant/uproot loops), mini-game soft reward caps after 3 rounds, duplicate `canonicalId` blocking in Canopy Climb.                                            |
| **8. Inaccurate Educational Content**       | Medium                | High     | Require `sourceRef` and `reviewedDate` on every content JSON record; verify every animal against official IUCN Red List; enforce biogeographical accuracy per biome; avoid loot-rarity labels on endangered species. |
| **9. Asset Licensing & Attribution**        | Medium                | Medium   | Create original student vector art or use strictly verified CC0 / MIT / self-licensed assets tracked in a `CREDITS.md` manifest before adding any file to the repo.                                                  |
| **10. Multiplayer Complexity**              | High (if attempted)   | High     | Explicitly rule out real-time multiplayer for v1; zero child-safety chat/moderation overhead.                                                                                                                        |
| **11. Insufficient Testing**                | Medium                | High     | Write Vitest unit tests for pure simulation formulas, economy ledger, and Canopy Climb matching starting in Phase 2; run structured peer playtests after Phase 3 and Phase 6.                                        |

### R.2 Decision Status Summary

> _For full rationale and tracking IDs, see [docs/DECISIONS.md](./DECISIONS.md)._

#### Confirmed Decisions (Project Constraints)

- **D-01**: Game currency is **Treelings**.
- **D-02**: Zero real-money monetization, loot boxes, or pay-to-win mechanics.
- **D-03**: Tree growth duration targets **10–30 seconds** in normal play (no frustrating multi-hour idle waits).
- **D-04**: Wildlife unlocks through deterministic ecosystem restoration, never random gambling mechanics.
- **D-05**: Four core mini-games: _Nature Scramble_, _Nature Trivia_, _Wildlife Matching_, and _Canopy Climb_.
- **D-06**: _Canopy Climb_ must NOT rely on unrestricted AI validation as its sole authority; it must be fair, transparent, deterministic, and offline-capable.
- **D-07**: Phase 1 is strictly Product Definition & Documentation—zero source code or package installation yet.

#### Recommended Decisions (Proposed for Team Approval)

- **R-01**: Final Title — **Canopy Keepers**.
- **R-02**: Core Stack — **React + TypeScript + Vite + Phaser 3 + Zustand + Vercel**, Local-First (`localStorage`) with **Supabase (PostgreSQL)** strictly optional/post-MVP.
- **R-03**: Growth Clock — **UTC Timestamp-Based Elapsed Simulation** with **2× Accelerated Judge Demo Mode** and zero offline decay penalty.
- **R-04**: Conservation Classification — Pair **Ecological Role** (_Indicator / Keystone / Flagship_) with official **IUCN Red List Status**; forbid video-game loot rarity labels for animals.
- **R-05**: Placement System — **16–18 Organic Ecological Plot-Nodes** per biome (12 in MVP) with 3 zone types.
- **R-06**: Biome Scope — **1 Biome for MVP** (_Whispering Woods_), **3 Core Biomes for v1** (+ _Emerald Canopy_ Rainforest, + _Tidal Roots_ Mangrove).
- **R-07**: MVP Mini-Game & Wildlife — **Nature Trivia** (30 questions) + **Eastern Box Turtle (IUCN VU)**.
- **R-08**: Single-Player Only for v1 (zero real-time multiplayer).

#### Open Questions Requiring Team / User Decision Before Phase 2

1. **Final Title Approval**: Do you approve **Canopy Keepers**, or prefer one of the other four candidates (or a custom name)?
2. **Optional Cloud Accounts (Supabase)**: Should v1 launch **Local-Only** (simplest, zero login, maximum child-privacy & offline speed), or do you specifically want optional Supabase cloud accounts built in Phase 4/7?
3. **Art Asset Pipeline**: Will the team create original 2D vector illustrations (e.g., Figma/Inkscape/Procreate), use curated CC0 open-source nature sprite packs, or a hybrid?
4. **Local FLL Innovation Project Tie-In**: Is there a specific local forest, region, or environmental threat from your team's FLL research that we should feature in Biome 1 (_Whispering Woods_) or the Field Guide?
5. **Target Demo Hardware**: Will your primary FLL judging demo run on a laptop (mouse/trackpad + keyboard), a touchscreen tablet (iPad/Chromebook), or both?

#### Deferred Features (Explicit Post-v1 Backlog)

- Additional Biomes: _Northern Pines (Boreal Taiga)_ and _Green City Corridor (Urban Woodland)_.
- Asynchronous social sharing: Exportable PNG "Sanctuary Postcard" and opt-in anonymous Classroom Impact Board.
- Dynamic seasonal weather events (autumn foliage / spring bloom cosmetic cycles).
- Educator Companion Guide (printable classroom discussion sheet aligned to Field Guide entries).
- Multi-language localization (i18n framework ready in code structure, translations deferred post-v1).
