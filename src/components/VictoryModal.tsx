import { ArrowRight, RotateCcw, Trophy } from 'lucide-react';
import { BIOME_CONFIGS } from '../game/biomes';
import { getNextBiomeId } from '../game/engine';
import type { HudSnapshot } from '../game/types';
import { ImaginationMaskIcon, ToyPartIcon } from './GameIcons';

interface VictoryModalProps {
  hud: HudSnapshot;
  onNextBiome: () => void;
  onReplayBiome: () => void;
}

function formatClearTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function VictoryModal({ hud, onNextBiome, onReplayBiome }: VictoryModalProps) {
  const cfg = BIOME_CONFIGS[hud.currentBiome];
  const nextCfg = BIOME_CONFIGS[getNextBiomeId(hud.currentBiome)];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0D0A18]/78 p-4"
    >
      <div className="storybook-card flex w-full max-w-[440px] flex-col items-center gap-5 rounded-3xl p-6 text-center text-[#FFFDF7]">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FEF08A] bg-[#F59E0B] text-[#1F130B] shadow-lg">
          <Trophy className="h-7 w-7" aria-hidden="true" />
        </div>

        <div>
          <h2 id="victory-modal-title" className="font-display text-3xl font-bold text-[#FEF08A]">
            World Complete!
          </h2>
          <p className="mt-1 text-sm text-[#E2E8F0]">
            Santiago and Mara discovered every treasure in {cfg.displayName}.
          </p>
        </div>

        {/* 3 Clean Tabular Mastery Metrics */}
        <div className="grid w-full grid-cols-3 gap-2.5">
          <div className="flex flex-col items-center rounded-2xl border border-white/12 bg-[#141120] p-3">
            <ToyPartIcon className="h-5 w-5" />
            <span className="mt-1 font-mono-num text-lg font-bold text-[#FDE047]">
              {hud.biomePartsFound}/{hud.biomePartsTotal}
            </span>
            <span className="text-[11px] font-medium text-[#94A3B8]">Toy Parts</span>
          </div>

          <div className="flex flex-col items-center rounded-2xl border border-white/12 bg-[#141120] p-3">
            <ImaginationMaskIcon className="h-5 w-5" />
            <span className="mt-1 font-mono-num text-lg font-bold text-[#F0ABFC]">
              {hud.biomeMasksFound}/{hud.biomeMasksTotal}
            </span>
            <span className="text-[11px] font-medium text-[#94A3B8]">Masks</span>
          </div>

          <div className="flex flex-col items-center rounded-2xl border border-white/12 bg-[#141120] p-3">
            <span className="font-mono-num mt-1 text-lg font-bold text-[#38BDF8]">
              {formatClearTime(hud.biomeElapsedSec)}
            </span>
            <span className="mt-1 text-[11px] font-medium text-[#94A3B8]">Clear Time</span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onNextBiome}
            className="storybook-pill-btn flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#FEF08A] bg-[#F59E0B] py-3 font-display text-base font-bold text-[#1F130B] hover:bg-[#FBBF24] cursor-pointer"
          >
            <span>Next: {nextCfg.shortName}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onReplayBiome}
            className="storybook-pill-btn flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#252038] py-2.5 text-xs font-semibold text-white hover:bg-[#322B4A] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay {cfg.shortName}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
