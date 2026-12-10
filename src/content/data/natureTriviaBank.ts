import { validateTriviaBank, type TriviaQuestionRecord } from '../schemas/triviaSchema';

/**
 * 30 curated, scientifically accurate, child-friendly Nature Trivia questions
 * evenly covering all 6 required categories (5 questions per category)
 * with balanced correctIndex distribution across choices A–D (0–3).
 * Bundled 100% locally for zero-network offline gameplay.
 */
export const NATURE_TRIVIA_BANK_RAW: readonly TriviaQuestionRecord[] = [
  // =========================================================================
  // 1. FOREST ECOSYSTEMS (5)
  // =========================================================================
  {
    id: 'triv_eco_01',
    category: 'forest_ecosystems',
    difficulty: 'easy',
    prompt:
      'What is the leafy top layer formed by the tallest tree crowns in a forest called?',
    choices: ['The bedrock', 'The canopy', 'The trench', 'The meadow'],
    correctIndex: 1,
    explanation:
      'The forest canopy is formed by mature tree crowns and filters sunlight while sheltering birds, insects, and mammals.',
    sourceTitle: 'USDA Forest Service — Forest Ecology & Canopy Structure',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_eco_02',
    category: 'forest_ecosystems',
    difficulty: 'easy',
    prompt:
      'What important job do decomposers like fungi, earthworms, and beetles perform on the forest floor?',
    choices: [
      'They stop rain from reaching tree roots',
      'They push rocks out of streams',
      'They turn fallen leaves and wood back into rich soil nutrients',
      'They freeze woodland soil in summer',
    ],
    correctIndex: 2,
    explanation:
      'Decomposers break down dead leaves and logs into humus and minerals that living trees absorb through their roots.',
    sourceTitle: 'National Park Service — Forest Floor Decomposers',
    sourceRef: 'https://www.nps.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_eco_03',
    category: 'forest_ecosystems',
    difficulty: 'medium',
    prompt: 'What is a "riparian zone" in a woodland ecosystem?',
    choices: [
      'A dry rocky mountaintop above the treeline',
      'A cave system deep underground',
      'An open parking lot beside a park',
      'The vegetated strip of land directly alongside a stream, river, or wetland',
    ],
    correctIndex: 3,
    explanation:
      'Riparian zones border waterways, where tree roots hold soil in place, cool the water with shade, and filter runoff.',
    sourceTitle: 'U.S. Environmental Protection Agency (EPA) — Riparian Buffers',
    sourceRef: 'https://www.epa.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_eco_04',
    category: 'forest_ecosystems',
    difficulty: 'medium',
    prompt: 'How do tree roots help protect woodland streams after heavy rainfall?',
    choices: [
      'Roots anchor soil and slow muddy runoff before it washes into the water',
      'Roots drain all the water out of the stream permanently',
      'Roots heat the water so algae grows faster',
      'Roots block fish from swimming upstream',
    ],
    correctIndex: 0,
    explanation:
      'Living root networks stabilize stream banks, soak up stormwater, and trap sediment so streams stay clear for aquatic life.',
    sourceTitle: 'USDA Forest Service — Forests to Faucets Watershed Protection',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_eco_05',
    category: 'forest_ecosystems',
    difficulty: 'hard',
    prompt: 'How do mycorrhizal fungi underground help forest trees survive?',
    choices: [
      'They cut off tree roots so trees stop growing taller',
      'They connect to tree roots and help trees absorb water and soil nutrients in exchange for sugars',
      'They replace sunlight during winter months',
      'They turn tree bark into solid stone',
    ],
    correctIndex: 1,
    explanation:
      'Mycorrhizal fungi form a mutualistic partnership with tree roots, dramatically increasing water and phosphorus uptake.',
    sourceTitle: 'USDA Forest Service — Mycorrhizae and Forest Health',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },

  // =========================================================================
  // 2. BIODIVERSITY (5)
  // =========================================================================
  {
    id: 'triv_bio_01',
    category: 'biodiversity',
    difficulty: 'easy',
    prompt: 'What does the word "biodiversity" mean?',
    choices: [
      'Planting only one kind of fast-growing tree everywhere',
      'Measuring how tall a single tree trunk grows',
      'The variety of living plants, animals, fungi, and microbes in an ecosystem',
      'Counting the number of benches in a forest park',
    ],
    correctIndex: 2,
    explanation:
      'Biodiversity includes the variety of species, habitats, and genes that work together to keep an ecosystem resilient.',
    sourceTitle: 'National Park Service — Biodiversity Overview',
    sourceRef: 'https://www.nps.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_bio_02',
    category: 'biodiversity',
    difficulty: 'easy',
    prompt:
      'Why is a forest with many native tree species healthier than a monoculture of just one species?',
    choices: [
      'One species always blocks all rain from entering the soil',
      'Diverse forests never need water or sunlight',
      'Only one species of animal can live near each tree',
      'A single pest or disease cannot wipe out the whole forest, and more wildlife find food and shelter',
    ],
    correctIndex: 3,
    explanation:
      'Species diversity builds natural resilience against pests, diseases, and extreme weather while providing varied habitats.',
    sourceTitle: 'USDA Forest Service — Forest Biodiversity and Resilience',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_bio_03',
    category: 'biodiversity',
    difficulty: 'medium',
    prompt:
      'Why do healthy woodlands need understory shrubs, mid-story trees, AND tall canopy trees?',
    choices: [
      'Different wildlife species nest, hide, and forage at different vertical heights',
      'Understory shrubs exist only to make forest trails look tidy',
      'Canopy trees cannot produce leaves without shrubs touching them',
      'Mid-story trees scare away all insects',
    ],
    correctIndex: 0,
    explanation:
      'Vertical structural diversity creates distinct microhabitats—from ground-foraging turtles to high-nesting owls and songbirds.',
    sourceTitle: 'U.S. Fish & Wildlife Service — Forest Habitat Layers',
    sourceRef: 'https://www.fws.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_bio_04',
    category: 'biodiversity',
    difficulty: 'medium',
    prompt: 'What is a "keystone species" in an ecosystem?',
    choices: [
      'The heaviest rock resting at the bottom of a river',
      'A species whose role strongly shapes the whole ecosystem and supports many other organisms',
      'Any animal that lives exclusively inside a zoo',
      'A non-native plant that crowds out local wildflowers',
    ],
    correctIndex: 1,
    explanation:
      'Keystone species—like oaks providing acorns and caterpillar food, or beavers creating wetlands—have an outsized positive effect on biodiversity.',
    sourceTitle: 'National Park Service — Keystone Species Education',
    sourceRef: 'https://www.nps.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_bio_05',
    category: 'biodiversity',
    difficulty: 'hard',
    prompt:
      'Why are native pollinators like native bees and butterflies vital to forest biodiversity?',
    choices: [
      'They eat tree bark to keep trunks thin',
      'They stop leaves from falling during autumn',
      'They transfer pollen so native shrubs, wildflowers, and fruiting trees can produce seeds and berries',
      'They filter salt out of freshwater streams',
    ],
    correctIndex: 2,
    explanation:
      'Pollination enables flowering shrubs like Serviceberry and forest wildflowers to produce seeds and fruit that feed birds and mammals.',
    sourceTitle: 'U.S. Fish & Wildlife Service — Pollinators',
    sourceRef: 'https://www.fws.gov/',
    reviewedDate: '2026-12-09',
  },

  // =========================================================================
  // 3. NATIVE TREES AND HABITATS (5)
  // =========================================================================
  {
    id: 'triv_tree_01',
    category: 'native_trees_habitats',
    difficulty: 'easy',
    prompt:
      'Which woodland understory shrub blooms early in spring for pollinators and produces summer berries for turtles and songbirds?',
    choices: ['Cactus', 'Kelp', 'Bamboo', 'Serviceberry'],
    correctIndex: 3,
    explanation:
      'Native Serviceberry (Amelanchier arborea) offers early spring nectar for bees and nutritious berries in early summer.',
    sourceTitle: 'USDA Forest Service — Plant Guide: Amelanchier arborea',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_tree_02',
    category: 'native_trees_habitats',
    difficulty: 'easy',
    prompt: 'Why are native White Oak trees especially valuable to woodland wildlife?',
    choices: [
      'Their acorns feed mammals and birds, and their leaves support hundreds of native caterpillar species',
      'They grow underwater in the middle of deep lakes',
      'They produce no shade so soil dries out quickly',
      'Animals cannot climb oak bark',
    ],
    correctIndex: 0,
    explanation:
      'Oaks are powerhouse native canopy trees that provide high-energy acorns, nesting branches, and abundant insect food for baby birds.',
    sourceTitle: 'USDA Forest Service — Silvics of North America: Quercus alba',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_tree_03',
    category: 'native_trees_habitats',
    difficulty: 'medium',
    prompt:
      'How do fast-growing native pioneer trees like Paper Birch help damaged clearings recover?',
    choices: [
      'They prevent any other plant from ever sprouting nearby',
      'They quickly establish shade and stabilize soil, creating shelter for slower-growing canopy trees',
      'They require frozen permafrost year-round',
      'They only survive in saltwater marshes',
    ],
    correctIndex: 1,
    explanation:
      'Pioneer species colonize open sunlit ground rapidly, rebuilding shade and organic leaf litter during forest succession.',
    sourceTitle: 'USDA Forest Service — Silvics of North America: Betula papyrifera',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_tree_04',
    category: 'native_trees_habitats',
    difficulty: 'medium',
    prompt:
      'Why does planting a tree in its preferred soil and moisture zone help it thrive?',
    choices: [
      'Trees cannot grow roots unless planted in concrete',
      'All trees prefer standing floodwater regardless of species',
      'Each species evolved root and leaf traits adapted to specific drainage, moisture, and sunlight conditions',
      'Soil zones only change the color of tree flowers',
    ],
    correctIndex: 2,
    explanation:
      'Matching native species to upland, fertile loam, or riparian zones lowers plant stress and speeds healthy establishment.',
    sourceTitle: 'USDA Forest Service — Site Selection and Tree Planting',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_tree_05',
    category: 'native_trees_habitats',
    difficulty: 'hard',
    prompt:
      'Why do wildlife biologists often leave safe dead standing trees ("snags") in a natural woodland?',
    choices: [
      'Snags generate artificial electricity for nearby trails',
      'Snags are the only plants that perform photosynthesis',
      'Snags scare away all woodland predators',
      'Woodpeckers, owls, bats, and native bees use tree cavities in snags for nesting and shelter',
    ],
    correctIndex: 3,
    explanation:
      'Standing deadwood provides critical nesting cavities and insect foraging sites for dozens of native forest wildlife species.',
    sourceTitle: 'U.S. Fish & Wildlife Service — Deadwood and Cavity-Nesting Wildlife',
    sourceRef: 'https://www.fws.gov/',
    reviewedDate: '2026-12-09',
  },

  // =========================================================================
  // 4. WILDLIFE (5)
  // =========================================================================
  {
    id: 'triv_wild_01',
    category: 'wildlife',
    difficulty: 'easy',
    prompt:
      'What special feature allows an Eastern Box Turtle to protect itself from predators?',
    choices: [
      'A hinged bottom shell (plastron) that closes tightly like a box',
      'Large webbed flippers for swimming across oceans',
      'Wings for gliding between tall pine trees',
      'Venomous fangs along its lower jaw',
    ],
    correctIndex: 0,
    explanation:
      'The Eastern Box Turtle (Terrapene carolina) has a hinged plastron that lets it pull its head and legs safely inside its shell.',
    sourceTitle: 'IUCN Red List of Threatened Species — Terrapene carolina',
    sourceRef: 'https://www.iucnredlist.org/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_wild_02',
    category: 'wildlife',
    difficulty: 'medium',
    prompt:
      'What is the official IUCN Red List conservation status of the Eastern Box Turtle (Terrapene carolina)?',
    choices: [
      'Extinct in the Wild (EW)',
      'Vulnerable (VU)',
      'Not a real species',
      'Invasive',
    ],
    correctIndex: 1,
    explanation:
      'The Eastern Box Turtle is assessed as Vulnerable (VU) on the IUCN Red List due to habitat loss, road mortality, and illegal collection.',
    sourceTitle:
      'IUCN Red List of Threatened Species — Terrapene carolina (van Dijk, 2011)',
    sourceRef: 'https://www.iucnredlist.org/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_wild_03',
    category: 'wildlife',
    difficulty: 'medium',
    prompt: 'How do Eastern Box Turtles actually help the forests where they live?',
    choices: [
      'They chop down mature canopy trees with their beaks',
      'They build stone dams across fast rivers',
      'They eat woodland berries and disperse seeds across the forest floor as they travel',
      'They pollinate high treetop pine cones',
    ],
    correctIndex: 2,
    explanation:
      'As omnivorous forest-floor dwellers, Eastern Box Turtles eat native berries and help spread seeds into new woodland clearings.',
    sourceTitle: 'U.S. Fish & Wildlife Service — Eastern Box Turtle Ecology',
    sourceRef: 'https://www.fws.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_wild_04',
    category: 'wildlife',
    difficulty: 'easy',
    prompt: 'Why does wildlife return naturally only after a damaged forest is restored?',
    choices: [
      'Animals wait for park signs to be painted green',
      'Wild animals only live where plastic litter is piled up',
      'Wildlife prefer bare pavement over shaded soil',
      'Animals need reliable native food, clean water, and shelter before they can survive and raise young',
    ],
    correctIndex: 3,
    explanation:
      'Habitat restoration provides the food webs, moisture, and protective cover required to sustain healthy wild populations.',
    sourceTitle: 'U.S. Fish & Wildlife Service — Habitat Conservation',
    sourceRef: 'https://www.fws.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_wild_05',
    category: 'wildlife',
    difficulty: 'hard',
    prompt:
      'Why is the Migratory Monarch Butterfly (Danaus plexippus plexippus) strongly dependent on native milkweed plants?',
    choices: [
      'Milkweed is the only host plant monarch caterpillars can eat to grow and gain natural predator defenses',
      'Monarch caterpillars hibernate inside hollow oak trunks instead of eating leaves',
      'Milkweed grows exclusively on bare ocean reefs',
      'Adult monarchs build permanent wooden nests out of milkweed stems',
    ],
    correctIndex: 0,
    explanation:
      'Monarch caterpillars require native milkweed (Asclepias spp.) as their host plant; protecting native milkweed and nectar flowers aids migratory populations.',
    sourceTitle:
      'IUCN Red List — Migratory Monarch Butterfly (Danaus plexippus plexippus, Dec 2023 VU)',
    sourceRef: 'https://www.iucnredlist.org/',
    reviewedDate: '2026-12-09',
  },

  // =========================================================================
  // 5. CLIMATE AND ENVIRONMENTAL THREATS (5)
  // =========================================================================
  {
    id: 'triv_clim_01',
    category: 'climate_threats',
    difficulty: 'easy',
    prompt:
      'Which greenhouse gas do growing trees absorb from the air during photosynthesis?',
    choices: ['Liquid nitrogen', 'Carbon dioxide (CO2)', 'Helium', 'Argon'],
    correctIndex: 1,
    explanation:
      'Trees take in carbon dioxide from the atmosphere and store carbon in their trunks, branches, roots, and forest soils.',
    sourceTitle: 'NASA Climate Kids — Trees and the Carbon Cycle',
    sourceRef: 'https://climatekids.nasa.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_clim_02',
    category: 'climate_threats',
    difficulty: 'easy',
    prompt: 'How can plastic litter left on a woodland floor harm local wildlife?',
    choices: [
      'Plastic litter turns into nutritious acorns overnight',
      'Plastic helps tree seeds sprout faster',
      'Animals can become tangled in debris or accidentally swallow plastic pieces',
      'Plastic cools woodland streams naturally',
    ],
    correctIndex: 2,
    explanation:
      'Plastic persists in ecosystems for decades, risking wildlife entanglement, ingestion, and soil or waterway pollution.',
    sourceTitle: 'NOAA Marine Debris & Watershed Trash Education',
    sourceRef: 'https://www.noaa.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_clim_03',
    category: 'climate_threats',
    difficulty: 'medium',
    prompt: 'What is "habitat fragmentation"?',
    choices: [
      'Pruning dead branches from a backyard apple tree',
      'Autumn leaves changing from green to orange',
      'Planting native wildflowers along a forest trail',
      'Breaking a large continuous forest into smaller isolated patches separated by roads or cleared land',
    ],
    correctIndex: 3,
    explanation:
      'Fragmentation isolates wildlife populations, increases road crossings for species like box turtles, and reduces genetic diversity.',
    sourceTitle: 'USDA Forest Service — Forest Fragmentation Overview',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_clim_04',
    category: 'climate_threats',
    difficulty: 'medium',
    prompt: 'Why are invasive non-native vines and shrubs harmful to local woodlands?',
    choices: [
      'They spread rapidly without natural controls and crowd out native plants that local wildlife rely on',
      'They always produce more native acorns than oak trees',
      'They immediately purify polluted rivers better than native trees',
      'They make forest soil cooler for every native amphibian',
    ],
    correctIndex: 0,
    explanation:
      'Invasive plants outcompete native understory species for sunlight and soil, shrinking food webs for native insects and birds.',
    sourceTitle: 'USDA National Invasive Species Information Center',
    sourceRef: 'https://www.invasivespeciesinfo.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_clim_05',
    category: 'climate_threats',
    difficulty: 'hard',
    prompt:
      'How do healthy forests help moderate local summer temperatures in nearby communities?',
    choices: [
      'Tree bark reflects radio signals into space',
      'Tree canopies cast shade and release cooling water vapor through evapotranspiration',
      'Forests stop all wind from moving across Earth',
      'Trees absorb ocean tides directly from miles away',
    ],
    correctIndex: 1,
    explanation:
      'Shade and evapotranspiration from healthy tree cover substantially cool surrounding air and reduce local heat-island effects.',
    sourceTitle: 'U.S. Environmental Protection Agency (EPA) — Trees and Heat Islands',
    sourceRef: 'https://www.epa.gov/',
    reviewedDate: '2026-12-09',
  },

  // =========================================================================
  // 6. CONSERVATION ACTIONS (5)
  // =========================================================================
  {
    id: 'triv_cons_01',
    category: 'conservation_actions',
    difficulty: 'easy',
    prompt:
      'What is the best thing to do if you find a healthy wild Eastern Box Turtle in a woodland park?',
    choices: [
      'Take it home in a backpack as an indoor pet',
      'Move it several miles away to a different town',
      'Observe it quietly from a respectful distance and leave it in its natural home',
      'Feed it salty snack chips',
    ],
    correctIndex: 2,
    explanation:
      'Box turtles have strong homing instincts and small home ranges; removing them from the wild harms both the turtle and local populations.',
    sourceTitle: 'U.S. Fish & Wildlife Service — Wild Turtle Conservation Guidance',
    sourceRef: 'https://www.fws.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_cons_02',
    category: 'conservation_actions',
    difficulty: 'easy',
    prompt:
      'Why is picking up litter along trails and creeks an effective first step in forest restoration?',
    choices: [
      'It eliminates the need to ever plant native trees',
      'It turns sandy beaches into evergreen forests overnight',
      'It stops rain from falling on hiking trails',
      'It clears hazards for wildlife, protects water quality, and opens healthy ground for native plants',
    ],
    correctIndex: 3,
    explanation:
      'Removing trash prevents plastics from breaking down in soil or washing downstream, immediately making habitats safer.',
    sourceTitle: 'U.S. Environmental Protection Agency (EPA) — Trash-Free Waters',
    sourceRef: 'https://www.epa.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_cons_03',
    category: 'conservation_actions',
    difficulty: 'medium',
    prompt: 'What is a "wildlife corridor" in conservation planning?',
    choices: [
      'A connected strip of natural habitat that lets animals move safely between separate forest patches',
      'A metal cage built around a single tree trunk',
      'A paved highway built through the middle of a wetland',
      'A loud siren used to wake nocturnal owls',
    ],
    correctIndex: 0,
    explanation:
      'Wildlife corridors reconnect fragmented habitats so animals can safely find food, seasonal shelter, and mates.',
    sourceTitle: 'U.S. Fish & Wildlife Service — Wildlife Corridors & Connectivity',
    sourceRef: 'https://www.fws.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_cons_04',
    category: 'conservation_actions',
    difficulty: 'medium',
    prompt:
      'Why do conservationists prioritize planting NATIVE tree species during reforestation?',
    choices: [
      'Native trees never grow taller than knee height',
      'Native trees co-evolved with local soils, climate, pollinators, and wildlife food webs',
      'Non-native trees cannot produce oxygen',
      'Native seeds never require water to sprout',
    ],
    correctIndex: 1,
    explanation:
      'Native plants sustain far more local insects, birds, and mammals than ornamental non-native species and avoid invasive spread.',
    sourceTitle: 'USDA Forest Service — Celebrating Native Plants',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
  {
    id: 'triv_cons_05',
    category: 'conservation_actions',
    difficulty: 'hard',
    prompt:
      'Why is caring for newly planted saplings—such as watering and monitoring them—just as important as planting seeds?',
    choices: [
      'Once a seed touches soil, 100% of seeds always survive without care',
      'Watering turns deciduous oaks into evergreen pines',
      'Young seedlings face drought and competition; early care dramatically increases long-term survival',
      'Monitoring makes trees grow twice as tall in a single afternoon',
    ],
    correctIndex: 2,
    explanation:
      'Real-world reforestation projects track survival rates for years—watering, mulching, and clearing invasive competitors help young trees reach maturity.',
    sourceTitle: 'USDA Forest Service — Reforestation & Seedling Establishment',
    sourceRef: 'https://www.fs.usda.gov/',
    reviewedDate: '2026-12-09',
  },
] as const;

let cachedTriviaBank: readonly TriviaQuestionRecord[] | null = null;

/**
 * Loads and Zod-validates the complete 30-question offline Nature Trivia bank once.
 */
export function loadNatureTriviaBank(): readonly TriviaQuestionRecord[] {
  if (cachedTriviaBank) {
    return cachedTriviaBank;
  }

  const result = validateTriviaBank(NATURE_TRIVIA_BANK_RAW);
  if (!result.ok) {
    throw new Error(`Invalid Nature Trivia bank:\n${result.errors.join('\n')}`);
  }

  cachedTriviaBank = result.data;
  return cachedTriviaBank;
}
