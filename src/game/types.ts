export type CharacterId = 'SANTIAGO' | 'MARA';

export type BiomeId =
  | 'LIVING_ROOM'
  | 'BALL_PIT'
  | 'SLEIGH_RUN'
  | 'GRAND_GARDEN'
  | 'COBBLESTONE_GP'
  | 'ARCOS_DE_VALDEVEZ';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type PlatformKind =
  | 'floor'
  | 'sofa'
  | 'cushion'
  | 'table'
  | 'pad'
  | 'ramp'
  | 'stone'
  | 'tower'
  | 'shades_bridge'
  | 'tunnel_roof'
  | 'bridge_arch'
  | 'plaza';

export interface Platform {
  id: string;
  position: Vec3;
  size: Vec3;
  kind: PlatformKind;
  colorHex: number;
  hiddenUntilShades?: boolean;
  /** If true, players can walk underneath if their height fits below (position.y - size.y / 2) */
  allowUnderpass?: boolean;
}

export interface PushBlock {
  id: string;
  position: Vec3;
  size: Vec3;
  colorHex: number;
}

export interface Collectible {
  id: string;
  label: string;
  position: Vec3;
  collected: boolean;
  isMask: boolean;
  hiddenUntilShades?: boolean;
}

export interface BallPitSphere {
  id: string;
  position: Vec3;
  velocity: Vec3;
  radius: number;
  colorHex: number;
}

export interface BoostPad {
  id: string;
  position: Vec3;
  size: Vec3;
  dirX: number;
  dirZ: number;
}

export interface ToyCarState {
  enabled: boolean;
  position: Vec3;
  yaw: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
}

export interface BiomeConfig {
  id: BiomeId;
  index: number;
  displayName: string;
  shortName: string;
  description: string;
  floorColorHex: number;
  skyColorHex: number;
  fogColorHex: number;
  accentHex: string;
  spawnPos: Vec3;
  maraOffset: Vec3;
  hasToyCar: boolean;
  carSpawn?: Vec3;
  isTimeTrial?: boolean;
  boundsRadius: number;
}

export type GameEventType =
  | 'jump'
  | 'land'
  | 'dash'
  | 'stomp'
  | 'stomp_impact'
  | 'shades_on'
  | 'shades_off'
  | 'pickup_part'
  | 'pickup_mask'
  | 'swap'
  | 'crawl'
  | 'car_enter'
  | 'car_exit'
  | 'boost'
  | 'respawn'
  | 'biome_clear';

export interface GameEvent {
  type: GameEventType;
  position: Vec3;
  label?: string;
}

export interface InputState {
  moveX: number; // -1..1
  moveZ: number; // -1..1 (negative Z is forward into scene)
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  specialJustPressed: boolean;
  crawlJustPressed: boolean;
  swapJustPressed: boolean;
  interactJustPressed: boolean;
}

export interface BiomeProgressRecord {
  partsCollected: number;
  totalParts: number;
  masksFound: number;
  totalMasks: number;
  cleared: boolean;
  bestTimeSec: number | null;
}

export interface GameState {
  phase: GamePhase;
  activeCharacter: CharacterId;
  santiagoPos: Vec3;
  santiagoYaw: number;
  maraPos: Vec3;
  maraYaw: number;
  velocity: Vec3;
  isGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  currentBiome: BiomeId;
  shadesVisionActive: boolean;
  dashTimer: number;
  dashCooldown: number;
  stompActive: boolean;
  isCrawling: boolean;
  isDrivingCar: boolean;
  nearCar: boolean;
  assistAutoJump: boolean;
  collectiblesScore: number;
  imaginationMasksFound: number;
  biomeElapsedSec: number;
  biomeCleared: boolean;
  platforms: Platform[];
  pushBlocks: PushBlock[];
  collectibles: Collectible[];
  ballSpheres: BallPitSphere[];
  boostPads: BoostPad[];
  toyCar: ToyCarState;
  lastBannerText: string | null;
  lastBannerTimer: number;
  events: GameEvent[];
}

export interface HudSnapshot {
  phase: GamePhase;
  activeCharacter: CharacterId;
  currentBiome: BiomeId;
  shadesVisionActive: boolean;
  isGrounded: boolean;
  isCrawling: boolean;
  isDrivingCar: boolean;
  nearCar: boolean;
  dashReady: boolean;
  assistAutoJump: boolean;
  biomePartsFound: number;
  biomePartsTotal: number;
  biomeMasksFound: number;
  biomeMasksTotal: number;
  totalScore: number;
  totalMasks: number;
  biomeElapsedSec: number;
  biomeCleared: boolean;
  bannerText: string | null;
  playerX: number;
  playerY: number;
  playerZ: number;
}
