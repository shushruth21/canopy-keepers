import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { loadMvpMarketplaceCatalog } from '../content/data/mvpMarketplace';
import { loadWhisperingWoodsMvpContent } from '../content/data/whisperingWoodsMvp';
import type { MvpMarketplaceCatalog } from '../content/schemas/marketplaceSchema';
import type { MvpContentBundle } from '../content/schemas/mvpContentValidator';
import { InMemoryDemoRepository } from '../persistence/InMemoryDemoRepository';
import type { SaveMode, SaveRepository } from '../persistence/interfaces/SaveRepository';
import {
  createSaveEnvelope,
  loadOrCreateHydratedState,
} from '../persistence/loadOrHydrateSave';
import { LocalStorageSaveRepository } from '../persistence/LocalStorageSaveRepository';
import {
  awardTriviaReward,
  calculateTriviaRoundReward,
  clearLitter,
  createInitialMvpState,
  earnTreelings,
  evaluateMvpVictory,
  hydrateForestState,
  isPreferredSoilZone,
  MVP_DEMO_SPEED_MULTIPLIER,
  MVP_NORMAL_SPEED_MULTIPLIER,
  plantSeed,
  purchaseSeed,
  purchaseSeedBundle,
  rescueAnimal,
  TRIVIA_QUESTIONS_PER_ROUND,
  waterTree,
  type MvpGameState,
  type RestorationMilestoneDefinition,
  type TriviaAnswerSummary,
  type TriviaRewardBreakdown,
} from '../simulation';

/**
 * Authoritative MVP Zustand store bridging React UI, pure simulation,
 * local-first normal persistence, isolated InMemoryDemoRepository, and Phaser rendering.
 *
 * Rules enforced:
 * - Authoritative persistent state lives strictly inside `gameState` (`MvpGameState`).
 * - Judge Demo Mode switches to `demoRepository` (`InMemoryDemoRepository`, 2× speed)
 *   and NEVER writes, clears, or mutates `normalRepository` (`localStorage`).
 * - Session-only UI state (`selectedTool`, `focusedPlotId`, `isModalOpen`, `activeMode`,
 *   `growthSpeedMultiplier`, `hasAnnouncedVictoryInSession`, Trivia session counters)
 *   is NEVER persisted to normal `localStorage`.
 * - Derived ecological state and Phaser objects are NEVER stored here.
 */

export type SelectedForestTool =
  { readonly kind: 'seed'; readonly speciesId: string } | { readonly kind: 'water' };

export type PlotFeedbackKind =
  | 'litter_cleared'
  | 'planted_ideal'
  | 'planted_slow'
  | 'watered'
  | 'matured'
  | 'rejected';

export interface PlotVisualFeedback {
  readonly id: number;
  readonly plotId: string;
  readonly kind: PlotFeedbackKind;
  readonly label: string;
}

export type ClaimTriviaRoundResult =
  | {
      readonly ok: true;
      readonly breakdown: TriviaRewardBreakdown;
    }
  | {
      readonly ok: false;
      readonly error:
        'INVALID_ROUND_ID' | 'ALREADY_CLAIMED' | 'INCOMPLETE_ROUND' | 'AWARD_FAILED';
      readonly message: string;
    };

export interface GameStoreState {
  readonly gameState: MvpGameState;
  readonly activeMode: SaveMode;
  readonly growthSpeedMultiplier: number;
  readonly saveSource: 'loaded' | 'default';
  readonly selectedTool: SelectedForestTool;
  readonly focusedPlotId: string | null;
  readonly isModalOpen: boolean;
  readonly hasAnnouncedVictoryInSession: boolean;
  readonly lastPlotFeedback: PlotVisualFeedback | null;
  readonly completedTriviaRoundsInSession: number;
  readonly claimedTriviaRoundIds: readonly string[];
  readonly lastStatusMessage: string;
  readonly lastSaveError: string | null;
}

export interface GameStoreActions {
  loadSavedGame: (nowMs?: number) => void;
  selectSeedTool: (speciesId: string) => boolean;
  selectWaterTool: () => void;
  setFocusedPlotId: (plotId: string | null) => void;
  setModalOpen: (isOpen: boolean) => void;
  markVictoryAnnounced: () => void;
  /** Unified exact-plot interaction invoked identically by Phaser canvas and React keyboard controls. */
  interactWithPlot: (plotId: string, nowMs?: number) => boolean;
  clearLitterPlot: (plotId: string, nowMs?: number) => boolean;
  buySeed: (speciesId: string, quantity?: number, nowMs?: number) => boolean;
  buySeedBundle: (bundleId: string, nowMs?: number) => boolean;
  buyMarketplaceItem: (itemId: string, nowMs?: number) => boolean;
  claimTriviaRoundReward: (
    roundId: string,
    answers: readonly TriviaAnswerSummary[],
    nowMs?: number,
  ) => ClaimTriviaRoundResult;
  plantSeedInPlot: (plotId: string, speciesId: string, nowMs?: number) => boolean;
  waterPlantedTree: (plotId: string, nowMs?: number) => boolean;
  rescueWildlife: (animalId: string, nowMs?: number) => boolean;
  hydrateNow: (nowMs?: number) => number;
  enterDemoMode: (nowMs?: number) => void;
  resetDemoMode: (nowMs?: number) => void;
  exitDemoMode: (nowMs?: number) => void;
  earnDemoTreelings: (amount: number, nowMs?: number) => boolean;
  resetGameState: (nowMs?: number) => void;
}

export type GameStore = GameStoreState & GameStoreActions;

export interface CreateGameStoreOptions {
  readonly content?: MvpContentBundle;
  readonly marketplace?: MvpMarketplaceCatalog;
  readonly repository?: SaveRepository<MvpGameState>;
  readonly demoRepository?: SaveRepository<MvpGameState>;
  readonly initialNowMs?: number;
}

function getDefaultTool(content: MvpContentBundle): SelectedForestTool {
  const firstSpecies = content.trees[0];
  return firstSpecies
    ? { kind: 'seed', speciesId: firstSpecies.speciesId }
    : { kind: 'water' };
}

function formatMilestoneSuffix(
  milestones: readonly RestorationMilestoneDefinition[],
  totalPayout: number,
): string {
  if (milestones.length === 0) {
    return '';
  }
  const labels = milestones.map((m) => `${m.thresholdHealth}%`).join(' & ');
  return ` Milestone reached (${labels} Health): +${totalPayout} Treelings!`;
}

export function createGameStore(options: CreateGameStoreOptions = {}) {
  const content = options.content ?? loadWhisperingWoodsMvpContent();
  const marketplace = options.marketplace ?? loadMvpMarketplaceCatalog(content);
  const normalRepository =
    options.repository ?? new LocalStorageSaveRepository({ content });
  const demoRepository = options.demoRepository ?? new InMemoryDemoRepository(content);
  const initialNowMs = options.initialNowMs ?? 0;
  let feedbackSeq = 0;

  const nextFeedback = (
    plotId: string,
    kind: PlotFeedbackKind,
    label: string,
  ): PlotVisualFeedback => {
    feedbackSeq += 1;
    return { id: feedbackSeq, plotId, kind, label };
  };

  return create<GameStore>()(
    subscribeWithSelector((set, get) => {
      const getActiveRepository = (): SaveRepository<MvpGameState> =>
        get().activeMode === 'demo' ? demoRepository : normalRepository;

      const persistActiveState = (
        state: MvpGameState,
        savedAtMs: number,
        modeOverride?: SaveMode,
      ): string | null => {
        const mode = modeOverride ?? get().activeMode;
        const repo = mode === 'demo' ? demoRepository : normalRepository;
        const result = repo.save(createSaveEnvelope(state, savedAtMs, mode));
        return result.ok ? null : result.message;
      };

      return {
        gameState: createInitialMvpState(content, initialNowMs),
        activeMode: 'normal',
        growthSpeedMultiplier: MVP_NORMAL_SPEED_MULTIPLIER,
        saveSource: 'default',
        selectedTool: getDefaultTool(content),
        focusedPlotId: null,
        isModalOpen: false,
        hasAnnouncedVictoryInSession: false,
        lastPlotFeedback: null,
        completedTriviaRoundsInSession: 0,
        claimedTriviaRoundIds: [],
        lastStatusMessage:
          'Welcome to Whispering Woods. Clear a litter pile, select a seed, visit the Marketplace, or play Nature Trivia.',
        lastSaveError: null,

        loadSavedGame: (nowMs = Date.now()) => {
          const loaded = loadOrCreateHydratedState(
            normalRepository,
            content,
            nowMs,
            MVP_NORMAL_SPEED_MULTIPLIER,
          );
          let lastSaveError: string | null = null;

          const hasHydrationRewards =
            loaded.newlyMaturedPlotIds.length > 0 ||
            loaded.newlyClaimedMilestones.length > 0;

          if (loaded.source === 'loaded' && hasHydrationRewards) {
            lastSaveError = persistActiveState(loaded.state, nowMs, 'normal');
          }

          // If the loaded save was already restored and turtle already rescued before reload,
          // do not re-trigger the victory celebration popup automatically on refresh.
          const alreadyVictorious =
            loaded.source === 'loaded' &&
            evaluateMvpVictory(loaded.state, content, nowMs, MVP_NORMAL_SPEED_MULTIPLIER)
              .isVictory;

          const firstMaturedPlotId = loaded.newlyMaturedPlotIds[0];
          const feedback = firstMaturedPlotId
            ? nextFeedback(
                firstMaturedPlotId,
                'matured',
                `+${loaded.totalMaturityPayout} Treelings!`,
              )
            : null;

          const milestoneNote = formatMilestoneSuffix(
            loaded.newlyClaimedMilestones,
            loaded.totalMilestonePayout,
          );

          const message =
            loaded.source === 'loaded'
              ? loaded.newlyMaturedPlotIds.length > 0
                ? `Loaded saved forest: ${loaded.newlyMaturedPlotIds.length} tree(s) matured (+${loaded.totalMaturityPayout} Treelings).${milestoneNote}`
                : `Loaded saved Whispering Woods forest.${milestoneNote}`
              : 'Started fresh Whispering Woods forest (150 Treelings + 2 starter seeds).';

          set({
            gameState: loaded.state,
            activeMode: 'normal',
            growthSpeedMultiplier: MVP_NORMAL_SPEED_MULTIPLIER,
            saveSource: loaded.source,
            hasAnnouncedVictoryInSession: alreadyVictorious,
            lastPlotFeedback: feedback,
            lastStatusMessage: message,
            lastSaveError,
          });
        },

        selectSeedTool: (speciesId: string) => {
          const species = content.treesById[speciesId];
          if (!species) {
            set({ lastStatusMessage: `Unknown seed species "${speciesId}".` });
            return false;
          }

          const owned = get().gameState.seedInventory[speciesId] ?? 0;
          const message =
            owned > 0
              ? `Selected ${species.commonName} seed (${owned} available). Click an empty plot to plant.`
              : `${species.commonName} selected, but you have 0 seeds available. Visit the Marketplace to buy seeds.`;

          set({
            selectedTool: { kind: 'seed', speciesId },
            lastStatusMessage: message,
          });
          return true;
        },

        selectWaterTool: () => {
          set({
            selectedTool: { kind: 'water' },
            lastStatusMessage:
              'Selected Watering Can. Click a planted tree to hydrate it (max 2 waterings per tree).',
          });
        },

        setFocusedPlotId: (plotId: string | null) => {
          if (plotId !== null && !content.plotsById[plotId]) {
            return;
          }
          if (get().focusedPlotId === plotId) {
            return;
          }
          set({ focusedPlotId: plotId });
        },

        setModalOpen: (isOpen: boolean) => {
          if (get().isModalOpen === isOpen) {
            return;
          }
          set({ isModalOpen: isOpen });
        },

        markVictoryAnnounced: () => {
          if (!get().hasAnnouncedVictoryInSession) {
            set({ hasAnnouncedVictoryInSession: true });
          }
        },

        interactWithPlot: (plotId: string, nowMs = Date.now()) => {
          const plot = content.plotsById[plotId];
          if (!plot) {
            set({ lastStatusMessage: `Unknown plot "${plotId}".` });
            return false;
          }

          set({ focusedPlotId: plotId });

          const { gameState, selectedTool } = get();
          const isBlockedByLitter =
            plot.initialThreat === 'litter' &&
            !gameState.clearedLitterPlotIds.includes(plotId);

          if (isBlockedByLitter) {
            return get().clearLitterPlot(plotId, nowMs);
          }

          const existingTree = gameState.plantedTrees.find((t) => t.plotId === plotId);
          if (existingTree) {
            if (selectedTool.kind === 'water') {
              return get().waterPlantedTree(plotId, nowMs);
            }

            const existingSpecies =
              content.treesById[existingTree.speciesId]?.commonName ??
              existingTree.speciesId;
            const message = `${plot.label} already has a ${existingSpecies}. Select the Watering Can to hydrate it.`;
            set({
              lastPlotFeedback: nextFeedback(plotId, 'rejected', 'Plot occupied'),
              lastStatusMessage: message,
            });
            return false;
          }

          if (selectedTool.kind === 'water') {
            const message = `${plot.label} is empty. Select an owned seed to plant here.`;
            set({
              lastPlotFeedback: nextFeedback(plotId, 'rejected', 'Empty plot'),
              lastStatusMessage: message,
            });
            return false;
          }

          const ownedCount = gameState.seedInventory[selectedTool.speciesId] ?? 0;
          const species = content.treesById[selectedTool.speciesId];
          if (!species) {
            set({
              lastStatusMessage: `Unknown seed species "${selectedTool.speciesId}".`,
            });
            return false;
          }

          if (ownedCount < 1) {
            const totalOwnedSeeds = content.trees.reduce<number>(
              (sum, tree) => sum + (gameState.seedInventory[tree.speciesId] ?? 0),
              0,
            );
            const message =
              totalOwnedSeeds === 0
                ? 'No seeds available in your satchel. Open the Marketplace to buy seeds or switch to the Watering Can.'
                : `No ${species.commonName} seeds available. Select another owned seed or open the Marketplace.`;
            set({
              lastPlotFeedback: nextFeedback(plotId, 'rejected', 'No seeds left'),
              lastStatusMessage: message,
            });
            return false;
          }

          return get().plantSeedInPlot(plotId, selectedTool.speciesId, nowMs);
        },

        clearLitterPlot: (plotId: string, nowMs = Date.now()) => {
          const result = clearLitter(
            get().gameState,
            {
              plotId,
              nowMs,
              demoSpeedMultiplier: get().growthSpeedMultiplier,
            },
            content,
          );
          if (!result.ok) {
            set({
              lastPlotFeedback: nextFeedback(plotId, 'rejected', 'Cannot clear'),
              lastStatusMessage: result.message,
            });
            return false;
          }

          const plotLabel = content.plotsById[plotId]?.label ?? plotId;
          const lastSaveError = persistActiveState(result.state, nowMs);
          const milestoneNote = formatMilestoneSuffix(
            result.newlyClaimedMilestones,
            result.totalMilestonePayout,
          );
          set({
            gameState: result.state,
            focusedPlotId: plotId,
            lastPlotFeedback: nextFeedback(
              plotId,
              'litter_cleared',
              `+${result.rewardEarned} Treelings`,
            ),
            lastStatusMessage: `Cleared litter on ${plotLabel} (+${result.rewardEarned} Treelings). Plot is ready for planting!${milestoneNote}`,
            lastSaveError,
          });
          return true;
        },

        buySeed: (speciesId: string, quantity = 1, nowMs = Date.now()) => {
          const result = purchaseSeed(get().gameState, { speciesId, quantity }, content);
          if (!result.ok) {
            set({ lastStatusMessage: result.message });
            return false;
          }

          const speciesName = content.treesById[speciesId]?.commonName ?? speciesId;
          const lastSaveError = persistActiveState(result.state, nowMs);
          set({
            gameState: result.state,
            lastStatusMessage: `Purchased ${quantity} ${speciesName} seed(s) for ${result.totalCost} Treelings. You now have ${result.newQuantity}.`,
            lastSaveError,
          });
          return true;
        },

        buySeedBundle: (bundleId: string, nowMs = Date.now()) => {
          const item = marketplace.itemsById[bundleId];
          if (!item || item.kind !== 'seed_bundle') {
            set({ lastStatusMessage: `Unknown seed bundle "${bundleId}".` });
            return false;
          }

          const result = purchaseSeedBundle(get().gameState, item, content);
          if (!result.ok) {
            set({ lastStatusMessage: result.message });
            return false;
          }

          const lastSaveError = persistActiveState(result.state, nowMs);
          set({
            gameState: result.state,
            lastStatusMessage: `Purchased ${item.name} (-${result.totalCost} Treelings): added 1 Serviceberry, 1 Paper Birch, and 1 White Oak seed.`,
            lastSaveError,
          });
          return true;
        },

        buyMarketplaceItem: (itemId: string, nowMs = Date.now()) => {
          const item = marketplace.itemsById[itemId];
          if (!item) {
            set({ lastStatusMessage: `Unknown marketplace item "${itemId}".` });
            return false;
          }

          if (item.kind === 'seed') {
            return get().buySeed(item.speciesId, item.quantity, nowMs);
          }
          return get().buySeedBundle(item.itemId, nowMs);
        },

        claimTriviaRoundReward: (
          roundId: string,
          answers: readonly TriviaAnswerSummary[],
          nowMs = Date.now(),
        ): ClaimTriviaRoundResult => {
          const trimmedId = roundId.trim();
          if (trimmedId.length === 0) {
            return {
              ok: false,
              error: 'INVALID_ROUND_ID',
              message: 'Trivia round identifier is missing.',
            };
          }

          if (get().claimedTriviaRoundIds.includes(trimmedId)) {
            return {
              ok: false,
              error: 'ALREADY_CLAIMED',
              message: 'Reward for this Nature Trivia round has already been claimed.',
            };
          }

          if (answers.length !== TRIVIA_QUESTIONS_PER_ROUND) {
            return {
              ok: false,
              error: 'INCOMPLETE_ROUND',
              message: `Complete all ${TRIVIA_QUESTIONS_PER_ROUND} questions to claim your Trivia reward.`,
            };
          }

          const breakdown = calculateTriviaRoundReward(
            answers,
            get().completedTriviaRoundsInSession,
          );
          const awardResult = awardTriviaReward(
            get().gameState,
            breakdown.finalReward,
            nowMs,
          );

          if (!awardResult.ok) {
            set({ lastStatusMessage: awardResult.message });
            return {
              ok: false,
              error: 'AWARD_FAILED',
              message: awardResult.message,
            };
          }

          const lastSaveError = persistActiveState(awardResult.state, nowMs);
          const nextSessionCount = get().completedTriviaRoundsInSession + 1;

          set({
            gameState: awardResult.state,
            completedTriviaRoundsInSession: nextSessionCount,
            claimedTriviaRoundIds: [...get().claimedTriviaRoundIds, trimmedId],
            lastStatusMessage: breakdown.isPracticeRound
              ? `Nature Trivia practice round complete (${breakdown.correctCount}/${breakdown.totalQuestions})! Earned +${awardResult.earned} Treelings (35% practice reward).`
              : `Nature Trivia complete (${breakdown.correctCount}/${breakdown.totalQuestions})! Earned +${awardResult.earned} Treelings.`,
            lastSaveError,
          });

          return { ok: true, breakdown };
        },

        plantSeedInPlot: (plotId: string, speciesId: string, nowMs = Date.now()) => {
          const result = plantSeed(
            get().gameState,
            {
              plotId,
              speciesId,
              nowMs,
              demoSpeedMultiplier: get().growthSpeedMultiplier,
            },
            content,
          );
          if (!result.ok) {
            set({
              lastPlotFeedback: nextFeedback(plotId, 'rejected', 'Cannot plant'),
              lastStatusMessage: result.message,
            });
            return false;
          }

          const species = content.treesById[speciesId];
          const plot = content.plotsById[plotId];
          const speciesName = species?.commonName ?? speciesId;
          const plotLabel = plot?.label ?? plotId;
          const preferred = species && plot ? isPreferredSoilZone(species, plot) : true;

          const feedbackKind = preferred ? 'planted_ideal' : 'planted_slow';
          const feedbackLabel = preferred ? 'Ideal soil match!' : 'Slower soil (0.8×)';
          const milestoneNote = formatMilestoneSuffix(
            result.newlyClaimedMilestones,
            result.totalMilestonePayout,
          );
          const statusMessage = preferred
            ? `Planted ${speciesName} on ${plotLabel}. Ideal soil match! (1.2× growth speed)${milestoneNote}`
            : `Planted ${speciesName} on ${plotLabel}. This tree grows more slowly here (0.8× speed), but will still thrive.${milestoneNote}`;

          const lastSaveError = persistActiveState(result.state, nowMs);
          set({
            gameState: result.state,
            focusedPlotId: plotId,
            lastPlotFeedback: nextFeedback(plotId, feedbackKind, feedbackLabel),
            lastStatusMessage: statusMessage,
            lastSaveError,
          });
          return true;
        },

        waterPlantedTree: (plotId: string, nowMs = Date.now()) => {
          const result = waterTree(
            get().gameState,
            {
              plotId,
              nowMs,
              demoSpeedMultiplier: get().growthSpeedMultiplier,
            },
            content,
          );
          if (!result.ok) {
            const shortLabel =
              result.error === 'ALREADY_MATURE' ? 'Already hydrated' : 'Max watered';
            set({
              lastPlotFeedback: nextFeedback(plotId, 'rejected', shortLabel),
              lastStatusMessage: result.message,
            });
            return false;
          }

          const plotLabel = content.plotsById[plotId]?.label ?? plotId;
          const lastSaveError = persistActiveState(result.state, nowMs);
          const milestoneNote = formatMilestoneSuffix(
            result.newlyClaimedMilestones,
            result.totalMilestonePayout,
          );
          set({
            gameState: result.state,
            focusedPlotId: plotId,
            lastPlotFeedback: nextFeedback(
              plotId,
              'watered',
              `Watered (${result.wateredCount}/2)`,
            ),
            lastStatusMessage: `Watered tree on ${plotLabel} (${result.wateredCount}/2 waterings, vitality 100).${milestoneNote}`,
            lastSaveError,
          });
          return true;
        },

        rescueWildlife: (animalId: string, nowMs = Date.now()) => {
          const result = rescueAnimal(
            get().gameState,
            {
              animalId,
              nowMs,
              demoSpeedMultiplier: get().growthSpeedMultiplier,
            },
            content,
          );
          if (!result.ok) {
            set({ lastStatusMessage: result.message });
            return false;
          }

          const animal = content.animalsById[animalId];
          const lastSaveError = persistActiveState(result.state, nowMs);
          const milestoneNote = formatMilestoneSuffix(
            result.newlyClaimedMilestones,
            result.totalMilestonePayout,
          );
          set({
            gameState: result.state,
            lastStatusMessage: `Rescued ${animal?.commonName ?? animalId} (+${result.rewardEarned} Treelings)! It has moved into Whispering Woods.${milestoneNote}`,
            lastSaveError,
          });
          return true;
        },

        hydrateNow: (nowMs = Date.now()) => {
          const hydrated = hydrateForestState(
            get().gameState,
            {
              nowMs,
              demoSpeedMultiplier: get().growthSpeedMultiplier,
            },
            content,
          );
          const totalPayout =
            hydrated.totalMaturityPayout + hydrated.totalMilestonePayout;

          if (
            hydrated.newlyMaturedPlotIds.length === 0 &&
            hydrated.newlyClaimedMilestones.length === 0
          ) {
            if (hydrated.state !== get().gameState) {
              set({ gameState: hydrated.state });
            }
            return 0;
          }

          const lastSaveError = persistActiveState(hydrated.state, nowMs);
          const firstMaturedPlotId = hydrated.newlyMaturedPlotIds[0];
          const feedback = firstMaturedPlotId
            ? nextFeedback(
                firstMaturedPlotId,
                'matured',
                `Mature! +${hydrated.totalMaturityPayout}T`,
              )
            : get().lastPlotFeedback;

          const milestoneNote = formatMilestoneSuffix(
            hydrated.newlyClaimedMilestones,
            hydrated.totalMilestonePayout,
          );
          const statusMessage =
            hydrated.newlyMaturedPlotIds.length > 0
              ? `${hydrated.newlyMaturedPlotIds.length} tree(s) reached maturity (+${hydrated.totalMaturityPayout} Treelings)!${milestoneNote}`
              : milestoneNote.trim();

          set({
            gameState: hydrated.state,
            lastPlotFeedback: feedback,
            lastStatusMessage: statusMessage || get().lastStatusMessage,
            lastSaveError,
          });

          return totalPayout;
        },

        enterDemoMode: (nowMs = Date.now()) => {
          // Completely isolated in-memory demo sandbox; normalRepository is NEVER touched.
          demoRepository.clear();
          const freshDemo = createInitialMvpState(content, nowMs);
          demoRepository.save(createSaveEnvelope(freshDemo, nowMs, 'demo'));

          set({
            gameState: freshDemo,
            activeMode: 'demo',
            growthSpeedMultiplier: MVP_DEMO_SPEED_MULTIPLIER,
            saveSource: 'default',
            selectedTool: getDefaultTool(content),
            focusedPlotId: null,
            hasAnnouncedVictoryInSession: false,
            lastPlotFeedback: null,
            completedTriviaRoundsInSession: 0,
            claimedTriviaRoundIds: [],
            lastStatusMessage:
              'Entered Judge Demo Mode (2× growth speed). Isolated from your normal save.',
            lastSaveError: null,
          });
        },

        resetDemoMode: (nowMs = Date.now()) => {
          if (get().activeMode !== 'demo') {
            return;
          }
          demoRepository.clear();
          const freshDemo = createInitialMvpState(content, nowMs);
          demoRepository.save(createSaveEnvelope(freshDemo, nowMs, 'demo'));

          set({
            gameState: freshDemo,
            saveSource: 'default',
            selectedTool: getDefaultTool(content),
            focusedPlotId: null,
            hasAnnouncedVictoryInSession: false,
            lastPlotFeedback: null,
            completedTriviaRoundsInSession: 0,
            claimedTriviaRoundIds: [],
            lastStatusMessage:
              'Judge Demo Mode reset to fresh Whispering Woods state (150 Treelings + 2 starter seeds).',
            lastSaveError: null,
          });
        },

        exitDemoMode: (nowMs = Date.now()) => {
          if (get().activeMode !== 'demo') {
            return;
          }
          demoRepository.clear();

          const loaded = loadOrCreateHydratedState(
            normalRepository,
            content,
            nowMs,
            MVP_NORMAL_SPEED_MULTIPLIER,
          );
          let lastSaveError: string | null = null;
          if (
            loaded.source === 'loaded' &&
            (loaded.newlyMaturedPlotIds.length > 0 ||
              loaded.newlyClaimedMilestones.length > 0)
          ) {
            lastSaveError = persistActiveState(loaded.state, nowMs, 'normal');
          }

          const alreadyVictorious =
            loaded.source === 'loaded' &&
            evaluateMvpVictory(loaded.state, content, nowMs, MVP_NORMAL_SPEED_MULTIPLIER)
              .isVictory;

          set({
            gameState: loaded.state,
            activeMode: 'normal',
            growthSpeedMultiplier: MVP_NORMAL_SPEED_MULTIPLIER,
            saveSource: loaded.source,
            selectedTool: getDefaultTool(content),
            focusedPlotId: null,
            hasAnnouncedVictoryInSession: alreadyVictorious,
            lastPlotFeedback: null,
            completedTriviaRoundsInSession: 0,
            claimedTriviaRoundIds: [],
            lastStatusMessage:
              'Exited Judge Demo Mode. Restored your normal Whispering Woods save.',
            lastSaveError,
          });
        },

        earnDemoTreelings: (amount: number, nowMs = Date.now()) => {
          const earnResult = earnTreelings(get().gameState.treelings, amount);
          if (!earnResult.ok) {
            set({ lastStatusMessage: earnResult.message });
            return false;
          }

          const nextState: MvpGameState = {
            ...get().gameState,
            treelings: earnResult.balance,
          };
          const lastSaveError = persistActiveState(nextState, nowMs);
          set({
            gameState: nextState,
            lastStatusMessage: `Earned +${earnResult.earned} Treelings.`,
            lastSaveError,
          });
          return true;
        },

        resetGameState: (nowMs = Date.now()) => {
          if (get().activeMode === 'demo') {
            get().resetDemoMode(nowMs);
            return;
          }

          getActiveRepository().clear();
          set({
            gameState: createInitialMvpState(content, nowMs),
            saveSource: 'default',
            selectedTool: getDefaultTool(content),
            focusedPlotId: null,
            hasAnnouncedVictoryInSession: false,
            lastPlotFeedback: null,
            completedTriviaRoundsInSession: 0,
            claimedTriviaRoundIds: [],
            lastStatusMessage:
              'Reset Whispering Woods to initial MVP state (150 Treelings + 2 starter seeds).',
            lastSaveError: null,
          });
        },
      };
    }),
  );
}

export const useGameStore = createGameStore();
