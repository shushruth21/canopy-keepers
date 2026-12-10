import { describe, expect, it } from 'vitest';
import {
  loadValidatedSampleTreeSpecies,
  SAMPLE_TREE_SPECIES_RAW,
} from '../../src/content/data/sampleTreeSpecies';
import {
  loadWhisperingWoodsMvpContent,
  WHISPERING_WOODS_MVP_RAW,
} from '../../src/content/data/whisperingWoodsMvp';
import { validateMvpContentBundle } from '../../src/content/schemas/mvpContentValidator';
import { validateTreeSpeciesRecord } from '../../src/content/schemas/treeSpeciesSchema';

describe('Static MVP content schema validation', () => {
  it('validates all three locked MVP tree species, 12-plot Whispering Woods biome, and Eastern Box Turtle', () => {
    const bundle = loadWhisperingWoodsMvpContent();

    expect(bundle.biome.biomeId).toBe('whispering_woods');
    expect(bundle.biome.targetPlotCount).toBe(10);
    expect(bundle.biome.plots).toHaveLength(12);
    expect(bundle.litterPlotIds).toHaveLength(2);

    const emptyPlots = bundle.biome.plots.filter((plot) => plot.initialThreat === null);
    expect(emptyPlots).toHaveLength(10);

    expect(bundle.trees.map((t) => t.speciesId)).toEqual([
      'serviceberry',
      'paper_birch',
      'white_oak',
    ]);
    expect(bundle.treesById['serviceberry']?.growthDurationSec).toBe(12);
    expect(bundle.treesById['serviceberry']?.seedCost).toBe(20);
    expect(bundle.treesById['paper_birch']?.growthDurationSec).toBe(16);
    expect(bundle.treesById['paper_birch']?.seedCost).toBe(25);
    expect(bundle.treesById['white_oak']?.growthDurationSec).toBe(24);
    expect(bundle.treesById['white_oak']?.seedCost).toBe(45);

    expect(bundle.animals).toHaveLength(1);
    const turtle = bundle.animalsById['eastern_box_turtle'];
    expect(turtle?.scientificName).toBe('Terrapene carolina');
    expect(turtle?.iucnStatus).toBe('VU');
    expect(turtle?.sourceRef).toContain('IUCN');

    // Legacy Phase 2 sample export remains valid
    expect(validateTreeSpeciesRecord(SAMPLE_TREE_SPECIES_RAW).ok).toBe(true);
    expect(loadValidatedSampleTreeSpecies().commonName).toBe('Serviceberry');
  });

  it('rejects duplicate plot IDs, duplicate tab orders, and duplicate species IDs', () => {
    const dupPlots = structuredClone(WHISPERING_WOODS_MVP_RAW) as unknown as {
      biome: { plots: Array<{ plotId: string; tabOrder: number }> };
    };
    const p0 = dupPlots.biome.plots[0];
    const p1 = dupPlots.biome.plots[1];
    const p2 = dupPlots.biome.plots[2];
    if (!p0 || !p1 || !p2) throw new Error('Expected at least 3 plots in test fixture');
    p1.plotId = p0.plotId;
    p2.tabOrder = p0.tabOrder;

    const plotResult = validateMvpContentBundle(dupPlots);
    expect(plotResult.ok).toBe(false);
    if (!plotResult.ok) {
      const joined = plotResult.errors.join('\n');
      expect(joined).toContain('Duplicate plotId');
      expect(joined).toContain('Duplicate tabOrder');
    }

    const dupTrees = structuredClone(WHISPERING_WOODS_MVP_RAW) as unknown as {
      trees: Array<Record<string, unknown>>;
    };
    const firstTree = dupTrees.trees[0];
    if (!firstTree) throw new Error('Expected at least 1 tree in test fixture');
    dupTrees.trees.push({ ...firstTree });

    const treeResult = validateMvpContentBundle(dupTrees);
    expect(treeResult.ok).toBe(false);
    if (!treeResult.ok) {
      expect(treeResult.errors.join('\n')).toContain('Duplicate speciesId');
    }
  });

  it('rejects species outside the active biome catalog, invalid growth ranges, and missing citations', () => {
    const invalidBundle = structuredClone(WHISPERING_WOODS_MVP_RAW) as unknown as {
      trees: Array<{
        speciesId: string;
        biomeId: string;
        growthDurationSec: number;
        sourceRef: string;
        reviewedDate: string;
      }>;
    };
    const first = invalidBundle.trees[0];
    if (!first) throw new Error('Expected tree fixture');
    first.growthDurationSec = 4; // Below 10s
    first.sourceRef = '';
    first.reviewedDate = 'invalid-date';

    const result = validateMvpContentBundle(invalidBundle);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const joined = result.errors.join('\n');
      expect(joined).toContain('growthDurationSec');
      expect(joined).toContain('sourceRef');
      expect(joined).toContain('reviewedDate');
    }

    // Out-of-catalog species even with valid schema fields
    const outsideCatalog = structuredClone(WHISPERING_WOODS_MVP_RAW) as unknown as {
      trees: Array<Record<string, unknown>>;
    };
    outsideCatalog.trees.push({
      ...structuredClone(WHISPERING_WOODS_MVP_RAW.trees[2]),
      speciesId: 'eastern_white_pine',
      commonName: 'Eastern White Pine',
      scientificName: 'Pinus strobus',
    });

    const outsideResult = validateMvpContentBundle(outsideCatalog);
    expect(outsideResult.ok).toBe(false);
    if (!outsideResult.ok) {
      expect(outsideResult.errors.join('\n')).toContain('not declared in biome');
    }
  });

  it('rejects impossible animal prerequisite references (unknown species, tag, or layer)', () => {
    const impossibleAnimal = structuredClone(WHISPERING_WOODS_MVP_RAW) as unknown as {
      animals: Array<{
        prerequisites: {
          requiredMatureSpecies: Array<{ speciesId: string; minCount: number }>;
          requiredMatureLayers: Array<{ layers: string[]; minCount: number }>;
          requiredHabitatTags: string[];
        };
      }>;
    };
    const animal = impossibleAnimal.animals[0];
    if (!animal) throw new Error('Expected animal fixture');

    animal.prerequisites.requiredMatureSpecies.push({
      speciesId: 'phantom_tree',
      minCount: 1,
    });
    animal.prerequisites.requiredMatureLayers.push({
      layers: ['emergent'],
      minCount: 1,
    });
    animal.prerequisites.requiredHabitatTags.push('nonexistent_tag');

    const result = validateMvpContentBundle(impossibleAnimal);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const joined = result.errors.join('\n');
      expect(joined).toContain('phantom_tree');
      expect(joined).toContain('emergent');
      expect(joined).toContain('nonexistent_tag');
    }
  });
});
