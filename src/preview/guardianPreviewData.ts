/**
 * Static content & configuration for Canopy Keepers — Landscape Forest Guardian Redesign.
 * Freeform connected landscape woodland map (2800 × 1760) with 60 natural restoration spaces
 * across 6 named zones, 8 native tree species in 4 categories, 3 wildlife tiers,
 * inclusive young forest ranger avatar customization, and 5-minute active-play Ranger Alerts.
 * 100% original, locally bundled, zero external runtime dependencies.
 */

export type GuardianSkinToneId =
  | 'porcelain'
  | 'warm_peach'
  | 'golden_tan'
  | 'warm_caramel'
  | 'rich_chestnut'
  | 'deep_espresso';

export type GuardianHairstyleId =
  'wavy_bob' | 'curly_puff' | 'ranger_braid' | 'spiky_crop' | 'long_flowing';

export type GuardianHairColorId =
  'espresso' | 'chestnut' | 'auburn' | 'golden' | 'midnight';

export type GuardianOutfitId =
  'moss_vest' | 'sunleaf_parka' | 'brook_tunic' | 'berry_windbreaker';

export type GuardianHatId = 'ranger_brim' | 'sprout_beanie' | 'acorn_beret' | 'none';

export type GuardianBackpackId =
  'field_pack' | 'seed_satchel' | 'solar_kit' | 'binoculars_pack';

export interface GuardianAvatarConfig {
  readonly name: string;
  readonly skinTone: GuardianSkinToneId;
  readonly hairstyle: GuardianHairstyleId;
  readonly hairColor: GuardianHairColorId;
  readonly outfit: GuardianOutfitId;
  readonly hat: GuardianHatId;
  readonly backpack: GuardianBackpackId;
}

export interface SkinToneOption {
  readonly id: GuardianSkinToneId;
  readonly label: string;
  readonly fillHex: number;
  readonly cssHex: string;
  readonly blushCss: string;
}

export const GUARDIAN_SKIN_TONES: readonly SkinToneOption[] = [
  {
    id: 'porcelain',
    label: 'Light Ivory',
    fillHex: 0xf7d7c4,
    cssHex: '#f7d7c4',
    blushCss: '#e99f8c',
  },
  {
    id: 'warm_peach',
    label: 'Warm Peach',
    fillHex: 0xeec09b,
    cssHex: '#eec09b',
    blushCss: '#df8c76',
  },
  {
    id: 'golden_tan',
    label: 'Golden Tan',
    fillHex: 0xd99b6c,
    cssHex: '#d99b6c',
    blushCss: '#c67355',
  },
  {
    id: 'warm_caramel',
    label: 'Warm Caramel',
    fillHex: 0xb97a4f,
    cssHex: '#b97a4f',
    blushCss: '#9e5638',
  },
  {
    id: 'rich_chestnut',
    label: 'Rich Chestnut',
    fillHex: 0x8d5533,
    cssHex: '#8d5533',
    blushCss: '#743d25',
  },
  {
    id: 'deep_espresso',
    label: 'Deep Umber',
    fillHex: 0x5c3622,
    cssHex: '#5c3622',
    blushCss: '#4b2819',
  },
];

export const GUARDIAN_HAIRSTYLES: ReadonlyArray<{
  readonly id: GuardianHairstyleId;
  readonly label: string;
}> = [
  { id: 'wavy_bob', label: 'Wavy Bob' },
  { id: 'curly_puff', label: 'Curly Puff' },
  { id: 'ranger_braid', label: 'Trail Braid' },
  { id: 'spiky_crop', label: 'Breezy Crop' },
  { id: 'long_flowing', label: 'Long Waves' },
];

export const GUARDIAN_HAIR_COLORS: ReadonlyArray<{
  readonly id: GuardianHairColorId;
  readonly label: string;
  readonly fillHex: number;
  readonly cssHex: string;
}> = [
  { id: 'espresso', label: 'Dark Bark', fillHex: 0x2e211b, cssHex: '#2e211b' },
  { id: 'chestnut', label: 'Chestnut', fillHex: 0x5c3a25, cssHex: '#5c3a25' },
  { id: 'auburn', label: 'Autumn Copper', fillHex: 0x9b4522, cssHex: '#9b4522' },
  { id: 'golden', label: 'Sunlit Honey', fillHex: 0xc99642, cssHex: '#c99642' },
  { id: 'midnight', label: 'Raven Night', fillHex: 0x1b202b, cssHex: '#1b202b' },
];

export interface GuardianOutfitSpec {
  readonly id: GuardianOutfitId;
  readonly label: string;
  readonly jacketHex: number;
  readonly jacketHighlightHex: number;
  readonly shirtHex: number;
  readonly accentHex: number;
  readonly cssHex: string;
  readonly badgeNote: string;
}

export const GUARDIAN_OUTFITS: readonly GuardianOutfitSpec[] = [
  {
    id: 'moss_vest',
    label: 'Canopy Ranger Vest',
    jacketHex: 0x2d6a4f,
    jacketHighlightHex: 0x52b788,
    shirtHex: 0xf4ebd9,
    accentHex: 0xe9a825,
    cssHex: '#2d6a4f',
    badgeNote: 'Standard Whispering Woods field uniform',
  },
  {
    id: 'sunleaf_parka',
    label: 'Sunleaf Field Parka',
    jacketHex: 0xc26d27,
    jacketHighlightHex: 0xf0a84b,
    shirtHex: 0xf8f0e0,
    accentHex: 0x2d6a4f,
    cssHex: '#c26d27',
    badgeNote: 'High-visibility autumn trail gear',
  },
  {
    id: 'brook_tunic',
    label: 'Creekside Explorer',
    jacketHex: 0x236f96,
    jacketHighlightHex: 0x59b2d8,
    shirtHex: 0xf2ece1,
    accentHex: 0xe9a825,
    cssHex: '#236f96',
    badgeNote: 'Waterproof stream-survey tunic',
  },
  {
    id: 'berry_windbreaker',
    label: 'Wildberry Jacket',
    jacketHex: 0x7b3e62,
    jacketHighlightHex: 0xb96c98,
    shirtHex: 0xf5ecd9,
    accentHex: 0x74c69d,
    cssHex: '#7b3e62',
    badgeNote: 'Ridge-climbing conservation windbreaker',
  },
];

export const GUARDIAN_HATS: ReadonlyArray<{
  readonly id: GuardianHatId;
  readonly label: string;
}> = [
  { id: 'ranger_brim', label: 'Ranger Field Hat' },
  { id: 'sprout_beanie', label: 'Sprout Cap' },
  { id: 'acorn_beret', label: 'Acorn Beret' },
  { id: 'none', label: 'No Hat' },
];

export const GUARDIAN_BACKPACKS: ReadonlyArray<{
  readonly id: GuardianBackpackId;
  readonly label: string;
}> = [
  { id: 'field_pack', label: 'Canvas Field Pack' },
  { id: 'seed_satchel', label: 'Botanist Satchel' },
  { id: 'solar_kit', label: 'Solar Trail Kit' },
  { id: 'binoculars_pack', label: 'Wildlife Spotter Pack' },
];

export type PreviewTreeCategory = 'normal' | 'special';

export type FieldGuideTreeGroup =
  'pioneer' | 'canopy' | 'wildlife_shelter' | 'conservation_special';

export type PreviewSpeciesId =
  | 'serviceberry'
  | 'paper_birch'
  | 'white_oak'
  | 'sugar_maple'
  | 'black_cherry'
  | 'eastern_red_cedar'
  | 'american_chestnut'
  | 'eastern_hemlock';

export interface PreviewSeedSpec {
  readonly id: PreviewSpeciesId;
  readonly name: string;
  readonly scientificName: string;
  readonly category: PreviewTreeCategory;
  readonly guideGroup: FieldGuideTreeGroup;
  readonly costTreelings: number;
  readonly role: string;
  readonly description: string;
  readonly unlockNote: string;
  readonly canopyColor: number;
  readonly highlightColor: number;
  readonly trunkColor: number;
  readonly accentColor: number;
  readonly cssSwatch: string;
}

export const TREE_GROUP_LABELS: Readonly<
  Record<FieldGuideTreeGroup, { readonly title: string; readonly subtitle: string }>
> = {
  pioneer: {
    title: 'Pioneer Trees',
    subtitle:
      'Hardy first-wave native species that heal worn soil and shade young sprouts.',
  },
  canopy: {
    title: 'Canopy Giants',
    subtitle:
      'Tall broad-crowned woodland leaders that cool streams and shelter the forest.',
  },
  wildlife_shelter: {
    title: 'Wildlife Food & Shelter',
    subtitle:
      'Berry, fruit, and dense evergreen cover that sustain birds, squirrels, and pollinators.',
  },
  conservation_special: {
    title: 'Conservation / Special Trees',
    subtitle:
      'Iconic refuge trees earned from Conservation Missions or purchased transparently—zero random packs.',
  },
};

export const PREVIEW_SEEDS: readonly PreviewSeedSpec[] = [
  // 1. Pioneer
  {
    id: 'serviceberry',
    name: 'Serviceberry',
    scientificName: 'Amelanchier arborea',
    category: 'normal',
    guideGroup: 'pioneer',
    costTreelings: 20,
    role: 'Pioneer Understory Berry Tree',
    description:
      'Early white spring blossoms and sweet berries that welcome songbirds and woodland turtles.',
    unlockNote: 'Buy directly in Marketplace (20 Treelings)',
    canopyColor: 0x3b8c57,
    highlightColor: 0x79cb8a,
    trunkColor: 0x6b4c35,
    accentColor: 0xe64d6d,
    cssSwatch: '#3b8c57',
  },
  {
    id: 'paper_birch',
    name: 'Paper Birch',
    scientificName: 'Betula papyrifera',
    category: 'normal',
    guideGroup: 'pioneer',
    costTreelings: 25,
    role: 'Pioneer Sunlit Mid-Story',
    description:
      'Bright white peeling bark and airy golden-green leaves that quickly restore open clearings.',
    unlockNote: 'Buy directly in Marketplace (25 Treelings)',
    canopyColor: 0x56a352,
    highlightColor: 0xa4d96c,
    trunkColor: 0xe8e2d5,
    accentColor: 0xd9e89a,
    cssSwatch: '#65b35d',
  },
  // 2. Canopy
  {
    id: 'white_oak',
    name: 'White Oak',
    scientificName: 'Quercus alba',
    category: 'normal',
    guideGroup: 'canopy',
    costTreelings: 45,
    role: 'Keystone Broad Canopy',
    description:
      'Sturdy wide-spreading crown that produces acorns and supports hundreds of native insect and bird species.',
    unlockNote: 'Buy directly in Marketplace (45 Treelings)',
    canopyColor: 0x266b46,
    highlightColor: 0x5eb37a,
    trunkColor: 0x5c3e2b,
    accentColor: 0xd9a13b,
    cssSwatch: '#266b46',
  },
  {
    id: 'sugar_maple',
    name: 'Sugar Maple',
    scientificName: 'Acer saccharum',
    category: 'normal',
    guideGroup: 'canopy',
    costTreelings: 40,
    role: 'Sun-Dappled Shade Canopy',
    description:
      'Dense leafy canopy with warm golden-amber highlights that cools the woodland floor and retains moisture.',
    unlockNote: 'Buy directly in Marketplace (40 Treelings)',
    canopyColor: 0x397d49,
    highlightColor: 0xe9a825,
    trunkColor: 0x5a4334,
    accentColor: 0xf4a261,
    cssSwatch: '#d98a2b',
  },
  // 3. Wildlife Food & Shelter
  {
    id: 'black_cherry',
    name: 'Black Cherry',
    scientificName: 'Prunus serotina',
    category: 'normal',
    guideGroup: 'wildlife_shelter',
    costTreelings: 35,
    role: 'Pollinator & Songbird Feast',
    description:
      'Fragrant spring flower clusters and late-summer cherries that feed dozens of native songbirds and butterflies.',
    unlockNote: 'Buy directly in Marketplace (35 Treelings)',
    canopyColor: 0x32734d,
    highlightColor: 0x7ac78c,
    trunkColor: 0x4b342b,
    accentColor: 0xb8336a,
    cssSwatch: '#9e3864',
  },
  {
    id: 'eastern_red_cedar',
    name: 'Eastern Red Cedar',
    scientificName: 'Juniperus virginiana',
    category: 'normal',
    guideGroup: 'wildlife_shelter',
    costTreelings: 38,
    role: 'Year-Round Evergreen Shelter',
    description:
      'Thick aromatic evergreen boughs and blue berry-like cones offering safe winter nesting and roosting cover.',
    unlockNote: 'Buy directly in Marketplace (38 Treelings)',
    canopyColor: 0x205947,
    highlightColor: 0x4b937b,
    trunkColor: 0x6e4736,
    accentColor: 0x69a9d6,
    cssSwatch: '#205947',
  },
  // 4. Conservation / Special
  {
    id: 'american_chestnut',
    name: 'American Chestnut',
    scientificName: 'Castanea dentata',
    category: 'special',
    guideGroup: 'conservation_special',
    costTreelings: 95,
    role: 'Conservation Heritage Giant',
    description:
      'Once-mighty eastern woodland giant being carefully restored through blight-resistant conservation science.',
    unlockNote: 'Earn via Conservation Missions or buy directly (95 Treelings)',
    canopyColor: 0x1e6649,
    highlightColor: 0x7de0b5,
    trunkColor: 0x543825,
    accentColor: 0xffd166,
    cssSwatch: '#d99e26',
  },
  {
    id: 'eastern_hemlock',
    name: 'Eastern Hemlock',
    scientificName: 'Tsuga canadensis',
    category: 'special',
    guideGroup: 'conservation_special',
    costTreelings: 105,
    role: 'Special Streamside Refuge',
    description:
      'Graceful deep-shade evergreen that keeps forest creeks cool and shelters sensitive protected wildlife.',
    unlockNote: 'Earn via Conservation Missions or buy directly (105 Treelings)',
    canopyColor: 0x185242,
    highlightColor: 0x65c9a8,
    trunkColor: 0x4b3326,
    accentColor: 0xffe066,
    cssSwatch: '#185242',
  },
];

export const PREVIEW_SEEDS_BY_ID: Readonly<Record<PreviewSpeciesId, PreviewSeedSpec>> =
  Object.fromEntries(PREVIEW_SEEDS.map((s) => [s.id, s])) as Record<
    PreviewSpeciesId,
    PreviewSeedSpec
  >;

export interface PreviewBundleSpec {
  readonly id: string;
  readonly name: string;
  readonly costTreelings: number;
  readonly savingsText: string;
  readonly description: string;
  readonly contents: ReadonlyArray<{
    readonly speciesId: PreviewSpeciesId;
    readonly quantity: number;
  }>;
}

export const PREVIEW_BUNDLES: readonly PreviewBundleSpec[] = [
  {
    id: 'woodland_starter_pack',
    name: 'Woodland Pioneer & Canopy Pack',
    costTreelings: 75,
    savingsText: 'Save 15 Treelings • 100% Transparent',
    description: 'Guaranteed Pioneer + Canopy trio—never randomized.',
    contents: [
      { speciesId: 'serviceberry', quantity: 1 },
      { speciesId: 'paper_birch', quantity: 1 },
      { speciesId: 'white_oak', quantity: 1 },
    ],
  },
  {
    id: 'wildlife_habitat_pack',
    name: 'Wildlife Food & Shelter Pack',
    costTreelings: 100,
    savingsText: 'Save 13 Treelings • 100% Transparent',
    description: 'Guaranteed Sugar Maple, Black Cherry, and Eastern Red Cedar.',
    contents: [
      { speciesId: 'sugar_maple', quantity: 1 },
      { speciesId: 'black_cherry', quantity: 1 },
      { speciesId: 'eastern_red_cedar', quantity: 1 },
    ],
  },
  {
    id: 'sanctuary_refuge_pack',
    name: 'Conservation Refuge Pack',
    costTreelings: 175,
    savingsText: 'Save 25 Treelings • 100% Transparent',
    description:
      'Guaranteed American Chestnut and Eastern Hemlock to create protected wildlife refuge.',
    contents: [
      { speciesId: 'american_chestnut', quantity: 1 },
      { speciesId: 'eastern_hemlock', quantity: 1 },
    ],
  },
];

/**
 * Wide freeform connected landscape forest dimensions (pixels in world space).
 * Supports smooth 2D drag panning across all 6 connected zones.
 */
export const GUARDIAN_WORLD_WIDTH = 2800;
export const GUARDIAN_WORLD_HEIGHT = 1760;

export const GUARDIAN_TOTAL_ZONES = 6;
export const GUARDIAN_TOTAL_SPACES = 60;

/** Exact per-tree watering cooldown: 30 seconds after each watering. */
export const PREVIEW_WATER_COOLDOWN_MS = 30_000;
export const PREVIEW_MAX_WATERINGS = 25;
export const PREVIEW_WATERINGS_PER_STAGE = 5;

/** Exact active-play interval between Ranger Alerts once protected assets exist: 5 minutes. */
export const RANGER_ALERT_INTERVAL_MS = 5 * 60 * 1000; // 300,000 ms
export const RANGER_ALERT_WARNING_SEC = 25;

export type PreviewObstacleKind = 'brush' | 'stump' | 'rocks' | 'fallen_wood';

export type WoodlandZoneId =
  | 'forest_edge'
  | 'fern_hollow'
  | 'creekside_refuge'
  | 'wildflower_glade'
  | 'oak_ridge'
  | 'deep_woodland_sanctuary';

export interface WoodlandZoneSpec {
  readonly id: WoodlandZoneId;
  readonly order: number;
  readonly name: string;
  readonly subtitle: string;
  readonly badgeTitle: string;
  readonly centerX: number;
  readonly centerY: number;
  readonly terrainTint: number;
  readonly accentCss: string;
}

export const WOODLAND_ZONES: readonly WoodlandZoneSpec[] = [
  {
    id: 'forest_edge',
    order: 1,
    name: 'Forest Edge',
    subtitle: 'Sunlit clearing beside the Ranger Outpost & Nursery Stand',
    badgeTitle: 'Edge Restorer',
    centerX: 490,
    centerY: 560,
    terrainTint: 0x8db861,
    accentCss: '#4c956c',
  },
  {
    id: 'fern_hollow',
    order: 2,
    name: 'Fern Hollow',
    subtitle: 'Cool shaded mossy bowl carpeted with forest ferns and nurse logs',
    badgeTitle: 'Fern Steward',
    centerX: 520,
    centerY: 1270,
    terrainTint: 0x2f7546,
    accentCss: '#2d6a4f',
  },
  {
    id: 'creekside_refuge',
    order: 3,
    name: 'Creekside Refuge',
    subtitle: 'Winding woodland stream, stepping stones, and turtle basking bank',
    badgeTitle: 'Watershed Keeper',
    centerX: 1390,
    centerY: 1250,
    terrainTint: 0x3b8c7c,
    accentCss: '#236f96',
  },
  {
    id: 'wildflower_glade',
    order: 4,
    name: 'Wildflower Glade',
    subtitle: 'Bright pollinator meadow bursting with native woodland blossoms',
    badgeTitle: 'Pollinator Ally',
    centerX: 1390,
    centerY: 510,
    terrainTint: 0x7cb85a,
    accentCss: '#d99b26',
  },
  {
    id: 'oak_ridge',
    order: 5,
    name: 'Oak Ridge',
    subtitle: 'Elevated granite boulder ridge and sunlit canopy overlook',
    badgeTitle: 'Canopy Climber',
    centerX: 2240,
    centerY: 520,
    terrainTint: 0x757f5d,
    accentCss: '#8c6239',
  },
  {
    id: 'deep_woodland_sanctuary',
    order: 6,
    name: 'Deep Woodland Sanctuary',
    subtitle: 'Quiet old-growth spring pond and protected wildlife refuge',
    badgeTitle: 'Sanctuary Guardian',
    centerX: 2260,
    centerY: 1260,
    terrainTint: 0x1d5c3d,
    accentCss: '#1b4332',
  },
];

export const WOODLAND_ZONES_BY_ID: Readonly<Record<WoodlandZoneId, WoodlandZoneSpec>> =
  Object.fromEntries(WOODLAND_ZONES.map((z) => [z.id, z])) as Record<
    WoodlandZoneId,
    WoodlandZoneSpec
  >;

export interface PreviewPlotNode {
  readonly id: string;
  readonly index: number; // 1..60
  readonly zoneId: WoodlandZoneId;
  readonly zoneName: string;
  readonly label: string;
  readonly worldX: number;
  readonly worldY: number;
  readonly scale: number;
  readonly obstacle: PreviewObstacleKind;
}

/**
 * Hand-crafted organic freeform coordinates (NOT a grid!) for all 60 spaces:
 * 10 natural clearing spaces per zone curving around paths, streams, ponds, and ridges.
 */
const ZONE_SPACE_OFFSETS: Readonly<
  Record<WoodlandZoneId, ReadonlyArray<readonly [number, number, PreviewObstacleKind]>>
> = {
  forest_edge: [
    [-255, -20, 'brush'],
    [-105, 55, 'stump'],
    [70, -10, 'fallen_wood'],
    [225, 40, 'rocks'],
    [-280, 155, 'stump'],
    [-125, 225, 'brush'],
    [45, 165, 'rocks'],
    [215, 200, 'fallen_wood'],
    [-40, 315, 'brush'],
    [160, 330, 'stump'],
  ],
  fern_hollow: [
    [-295, -145, 'fallen_wood'],
    [-120, -185, 'brush'],
    [75, -135, 'stump'],
    [245, -165, 'rocks'],
    [-265, 25, 'brush'],
    [-85, 5, 'fallen_wood'],
    [115, 45, 'brush'],
    [265, 10, 'stump'],
    [-165, 185, 'rocks'],
    [55, 210, 'fallen_wood'],
  ],
  creekside_refuge: [
    [-315, -160, 'rocks'],
    [-145, -125, 'brush'],
    [45, -175, 'fallen_wood'],
    [255, -140, 'stump'],
    [-280, 35, 'brush'],
    [-110, 85, 'rocks'],
    [145, 30, 'fallen_wood'],
    [295, 70, 'brush'],
    [-190, 225, 'stump'],
    [80, 215, 'rocks'],
  ],
  wildflower_glade: [
    [-300, -140, 'brush'],
    [-130, -175, 'stump'],
    [65, -120, 'brush'],
    [245, -160, 'fallen_wood'],
    [-250, 30, 'rocks'],
    [-65, 10, 'brush'],
    [120, 55, 'stump'],
    [275, 25, 'brush'],
    [-145, 195, 'fallen_wood'],
    [95, 215, 'rocks'],
  ],
  oak_ridge: [
    [-285, -150, 'rocks'],
    [-105, -185, 'fallen_wood'],
    [80, -140, 'rocks'],
    [255, -165, 'stump'],
    [-255, 30, 'stump'],
    [-60, 15, 'rocks'],
    [125, 50, 'fallen_wood'],
    [290, 15, 'brush'],
    [-150, 195, 'rocks'],
    [105, 210, 'stump'],
  ],
  deep_woodland_sanctuary: [
    [-295, -145, 'fallen_wood'],
    [-115, -180, 'brush'],
    [85, -135, 'stump'],
    [260, -155, 'fallen_wood'],
    [-270, 25, 'rocks'],
    [-85, 60, 'brush'],
    [160, 15, 'fallen_wood'],
    [295, 70, 'stump'],
    [-170, 210, 'brush'],
    [85, 225, 'rocks'],
  ],
};

function buildFreeformPlots(): readonly PreviewPlotNode[] {
  const list: PreviewPlotNode[] = [];
  let idx = 1;
  for (const zone of WOODLAND_ZONES) {
    const offsets = ZONE_SPACE_OFFSETS[zone.id];
    for (let i = 0; i < offsets.length; i += 1) {
      const tuple = offsets[i];
      if (!tuple) continue;
      const [dx, dy, obstacle] = tuple;
      const id = `gp_${String(idx).padStart(2, '0')}`;
      list.push({
        id,
        index: idx,
        zoneId: zone.id,
        zoneName: zone.name,
        label: `${zone.name} Clearing ${i + 1}`,
        worldX: zone.centerX + dx,
        worldY: zone.centerY + dy,
        scale: 0.94 + ((idx * 7) % 13) * 0.01,
        obstacle,
      });
      idx += 1;
    }
  }
  return list;
}

export const PREVIEW_PLOTS: readonly PreviewPlotNode[] = buildFreeformPlots();

export const PREVIEW_PLOTS_BY_ID: Readonly<Record<string, PreviewPlotNode>> =
  Object.fromEntries(PREVIEW_PLOTS.map((p) => [p.id, p]));

export type PreviewGrowthStage = 1 | 2 | 3 | 4 | 5;

export const PREVIEW_STAGE_NAMES: Readonly<Record<PreviewGrowthStage, string>> = {
  1: 'Seedling',
  2: 'Sprout',
  3: 'Sapling',
  4: 'Young Tree',
  5: 'Mature Tree',
};

/** Exact stage mapping: 0–4 Stage 1, 5–9 Stage 2, 10–14 Stage 3, 15–19 Stage 4, 20–25 Stage 5 mature. */
export function derivePreviewStage(waterings: number): PreviewGrowthStage {
  const clamped = Math.max(0, Math.min(PREVIEW_MAX_WATERINGS, Math.floor(waterings)));
  if (clamped >= 20) return 5;
  if (clamped >= 15) return 4;
  if (clamped >= 10) return 3;
  if (clamped >= 5) return 2;
  return 1;
}

export type WildlifeGuideCategory = 'visitors' | 'residents' | 'protected';

export interface PreviewAnimalSpec {
  readonly id: string;
  readonly name: string;
  readonly scientificName: string;
  readonly guideCategory: WildlifeGuideCategory;
  readonly conservationBadge: string;
  readonly zoneId: WoodlandZoneId;
  readonly role: string;
  readonly habitatFact: string;
  readonly trustReason: string;
  readonly homeWorldX: number;
  readonly homeWorldY: number;
}

export const WILDLIFE_CATEGORY_LABELS: Readonly<
  Record<WildlifeGuideCategory, { readonly title: string; readonly unlockNote: string }>
> = {
  visitors: {
    title: 'Woodland Visitors',
    unlockNote:
      'Arrive once 15 mature normal trees provide blossoms, insects, and perches.',
  },
  residents: {
    title: 'Forest Residents',
    unlockNote:
      'Move in after 15 mature normal trees create year-round food and nesting shelter.',
  },
  protected: {
    title: 'Protected Species',
    unlockNote:
      'Eligible after 10 mature Conservation/Special trees plus restored woodland habitat.',
  },
};

export const PREVIEW_ANIMALS: readonly PreviewAnimalSpec[] = [
  {
    id: 'eastern_bluebird',
    name: 'Eastern Bluebird',
    scientificName: 'Sialia sialis',
    guideCategory: 'visitors',
    conservationBadge: 'Woodland Visitor',
    zoneId: 'wildflower_glade',
    role: 'Insect Catcher & Berry Eater',
    habitatFact:
      'Bluebirds perch along sunlit forest edges and nest in tree cavities near open wildflower clearings.',
    trustReason:
      'Arrives after 15 mature normal trees create safe edge perches and berries.',
    homeWorldX: 1290,
    homeWorldY: 425,
  },
  {
    id: 'monarch_butterfly',
    name: 'Migratory Monarch',
    scientificName: 'Danaus plexippus plexippus',
    guideCategory: 'visitors',
    conservationBadge: 'Pollinator Visitor',
    zoneId: 'wildflower_glade',
    role: 'Long-Distance Pollinator',
    habitatFact:
      'Migratory monarchs rely on sunlit wildflower glades for nectar and sheltered branches to roost.',
    trustReason:
      'Arrives after 15 mature normal trees shelter blooming forest wildflowers.',
    homeWorldX: 1495,
    homeWorldY: 565,
  },
  {
    id: 'gray_squirrel',
    name: 'Eastern Gray Squirrel',
    scientificName: 'Sciurus carolinensis',
    guideCategory: 'residents',
    conservationBadge: 'Forest Resident',
    zoneId: 'oak_ridge',
    role: 'Accidental Oak Planter',
    habitatFact:
      'Forgotten buried acorns and chestnuts sprout into the next generation of tall ridge oaks.',
    trustReason:
      'Moves into Oak Ridge after 15 mature normal trees form a connected canopy.',
    homeWorldX: 2150,
    homeWorldY: 470,
  },
  {
    id: 'cottontail_rabbit',
    name: 'Eastern Cottontail',
    scientificName: 'Sylvilagus floridanus',
    guideCategory: 'residents',
    conservationBadge: 'Forest Resident',
    zoneId: 'fern_hollow',
    role: 'Understory Browser',
    habitatFact:
      'Rabbits shelter beneath dense fern fronds, fallen logs, and Serviceberry thickets.',
    trustReason: 'Settles in Fern Hollow once 15 mature normal trees create quiet cover.',
    homeWorldX: 465,
    homeWorldY: 1220,
  },
  {
    id: 'eastern_box_turtle',
    name: 'Eastern Box Turtle',
    scientificName: 'Terrapene carolina',
    guideCategory: 'protected',
    conservationBadge: 'IUCN Vulnerable (VU)',
    zoneId: 'creekside_refuge',
    role: 'Berry Seed Disperser',
    habitatFact:
      'Eastern Box Turtles eat woodland berries and mushrooms near cool shaded creeks, helping native seeds sprout.',
    trustReason:
      'Protected species returning once 10 mature Special trees and creekside cover form safe refuge.',
    homeWorldX: 1365,
    homeWorldY: 1290,
  },
  {
    id: 'red_wolf',
    name: 'Red Wolf',
    scientificName: 'Canis rufus',
    guideCategory: 'protected',
    conservationBadge: 'IUCN Critically Endangered (CR)',
    zoneId: 'deep_woodland_sanctuary',
    role: 'Apex Ecosystem Balancer',
    habitatFact:
      'One of the world’s rarest native woodland canids; relies on quiet, connected old-growth sanctuary habitat.',
    trustReason:
      'Protected sanctuary species welcomed by 10 mature Special trees in Deep Woodland Sanctuary.',
    homeWorldX: 2245,
    homeWorldY: 1210,
  },
];

export interface DiscoveryCollectibleSpec {
  readonly id: string;
  readonly name: string;
  readonly zoneId: WoodlandZoneId;
  readonly icon: string;
  readonly fact: string;
  readonly unlockTreesInZone: number;
}

export const DISCOVERY_COLLECTIBLES: readonly DiscoveryCollectibleSpec[] = [
  {
    id: 'acorn_cap',
    name: 'White Oak Acorn Cap',
    zoneId: 'forest_edge',
    icon: '🌰',
    fact: 'A single mature White Oak can drop thousands of nutrient-rich acorns for woodland wildlife.',
    unlockTreesInZone: 2,
  },
  {
    id: 'fern_pressing',
    name: 'Cinnamon Fern Frond',
    zoneId: 'fern_hollow',
    icon: '🌿',
    fact: 'Forest ferns hold damp soil in place and shade tiny tree seedlings from harsh midday sun.',
    unlockTreesInZone: 2,
  },
  {
    id: 'river_pebble',
    name: 'Smooth Creek Quartz',
    zoneId: 'creekside_refuge',
    icon: '🪨',
    fact: 'Tree roots along creek banks filter runoff so woodland streams stay cold and crystal clear.',
    unlockTreesInZone: 2,
  },
  {
    id: 'monarch_sketch',
    name: 'Pollinator Field Sketch',
    zoneId: 'wildflower_glade',
    icon: '🦋',
    fact: 'Wildflower glades give migrating butterflies vital nectar stopovers across hundreds of miles.',
    unlockTreesInZone: 2,
  },
  {
    id: 'ridge_lichen',
    name: 'Golden Ridge Lichen',
    zoneId: 'oak_ridge',
    icon: '✨',
    fact: 'Healthy leafy lichens only thrive where forest air is clean and free from heavy pollution.',
    unlockTreesInZone: 2,
  },
  {
    id: 'chestnut_bur',
    name: 'Heritage Chestnut Bur',
    zoneId: 'deep_woodland_sanctuary',
    icon: '🏆',
    fact: 'Conservation scientists are restoring blight-tolerant American Chestnuts back into eastern forests.',
    unlockTreesInZone: 2,
  },
];

export interface ConservationMissionSpec {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly rewardTreelings: number;
  readonly rewardSpecialSeed?: PreviewSpeciesId;
}

export const CONSERVATION_MISSIONS: readonly ConservationMissionSpec[] = [
  {
    id: 'mission_clear_5',
    title: 'Clear 5 Natural Obstacles',
    description:
      'Use your free Shovel to clear 5 brush, stump, rock, or fallen-wood spaces.',
    rewardTreelings: 45,
    rewardSpecialSeed: 'american_chestnut',
  },
  {
    id: 'mission_plant_3_groups',
    title: 'Plant Diverse Forest Layers',
    description:
      'Plant at least 1 Pioneer, 1 Canopy, and 1 Wildlife Food & Shelter tree.',
    rewardTreelings: 60,
    rewardSpecialSeed: 'eastern_hemlock',
  },
  {
    id: 'mission_reach_15_normal',
    title: 'Welcome Woodland Wildlife',
    description: 'Grow 15 mature normal trees so woodland visitors and residents return.',
    rewardTreelings: 90,
    rewardSpecialSeed: 'american_chestnut',
  },
  {
    id: 'mission_protect_sanctuary',
    title: 'Defend the Sanctuary',
    description: 'Successfully complete a Rapid Ranger Challenge during a Ranger Alert.',
    rewardTreelings: 50,
    rewardSpecialSeed: 'eastern_hemlock',
  },
];

export interface MiniGamePreviewCard {
  readonly id: string;
  readonly title: string;
  readonly badge: string;
  readonly tagline: string;
  readonly howItWorks: string;
  readonly rewardNote: string;
  readonly accentColor: string;
}

export const MINIGAME_PREVIEW_CARDS: readonly MiniGamePreviewCard[] = [
  {
    id: 'nature_scramble',
    title: 'Nature Scramble',
    badge: 'Word Puzzle',
    tagline: 'Unscramble real forest & wildlife vocabulary.',
    howItWorks:
      'Tap or rearrange letter tiles to reveal ecology terms like CANOPY, WATERSHED, and POLLINATOR with friendly clues.',
    rewardNote: 'Earn +20 to +45 Treelings per round',
    accentColor: '#3b8c57',
  },
  {
    id: 'nature_trivia',
    title: 'Nature Trivia',
    badge: 'Conservation Quiz',
    tagline: 'Answer fun, science-checked nature questions.',
    howItWorks:
      '5 curated offline questions per round with immediate educational explanations and cited ecology facts.',
    rewardNote: 'Earn +15 to +55 Treelings per round',
    accentColor: '#236f96',
  },
  {
    id: 'wildlife_matching',
    title: 'Wildlife Matching',
    badge: 'Habitat Pairs',
    tagline: 'Match animals to food, tracks, habitats, and roles.',
    howItWorks:
      'Flip illustrated cards to pair Eastern Box Turtles with woodland berries, Bluebirds with edge cavities, and more.',
    rewardNote: 'Earn +25 to +50 Treelings per board',
    accentColor: '#c26d27',
  },
  {
    id: 'canopy_climb',
    title: 'Canopy Climb',
    badge: 'Curated Vocabulary',
    tagline: 'Name real forest species to climb higher up the canopy!',
    howItWorks:
      'Type any valid nature answer for a prompt. Curated specialist answers climb extra branches—100% deterministic offline.',
    rewardNote: 'Earn +30 to +60 Treelings per climb',
    accentColor: '#7b3e62',
  },
];

export interface RangerQuizQuestion {
  readonly id: string;
  readonly prompt: string;
  readonly choices: readonly [string, string, string];
  readonly correctIndex: 0 | 1 | 2;
  readonly explanation: string;
}

/** 3-Question Rapid Ranger Challenge (score >= 2/3 protects asset + awards +50 Treelings). */
export const RAPID_RANGER_QUESTIONS: readonly RangerQuizQuestion[] = [
  {
    id: 'rrc_1',
    prompt:
      'Why is removing a single wild Eastern Box Turtle from its forest home harmful?',
    choices: [
      'Box turtles have tiny home ranges and often spend decades searching to return.',
      'Box turtles prefer living in swimming pools.',
      'Box turtles fly south every winter.',
    ],
    correctIndex: 0,
    explanation:
      'Box turtles bond deeply with their home forest patch; keeping them wild protects the whole local population.',
  },
  {
    id: 'rrc_2',
    prompt:
      'How do mature Eastern Hemlocks and White Oaks protect nearby creeks from illegal logging damage?',
    choices: [
      'They stop all rain from touching the soil.',
      'Their roots anchor stream banks and shade the water so fish and turtles stay cool.',
      'They turn freshwater creeks into saltwater.',
    ],
    correctIndex: 1,
    explanation:
      'Intact streamside trees filter muddy runoff and keep woodland creeks cool and oxygen-rich.',
  },
  {
    id: 'rrc_3',
    prompt:
      'What is the safest, smartest action when a Forest Guardian spots illegal logging or poaching?',
    choices: [
      'Alert wildlife rangers immediately and guide animals toward sheltered cover.',
      'Chase strangers alone at night without telling anyone.',
      'Cut down neighboring trees first.',
    ],
    correctIndex: 0,
    explanation:
      'Real conservation relies on quick reporting, protected corridors, and community stewardship.',
  },
];

/** 5-Question Recovery Challenge (score >= 3/5 safely returns a stolen animal or special tree). */
export const RECOVERY_QUESTIONS: readonly RangerQuizQuestion[] = [
  {
    id: 'rec_1',
    prompt:
      'Step 1 — Following the Trail: Which clue helps rangers track where a protected turtle or tree was moved?',
    choices: [
      'Fresh tire ruts, broken twigs, and disturbed moss along the trail edge.',
      'Counting clouds in the sky.',
      'Listening for ocean waves.',
    ],
    correctIndex: 0,
    explanation:
      'Field rangers read disturbed moss, tracks, and broken branches to locate missing wildlife quickly.',
  },
  {
    id: 'rec_2',
    prompt:
      'Step 2 — Checking Safe Habitat: What does a recovering Eastern Box Turtle need right away?',
    choices: [
      'Loud traffic and dry pavement.',
      'Shaded damp leaf litter, clean water access, and native berries.',
      'Bright spotlights all night.',
    ],
    correctIndex: 1,
    explanation:
      'Moist leaf litter, cool shade, and native berry plants help rescued woodland turtles stay hydrated and safe.',
  },
  {
    id: 'rec_3',
    prompt:
      'Step 3 — Healing Tree Roots: When replanting a rescued special sapling, what protects its roots?',
    choices: [
      'Packing cool damp soil and organic mulch gently around the root crown.',
      'Leaving its bare roots exposed in hot sun.',
      'Pouring salty water on the leaves.',
    ],
    correctIndex: 0,
    explanation:
      'Moist soil and natural leaf mulch keep roots insulated so a rescued tree can rebound smoothly.',
  },
  {
    id: 'rec_4',
    prompt:
      'Step 4 — Strengthening the Corridor: Why do diverse native trees make a sanctuary harder to harm?',
    choices: [
      'Multiple canopy layers create hidden shelter, food webs, and natural windbreaks.',
      'Diverse trees make the forest invisible.',
      'Only one species of tree can grow in a forest.',
    ],
    correctIndex: 0,
    explanation:
      'Biodiverse forests with Pioneer, Canopy, and Special trees recover far faster from disturbances.',
  },
  {
    id: 'rec_5',
    prompt:
      'Step 5 — Welcoming Home: Once the protected asset is safely back, what keeps Whispering Woods secure?',
    choices: [
      'Never checking the forest again.',
      'Ongoing ranger patrols, clear sanctuary signs, and community conservation care.',
      'Removing all wildflowers and streams.',
    ],
    correctIndex: 1,
    explanation:
      'Community stewardship and regular monitoring ensure protected species thrive for generations.',
  },
];

export interface WorldMapBiomeTeaser {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly status: 'active' | 'locked';
  readonly teaserFact: string;
  readonly unlockHint: string;
  readonly gradientCss: string;
}

export function isPortraitPhoneViewport(width: number, height: number): boolean {
  return width < 768 && height > width;
}

export const WORLD_MAP_BIOMES: readonly WorldMapBiomeTeaser[] = [
  {
    id: 'whispering_woods',
    name: 'Whispering Woods',
    subtitle: 'Temperate Deciduous Sanctuary • 6 Connected Zones',
    status: 'active',
    teaserFact:
      '60 organic restoration spaces spanning Forest Edge, Fern Hollow, Creekside Refuge, Wildflower Glade, Oak Ridge, and Deep Woodland Sanctuary.',
    unlockHint: 'Active Landscape Exploration',
    gradientCss: 'linear-gradient(135deg, #2d6a4f 0%, #52b788 100%)',
  },
  {
    id: 'emerald_rainforest',
    name: 'Emerald Canopy Rainforest',
    subtitle: 'Tropical Multi-Layer Sanctuary',
    status: 'locked',
    teaserFact:
      'Towering kapok trees, misty waterfalls, and bright macaws waiting in future chapters.',
    unlockHint: 'Future Expansion Teaser',
    gradientCss: 'linear-gradient(135deg, #1b4332 0%, #2a9d8f 100%)',
  },
  {
    id: 'tidal_mangroves',
    name: 'Sunlit Mangrove Coast',
    subtitle: 'Coastal Nursery Ecosystem',
    status: 'locked',
    teaserFact:
      'Tangled salt-tolerant roots shelter sea turtles, herons, and coastal coral reefs.',
    unlockHint: 'Future Expansion Teaser',
    gradientCss: 'linear-gradient(135deg, #1d5b79 0%, #468b97 100%)',
  },
];
