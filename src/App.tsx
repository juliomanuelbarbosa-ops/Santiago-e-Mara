import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AndroidExportModal } from './components/AndroidExportModal';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';
import { VictoryModal } from './components/VictoryModal';
import { createInitialGameState, toHudSnapshot } from './game/engine';
import { GameCanvas, type GameControllerHandle } from './game/GameCanvas';
import { loadSavedAdventure, saveAdventure } from './game/storage';
import type { BiomeId, HudSnapshot } from './game/types';

function detectInitialAutostart(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

function detectTouchViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth <= 900 || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

export default function App() {
  const initialSave = useMemo(() => loadSavedAdventure(), []);
  const autostart = useMemo(() => detectInitialAutostart(), []);
  const initialPhase = autostart ? 'playing' : 'title';

  const [hud, setHud] = useState<HudSnapshot>(() =>
    toHudSnapshot(
      createInitialGameState(
        'LIVING_ROOM',
        initialPhase,
        initialSave.totalScore,
        initialSave.totalMasks,
        initialSave.assistAutoJump,
      ),
    ),
  );
  const [muted, setMuted] = useState(initialSave.muted);
  const [showTouchPad, setShowTouchPad] = useState(() => detectTouchViewport());
  const [showAndroidModal, setShowAndroidModal] = useState(false);

  const controllerRef = useRef<GameControllerHandle | null>(null);
  const saveRef = useRef(initialSave);

  // Sync mute & auto-jump preference to localStorage
  useEffect(() => {
    saveRef.current = {
      ...saveRef.current,
      muted,
      assistAutoJump: hud.assistAutoJump,
      totalScore: Math.max(saveRef.current.totalScore, hud.totalScore),
      totalMasks: Math.max(saveRef.current.totalMasks, hud.totalMasks),
    };
    saveAdventure(saveRef.current);
  }, [muted, hud.assistAutoJump, hud.totalScore, hud.totalMasks]);

  const handleHudUpdate = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
  }, []);

  const handleBiomeCleared = useCallback((snapshot: HudSnapshot) => {
    const prev = saveRef.current.biomes[snapshot.currentBiome];
    const bestTime =
      prev?.bestTimeSec != null
        ? Math.min(prev.bestTimeSec, snapshot.biomeElapsedSec)
        : snapshot.biomeElapsedSec;
    saveRef.current = {
      ...saveRef.current,
      totalScore: Math.max(saveRef.current.totalScore, snapshot.totalScore),
      totalMasks: Math.max(saveRef.current.totalMasks, snapshot.totalMasks),
      biomes: {
        ...saveRef.current.biomes,
        [snapshot.currentBiome]: {
          partsCollected: snapshot.biomePartsFound,
          totalParts: snapshot.biomePartsTotal,
          masksFound: snapshot.biomeMasksFound,
          totalMasks: snapshot.biomeMasksTotal,
          cleared: true,
          bestTimeSec: bestTime,
        },
      },
    };
    saveAdventure(saveRef.current);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      controllerRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleSelectBiome = useCallback((biome: BiomeId) => {
    controllerRef.current?.selectBiome(biome);
  }, []);

  const handleOpenAndroidExport = useCallback(() => {
    if (hud.phase === 'playing') {
      controllerRef.current?.setPhase('paused');
    }
    setShowAndroidModal(true);
  }, [hud.phase]);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#1B1826]">
      {/* Isolated Full-Bleed Three.js 3D Viewport */}
      <GameCanvas
        initialBiome="LIVING_ROOM"
        initialPhase={initialPhase}
        initialScore={initialSave.totalScore}
        initialMasks={initialSave.totalMasks}
        initialAssist={initialSave.assistAutoJump}
        initialMuted={initialSave.muted}
        controllerRef={controllerRef}
        onHudUpdate={handleHudUpdate}
        onBiomeCleared={handleBiomeCleared}
      />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleOverlay
          selectedBiome={hud.currentBiome}
          totalScore={hud.totalScore}
          totalMasks={hud.totalMasks}
          onSelectBiome={handleSelectBiome}
          onStart={() => controllerRef.current?.startGame()}
          onOpenAndroidExport={handleOpenAndroidExport}
        />
      )}

      {/* Active Gameplay World-Matched HUD + Optional Virtual Touch Controls */}
      {hud.phase === 'playing' && (
        <>
          <GameHud
            hud={hud}
            muted={muted}
            showTouchPad={showTouchPad}
            onNextBiome={() => controllerRef.current?.nextBiome()}
            onToggleAssist={() => controllerRef.current?.toggleAutoJump()}
            onToggleTouchPad={() => setShowTouchPad((v) => !v)}
            onToggleMute={handleToggleMute}
            onPause={() => controllerRef.current?.setPhase('paused')}
            onInteractCar={() => controllerRef.current?.triggerInteract()}
          />

          {showTouchPad && (
            <TouchControls
              activeCharacter={hud.activeCharacter}
              isGrounded={hud.isGrounded}
              shadesActive={hud.shadesVisionActive}
              isCrawling={hud.isCrawling}
              isDrivingCar={hud.isDrivingCar}
              nearCar={hud.nearCar}
              onMove={(x, z) => controllerRef.current?.setJoystickVector(x, z)}
              onJump={() => controllerRef.current?.triggerJump()}
              onSpecial={() => controllerRef.current?.triggerSpecial()}
              onSwap={() => controllerRef.current?.swapCharacter()}
              onCrawl={() => controllerRef.current?.triggerCrawl()}
              onInteractCar={() => controllerRef.current?.triggerInteract()}
            />
          )}
        </>
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && !showAndroidModal && (
        <PauseModal
          hud={hud}
          onResume={() => controllerRef.current?.setPhase('playing')}
          onRestart={() => controllerRef.current?.restartBiome()}
          onSelectBiome={(biome) => {
            controllerRef.current?.selectBiome(biome);
            controllerRef.current?.setPhase('playing');
          }}
          onToggleAssist={() => controllerRef.current?.toggleAutoJump()}
          onOpenAndroidExport={handleOpenAndroidExport}
          onReturnTitle={() => controllerRef.current?.setPhase('title')}
        />
      )}

      {/* World Complete / Victory Modal */}
      {hud.phase === 'gameover' && (
        <VictoryModal
          hud={hud}
          onNextBiome={() => controllerRef.current?.nextBiome()}
          onReplayBiome={() => controllerRef.current?.restartBiome()}
        />
      )}

      {/* Push-Ready Android Native Project & GitHub Actions APK Export Modal */}
      {showAndroidModal && <AndroidExportModal onClose={() => setShowAndroidModal(false)} />}
    </main>
  );
}
