import { useRef, useState } from 'react';
import type { CharacterId } from '../game/types';

interface TouchControlsProps {
  activeCharacter: CharacterId;
  isGrounded: boolean;
  shadesActive: boolean;
  isCrawling: boolean;
  isDrivingCar: boolean;
  nearCar: boolean;
  onMove: (x: number, z: number) => void;
  onJump: () => void;
  onSpecial: () => void;
  onSwap: () => void;
  onCrawl: () => void;
  onInteractCar: () => void;
}

const MAX_RADIUS = 46;

export function TouchControls({
  activeCharacter,
  isGrounded,
  shadesActive,
  isCrawling,
  isDrivingCar,
  nearCar,
  onMove,
  onJump,
  onSpecial,
  onSwap,
  onCrawl,
  onInteractCar,
}: TouchControlsProps) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const specialLabel =
    activeCharacter === 'SANTIAGO'
      ? 'DASH'
      : isGrounded
        ? shadesActive
          ? 'SHADES ON'
          : 'SHADES'
        : 'STOMP';

  const specialBg =
    activeCharacter === 'SANTIAGO'
      ? '#F59E0B'
      : isGrounded
        ? shadesActive
          ? '#DB2777'
          : '#7C3AED'
        : '#E11D48';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex items-end justify-between p-4 sm:p-6">
      {/* Left Virtual Movement Joystick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Movement Joystick"
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-32 w-32 items-center justify-center rounded-full border-2 border-white/35 bg-[#1B182A]/68 shadow-lg touch-none"
      >
        <div
          className="h-12 w-12 rounded-full border-2 border-[#FFFDF7] bg-[#FFFDF7]/90 shadow-md"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Context-Sensitive Action Pad (mirrors Android TouchControls.kt) */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-2.5">
          {(nearCar || isDrivingCar) && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={isDrivingCar ? 'Exit Toy Car' : 'Drive Toy Car'}
              onClick={(e) => {
                e.currentTarget.blur();
                onInteractCar();
              }}
              className="storybook-pill-btn flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FEF08A] bg-[#DC2626] font-display text-[11px] font-bold text-white shadow-lg cursor-pointer"
            >
              {isDrivingCar ? 'EXIT' : 'DRIVE'}
            </button>
          )}

          {activeCharacter === 'MARA' && !isDrivingCar && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={isCrawling ? 'Stand Up' : 'Tiny Crawl'}
              onClick={(e) => {
                e.currentTarget.blur();
                onCrawl();
              }}
              className="storybook-pill-btn flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/40 font-display text-[11px] font-bold text-white shadow-lg cursor-pointer"
              style={{ backgroundColor: isCrawling ? '#6D28D9' : 'rgba(88, 28, 135, 0.88)' }}
            >
              CRAWL
            </button>
          )}

          {!isDrivingCar && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Swap Sibling"
              onClick={(e) => {
                e.currentTarget.blur();
                onSwap();
              }}
              className="storybook-pill-btn flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/45 bg-[#0F766E] font-display text-[11px] font-bold text-white shadow-lg cursor-pointer"
            >
              SWAP
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!isDrivingCar && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={specialLabel}
              onClick={(e) => {
                e.currentTarget.blur();
                onSpecial();
              }}
              className="storybook-pill-btn flex h-[68px] w-[68px] items-center justify-center rounded-full border-2 border-white/55 text-center font-display text-[11px] font-bold leading-tight text-white shadow-lg cursor-pointer"
              style={{ backgroundColor: specialBg }}
            >
              {specialLabel}
            </button>
          )}

          {!isDrivingCar && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Jump"
              onClick={(e) => {
                e.currentTarget.blur();
                onJump();
              }}
              className="storybook-pill-btn flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-white/60 bg-[#1D70D8] font-display text-xs font-bold text-white shadow-lg cursor-pointer"
            >
              JUMP
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
