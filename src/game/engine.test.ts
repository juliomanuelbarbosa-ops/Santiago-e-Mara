import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialGameState,
  emptyInput,
  getActivePosition,
  getAudioStemTargets,
  getNextBiomeId,
  loadBiomeIntoState,
  stepSimulation,
  toHudSnapshot,
} from './engine';

test('initial state spawns Santiago and Mara cleanly in The Great Living Room', () => {
  const state = createInitialGameState('LIVING_ROOM', 'playing');
  assert.equal(state.activeCharacter, 'SANTIAGO');
  assert.equal(state.currentBiome, 'LIVING_ROOM');
  assert.equal(state.isGrounded, true);
  assert.ok(state.platforms.length >= 6);
  assert.ok(state.collectibles.length >= 5);
  // Idle stability check: standing still for 1 second stays grounded at spawn
  let s = state;
  for (let i = 0; i < 60; i++) {
    s = stepSimulation(s, emptyInput(), 0.016);
  }
  assert.equal(s.isGrounded, true);
  assert.equal(s.santiagoPos.y, 0);
});

test('Santiago runs faster, jumps higher, and triggers Turbo Dash', () => {
  let s = createInitialGameState('LIVING_ROOM', 'playing');
  const startZ = s.santiagoPos.z;

  // Dash forward
  s = stepSimulation(
    s,
    { ...emptyInput(), moveZ: -1, specialJustPressed: true },
    0.016,
  );
  assert.ok(s.dashTimer > 0.3);
  assert.ok(s.events.some((e) => e.type === 'dash'));

  for (let i = 0; i < 20; i++) {
    s = stepSimulation(s, { ...emptyInput(), moveZ: -1 }, 0.016);
  }
  assert.ok(s.santiagoPos.z < startZ - 3.5, 'Santiago should cover rapid distance during Turbo Dash');

  // Heroic Leap
  const preJump = createInitialGameState('LIVING_ROOM', 'playing');
  const jumped = stepSimulation(
    preJump,
    { ...emptyInput(), jumpHeld: true, jumpJustPressed: true },
    0.016,
  );
  assert.equal(jumped.isGrounded, false);
  assert.ok(jumped.velocity.y > 9.5, 'Santiago Heroic Leap exceeds base jump impulse');
});

test('Hot Swap switches to Mara, Cool Shades reveals hidden bridge & mask, and midair Stomp slams down', () => {
  let s = createInitialGameState('LIVING_ROOM', 'playing');
  // Swap to Mara
  s = stepSimulation(s, { ...emptyInput(), swapJustPressed: true }, 0.016);
  assert.equal(s.activeCharacter, 'MARA');
  assert.equal(s.shadesVisionActive, false);

  // Activate Cool Shades Vision while grounded
  s = stepSimulation(s, { ...emptyInput(), specialJustPressed: true }, 0.016);
  assert.equal(s.shadesVisionActive, true);
  assert.ok(s.events.some((e) => e.type === 'shades_on'));

  // Position Mara right on the hidden mask location and verify collection only works with shades ON
  const hiddenMask = s.collectibles.find((c) => c.hiddenUntilShades && c.isMask);
  assert.ok(hiddenMask, 'Living Room must contain a hidden Imagination Mask');

  // First test with shades OFF: should NOT collect
  let shadesOff = {
    ...s,
    shadesVisionActive: false,
    maraPos: { ...hiddenMask.position, y: hiddenMask.position.y - 0.5 },
  };
  shadesOff = stepSimulation(shadesOff, emptyInput(), 0.016);
  assert.equal(shadesOff.imaginationMasksFound, 0);

  // Now with shades ON: MUST collect
  let shadesOn = {
    ...s,
    shadesVisionActive: true,
    maraPos: { ...hiddenMask.position, y: hiddenMask.position.y - 0.5 },
  };
  shadesOn = stepSimulation(shadesOn, emptyInput(), 0.016);
  assert.equal(shadesOn.imaginationMasksFound, 1);
  assert.ok(shadesOn.events.some((e) => e.type === 'pickup_mask'));

  // Jump and climb into midair, then trigger High-Impact Stomp
  let air = stepSimulation(
    s,
    { ...emptyInput(), jumpHeld: true, jumpJustPressed: true },
    0.016,
  );
  for (let i = 0; i < 10; i++) {
    air = stepSimulation(air, { ...emptyInput(), jumpHeld: true }, 0.016);
  }
  air = stepSimulation(air, { ...emptyInput(), specialJustPressed: true }, 0.016);
  assert.equal(air.stompActive, true);
  assert.ok(air.velocity.y <= -20);
});

test('Mara Tiny Crawl fits underneath coffee table to collect hidden sprocket', () => {
  let s = createInitialGameState('LIVING_ROOM', 'playing');
  s = stepSimulation(s, { ...emptyInput(), swapJustPressed: true }, 0.016);
  // Toggle crawl
  s = stepSimulation(s, { ...emptyInput(), crawlJustPressed: true }, 0.016);
  assert.equal(s.isCrawling, true);

  // Place Mara just in front of coffee table (z = 4.2, x = 4.2) and crawl straight under to z = 2.2
  s = { ...s, maraPos: { x: 4.2, y: 0, z: 4.4 } };
  for (let i = 0; i < 65; i++) {
    s = stepSimulation(s, { ...emptyInput(), moveZ: -1 }, 0.016);
  }
  const underTableItem = s.collectibles.find((c) => c.id === 'lr_part_3');
  assert.ok(underTableItem?.collected, 'Crawling Mara should pass under coffee table and collect part');
});

test('Auto-Jump Assist leaps automatically at elevated platform ledges', () => {
  let s = createInitialGameState('LIVING_ROOM', 'playing', 0, 0, true);
  // Stand near front edge of sofa seat (top y = 2.2, z range [-11.4, -6.6])
  s = {
    ...s,
    santiagoPos: { x: 0, y: 2.2, z: -6.7 },
    isGrounded: true,
    velocity: { x: 0, y: 0, z: 0 },
  };
  s = stepSimulation(s, { ...emptyInput(), moveZ: 1 }, 0.016);
  assert.equal(s.isGrounded, false, 'Auto-jump assist should trigger jump at platform ledge');
  assert.ok(s.velocity.y > 7.5);
});

test('Zero-penalty fall respawn returns actor safely to spawn', () => {
  let s = createInitialGameState('BALL_PIT', 'playing');
  s = {
    ...s,
    santiagoPos: { x: 3, y: -12, z: 0 },
    isGrounded: false,
  };
  s = stepSimulation(s, emptyInput(), 0.016);
  assert.ok(s.santiagoPos.y >= 0, 'Actor respawns safely above floor');
  assert.ok(s.events.some((e) => e.type === 'respawn'));
});

test('Grand Garden electric toy car can be entered, driven, and exited', () => {
  let s = createInitialGameState('GRAND_GARDEN', 'playing');
  assert.equal(s.toyCar.enabled, true);
  // Place Santiago right beside the car
  s = {
    ...s,
    santiagoPos: {
      x: s.toyCar.position.x + 1.0,
      y: 0,
      z: s.toyCar.position.z,
    },
  };
  s = stepSimulation(s, { ...emptyInput(), interactJustPressed: true }, 0.016);
  assert.equal(s.isDrivingCar, true);
  const startZ = s.toyCar.position.z;
  for (let i = 0; i < 30; i++) {
    s = stepSimulation(s, { ...emptyInput(), moveZ: -1 }, 0.016);
  }
  assert.ok(s.toyCar.position.z < startZ - 1.5, 'Toy car accelerates forward along heading');

  // Exit car
  s = stepSimulation(s, { ...emptyInput(), interactJustPressed: true }, 0.016);
  assert.equal(s.isDrivingCar, false);
});

test('Collecting all items in a biome clears the biome and transitions to victory state', () => {
  let s = createInitialGameState('LIVING_ROOM', 'playing');
  // Mark all except one collectible as already collected
  const remaining = s.collectibles[0];
  s = {
    ...s,
    collectibles: s.collectibles.map((c, i) => (i === 0 ? c : { ...c, collected: true })),
    santiagoPos: { ...remaining.position, y: remaining.position.y - 0.5 },
  };
  s = stepSimulation(s, emptyInput(), 0.016);
  assert.equal(s.biomeCleared, true);
  assert.equal(s.phase, 'gameover');
  assert.ok(s.events.some((e) => e.type === 'biome_clear'));

  // Loading next biome preserves score & resets biome
  const nextId = getNextBiomeId(s.currentBiome);
  const nextState = loadBiomeIntoState(s, nextId);
  assert.equal(nextState.currentBiome, 'BALL_PIT');
  assert.equal(nextState.phase, 'playing');
  assert.equal(nextState.collectiblesScore, s.collectiblesScore);
  const snap = toHudSnapshot(nextState);
  assert.equal(snap.biomePartsFound, 0);
  assert.ok(getActivePosition(nextState).z > 0);
});

test('Arcos de Valdevez biome supports Ponte Velha, drivable car, Tiny Crawl cellar arch, and Cool Shades mask', () => {
  let s = createInitialGameState('ARCOS_DE_VALDEVEZ', 'playing');
  assert.equal(s.currentBiome, 'ARCOS_DE_VALDEVEZ');
  assert.equal(s.toyCar.enabled, true, 'Arcos de Valdevez should spawn the drivable electric toy car');
  assert.ok(s.platforms.some((p) => p.id === 'ponte_velha_span' && p.kind === 'bridge_arch'));
  assert.ok(s.platforms.some((p) => p.id === 'vez_shades_bridge' && p.hiddenUntilShades));

  // Swap to Mara and Tiny Crawl underneath the low granite cellar arch to collect arcos_part_2
  s = stepSimulation(s, { ...emptyInput(), swapJustPressed: true }, 0.016);
  s = stepSimulation(s, { ...emptyInput(), crawlJustPressed: true }, 0.016);
  assert.equal(s.isCrawling, true);
  s = { ...s, maraPos: { x: 7.4, y: 0, z: 8.6 } };
  for (let i = 0; i < 65; i++) {
    s = stepSimulation(s, { ...emptyInput(), moveZ: -1 }, 0.016);
  }
  const azulejoGear = s.collectibles.find((c) => c.id === 'arcos_part_2');
  assert.ok(azulejoGear?.collected, 'Crawling Mara should collect the Azulejo Gear under the cellar arch');

  // Toggle Cool Shades Vision and verify Minho Heritage Mask only collects while shades are active
  const minhoMask = s.collectibles.find((c) => c.id === 'mask_arcos');
  assert.ok(minhoMask && minhoMask.hiddenUntilShades && minhoMask.isMask);

  let shadesOff = {
    ...s,
    shadesVisionActive: false,
    maraPos: { ...minhoMask.position, y: minhoMask.position.y - 0.5 },
  };
  shadesOff = stepSimulation(shadesOff, emptyInput(), 0.016);
  assert.equal(shadesOff.imaginationMasksFound, 0);

  let shadesOn = {
    ...s,
    shadesVisionActive: true,
    maraPos: { ...minhoMask.position, y: minhoMask.position.y - 0.5 },
  };
  shadesOn = stepSimulation(shadesOn, emptyInput(), 0.016);
  assert.equal(shadesOn.imaginationMasksFound, 1);
  assert.ok(shadesOn.events.some((e) => e.type === 'pickup_mask'));
});

test('3-stem audio mix targets respond cleanly to title/pause, Santiago Turbo Dash, high-speed car, and Cool Shades', () => {
  // Title screen & paused silence all stems
  const titleState = createInitialGameState('ARCOS_DE_VALDEVEZ', 'title');
  assert.deepEqual(getAudioStemTargets(titleState), {
    baseBed: 0,
    actionOverlay: 0,
    perceptionOverlay: 0,
  });

  const pausedState = { ...titleState, phase: 'paused' as const };
  assert.deepEqual(getAudioStemTargets(pausedState), {
    baseBed: 0,
    actionOverlay: 0,
    perceptionOverlay: 0,
  });

  // Playing idle activates Stem 0 base bed only
  let playing = createInitialGameState('ARCOS_DE_VALDEVEZ', 'playing');
  assert.deepEqual(getAudioStemTargets(playing), {
    baseBed: 1,
    actionOverlay: 0,
    perceptionOverlay: 0,
  });

  // Santiago Turbo Dash activates Stem 1 action overlay
  const dashing = stepSimulation(
    playing,
    { ...emptyInput(), moveZ: -1, specialJustPressed: true },
    0.016,
  );
  assert.equal(getAudioStemTargets(dashing).actionOverlay, 1);
  assert.equal(getAudioStemTargets(dashing).perceptionOverlay, 0);

  // High-speed electric toy car activates Stem 1 action overlay
  const speedingCar = {
    ...playing,
    isDrivingCar: true,
    toyCar: { ...playing.toyCar, speed: 9.5 },
  };
  assert.equal(getAudioStemTargets(speedingCar).actionOverlay, 1);

  // Mara Cool Shades Vision activates Stem 2 perception overlay
  let mara = stepSimulation(playing, { ...emptyInput(), swapJustPressed: true }, 0.016);
  mara = stepSimulation(mara, { ...emptyInput(), specialJustPressed: true }, 0.016);
  assert.equal(mara.shadesVisionActive, true);
  assert.deepEqual(getAudioStemTargets(mara), {
    baseBed: 1,
    actionOverlay: 0,
    perceptionOverlay: 1,
  });
});

