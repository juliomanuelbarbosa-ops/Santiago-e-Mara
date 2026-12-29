import { Code2, Play } from 'lucide-react';
import { BIOME_CONFIGS, BIOME_ORDER } from '../game/biomes';
import type { BiomeId } from '../game/types';
import { TitleCrestLockup } from './GameIcons';

interface TitleOverlayProps {
  selectedBiome: BiomeId;
  totalScore: number;
  totalMasks: number;
  onSelectBiome: (biome: BiomeId) => void;
  onStart: () => void;
  onOpenAndroidExport: () => void;
}

export function TitleOverlay({
  selectedBiome,
  totalScore,
  totalMasks,
  onSelectBiome,
  onStart,
  onOpenAndroidExport,
}: TitleOverlayProps) {
  const activeCfg = BIOME_CONFIGS[selectedBiome];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Cinematic edge vignette + calm left-side scrim so title lockup reads effortlessly over sunlit 3D worlds */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 65% 50%, rgba(16,12,28,0) 48%, rgba(12,9,24,0.42) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-0 w-full max-w-[560px] bg-gradient-to-r from-[#141022]/84 via-[#141022]/48 to-transparent"
      />

      {/* Top row: Quiet unboxed progress metadata when player has saved items */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs font-semibold tracking-wide text-[#FFF5E1]/92 hud-stroke">
          <span>6 Worlds</span>
          <span aria-hidden="true">·</span>
          <span>Includes Arcos de Valdevez</span>
          {(totalScore > 0 || totalMasks > 0) && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#FDE047]">
                {totalScore} Parts / {totalMasks} Masks
              </span>
            </>
          )}
        </div>
      </div>

      {/* Asymmetric Left-Third Hero Title & Primary Action */}
      <div className="relative z-10 my-auto flex max-w-[440px] flex-col items-start gap-5">
        <TitleCrestLockup />

        <p className="max-w-[38ch] text-sm font-medium leading-relaxed text-[#FFF8EB] sm:text-base hud-stroke">
          Team up with Santiago and Mara across oversized rooms, ball pits, snowy slopes, sunlit
          gardens, and historic Arcos de Valdevez—zero ads, zero penalties, pure play.
        </p>

        {/* Primary & Secondary Actions (<= 2 CTA buttons) */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="storybook-pill-btn flex items-center gap-2.5 rounded-xl border-2 border-[#FEF08A] bg-gradient-to-b from-[#FBBF24] to-[#EA8C00] px-6 py-3 font-display text-lg font-bold text-[#1F130B] shadow-[0_10px_28px_rgba(245,158,11,0.48),inset_0_2px_0_rgba(255,255,255,0.45)] hover:from-[#FCD34D] hover:to-[#F59E0B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            <span>Play Adventure</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAndroidExport();
            }}
            className="storybook-pill-btn flex items-center gap-2 rounded-xl border border-white/25 bg-[#1B182A]/90 px-4 py-3 text-sm font-semibold text-[#FFF8EB] hover:bg-[#2A2540] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <span>Android APK Repo</span>
          </button>
        </div>

        {/* Interactive Biome Switcher Segmented Row */}
        <div className="pointer-events-auto flex flex-col gap-2 pt-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose starting biome">
            {BIOME_ORDER.map((id) => {
              const cfg = BIOME_CONFIGS[id];
              const isSelected = id === selectedBiome;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectBiome(id);
                  }}
                  aria-pressed={isSelected}
                  className={`storybook-pill-btn rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFFDF7] text-[#1A1626] shadow-sm'
                      : 'bg-[#191626]/82 text-[#E5E0F2] hover:bg-[#2B2640]'
                  }`}
                >
                  {cfg.shortName}
                </button>
              );
            })}
          </div>
          <p className="text-xs font-medium text-[#F5ECD8]/90 hud-stroke">
            {activeCfg.displayName} — {activeCfg.description}
          </p>
        </div>
      </div>

      {/* Flat borderless bottom control hint */}
      <div className="relative z-10 flex items-center justify-between text-xs font-medium text-[#FFF8EB]/90 hud-stroke">
        <span>
          WASD / Arrows Move · Space Jump · Shift Dash / Cool Shades · Q Swap Sibling · C Crawl · F
          Drive Car · Esc Pause
        </span>
      </div>
    </div>
  );
}
