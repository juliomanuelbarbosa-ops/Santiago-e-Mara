import { BIOME_CONFIGS, BIOME_ORDER, buildBiomeLayout } from './biomes';
import type {
  BiomeId,
  CharacterId,
  GameEvent,
  GamePhase,
  GameState,
  HudSnapshot,
  InputState,
  Platform,
  Vec3,
} from './types';

export const PHYSICS = {
  GRAVITY: -21.0,
  BASE_MOVE_SPEED: 6.4,
  SANTIAGO_SPEED_BONUS: 1.35,
  MARA_CRAWL_SPEED_SCALE: 0.55,
  JUMP_VELOCITY: 9.2,
  SANTIAGO_JUMP_BONUS: 1.12,
  DASH_SPEED: 17.5,
  DASH_DURATION: 0.35,
  DASH_COOLDOWN: 0.75,
  STOMP_DOWN_VELOCITY: -22.5,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER_TIME: 0.12,
  CAR_MAX_SPEED: 15.5,
  CAR_ACCEL: 24.0,
  CAR_DRAG: 4.5,
  CAR_TURN_RATE: 2.5,
  PLAYER_RADIUS: 0.42,
  STANDING_HEIGHT: 1.25,
  CRAWL_HEIGHT: 0.58,
  MAX_DT: 0.05,
} as const;

export function emptyInput(): InputState {
  return {
    moveX: 0,
    moveZ: 0,
    jumpHeld: false,
    jumpJustPressed: false,
    jumpJustReleased: false,
    specialJustPressed: false,
    crawlJustPressed: false,
    swapJustPressed: false,
    interactJustPressed: false,
  };
}

export function getActivePosition(state: GameState): Vec3 {
  return state.activeCharacter === 'SANTIAGO' ? state.santiagoPos : state.maraPos;
}

export function getActiveYaw(state: GameState): number {
  return state.activeCharacter === 'SANTIAGO' ? state.santiagoYaw : state.maraYaw;
}

export function isAbovePlatformXZ(platform: Platform, point: Vec3, radius = 0.42): boolean {
  const halfX = platform.size.x * 0.5 + radius;
  const halfZ = platform.size.z * 0.5 + radius;
  return (
    point.x >= platform.position.x - halfX &&
    point.x <= platform.position.x + halfX &&
    point.z >= platform.position.z - halfZ &&
    point.z <= platform.position.z + halfZ
  );
}

export function createInitialGameState(
  biomeId: BiomeId = 'LIVING_ROOM',
  phase: GamePhase = 'title',
  carryScore = 0,
  carryMasks = 0,
  assistAutoJump = true,
): GameState {
  const cfg = BIOME_CONFIGS[biomeId];
  const layout = buildBiomeLayout(biomeId);
  const spawn = { ...cfg.spawnPos };
  const maraSpawn = {
    x: spawn.x + cfg.maraOffset.x,
    y: spawn.y + cfg.maraOffset.y,
    z: spawn.z + cfg.maraOffset.z,
  };

  return {
    phase,
    activeCharacter: 'SANTIAGO',
    santiagoPos: spawn,
    santiagoYaw: Math.PI, // Facing -Z into the landmark vista
    maraPos: maraSpawn,
    maraYaw: Math.PI,
    velocity: { x: 0, y: 0, z: 0 },
    isGrounded: true,
    coyoteTimer: PHYSICS.COYOTE_TIME,
    jumpBufferTimer: 0,
    currentBiome: biomeId,
    shadesVisionActive: false,
    dashTimer: 0,
    dashCooldown: 0,
    stompActive: false,
    isCrawling: false,
    isDrivingCar: false,
    nearCar: false,
    assistAutoJump,
    collectiblesScore: carryScore,
    imaginationMasksFound: carryMasks,
    biomeElapsedSec: 0,
    biomeCleared: false,
    platforms: layout.platforms,
    pushBlocks: layout.pushBlocks,
    collectibles: layout.collectibles,
    ballSpheres: layout.ballSpheres,
    boostPads: layout.boostPads,
    toyCar: {
      enabled: cfg.hasToyCar,
      position: cfg.carSpawn ? { ...cfg.carSpawn } : { x: 0, y: -100, z: 0 },
      yaw: Math.PI,
      speed: 0,
      steerAngle: 0,
      wheelSpin: 0,
    },
    lastBannerText: null,
    lastBannerTimer: 0,
    events: [],
  };
}

export function getNextBiomeId(current: BiomeId): BiomeId {
  const idx = BIOME_ORDER.indexOf(current);
  return BIOME_ORDER[(idx + 1) % BIOME_ORDER.length];
}

export function loadBiomeIntoState(state: GameState, biomeId: BiomeId): GameState {
  return createInitialGameState(
    biomeId,
    state.phase === 'gameover' ? 'playing' : state.phase,
    state.collectiblesScore,
    state.imaginationMasksFound,
    state.assistAutoJump,
  );
}

export interface AudioStemTargets {
  baseBed: number;
  actionOverlay: number;
  perceptionOverlay: number;
}

export function getAudioStemTargets(state: GameState): AudioStemTargets {
  if (state.phase !== 'playing') {
    return { baseBed: 0, actionOverlay: 0, perceptionOverlay: 0 };
  }
  const highSpeedCar = state.isDrivingCar && Math.abs(state.toyCar.speed) > 8.0;
  const actionOverlay = state.dashTimer > 0 || highSpeedCar ? 1.0 : 0.0;
  const perceptionOverlay = state.shadesVisionActive ? 1.0 : 0.0;
  return {
    baseBed: 1.0,
    actionOverlay,
    perceptionOverlay,
  };
}

export function toHudSnapshot(state: GameState): HudSnapshot {
  const pos = getActivePosition(state);
  const parts = state.collectibles.filter((c) => !c.isMask);
  const masks = state.collectibles.filter((c) => c.isMask);
  return {
    phase: state.phase,
    activeCharacter: state.activeCharacter,
    currentBiome: state.currentBiome,
    shadesVisionActive: state.shadesVisionActive,
    isGrounded: state.isGrounded,
    isCrawling: state.isCrawling,
    isDrivingCar: state.isDrivingCar,
    nearCar: state.nearCar,
    dashReady: state.dashCooldown <= 0 && state.dashTimer <= 0,
    assistAutoJump: state.assistAutoJump,
    biomePartsFound: parts.filter((c) => c.collected).length,
    biomePartsTotal: parts.length,
    biomeMasksFound: masks.filter((c) => c.collected).length,
    biomeMasksTotal: masks.length,
    totalScore: state.collectiblesScore,
    totalMasks: state.imaginationMasksFound,
    biomeElapsedSec: state.biomeElapsedSec,
    biomeCleared: state.biomeCleared,
    bannerText: state.lastBannerText,
    playerX: Number(pos.x.toFixed(2)),
    playerY: Number(pos.y.toFixed(2)),
    playerZ: Number(pos.z.toFixed(2)),
  };
}

function clampToArena(pos: Vec3, radius: number): Vec3 {
  const clampedX = Math.max(-radius, Math.min(radius, pos.x));
  const clampedZ = Math.max(-radius, Math.min(radius, pos.z));
  return { x: clampedX, y: pos.y, z: clampedZ };
}

function resolveSolidSideCollisions(
  nextPos: Vec3,
  prevPos: Vec3,
  actorHeight: number,
  platforms: Platform[],
  radius: number,
): Vec3 {
  let x = nextPos.x;
  let z = nextPos.z;
  const actorBottom = nextPos.y;
  const actorTop = nextPos.y + actorHeight;

  for (const p of platforms) {
    const platBottom = p.position.y - p.size.y * 0.5;
    const platTop = p.position.y + p.size.y * 0.5;

    // If standing on or above top, or completely beneath underpass, no side collision
    if (actorBottom >= platTop - 0.14) continue;
    if (p.allowUnderpass && actorTop <= platBottom + 0.04) continue;
    if (actorTop <= platBottom + 0.04) continue;

    const minX = p.position.x - p.size.x * 0.5 - radius;
    const maxX = p.position.x + p.size.x * 0.5 + radius;
    const minZ = p.position.z - p.size.z * 0.5 - radius;
    const maxZ = p.position.z + p.size.z * 0.5 + radius;

    if (x > minX && x < maxX && z > minZ && z < maxZ) {
      // Push out along shallowest penetration axis
      const penLeft = x - minX;
      const penRight = maxX - x;
      const penFront = z - minZ;
      const penBack = maxZ - z;
      const minPen = Math.min(penLeft, penRight, penFront, penBack);

      if (minPen === penLeft) x = minX;
      else if (minPen === penRight) x = maxX;
      else if (minPen === penFront) z = minZ;
      else z = maxZ;

      // Extra safety: if prevPos was outside, don't teleport through
      if (Number.isNaN(x) || Number.isNaN(z)) {
        x = prevPos.x;
        z = prevPos.z;
      }
    }
  }

  return { x, y: nextPos.y, z };
}

function hasLowCeilingAbove(pos: Vec3, platforms: Platform[]): boolean {
  for (const p of platforms) {
    if (!p.allowUnderpass) continue;
    if (!isAbovePlatformXZ(p, pos, 0.25)) continue;
    const platBottom = p.position.y - p.size.y * 0.5;
    if (pos.y < platBottom && pos.y + PHYSICS.STANDING_HEIGHT > platBottom) {
      return true;
    }
  }
  return false;
}

export function stepSimulation(prev: GameState, input: InputState, rawDt: number): GameState {
  const dt = Math.min(Math.max(rawDt, 0), PHYSICS.MAX_DT);
  const events: GameEvent[] = [];

  if (prev.phase !== 'playing' || dt <= 0) {
    return { ...prev, events };
  }

  const cfg = BIOME_CONFIGS[prev.currentBiome];
  let activeCharacter: CharacterId = prev.activeCharacter;
  let shadesVisionActive = prev.shadesVisionActive;
  let isCrawling = prev.isCrawling;
  let dashTimer = Math.max(0, prev.dashTimer - dt);
  let dashCooldown = Math.max(0, prev.dashCooldown - dt);
  let stompActive = prev.stompActive;
  let isDrivingCar = prev.isDrivingCar;
  let coyoteTimer = prev.isGrounded ? PHYSICS.COYOTE_TIME : Math.max(0, prev.coyoteTimer - dt);
  let jumpBufferTimer = input.jumpJustPressed
    ? PHYSICS.JUMP_BUFFER_TIME
    : Math.max(0, prev.jumpBufferTimer - dt);
  let lastBannerText = prev.lastBannerText;
  let lastBannerTimer = Math.max(0, prev.lastBannerTimer - dt);
  if (lastBannerTimer === 0) {
    lastBannerText = null;
  }

  let santiagoPos = { ...prev.santiagoPos };
  let maraPos = { ...prev.maraPos };
  let santiagoYaw = prev.santiagoYaw;
  let maraYaw = prev.maraYaw;
  let velocity = { ...prev.velocity };
  let isGrounded = prev.isGrounded;
  const toyCar = { ...prev.toyCar, position: { ...prev.toyCar.position } };
  const pushBlocks = prev.pushBlocks.map((b) => ({ ...b, position: { ...b.position } }));
  const ballSpheres = prev.ballSpheres.map((s) => ({
    ...s,
    position: { ...s.position },
    velocity: { ...s.velocity },
  }));

  const activePlatforms = prev.platforms.filter(
    (p) => !p.hiddenUntilShades || shadesVisionActive,
  );

  // 1. Handle Sibling Hot Swap
  if (input.swapJustPressed && !isDrivingCar) {
    activeCharacter = activeCharacter === 'SANTIAGO' ? 'MARA' : 'SANTIAGO';
    shadesVisionActive = false;
    isCrawling = false;
    dashTimer = 0;
    stompActive = false;
    velocity = { x: 0, y: 0, z: 0 };
    isGrounded = true;
    const newPos = activeCharacter === 'SANTIAGO' ? santiagoPos : maraPos;
    events.push({ type: 'swap', position: { ...newPos }, label: activeCharacter });
    lastBannerText =
      activeCharacter === 'SANTIAGO'
        ? 'Santiago · Turbo Dash & Heroic Leap'
        : 'Mara · Cool Shades, Tiny Crawl & Stomp';
    lastBannerTimer = 2.2;
  }

  let currentPos = activeCharacter === 'SANTIAGO' ? santiagoPos : maraPos;
  let currentYaw = activeCharacter === 'SANTIAGO' ? santiagoYaw : maraYaw;

  // 2. Toy Car Enter / Exit (Grand Garden & Cobblestone GP)
  const distToCar = toyCar.enabled
    ? Math.hypot(currentPos.x - toyCar.position.x, currentPos.z - toyCar.position.z)
    : Infinity;
  const nearCar = toyCar.enabled && distToCar < 3.2;

  if (input.interactJustPressed && toyCar.enabled) {
    if (isDrivingCar) {
      isDrivingCar = false;
      toyCar.speed *= 0.25;
      currentPos = {
        x: toyCar.position.x + Math.cos(toyCar.yaw) * 1.7,
        y: toyCar.position.y + 0.15,
        z: toyCar.position.z - Math.sin(toyCar.yaw) * 1.7,
      };
      events.push({ type: 'car_exit', position: { ...currentPos } });
    } else if (nearCar) {
      isDrivingCar = true;
      isCrawling = false;
      stompActive = false;
      dashTimer = 0;
      events.push({ type: 'car_enter', position: { ...toyCar.position } });
      lastBannerText = 'Electric Toy Car · Steer & Boost!';
      lastBannerTimer = 2.0;
    }
  }

  // Normalize movement vector
  const rawMag = Math.hypot(input.moveX, input.moveZ);
  const moveX = rawMag > 1 ? input.moveX / rawMag : input.moveX;
  const moveZ = rawMag > 1 ? input.moveZ / rawMag : input.moveZ;

  // 3. Handle Crawl toggle (Mara only)
  if (input.crawlJustPressed && activeCharacter === 'MARA' && !isDrivingCar) {
    if (isCrawling) {
      if (!hasLowCeilingAbove(currentPos, activePlatforms)) {
        isCrawling = false;
        events.push({ type: 'crawl', position: { ...currentPos } });
      }
    } else if (isGrounded) {
      isCrawling = true;
      events.push({ type: 'crawl', position: { ...currentPos } });
    }
  }

  // 4. Handle Special Ability (Santiago Turbo Dash / Mara Cool Shades or Midair Stomp)
  if (input.specialJustPressed && !isDrivingCar) {
    if (activeCharacter === 'SANTIAGO') {
      if (dashCooldown <= 0 && dashTimer <= 0) {
        dashTimer = PHYSICS.DASH_DURATION;
        dashCooldown = PHYSICS.DASH_COOLDOWN;
        events.push({ type: 'dash', position: { ...currentPos } });
      }
    } else {
      if (isGrounded) {
        shadesVisionActive = !shadesVisionActive;
        events.push({
          type: shadesVisionActive ? 'shades_on' : 'shades_off',
          position: { ...currentPos },
        });
        lastBannerText = shadesVisionActive
          ? 'Cool Shades Vision · Secret paths revealed!'
          : 'Cool Shades Off';
        lastBannerTimer = 2.0;
      } else if (!stompActive) {
        stompActive = true;
        velocity.y = PHYSICS.STOMP_DOWN_VELOCITY;
        events.push({ type: 'stomp', position: { ...currentPos } });
      }
    }
  }

  // Refresh active platforms if Cool Shades just toggled
  const effectivePlatforms = prev.platforms.filter(
    (p) => !p.hiddenUntilShades || shadesVisionActive,
  );

  let nextPos = { ...currentPos };
  let wasGroundedBefore = isGrounded;

  if (isDrivingCar) {
    // 5A. Drivable Electric Toy Car Physics
    const forwardInput = -moveZ; // W / Up produces moveZ = -1
    const steerInput = -moveX; // A / Left -> positive yaw turn
    toyCar.steerAngle = steerInput * 0.45;

    if (Math.abs(forwardInput) > 0.05) {
      toyCar.speed += forwardInput * PHYSICS.CAR_ACCEL * dt;
    } else {
      const drag = Math.min(Math.abs(toyCar.speed), PHYSICS.CAR_DRAG * dt * 2.4);
      toyCar.speed -= Math.sign(toyCar.speed) * drag;
    }

    toyCar.speed = Math.max(-PHYSICS.CAR_MAX_SPEED * 0.55, Math.min(PHYSICS.CAR_MAX_SPEED, toyCar.speed));

    // Boost pads amplify toy car speed!
    for (const pad of prev.boostPads) {
      if (
        Math.abs(toyCar.position.x - pad.position.x) < pad.size.x * 0.65 &&
        Math.abs(toyCar.position.z - pad.position.z) < pad.size.z * 0.65
      ) {
        toyCar.speed = Math.max(toyCar.speed, PHYSICS.CAR_MAX_SPEED * 1.25);
        events.push({ type: 'boost', position: { ...toyCar.position } });
      }
    }

    const turnScale = Math.min(1, Math.abs(toyCar.speed) / 3.5);
    const reverseSign = toyCar.speed >= -0.05 ? 1 : -1;
    toyCar.yaw += steerInput * PHYSICS.CAR_TURN_RATE * turnScale * reverseSign * dt;

    const dirX = Math.sin(toyCar.yaw);
    const dirZ = Math.cos(toyCar.yaw);
    const nextCarPos: Vec3 = {
      x: toyCar.position.x + dirX * toyCar.speed * dt,
      y: 0,
      z: toyCar.position.z + dirZ * toyCar.speed * dt,
    };

    const resolvedCar = resolveSolidSideCollisions(
      nextCarPos,
      toyCar.position,
      1.1,
      effectivePlatforms,
      0.95,
    );
    const clampedCar = clampToArena(resolvedCar, cfg.boundsRadius - 1.2);
    toyCar.position = clampedCar;
    toyCar.wheelSpin += toyCar.speed * dt * 2.2;

    nextPos = { x: toyCar.position.x, y: toyCar.position.y + 0.35, z: toyCar.position.z };
    currentYaw = toyCar.yaw;
    velocity = { x: dirX * toyCar.speed, y: 0, z: dirZ * toyCar.speed };
    isGrounded = true;
  } else {
    // 5B. On-Foot Sibling Platforming Physics
    const isSantiago = activeCharacter === 'SANTIAGO';
    const baseSpeed = isSantiago
      ? PHYSICS.BASE_MOVE_SPEED * PHYSICS.SANTIAGO_SPEED_BONUS
      : isCrawling
        ? PHYSICS.BASE_MOVE_SPEED * PHYSICS.MARA_CRAWL_SPEED_SCALE
        : PHYSICS.BASE_MOVE_SPEED;

    let vx = 0;
    let vz = 0;

    if (dashTimer > 0) {
      const dashDirX = rawMag > 0.15 ? moveX / Math.max(rawMag, 1e-4) : Math.sin(currentYaw);
      const dashDirZ = rawMag > 0.15 ? moveZ / Math.max(rawMag, 1e-4) : Math.cos(currentYaw);
      vx = dashDirX * PHYSICS.DASH_SPEED;
      vz = dashDirZ * PHYSICS.DASH_SPEED;
      currentYaw = Math.atan2(dashDirX, dashDirZ);
    } else {
      vx = moveX * baseSpeed;
      vz = moveZ * baseSpeed;
      if (rawMag > 0.12) {
        currentYaw = Math.atan2(moveX, moveZ);
      }
    }

    // Boost pads while running on foot
    for (const pad of prev.boostPads) {
      if (
        Math.abs(currentPos.x - pad.position.x) < pad.size.x * 0.55 &&
        Math.abs(currentPos.z - pad.position.z) < pad.size.z * 0.55 &&
        Math.abs(currentPos.y - pad.position.y) < 0.75
      ) {
        vx += pad.dirX * 9.5;
        vz += pad.dirZ * 9.5;
        if (Math.hypot(prev.velocity.x, prev.velocity.z) < 11) {
          events.push({ type: 'boost', position: { ...currentPos } });
        }
      }
    }

    // Jump execution (supports coyote time + input buffering)
    if (jumpBufferTimer > 0 && coyoteTimer > 0 && !isCrawling) {
      const jumpImpulse = isSantiago
        ? PHYSICS.JUMP_VELOCITY * PHYSICS.SANTIAGO_JUMP_BONUS
        : PHYSICS.JUMP_VELOCITY;
      velocity.y = jumpImpulse;
      isGrounded = false;
      coyoteTimer = 0;
      jumpBufferTimer = 0;
      events.push({ type: 'jump', position: { ...currentPos } });
    }

    // Variable jump height cut on early button release
    if (input.jumpJustReleased && velocity.y > 3.2 && !stompActive) {
      velocity.y *= 0.52;
    }

    // Vertical gravity
    let vy = stompActive ? PHYSICS.STOMP_DOWN_VELOCITY : velocity.y + PHYSICS.GRAVITY * dt;

    nextPos = {
      x: currentPos.x + vx * dt,
      y: currentPos.y + vy * dt,
      z: currentPos.z + vz * dt,
    };

    // Pushable Toy Blocks (Santiago can push heavy blocks; both siblings can stand on them)
    for (const block of pushBlocks) {
      const bTop = block.position.y + block.size.y * 0.5;
      const halfX = block.size.x * 0.5 + PHYSICS.PLAYER_RADIUS;
      const halfZ = block.size.z * 0.5 + PHYSICS.PLAYER_RADIUS;
      const withinXZ =
        Math.abs(nextPos.x - block.position.x) < halfX &&
        Math.abs(nextPos.z - block.position.z) < halfZ;

      if (withinXZ) {
        if (currentPos.y >= bTop - 0.2 && nextPos.y <= bTop && vy <= 0) {
          nextPos.y = bTop;
          vy = 0;
          isGrounded = true;
        } else if (nextPos.y < bTop - 0.15) {
          const dx = nextPos.x - block.position.x;
          const dz = nextPos.z - block.position.z;
          if (isSantiago) {
            // Santiago pushes the block smoothly!
            const pushDist = (dashTimer > 0 ? 7.5 : 3.8) * dt;
            if (Math.abs(dx) > Math.abs(dz)) {
              block.position.x -= Math.sign(dx || 1) * pushDist;
            } else {
              block.position.z -= Math.sign(dz || 1) * pushDist;
            }
            block.position = clampToArena(block.position, cfg.boundsRadius - 2);
          }
          // Resolve actor outside block
          if (Math.abs(dx) > Math.abs(dz)) {
            nextPos.x = block.position.x + Math.sign(dx || 1) * halfX;
          } else {
            nextPos.z = block.position.z + Math.sign(dz || 1) * halfZ;
          }
        }
      }
    }

    // Platform top landings
    let landedOnPlatform = false;
    let highestSupportedTop = -Infinity;

    for (const platform of effectivePlatforms) {
      const platformTop = platform.position.y + platform.size.y * 0.5;
      if (isAbovePlatformXZ(platform, nextPos, PHYSICS.PLAYER_RADIUS)) {
        if (currentPos.y >= platformTop - 0.25 && nextPos.y <= platformTop + 0.05 && vy <= 0) {
          if (platformTop > highestSupportedTop) {
            highestSupportedTop = platformTop;
            landedOnPlatform = true;
          }
        }
      }
    }

    if (landedOnPlatform) {
      nextPos.y = highestSupportedTop;
      vy = 0;
      isGrounded = true;
    } else if (currentPos.y >= -0.5 && nextPos.y <= 0) {
      nextPos.y = 0;
      vy = 0;
      isGrounded = true;
    } else {
      isGrounded = false;
    }

    // Side wall collisions against platforms (respecting low crawl underpasses)
    const actorHeight = isCrawling ? PHYSICS.CRAWL_HEIGHT : PHYSICS.STANDING_HEIGHT;
    nextPos = resolveSolidSideCollisions(
      nextPos,
      currentPos,
      actorHeight,
      effectivePlatforms,
      PHYSICS.PLAYER_RADIUS,
    );

    // Arena horizontal boundary
    nextPos = clampToArena(nextPos, cfg.boundsRadius);

    // Landing feedback & Stomp shockwave impact
    if (isGrounded && !wasGroundedBefore) {
      if (stompActive) {
        stompActive = false;
        events.push({ type: 'stomp_impact', position: { ...nextPos } });
        // Bounce nearby ball pit spheres energetically!
        for (const ball of ballSpheres) {
          const dx = ball.position.x - nextPos.x;
          const dz = ball.position.z - nextPos.z;
          const d = Math.hypot(dx, dz);
          if (d < 5.5 && d > 0.01) {
            const impulse = (1 - d / 5.5) * 9.5;
            ball.velocity.x += (dx / d) * impulse;
            ball.velocity.z += (dz / d) * impulse;
            ball.velocity.y = 5.5;
          }
        }
      } else {
        events.push({ type: 'land', position: { ...nextPos } });
      }
    }

    // Auto-Jump Assist: automatically leaps when running quickly off an elevated platform ledge
    if (prev.assistAutoJump && isGrounded && !isCrawling && nextPos.y > 0.25 && rawMag > 0.72) {
      const len = Math.max(rawMag, 1e-4);
      const lookAhead: Vec3 = {
        x: nextPos.x + (moveX / len) * 0.9,
        y: nextPos.y,
        z: nextPos.z + (moveZ / len) * 0.9,
      };
      const supportedAhead = effectivePlatforms.some((p) => {
        const top = p.position.y + p.size.y * 0.5;
        return Math.abs(top - nextPos.y) < 0.45 && isAbovePlatformXZ(p, lookAhead, 0.25);
      });
      if (!supportedAhead) {
        vy = PHYSICS.JUMP_VELOCITY * 0.92;
        isGrounded = false;
        coyoteTimer = 0;
        events.push({ type: 'jump', position: { ...nextPos } });
      }
    }

    // Zero-Penalty Fall Void Safety Respawn
    if (nextPos.y < -10.0) {
      nextPos = { ...cfg.spawnPos, y: cfg.spawnPos.y + 0.8 };
      vy = 0;
      isGrounded = false;
      stompActive = false;
      events.push({ type: 'respawn', position: { ...nextPos } });
    }

    velocity = { x: vx, y: vy, z: vz };
  }

  // 6. Ball Pit Kinetic Sphere Physics
  if (ballSpheres.length > 0) {
    for (const ball of ballSpheres) {
      // Player nudges spheres gently
      const dx = ball.position.x - nextPos.x;
      const dz = ball.position.z - nextPos.z;
      const dist = Math.hypot(dx, dz);
      const minSep = ball.radius + PHYSICS.PLAYER_RADIUS + 0.12;
      if (dist < minSep && dist > 0.001 && Math.abs(nextPos.y - ball.position.y) < 1.2) {
        const push = (minSep - dist) * 14.0;
        ball.velocity.x += (dx / dist) * push * dt * 10 + velocity.x * 0.25;
        ball.velocity.z += (dz / dist) * push * dt * 10 + velocity.z * 0.25;
      }

      ball.velocity.y += PHYSICS.GRAVITY * 0.65 * dt;
      ball.position.x += ball.velocity.x * dt;
      ball.position.y += ball.velocity.y * dt;
      ball.position.z += ball.velocity.z * dt;

      if (ball.position.y < ball.radius) {
        ball.position.y = ball.radius;
        ball.velocity.y = Math.abs(ball.velocity.y) > 1.2 ? -ball.velocity.y * 0.55 : 0;
      }

      // Gentle rolling friction
      const damp = Math.exp(-1.8 * dt);
      ball.velocity.x *= damp;
      ball.velocity.z *= damp;

      // Keep spheres within the ball pit rim
      const maxR = cfg.boundsRadius - 2.0;
      if (Math.abs(ball.position.x) > maxR) {
        ball.position.x = Math.sign(ball.position.x) * maxR;
        ball.velocity.x *= -0.7;
      }
      if (Math.abs(ball.position.z) > maxR) {
        ball.position.z = Math.sign(ball.position.z) * maxR;
        ball.velocity.z *= -0.7;
      }
    }
  }

  // 7. Collectible Detection
  let scoreInc = 0;
  let maskInc = 0;
  const pickupRadius = isDrivingCar ? 1.85 : 1.3;
  const collectibles = prev.collectibles.map((item) => {
    if (item.collected) return item;
    if (item.hiddenUntilShades && !shadesVisionActive) return item;

    const dx = nextPos.x - item.position.x;
    const dy = nextPos.y + 0.65 - item.position.y;
    const dz = nextPos.z - item.position.z;
    if (Math.hypot(dx, dy, dz) < pickupRadius) {
      if (item.isMask) {
        maskInc++;
        events.push({ type: 'pickup_mask', position: { ...item.position }, label: item.label });
        lastBannerText = `Found ${item.label}!`;
        lastBannerTimer = 2.6;
      } else {
        scoreInc++;
        events.push({ type: 'pickup_part', position: { ...item.position }, label: item.label });
      }
      return { ...item, collected: true };
    }
    return item;
  });

  // 8. Check Biome Clear
  const allCollected = collectibles.length > 0 && collectibles.every((c) => c.collected);
  let biomeCleared = prev.biomeCleared;
  let phase: GamePhase = prev.phase;
  if (allCollected && !prev.biomeCleared) {
    biomeCleared = true;
    phase = 'gameover'; // Triggers the Victory / Biome Clear modal!
    events.push({ type: 'biome_clear', position: { ...nextPos }, label: cfg.displayName });
  }

  // Commit active sibling coordinates
  if (activeCharacter === 'SANTIAGO') {
    santiagoPos = nextPos;
    santiagoYaw = currentYaw;
  } else {
    maraPos = nextPos;
    maraYaw = currentYaw;
  }

  return {
    ...prev,
    phase,
    activeCharacter,
    santiagoPos,
    santiagoYaw,
    maraPos,
    maraYaw,
    velocity,
    isGrounded,
    coyoteTimer,
    jumpBufferTimer,
    shadesVisionActive,
    dashTimer,
    dashCooldown,
    stompActive,
    isCrawling,
    isDrivingCar,
    nearCar,
    collectiblesScore: prev.collectiblesScore + scoreInc,
    imaginationMasksFound: prev.imaginationMasksFound + maskInc,
    biomeElapsedSec: prev.biomeElapsedSec + dt,
    biomeCleared,
    pushBlocks,
    collectibles,
    ballSpheres,
    toyCar,
    lastBannerText,
    lastBannerTimer,
    events,
  };
}
