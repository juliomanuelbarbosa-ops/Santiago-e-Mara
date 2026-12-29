import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BIOME_SKY_PALETTES, createAtmosphericSkyDome } from './atmosphere';
import { GameAudio } from './audio';
import { BIOME_CONFIGS } from './biomes';
import { buildBiomeScene, type BiomeSceneBundle } from './biomeScenery';
import {
  createInitialGameState,
  emptyInput,
  getActivePosition,
  getActiveYaw,
  getAudioStemTargets,
  loadBiomeIntoState,
  stepSimulation,
  toHudSnapshot,
} from './engine';
import { buildMaraRig, buildSantiagoRig, buildToyCarRig } from './models';
import { createContactShadowTexture } from './textures';
import type { BiomeId, GamePhase, GameState, HudSnapshot, InputState } from './types';

export interface GameControllerHandle {
  startGame: () => void;
  setPhase: (phase: GamePhase) => void;
  selectBiome: (biome: BiomeId) => void;
  nextBiome: () => void;
  restartBiome: () => void;
  swapCharacter: () => void;
  triggerJump: () => void;
  triggerSpecial: () => void;
  triggerCrawl: () => void;
  triggerInteract: () => void;
  toggleAutoJump: () => void;
  setJoystickVector: (x: number, z: number) => void;
  setMuted: (muted: boolean) => void;
}

interface GameCanvasProps {
  initialBiome: BiomeId;
  initialPhase: GamePhase;
  initialScore: number;
  initialMasks: number;
  initialAssist: boolean;
  initialMuted: boolean;
  controllerRef: React.MutableRefObject<GameControllerHandle | null>;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onBiomeCleared: (snapshot: HudSnapshot) => void;
}

interface ParticleSlot {
  active: boolean;
  age: number;
  life: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 72;

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _lookCurr = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _skyTarget = new THREE.Color();
const _fogTarget = new THREE.Color();
const _shadesSky = new THREE.Color(0x281e5d);
const _shadesFog = new THREE.Color(0x4b2478);
const _normalSun = new THREE.Color(0xffeacc);
const _shadesSun = new THREE.Color(0xc4a1ff);
const _normalHemi = new THREE.Color(0xdbeeff);
const _shadesHemi = new THREE.Color(0x9a8cff);
const _normalFloorTint = new THREE.Color(0xffffff);
const _shadesFloorTint = new THREE.Color(0x8c96ff);

export function GameCanvas({
  initialBiome,
  initialPhase,
  initialScore,
  initialMasks,
  initialAssist,
  initialMuted,
  controllerRef,
  onHudUpdate,
  onBiomeCleared,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onHudUpdateRef = useRef(onHudUpdate);
  const onBiomeClearedRef = useRef(onBiomeCleared);
  onHudUpdateRef.current = onHudUpdate;
  onBiomeClearedRef.current = onBiomeCleared;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) from renderer string
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const audio = new GameAudio(initialMuted);

    // Core Three.js Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    mount.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Scene + Studio PBR Environment Reflections + GLSL Atmospheric Sky Dome
    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const initialSkyPal = BIOME_SKY_PALETTES[initialBiome];
    scene.background = new THREE.Color(initialSkyPal.horizon);
    scene.fog = new THREE.Fog(initialSkyPal.horizon, 34, 112);

    const skyDome = createAtmosphericSkyDome(initialBiome);
    scene.add(skyDome.mesh);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      50,
      (mount.clientWidth || window.innerWidth) / Math.max(1, mount.clientHeight || window.innerHeight),
      0.1,
      190,
    );

    // Balanced Golden-Hour Pixar 3-Point Lighting Rig (<= 1 shadow caster + 1 warm lantern accent)
    const hemiLight = new THREE.HemisphereLight(0xdbeeff, 0x9c7b56, 0.96);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffeacc, 1.85);
    sunLight.position.set(18, 26, 16);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 85;
      const d = 26;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.025;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xd8c4ff, 0.65);
    rimLight.position.set(-16, 14, -20);
    scene.add(rimLight);

    // Warm golden ambient accent light illuminating central landmarks (bridge lanterns / living room lamp)
    const lanternLight = new THREE.PointLight(0xffbe6b, 2.2, 22, 1.8);
    lanternLight.position.set(0, 4.2, -3.5);
    scene.add(lanternLight);

    // Mutable simulation state
    let gameState: GameState = createInitialGameState(
      initialBiome,
      initialPhase,
      initialScore,
      initialMasks,
      initialAssist,
    );

    // Characters & Vehicle Rigs
    const santiagoRig = buildSantiagoRig();
    const maraRig = buildMaraRig();
    const toyCarRig = buildToyCarRig();
    scene.add(santiagoRig.root, maraRig.root, toyCarRig.root);

    // Ground Contact Shadows for Santiago, Mara & Toy Car
    const shadowTex = createContactShadowTexture();
    const charShadowGeo = new THREE.CircleGeometry(0.58, 18);
    const charShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });
    const santiagoShadow = new THREE.Mesh(charShadowGeo, charShadowMat);
    santiagoShadow.rotation.x = -Math.PI / 2;
    const maraShadow = new THREE.Mesh(charShadowGeo, charShadowMat);
    maraShadow.rotation.x = -Math.PI / 2;
    const carShadowGeo = new THREE.CircleGeometry(1.55, 20);
    const carShadow = new THREE.Mesh(carShadowGeo, charShadowMat);
    carShadow.rotation.x = -Math.PI / 2;
    scene.add(santiagoShadow, maraShadow, carShadow);

    // Active sibling beacon halo on ground so player always spots who they control
    const ringGeo = new THREE.RingGeometry(0.52, 0.66, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const activeRing = new THREE.Mesh(ringGeo, ringMat);
    activeRing.rotation.x = -Math.PI / 2;
    scene.add(activeRing);

    // Pooled InstancedMesh Particles (zero GC)
    const partGeo = new THREE.IcosahedronGeometry(0.18, 0);
    const partMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      emissive: 0x222222,
    });
    const particleMesh = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    particleMesh.frustumCulled = false;
    scene.add(particleMesh);

    const particles: ParticleSlot[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      age: 0,
      life: 0.5,
      pos: new THREE.Vector3(0, -100, 0),
      vel: new THREE.Vector3(),
      scale: 0,
      color: new THREE.Color(0xffffff),
    }));
    let particleCursor = 0;

    const spawnBurst = (
      origin: { x: number; y: number; z: number },
      count: number,
      hexColor: number,
      speed = 4.2,
      upward = 3.5,
    ) => {
      for (let i = 0; i < count; i++) {
        const slot = particles[particleCursor];
        particleCursor = (particleCursor + 1) % MAX_PARTICLES;
        slot.active = true;
        slot.age = 0;
        slot.life = 0.35 + Math.random() * 0.35;
        slot.pos.set(origin.x, origin.y + 0.3, origin.z);
        const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
        const mag = speed * (0.45 + Math.random() * 0.75);
        slot.vel.set(Math.cos(angle) * mag, upward * (0.5 + Math.random() * 0.7), Math.sin(angle) * mag);
        slot.scale = 0.65 + Math.random() * 0.75;
        slot.color.setHex(hexColor);
      }
    };

    // Mount current biome scenery
    let biomeBundle: BiomeSceneBundle = buildBiomeScene(gameState, maxAnisotropy, isSoftwareGl);
    scene.add(biomeBundle.group);

    const rebuildBiomeScene = () => {
      scene.remove(biomeBundle.group);
      biomeBundle.dispose();
      biomeBundle = buildBiomeScene(gameState, maxAnisotropy, isSoftwareGl);
      scene.add(biomeBundle.group);
      audio.setBiome(gameState.currentBiome);
      const pal = BIOME_SKY_PALETTES[gameState.currentBiome];
      (scene.background as THREE.Color).setHex(pal.horizon);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.setHex(pal.horizon);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Input Tracking (Keyboard + Virtual Touch Controls)
    const keysHeld = new Set<string>();
    const pendingEdges = {
      jumpJustPressed: false,
      jumpJustReleased: false,
      specialJustPressed: false,
      crawlJustPressed: false,
      swapJustPressed: false,
      interactJustPressed: false,
    };
    let joystickX = 0;
    let joystickZ = 0;

    // Animation Juice Trackers
    let santiagoGait = 0;
    let maraGait = 0;
    let santiagoSquashY = 1;
    let maraSquashY = 1;
    let cameraTrauma = 0;
    let titleOrbitAngle = 0.35;
    let hudEmitAccum = 0;
    let dashTrailAccum = 0;
    let lastHudKey = '';
    let elapsedClock = 0;

    // Initialize camera immediately to a crisp starting frame
    const spawnPos = getActivePosition(gameState);
    if (gameState.phase === 'title') {
      camera.position.set(8.5, 5.4, 14.5);
      _lookCurr.set(-1.5, 1.4, -1.5);
    } else {
      camera.position.set(spawnPos.x, spawnPos.y + 5.6, spawnPos.z + 10.5);
      _lookCurr.set(spawnPos.x, spawnPos.y + 1.1, spawnPos.z - 2.0);
    }
    camera.lookAt(_lookCurr);

    const pushHud = (force = false) => {
      const snap = toHudSnapshot(gameState);
      const key = `${snap.phase}|${snap.activeCharacter}|${snap.currentBiome}|${snap.shadesVisionActive}|${snap.isGrounded}|${snap.isCrawling}|${snap.isDrivingCar}|${snap.nearCar}|${snap.dashReady}|${snap.assistAutoJump}|${snap.biomePartsFound}|${snap.biomeMasksFound}|${snap.totalScore}|${snap.bannerText}|${Math.floor(snap.biomeElapsedSec)}`;
      if (force || key !== lastHudKey) {
        lastHudKey = key;
        onHudUpdateRef.current(snap);
      }
    };

    // Sync body dataset for clean state observability
    const syncBodyState = () => {
      document.body.dataset.state = gameState.phase;
      document.body.dataset.biome = gameState.currentBiome;
      document.body.dataset.character = gameState.activeCharacter;
      document.body.dataset.shades = gameState.shadesVisionActive ? 'true' : 'false';
      document.body.dataset.crawling = gameState.isCrawling ? 'true' : 'false';
      document.body.dataset.driving = gameState.isDrivingCar ? 'true' : 'false';
    };
    syncBodyState();
    pushHud(true);

    // Expose imperative controls to React HUD / Modals
    controllerRef.current = {
      startGame: () => {
        audio.unlock();
        keysHeld.clear();
        gameState = { ...gameState, phase: 'playing' };
        syncBodyState();
        pushHud(true);
      },
      setPhase: (phase: GamePhase) => {
        keysHeld.clear();
        joystickX = 0;
        joystickZ = 0;
        gameState = { ...gameState, phase };
        syncBodyState();
        pushHud(true);
      },
      selectBiome: (biome: BiomeId) => {
        audio.unlock();
        keysHeld.clear();
        gameState = loadBiomeIntoState(gameState, biome);
        rebuildBiomeScene();
        const p = getActivePosition(gameState);
        if (gameState.phase === 'playing') {
          camera.position.set(p.x, p.y + 5.6, p.z + 10.5);
          _lookCurr.set(p.x, p.y + 1.1, p.z - 2.0);
        }
        syncBodyState();
        pushHud(true);
      },
      nextBiome: () => {
        audio.unlock();
        const idx = Object.keys(BIOME_CONFIGS).indexOf(gameState.currentBiome);
        const ids = Object.keys(BIOME_CONFIGS) as BiomeId[];
        const nextId = ids[(idx + 1) % ids.length];
        gameState = loadBiomeIntoState({ ...gameState, phase: 'playing' }, nextId);
        rebuildBiomeScene();
        const p = getActivePosition(gameState);
        camera.position.set(p.x, p.y + 5.6, p.z + 10.5);
        _lookCurr.set(p.x, p.y + 1.1, p.z - 2.0);
        syncBodyState();
        pushHud(true);
      },
      restartBiome: () => {
        audio.unlock();
        keysHeld.clear();
        gameState = loadBiomeIntoState({ ...gameState, phase: 'playing' }, gameState.currentBiome);
        rebuildBiomeScene();
        syncBodyState();
        pushHud(true);
      },
      swapCharacter: () => {
        audio.unlock();
        pendingEdges.swapJustPressed = true;
      },
      triggerJump: () => {
        audio.unlock();
        pendingEdges.jumpJustPressed = true;
      },
      triggerSpecial: () => {
        audio.unlock();
        pendingEdges.specialJustPressed = true;
      },
      triggerCrawl: () => {
        audio.unlock();
        pendingEdges.crawlJustPressed = true;
      },
      triggerInteract: () => {
        audio.unlock();
        pendingEdges.interactJustPressed = true;
      },
      toggleAutoJump: () => {
        gameState = { ...gameState, assistAutoJump: !gameState.assistAutoJump };
        pushHud(true);
      },
      setJoystickVector: (x: number, z: number) => {
        audio.unlock();
        joystickX = x;
        joystickZ = z;
      },
      setMuted: (muted: boolean) => {
        audio.setMuted(muted);
      },
    };

    // Keyboard listeners on window
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;

      if (gameState.phase === 'title' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        controllerRef.current?.startGame();
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        if (gameState.phase === 'playing') {
          e.preventDefault();
          controllerRef.current?.setPhase('paused');
        } else if (gameState.phase === 'paused') {
          e.preventDefault();
          controllerRef.current?.setPhase('playing');
        }
        return;
      }

      if (gameState.phase !== 'playing') return;

      audio.unlock();

      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Tab'
      ) {
        e.preventDefault();
      }

      if (!keysHeld.has(code)) {
        if (code === 'Space') pendingEdges.jumpJustPressed = true;
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') {
          pendingEdges.specialJustPressed = true;
        }
        if (code === 'KeyQ' || code === 'Tab') pendingEdges.swapJustPressed = true;
        if (code === 'KeyC') pendingEdges.crawlJustPressed = true;
        if (code === 'KeyF') pendingEdges.interactJustPressed = true;
        if (code === 'KeyB') controllerRef.current?.nextBiome();
        if (code === 'KeyJ') controllerRef.current?.toggleAutoJump();
        if (code === 'KeyR') controllerRef.current?.restartBiome();
      }
      keysHeld.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'Space' && keysHeld.has('Space')) {
        pendingEdges.jumpJustReleased = true;
      }
      keysHeld.delete(code);
    };

    const clearInputs = () => {
      keysHeld.clear();
      joystickX = 0;
      joystickZ = 0;
    };

    const onVisibilityChange = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // WebGL Context Loss Safeguard
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // ResizeObserver for crisp responsive viewport
    const handleResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = Math.max(1, mount.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);

    // Animation loop with Software WebGL afterDraw() pacing
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.max(0.001, (now - lastTime) / 1000);
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsedClock += dt;

      // 1. Assemble unified input frame
      let moveX = joystickX;
      let moveZ = joystickZ;
      if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) moveX -= 1;
      if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) moveX += 1;
      if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) moveZ -= 1;
      if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) moveZ += 1;

      const frameInput: InputState = {
        ...emptyInput(),
        moveX: Math.max(-1, Math.min(1, moveX)),
        moveZ: Math.max(-1, Math.min(1, moveZ)),
        jumpHeld: keysHeld.has('Space'),
        jumpJustPressed: pendingEdges.jumpJustPressed,
        jumpJustReleased: pendingEdges.jumpJustReleased,
        specialJustPressed: pendingEdges.specialJustPressed,
        crawlJustPressed: pendingEdges.crawlJustPressed,
        swapJustPressed: pendingEdges.swapJustPressed,
        interactJustPressed: pendingEdges.interactJustPressed,
      };
      pendingEdges.jumpJustPressed = false;
      pendingEdges.jumpJustReleased = false;
      pendingEdges.specialJustPressed = false;
      pendingEdges.crawlJustPressed = false;
      pendingEdges.swapJustPressed = false;
      pendingEdges.interactJustPressed = false;

      // 2. Advance physics simulation when playing
      if (gameState.phase === 'playing') {
        const prevPhase = gameState.phase;
        gameState = stepSimulation(gameState, frameInput, dt);

        // Process emitted audio & VFX events
        for (const ev of gameState.events) {
          audio.play(ev.type);
          switch (ev.type) {
            case 'jump':
              if (gameState.activeCharacter === 'SANTIAGO') santiagoSquashY = 1.24;
              else maraSquashY = 1.24;
              spawnBurst(ev.position, 6, 0xfff8e1, 2.8, 1.8);
              break;
            case 'land':
              if (gameState.activeCharacter === 'SANTIAGO') santiagoSquashY = 0.78;
              else maraSquashY = 0.78;
              spawnBurst(ev.position, 5, 0xede0d4, 2.4, 1.2);
              break;
            case 'dash':
              spawnBurst(ev.position, 14, 0xffd54f, 6.0, 2.6);
              break;
            case 'stomp_impact':
              maraSquashY = 0.62;
              cameraTrauma = Math.min(1, cameraTrauma + 0.62);
              spawnBurst(ev.position, 18, 0xe040fb, 7.2, 4.2);
              break;
            case 'shades_on':
              spawnBurst(ev.position, 12, 0xff4081, 4.5, 3.8);
              break;
            case 'pickup_part':
              spawnBurst(ev.position, 14, 0xffca28, 5.2, 4.5);
              break;
            case 'pickup_mask':
              cameraTrauma = Math.min(1, cameraTrauma + 0.35);
              spawnBurst(ev.position, 24, 0xe040fb, 6.8, 5.6);
              break;
            case 'swap':
              spawnBurst(ev.position, 10, 0x38bdf8, 4.0, 3.2);
              break;
            case 'boost':
              spawnBurst(ev.position, 10, 0x22d3ee, 5.5, 2.2);
              break;
            case 'biome_clear':
              spawnBurst(ev.position, 28, 0xffd700, 7.5, 6.5);
              break;
            default:
              break;
          }
        }

        if (prevPhase === 'playing' && gameState.phase === 'gameover') {
          syncBodyState();
          const finalSnap = toHudSnapshot(gameState);
          onHudUpdateRef.current(finalSnap);
          onBiomeClearedRef.current(finalSnap);
        }
      }

      // Sync 3-Stem Dynamic Audio Levels (Stem 0 Base Bed, Stem 1 Action, Stem 2 Cool Shades)
      audio.updateStems(getAudioStemTargets(gameState));

      // 3. Synchronize 3D World Transforms, Atmospheric Sky Dome & Water Shaders
      const skyPal = BIOME_SKY_PALETTES[gameState.currentBiome];
      skyDome.update(gameState.currentBiome, gameState.shadesVisionActive, elapsedClock, dt);
      biomeBundle.update(elapsedClock, gameState.shadesVisionActive);

      // Continuous golden spark trail during Santiago's Turbo Dash
      if (gameState.phase === 'playing' && gameState.dashTimer > 0) {
        dashTrailAccum += dt;
        if (dashTrailAccum >= 0.045) {
          dashTrailAccum = 0;
          spawnBurst(gameState.santiagoPos, 3, 0xffe066, 2.2, 1.5);
        }
      }

      // Horizon Fog & Lighting smooth transition for Cool Shades Vision
      _skyTarget.setHex(skyPal.horizon);
      _fogTarget.setHex(skyPal.horizon);
      if (gameState.shadesVisionActive) {
        _skyTarget.copy(_shadesSky);
        _fogTarget.copy(_shadesFog);
      }
      const envLerp = 1 - Math.exp(-6.5 * dt);
      (scene.background as THREE.Color).lerp(_skyTarget, envLerp);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.lerp(_fogTarget, envLerp);
      }
      sunLight.color.lerp(gameState.shadesVisionActive ? _shadesSun : _normalSun, envLerp);
      hemiLight.color.lerp(gameState.shadesVisionActive ? _shadesHemi : _normalHemi, envLerp);
      biomeBundle.floorMaterial.color.lerp(
        gameState.shadesVisionActive ? _shadesFloorTint : _normalFloorTint,
        envLerp,
      );
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        gameState.shadesVisionActive ? 1.12 : 0.96,
        6,
        dt,
      );
      lanternLight.intensity = THREE.MathUtils.damp(
        lanternLight.intensity,
        gameState.shadesVisionActive ? 3.2 : 2.2,
        6,
        dt,
      );

      // Show/hide Cool Shades secret platforms
      for (const plat of gameState.platforms) {
        const mesh = biomeBundle.platformMeshes.get(plat.id);
        if (mesh && plat.hiddenUntilShades) {
          mesh.visible = gameState.shadesVisionActive;
        }
      }

      // Sync push blocks
      for (const block of gameState.pushBlocks) {
        const mesh = biomeBundle.pushBlockMeshes.get(block.id);
        if (mesh) {
          mesh.position.set(block.position.x, block.position.y, block.position.z);
        }
      }

      // Animate collectibles (spin + gentle float)
      for (const item of gameState.collectibles) {
        const entry = biomeBundle.collectibleMeshes.get(item.id);
        if (!entry) continue;
        const vis = !item.collected && (!item.hiddenUntilShades || gameState.shadesVisionActive);
        entry.group.visible = vis;
        entry.shadow.visible = vis;
        if (vis) {
          entry.group.position.set(
            item.position.x,
            item.position.y + Math.sin(elapsedClock * 3.1 + item.position.x) * 0.16,
            item.position.z,
          );
          entry.group.rotation.y = elapsedClock * (item.isMask ? 1.9 : 2.6);
        }
      }

      // Sync Ball Pit spheres InstancedMesh
      if (biomeBundle.ballInstancedMesh && gameState.ballSpheres.length > 0) {
        for (let i = 0; i < gameState.ballSpheres.length; i++) {
          const b = gameState.ballSpheres[i];
          _dummy.position.set(b.position.x, b.position.y, b.position.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.setScalar(b.radius);
          _dummy.updateMatrix();
          biomeBundle.ballInstancedMesh.setMatrixAt(i, _dummy.matrix);
        }
        biomeBundle.ballInstancedMesh.instanceMatrix.needsUpdate = true;
      }

      // Update Santiago & Mara Rigs (gait synced to velocity + squash/stretch + Cool Shades visor flip!)
      const activeIsSantiago = gameState.activeCharacter === 'SANTIAGO';
      const horizSpeed = Math.hypot(gameState.velocity.x, gameState.velocity.z);
      if (gameState.phase === 'playing' && !gameState.isDrivingCar) {
        if (activeIsSantiago) santiagoGait += horizSpeed * dt * 2.2;
        else maraGait += horizSpeed * dt * 2.4;
      }

      santiagoSquashY = THREE.MathUtils.damp(santiagoSquashY, 1, 10, dt);
      maraSquashY = THREE.MathUtils.damp(maraSquashY, 1, 10, dt);

      // Santiago transform
      santiagoRig.root.position.set(
        gameState.santiagoPos.x,
        gameState.santiagoPos.y,
        gameState.santiagoPos.z,
      );
      santiagoRig.root.rotation.y = gameState.santiagoYaw;
      santiagoRig.root.visible = !(gameState.isDrivingCar && activeIsSantiago);
      const sInv = 1 / Math.sqrt(santiagoSquashY);
      santiagoRig.bodyPivot.scale.set(sInv, santiagoSquashY, sInv);
      const sSwing = activeIsSantiago && gameState.isGrounded && !gameState.isDrivingCar
        ? Math.sin(santiagoGait) * Math.min(0.85, horizSpeed * 0.1)
        : 0;
      santiagoRig.leftLeg.rotation.x = sSwing;
      santiagoRig.rightLeg.rotation.x = -sSwing;
      santiagoRig.leftArm.rotation.x = -sSwing * 0.85;
      santiagoRig.rightArm.rotation.x = sSwing * 0.85;
      santiagoRig.bodyPivot.position.y = Math.abs(Math.sin(elapsedClock * 2.4)) * 0.03;
      santiagoRig.specialVisual.visible = gameState.dashTimer > 0;
      if (santiagoRig.specialVisual.visible) {
        santiagoRig.specialVisual.rotation.z = elapsedClock * 12;
      }

      // Mara transform (includes Tiny Crawl squash & Cool Shades visor flip!)
      maraRig.root.position.set(gameState.maraPos.x, gameState.maraPos.y, gameState.maraPos.z);
      maraRig.root.rotation.y = gameState.maraYaw;
      maraRig.root.visible = !(gameState.isDrivingCar && !activeIsSantiago);
      const crawlScaleY = gameState.isCrawling ? 0.56 : 1.0;
      const mScaleY = maraSquashY * crawlScaleY;
      const mInv = 1 / Math.sqrt(maraSquashY);
      maraRig.bodyPivot.scale.set(
        mInv * (gameState.isCrawling ? 1.18 : 1),
        mScaleY,
        mInv * (gameState.isCrawling ? 1.18 : 1),
      );
      const mSwing = !activeIsSantiago && gameState.isGrounded && !gameState.isDrivingCar
        ? Math.sin(maraGait) * Math.min(0.85, horizSpeed * 0.12)
        : 0;
      maraRig.leftLeg.rotation.x = mSwing;
      maraRig.rightLeg.rotation.x = -mSwing;
      maraRig.leftArm.rotation.x = -mSwing * 0.85;
      maraRig.rightArm.rotation.x = mSwing * 0.85;
      maraRig.bodyPivot.position.y = Math.abs(Math.sin(elapsedClock * 2.7 + 1.1)) * 0.03;

      // Flip Mara's Cool Shades down over her eyes when active!
      const shadesGoalY = gameState.shadesVisionActive ? 0.165 : 0.285;
      const shadesGoalRot = gameState.shadesVisionActive ? 0 : -0.38;
      maraRig.specialVisual.position.y = THREE.MathUtils.damp(
        maraRig.specialVisual.position.y,
        shadesGoalY,
        14,
        dt,
      );
      maraRig.specialVisual.rotation.x = THREE.MathUtils.damp(
        maraRig.specialVisual.rotation.x,
        shadesGoalRot,
        14,
        dt,
      );

      // Toy Car transform & spinning/steering wheels
      toyCarRig.root.visible = gameState.toyCar.enabled;
      carShadow.visible = gameState.toyCar.enabled;
      if (gameState.toyCar.enabled) {
        toyCarRig.root.position.set(
          gameState.toyCar.position.x,
          gameState.toyCar.position.y,
          gameState.toyCar.position.z,
        );
        toyCarRig.root.rotation.y = gameState.toyCar.yaw;
        for (const pivot of toyCarRig.frontSteerPivots) {
          pivot.rotation.y = gameState.toyCar.steerAngle;
        }
        for (const wheel of toyCarRig.wheels) {
          wheel.rotation.x = gameState.toyCar.wheelSpin;
        }
        carShadow.position.set(
          gameState.toyCar.position.x,
          0.02,
          gameState.toyCar.position.z,
        );
      }

      // Ground shadows & active character beacon ring
      santiagoShadow.visible = santiagoRig.root.visible;
      santiagoShadow.position.set(
        gameState.santiagoPos.x,
        Math.max(0.02, gameState.santiagoPos.y + 0.02),
        gameState.santiagoPos.z,
      );
      maraShadow.visible = maraRig.root.visible;
      maraShadow.position.set(
        gameState.maraPos.x,
        Math.max(0.02, gameState.maraPos.y + 0.02),
        gameState.maraPos.z,
      );

      const actPos = getActivePosition(gameState);
      activeRing.visible = gameState.phase === 'playing' && !gameState.isDrivingCar;
      activeRing.position.set(actPos.x, Math.max(0.03, actPos.y + 0.03), actPos.z);
      ringMat.color.setHex(
        activeIsSantiago
          ? 0x38bdf8
          : gameState.shadesVisionActive
            ? 0xff4081
            : 0xf472b6,
      );

      // Update pooled particles
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particles[i];
        if (p.active) {
          p.age += dt;
          if (p.age >= p.life) {
            p.active = false;
            _dummy.position.set(0, -100, 0);
            _dummy.scale.setScalar(0);
          } else {
            p.vel.y -= 11.0 * dt;
            p.pos.addScaledVector(p.vel, dt);
            const t = 1 - p.age / p.life;
            _dummy.position.copy(p.pos);
            _dummy.rotation.set(p.age * 5, p.age * 3, 0);
            _dummy.scale.setScalar(p.scale * t);
            particleMesh.setColorAt(i, p.color);
          }
        } else {
          _dummy.position.set(0, -100, 0);
          _dummy.scale.setScalar(0);
        }
        _dummy.updateMatrix();
        particleMesh.setMatrixAt(i, _dummy.matrix);
      }
      particleMesh.instanceMatrix.needsUpdate = true;
      if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

      // 4. Camera Choreography (Title Live Orbit vs Smooth Third-Person Follow)
      cameraTrauma = Math.max(0, cameraTrauma - dt * 1.8);
      const shakeMag = cameraTrauma * cameraTrauma * 0.28;

      if (gameState.phase === 'title') {
        titleOrbitAngle += dt * 0.14;
        // Cinematic low-horizon Nintendo/Pixar vista framing sky, mountains, landmarks & siblings on right 2/3
        _camGoal.set(
          Math.sin(titleOrbitAngle) * 7.2 + 3.2,
          4.55 + Math.sin(elapsedClock * 0.45) * 0.3,
          12.4 + Math.cos(titleOrbitAngle) * 1.5,
        );
        _lookGoal.set(-1.5, 2.05, -4.2);
        camera.fov = THREE.MathUtils.damp(camera.fov, 48, 5, dt);
      } else {
        const yaw = getActiveYaw(gameState);
        const speedBoost = gameState.dashTimer > 0 || Math.abs(gameState.toyCar.speed) > 10;
        const targetFov = speedBoost ? 60 : 52;
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);

        if (gameState.isDrivingCar) {
          // Dynamic behind-the-car chase cam
          const distBack = 9.5;
          _camGoal.set(
            actPos.x - Math.sin(yaw) * distBack,
            actPos.y + 4.8,
            actPos.z - Math.cos(yaw) * distBack,
          );
          _lookGoal.set(actPos.x + Math.sin(yaw) * 3.5, actPos.y + 1.0, actPos.z + Math.cos(yaw) * 3.5);
        } else {
          // Classic readable third-person platformer follow cam
          _camGoal.set(actPos.x * 0.92, actPos.y + 5.6, actPos.z + 10.6);
          _lookGoal.set(actPos.x, actPos.y + 1.15, actPos.z - 2.2);
        }
      }

      const camSmooth = 1 - Math.exp(-6.5 * dt);
      camera.position.lerp(_camGoal, camSmooth);
      _lookCurr.lerp(_lookGoal, camSmooth);
      if (shakeMag > 0.001) {
        camera.position.x += (Math.random() - 0.5) * shakeMag;
        camera.position.y += (Math.random() - 0.5) * shakeMag;
      }
      camera.updateProjectionMatrix();
      camera.lookAt(_lookCurr);

      // Keep shadow frustum centered near active sibling
      if (!isSoftwareGl) {
        sunLight.position.set(actPos.x + 14, 26, actPos.z + 16);
        sunLight.target.position.set(actPos.x, 0, actPos.z);
        sunLight.target.updateMatrixWorld();
      }

      // 5. Render Scene
      renderer.render(scene, camera);

      // 6. Throttled HUD Sync (<= 10Hz or on discrete event changes)
      hudEmitAccum += dt;
      if (hudEmitAccum >= 0.1 || gameState.events.length > 0) {
        hudEmitAccum = 0;
        syncBodyState();
        pushHud(false);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      biomeBundle.dispose();
      skyDome.dispose();
      envTarget.dispose();
      shadowTex.dispose();
      charShadowGeo.dispose();
      charShadowMat.dispose();
      carShadowGeo.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      partGeo.dispose();
      partMat.dispose();
      audio.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
      controllerRef.current = null;
    };
    // Mount WebGL renderer once; React HUD state never tears down the canvas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="game-canvas-container"
      className="fixed inset-0 h-full w-full overflow-hidden"
    />
  );
}
