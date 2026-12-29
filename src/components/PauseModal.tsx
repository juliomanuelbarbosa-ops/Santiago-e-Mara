import { Code2, Home, Play, RotateCcw } from 'lucide-react';
import { BIOME_CONFIGS, BIOME_ORDER } from '../game/biomes';
import type { BiomeId, HudSnapshot } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onSelectBiome: (biome: BiomeId) => void;
  onToggleAssist: () => void;
  onOpenAndroidExport: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  hud,
  onResume,
  onRestart,
  onSelectBiome,
  onToggleAssist,
  onOpenAndroidExport,
  onReturnTitle,
}: PauseModalProps) {
  const cfg = BIOME_CONFIGS[hud.currentBiome];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0D0A18]/76 p-4"
    >
      <div className="storybook-card flex w-full max-w-[460px] flex-col gap-5 rounded-3xl p-6 text-[#FFFDF7]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="pause-modal-title" className="font-display text-2xl font-bold">
              Adventure Paused
            </h2>
            <p className="mt-0.5 text-sm text-[#CBD5E1]">{cfg.displayName}</p>
          </div>
          <div className="text-right font-mono-num text-xs text-[#FDE047]">
            <div>
              {hud.biomePartsFound}/{hud.biomePartsTotal} Parts
            </div>
            <div className="text-[#F0ABFC]">
              {hud.biomeMasksFound}/{hud.biomeMasksTotal} Masks
            </div>
          </div>
        </div>

        {/* Accessibility & Sibling Quick Settings */}
        <div className="flex items-center justify-between rounded-2xl border border-white/12 bg-[#141120] px-4 py-3">
          <div>
            <div className="text-sm font-semibold text-white">Auto-Jump Assist</div>
            <div className="text-xs text-[#94A3B8]">
              Automatically hops off ledges while sprinting
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleAssist}
            aria-pressed={hud.assistAutoJump}
            className={`storybook-pill-btn rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
              hud.assistAutoJump
                ? 'bg-[#10B981] text-[#052E16]'
                : 'bg-[#334155] text-[#E2E8F0]'
            }`}
          >
            {hud.assistAutoJump ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        {/* Jump to Any Biome */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-[#94A3B8]">Jump to World</span>
          <div className="flex flex-wrap gap-1.5">
            {BIOME_ORDER.map((id) => {
              const b = BIOME_CONFIGS[id];
              const active = id === hud.currentBiome;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectBiome(id)}
                  className={`storybook-pill-btn rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-[#F59E0B] text-[#1F130B]'
                      : 'bg-[#262238] text-[#E2E8F0] hover:bg-[#352F4D]'
                  }`}
                >
                  {b.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onResume}
            className="storybook-pill-btn flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#FEF08A] bg-[#F59E0B] py-3 font-display text-base font-bold text-[#1F130B] hover:bg-[#FBBF24] cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Resume Adventure</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="storybook-pill-btn flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#252038] py-2.5 text-xs font-semibold text-white hover:bg-[#322B4A] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restart World</span>
            </button>
            <button
              type="button"
              onClick={onOpenAndroidExport}
              className="storybook-pill-btn flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#252038] py-2.5 text-xs font-semibold text-[#7DD3FC] hover:bg-[#322B4A] cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Android APK Repo</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onReturnTitle}
            className="storybook-pill-btn flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Title Screen</span>
          </button>
        </div>
      </div>
    </div>
  );
}
