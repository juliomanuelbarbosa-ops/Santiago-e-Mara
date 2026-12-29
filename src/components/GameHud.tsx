import {
  Compass,
  Gamepad2,
  Pause,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BIOME_CONFIGS } from '../game/biomes';
import type { HudSnapshot } from '../game/types';
import { ImaginationMaskIcon, SiblingEmblem, ToyPartIcon } from './GameIcons';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchPad: boolean;
  onNextBiome: () => void;
  onToggleAssist: () => void;
  onToggleTouchPad: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onInteractCar: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function GameHud({
  hud,
  muted,
  showTouchPad,
  onNextBiome,
  onToggleAssist,
  onToggleTouchPad,
  onToggleMute,
  onPause,
  onInteractCar,
}: GameHudProps) {
  const biomeCfg = BIOME_CONFIGS[hud.currentBiome];
  const isSantiago = hud.activeCharacter === 'SANTIAGO';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Tactile Cool Shades Vision optical rim vignette (no backdrop-filter over WebGL!) */}
      {hud.shadesVisionActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow:
              'inset 0 0 85px rgba(236, 72, 153, 0.34), inset 0 0 24px rgba(168, 85, 247, 0.45)',
          }}
        />
      )}

      {/* Top Perimeter Row: Left Sibling & Score Cluster + Right Compact Utility Buttons */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        {/* Top-Left World-Matched Storybook HUD Cluster */}
        <div
          className="flex min-w-0 items-center gap-2.5 rounded-2xl border-2 px-2.5 py-2 sm:gap-3 sm:px-3.5 sm:py-2.5"
          style={{
            backgroundColor: hud.shadesVisionActive
              ? 'rgba(38, 18, 84, 0.94)'
              : 'rgba(22, 18, 34, 0.9)',
            borderColor: hud.shadesVisionActive
              ? '#FF4081'
              : isSantiago
                ? 'rgba(56, 189, 248, 0.68)'
                : 'rgba(244, 114, 182, 0.68)',
            boxShadow:
              '0 10px 26px rgba(10, 8, 22, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
          }}
        >
          <SiblingEmblem
            character={hud.activeCharacter}
            shadesOn={hud.shadesVisionActive}
            className="h-9 w-9 shrink-0 sm:h-11 sm:w-11"
          />

          <div className="flex min-w-0 flex-col">
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span className="font-display text-sm font-bold leading-tight text-[#FFFDF7] whitespace-nowrap sm:text-base">
                {isSantiago ? 'Santiago' : 'Mara'}
              </span>
              <span className="truncate text-[11px] font-semibold text-[#A5D8FF] whitespace-nowrap sm:text-xs">
                {biomeCfg.shortName}
              </span>
            </div>

            {/* Hero-to-Kicker Tabular Counters matching in-world props */}
            <div className="mt-0.5 flex items-center gap-2.5 sm:mt-1 sm:gap-3.5">
              <div className="flex items-center gap-1" aria-label="Toy Parts collected">
                <ToyPartIcon className="h-4 w-4 shrink-0" />
                <span className="font-mono-num text-xs font-bold text-[#FDE047] sm:text-sm">
                  {hud.biomePartsFound}/{hud.biomePartsTotal}
                </span>
              </div>
              <div className="flex items-center gap-1" aria-label="Imagination Masks found">
                <ImaginationMaskIcon className="h-4 w-4 shrink-0" />
                <span className="font-mono-num text-xs font-bold text-[#F0ABFC] sm:text-sm">
                  {hud.biomeMasksFound}/{hud.biomeMasksTotal}
                </span>
              </div>
              {biomeCfg.isTimeTrial && (
                <div className="hidden items-center gap-1 text-xs font-semibold text-[#FDBA74] sm:flex">
                  <span>TIME</span>
                  <span className="font-mono-num text-sm font-bold text-white">
                    {formatTimer(hud.biomeElapsedSec)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top-Right Compact Utility Controls */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Next Biome"
            title="Next Biome (B)"
            onClick={(e) => {
              e.currentTarget.blur();
              onNextBiome();
            }}
            className="storybook-pill-btn flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#1B182A]/90 text-xs font-semibold text-[#FFFDF7] hover:bg-[#2B2642] whitespace-nowrap shrink-0 cursor-pointer sm:h-10 sm:w-auto sm:px-3"
          >
            <Compass className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <span className="hidden sm:inline">Next Biome</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.assistAutoJump ? 'Disable Auto-Jump Assist' : 'Enable Auto-Jump Assist'}
            aria-pressed={hud.assistAutoJump}
            title="Toggle Auto-Jump Assist (J)"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAssist();
            }}
            className={`storybook-pill-btn hidden h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer sm:flex ${
              hud.assistAutoJump
                ? 'border-[#34D399]/60 bg-[#065F46]/92 text-[#ECFDF5] hover:bg-[#047857]'
                : 'border-white/20 bg-[#1B182A]/90 text-[#CBD5E1] hover:bg-[#2B2642]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">
              {hud.assistAutoJump ? 'Assist On' : 'Assist Off'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={showTouchPad ? 'Hide Touch Controls' : 'Show Touch Controls'}
            aria-pressed={showTouchPad}
            title="Toggle On-Screen Touch Controls"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTouchPad();
            }}
            className={`storybook-pill-btn hidden h-10 w-10 items-center justify-center rounded-xl border cursor-pointer sm:flex ${
              showTouchPad
                ? 'border-[#FBBF24]/70 bg-[#92400E]/92 text-[#FEF3C7]'
                : 'border-white/20 bg-[#1B182A]/90 text-[#E2E8F0] hover:bg-[#2B2642]'
            }`}
          >
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            title="Mute / Unmute"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="storybook-pill-btn flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#1B182A]/90 text-[#FFFDF7] hover:bg-[#2B2642] cursor-pointer sm:h-10 sm:w-10"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#FCA5A5]" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#FDE047]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Game"
            title="Pause (Esc / P)"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="storybook-pill-btn flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#1B182A]/90 text-[#FFFDF7] hover:bg-[#2B2642] cursor-pointer sm:h-10 sm:w-10"
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Contextual Non-Intrusive Top-Center Banner (Cool Shades / Sibling Swap / Mask Found) */}
      <div className="pointer-events-none mx-auto mb-auto mt-3 flex flex-col items-center gap-2">
        {hud.shadesVisionActive && (
          <div className="rounded-xl border border-[#FF4081] bg-[#2D145E]/92 px-4 py-1.5 text-xs font-bold tracking-wide text-[#FF80AB] shadow-md">
            Cool Shades Vision Active · Hidden bridges & masks visible
          </div>
        )}
        {hud.bannerText && !hud.shadesVisionActive && (
          <div className="rounded-xl border border-white/20 bg-[#1B182A]/90 px-4 py-1.5 text-xs font-semibold text-[#FEF08A] shadow-md">
            {hud.bannerText}
          </div>
        )}
        {hud.nearCar && !hud.isDrivingCar && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractCar();
            }}
            className="pointer-events-auto storybook-pill-btn rounded-xl border-2 border-[#FDE047] bg-[#DC2626] px-4 py-2 text-xs font-bold text-white shadow-lg hover:bg-[#EF4444] cursor-pointer"
          >
            Drive Electric Toy Car [F]
          </button>
        )}
        {hud.isDrivingCar && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractCar();
            }}
            className="pointer-events-auto storybook-pill-btn rounded-xl border border-white/30 bg-[#1B182A]/90 px-4 py-1.5 text-xs font-semibold text-[#FFFDF7] hover:bg-[#2B2642] cursor-pointer"
          >
            Exit Toy Car [F]
          </button>
        )}
      </div>

      {/* Subtle Bottom Ability Cue Line when Touch Pad is hidden on desktop */}
      {!showTouchPad && (
        <div className="mx-auto mb-1 flex items-center gap-3 text-xs font-semibold text-[#FFF8EB]/92 hud-stroke">
          <span>[WASD] Move</span>
          <span aria-hidden="true">·</span>
          <span>[Space] {isSantiago ? 'Heroic Leap' : 'Jump'}</span>
          <span aria-hidden="true">·</span>
          <span>
            [Shift/E]{' '}
            {isSantiago
              ? 'Turbo Dash'
              : hud.isGrounded
                ? hud.shadesVisionActive
                  ? 'Shades Off'
                  : 'Cool Shades'
                : 'Stomp'}
          </span>
          <span aria-hidden="true">·</span>
          <span>[Q] Swap</span>
          {!isSantiago && (
            <>
              <span aria-hidden="true">·</span>
              <span>[C] {hud.isCrawling ? 'Stand' : 'Tiny Crawl'}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
