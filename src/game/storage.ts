import type { BiomeId, BiomeProgressRecord } from './types';

const STORAGE_KEY = 'santiago_mara_adventure_v1';

export interface SavedAdventureData {
  totalScore: number;
  totalMasks: number;
  assistAutoJump: boolean;
  muted: boolean;
  biomes: Partial<Record<BiomeId, BiomeProgressRecord>>;
}

const DEFAULT_SAVE: SavedAdventureData = {
  totalScore: 0,
  totalMasks: 0,
  assistAutoJump: true,
  muted: false,
  biomes: {},
};

export function loadSavedAdventure(): SavedAdventureData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, biomes: {} };
    const parsed = JSON.parse(raw) as Partial<SavedAdventureData>;
    return {
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      totalMasks: typeof parsed.totalMasks === 'number' ? parsed.totalMasks : 0,
      assistAutoJump:
        typeof parsed.assistAutoJump === 'boolean' ? parsed.assistAutoJump : true,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      biomes: parsed.biomes && typeof parsed.biomes === 'object' ? parsed.biomes : {},
    };
  } catch {
    return { ...DEFAULT_SAVE, biomes: {} };
  }
}

export function saveAdventure(data: SavedAdventureData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}
