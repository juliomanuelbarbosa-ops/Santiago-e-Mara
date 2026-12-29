import * as THREE from 'three';
import { createAnimatedRiverMaterial } from './atmosphere';
import { BIOME_CONFIGS } from './biomes';
import {
  buildImaginationMaskMesh,
  buildPortugueseLantern,
  buildStylizedTree,
  buildToyPartMesh,
} from './models';
import {
  createBiomeFloorTexture,
  createCheckeredBannerTexture,
  createCobblestoneTexture,
  createContactShadowTexture,
  createFabricBumpTexture,
  createGraniteMasonryTexture,
  createMinhoPlasterTexture,
  createTerracottaRoofTexture,
  createWovenRugTexture,
} from './textures';
import type { BiomeId, GameState } from './types';

export interface BiomeSceneBundle {
  group: THREE.Group;
  floorMesh: THREE.Mesh;
  floorMaterial: THREE.MeshStandardMaterial;
  platformMeshes: Map<string, THREE.Object3D>;
  pushBlockMeshes: Map<string, THREE.Object3D>;
  collectibleMeshes: Map<string, { group: THREE.Group; shadow: THREE.Mesh }>;
  ballInstancedMesh: THREE.InstancedMesh | null;
  update: (timeSec: number, shadesActive: boolean) => void;
  dispose: () => void;
}

/**
 * Helper to create a distant horizon mountain / hill ring so outdoor worlds
 * never terminate in a flat empty pancake.
 */
function addHorizonMountainRing(
  group: THREE.Group,
  disposables: { dispose: () => void }[],
  nearColor: number,
  farColor: number,
  snowCap: boolean,
  radius: number,
  heightScale: number,
): void {
  const nearMat = new THREE.MeshStandardMaterial({
    color: nearColor,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
  });
  const farMat = new THREE.MeshStandardMaterial({
    color: farColor,
    roughness: 0.95,
    metalness: 0.0,
    flatShading: true,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf4faff,
    roughness: 0.55,
    flatShading: true,
  });
  disposables.push(nearMat, farMat, snowMat);

  const count = 20;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const isFar = i % 2 === 1;
    const dist = radius + (isFar ? 14 : 2) + Math.sin(i * 3.1) * 4;
    const peakH = (9 + ((i * 7) % 8)) * heightScale * (isFar ? 1.3 : 0.92);
    const peakR = 14 + ((i * 5) % 8);

    if (snowCap) {
      const geo = new THREE.ConeGeometry(peakR, peakH * 1.25, 7);
      const peak = new THREE.Mesh(geo, isFar ? farMat : nearMat);
      peak.position.set(Math.cos(angle) * dist, peakH * 0.52 - 1.2, Math.sin(angle) * dist);
      peak.rotation.y = i * 0.8;
      group.add(peak);
      disposables.push(geo);

      if (peakH > 10) {
        const capGeo = new THREE.ConeGeometry(peakR * 0.38, peakH * 0.48, 7);
        const cap = new THREE.Mesh(capGeo, snowMat);
        cap.position.set(peak.position.x, peak.position.y + peakH * 0.39, peak.position.z);
        cap.rotation.y = peak.rotation.y;
        group.add(cap);
        disposables.push(capGeo);
      }
    } else {
      // Sculpted organic rolling green hills / Minho valley mountain domes (no sharp pyramids!)
      const geo = new THREE.IcosahedronGeometry(peakR, 1);
      const hill = new THREE.Mesh(geo, isFar ? farMat : nearMat);
      hill.scale.set(1.48, peakH / peakR, 1.18);
      hill.position.set(Math.cos(angle) * dist, peakH * 0.25 - 1.8, Math.sin(angle) * dist);
      hill.rotation.y = i * 1.15;
      group.add(hill);
      disposables.push(geo);
    }
  }
}

/**
 * Ambient drifting storybook particles (sunbeams/pollen/fireflies/snowflakes)
 */
function createAmbientWorldMotes(
  biome: BiomeId,
  disposables: { dispose: () => void }[],
): { points: THREE.Points; update: (t: number, shadesActive: boolean) => void } {
  const count = biome === 'SLEIGH_RUN' ? 180 : 95;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 44;
    positions[i * 3 + 1] = 0.8 + Math.random() * 11;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 44 - 3;
    seeds[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const baseColor =
    biome === 'SLEIGH_RUN'
      ? 0xffffff
      : biome === 'LIVING_ROOM'
        ? 0xffe8a3
        : biome === 'ARCOS_DE_VALDEVEZ'
          ? 0xfff0b3
          : 0xfff8cc;

  const mat = new THREE.PointsMaterial({
    color: baseColor,
    size: biome === 'SLEIGH_RUN' ? 0.24 : 0.19,
    transparent: true,
    opacity: biome === 'SLEIGH_RUN' ? 0.88 : 0.65,
    depthWrite: false,
  });
  disposables.push(geo, mat);

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  const normalCol = new THREE.Color(baseColor);
  const shadesCol = new THREE.Color(0xff80e5);

  return {
    points,
    update: (t: number, shadesActive: boolean) => {
      const attr = geo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        if (biome === 'SLEIGH_RUN') {
          arr[i * 3 + 1] -= 0.032;
          arr[i * 3] += Math.sin(t * 1.2 + s) * 0.012;
          if (arr[i * 3 + 1] < 0.3) arr[i * 3 + 1] = 11.5;
        } else {
          arr[i * 3 + 1] += Math.sin(t * 1.1 + s) * 0.0045;
          arr[i * 3] += Math.cos(t * 0.7 + s * 1.7) * 0.006;
        }
      }
      attr.needsUpdate = true;
      mat.color.lerp(shadesActive ? shadesCol : normalCol, 0.1);
    },
  };
}

export function buildBiomeScene(
  state: GameState,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BiomeSceneBundle {
  const biome: BiomeId = state.currentBiome;
  const cfg = BIOME_CONFIGS[biome];
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const updaters: ((timeSec: number, shadesActive: boolean) => void)[] = [];

  const { map: floorMap, bumpMap: floorBump } = createBiomeFloorTexture(biome, maxAnisotropy);
  const fabricBump = createFabricBumpTexture(maxAnisotropy);
  const contactTex = createContactShadowTexture();
  const graniteTex = createGraniteMasonryTexture(2, 1, maxAnisotropy);
  const cobbleTex = createCobblestoneTexture(3, 2, maxAnisotropy);
  disposables.push(
    floorMap,
    floorBump,
    fabricBump,
    contactTex,
    graniteTex.map,
    graniteTex.bumpMap,
    cobbleTex.map,
    cobbleTex.bumpMap,
  );

  // Extended terrain / floor plane (blends seamlessly into horizon mountains & fog)
  const floorGeo = new THREE.PlaneGeometry(210, 210);
  const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorMap,
    bumpMap: floorBump,
    bumpScale: 0.055,
    roughness: biome === 'SLEIGH_RUN' ? 0.45 : biome === 'LIVING_ROOM' ? 0.58 : 0.84,
    metalness: 0.04,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMaterial);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0;
  floorMesh.receiveShadow = !isSoftwareGl;
  group.add(floorMesh);
  disposables.push(floorGeo, floorMaterial);

  // Ambient floating world motes / snowfall
  const motes = createAmbientWorldMotes(biome, disposables);
  group.add(motes.points);
  updaters.push(motes.update);

  // Platforms with rich domain-matched PBR materials & bespoke architectural silhouettes
  const platformMeshes = new Map<string, THREE.Object3D>();
  const shadesMat = new THREE.MeshPhysicalMaterial({
    color: 0xff4090,
    emissive: 0xe91e63,
    emissiveIntensity: 0.85,
    roughness: 0.14,
    metalness: 0.3,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(shadesMat);

  for (const plat of state.platforms) {
    const pGroup = new THREE.Group();
    pGroup.position.set(plat.position.x, plat.position.y, plat.position.z);

    const isFabric = plat.kind === 'cushion' || plat.kind === 'sofa';
    const isStone =
      plat.kind === 'stone' ||
      plat.kind === 'tower' ||
      plat.kind === 'bridge_arch' ||
      plat.kind === 'plaza' ||
      (plat.kind === 'tunnel_roof' && biome === 'ARCOS_DE_VALDEVEZ');

    const mat = plat.hiddenUntilShades
      ? shadesMat
      : isStone
        ? new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: plat.kind === 'bridge_arch' ? cobbleTex.map : graniteTex.map,
            bumpMap: plat.kind === 'bridge_arch' ? cobbleTex.bumpMap : graniteTex.bumpMap,
            bumpScale: 0.06,
            roughness: 0.78,
            metalness: 0.06,
          })
        : new THREE.MeshStandardMaterial({
            color: plat.colorHex,
            ...(isFabric ? { bumpMap: fabricBump, bumpScale: 0.06 } : {}),
            roughness: isFabric ? 0.86 : plat.kind === 'table' ? 0.38 : 0.7,
            metalness: plat.kind === 'table' ? 0.08 : 0.04,
          });
    if (!plat.hiddenUntilShades) disposables.push(mat);

    const mainGeo = new THREE.BoxGeometry(plat.size.x, plat.size.y, plat.size.z);
    const mainMesh = new THREE.Mesh(mainGeo, mat);
    mainMesh.castShadow = !isSoftwareGl && !plat.hiddenUntilShades;
    mainMesh.receiveShadow = !isSoftwareGl;
    pGroup.add(mainMesh);
    disposables.push(mainGeo);

    // Bespoke architectural trim & silhouettes per platform kind
    if (plat.kind === 'table') {
      // Turned tapered oak legs with brass ferrules + chamfered tabletop lip
      const legMat = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.45 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.25, metalness: 0.85 });
      const legHeight = plat.position.y - plat.size.y * 0.5;
      const legGeo = new THREE.CylinderGeometry(0.12, 0.08, legHeight, 12);
      const ferruleGeo = new THREE.CylinderGeometry(0.09, 0.085, 0.16, 12);
      disposables.push(legMat, brassMat, legGeo, ferruleGeo);
      const lx = plat.size.x * 0.5 - 0.28;
      const lz = plat.size.z * 0.5 - 0.28;
      for (const [sx, sz] of [
        [-lx, -lz],
        [lx, -lz],
        [-lx, lz],
        [lx, lz],
      ]) {
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.set(sx, -(plat.size.y * 0.5 + legHeight * 0.5), sz);
        leg.castShadow = !isSoftwareGl;
        const ferrule = new THREE.Mesh(ferruleGeo, brassMat);
        ferrule.position.set(sx, -(plat.size.y * 0.5 + legHeight - 0.08), sz);
        pGroup.add(leg, ferrule);
      }
    } else if (plat.kind === 'tunnel_roof') {
      const isArcos = biome === 'ARCOS_DE_VALDEVEZ';
      const pillarMat = isArcos
        ? new THREE.MeshStandardMaterial({
            color: 0xdad5cc,
            map: graniteTex.map,
            bumpMap: graniteTex.bumpMap,
            bumpScale: 0.07,
            roughness: 0.85,
          })
        : new THREE.MeshStandardMaterial({ color: 0x1e6625, roughness: 0.82 });
      const pHeight = plat.position.y - plat.size.y * 0.5;
      const pGeo = new THREE.BoxGeometry(0.7, pHeight, plat.size.z);
      disposables.push(pillarMat, pGeo);
      const leftPillar = new THREE.Mesh(pGeo, pillarMat);
      leftPillar.position.set(-(plat.size.x * 0.5 - 0.35), -(plat.size.y * 0.5 + pHeight * 0.5), 0);
      const rightPillar = new THREE.Mesh(pGeo, pillarMat);
      rightPillar.position.set(plat.size.x * 0.5 - 0.35, -(plat.size.y * 0.5 + pHeight * 0.5), 0);
      pGroup.add(leftPillar, rightPillar);

      if (isArcos) {
        // Carved stone keystone arch lintel + granite cornice cap
        const capMat = new THREE.MeshStandardMaterial({ color: 0xc2bbb0, roughness: 0.78 });
        const capGeo = new THREE.BoxGeometry(plat.size.x + 0.34, 0.16, plat.size.z + 0.24);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = plat.size.y * 0.5 + 0.05;
        const keystoneGeo = new THREE.BoxGeometry(0.55, 0.48, plat.size.z + 0.18);
        const keystone = new THREE.Mesh(keystoneGeo, capMat);
        keystone.position.y = 0.02;
        pGroup.add(cap, keystone);
        disposables.push(capMat, capGeo, keystoneGeo);
      }
    } else if (plat.kind === 'cushion' || plat.kind === 'sofa') {
      // Plush piped edge beading + tufted fabric buttons
      const trimGeo = new THREE.BoxGeometry(plat.size.x + 0.1, 0.12, plat.size.z + 0.1);
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.65 });
      const trim = new THREE.Mesh(trimGeo, trimMat);
      trim.position.y = plat.size.y * 0.5 - 0.03;
      pGroup.add(trim);
      disposables.push(trimGeo, trimMat);
    } else if (plat.kind === 'ramp') {
      const capGeo = new THREE.BoxGeometry(plat.size.x + 0.16, 0.16, plat.size.z + 0.16);
      const capMat = new THREE.MeshStandardMaterial({ color: 0xf7fcff, roughness: 0.38 });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = plat.size.y * 0.5 + 0.02;
      pGroup.add(cap);
      disposables.push(capGeo, capMat);
    } else if (plat.kind === 'tower') {
      const capGeo = new THREE.BoxGeometry(plat.size.x + 0.55, 0.34, plat.size.z + 0.55);
      const capMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd6, roughness: 0.55 });
      const goldBandGeo = new THREE.BoxGeometry(plat.size.x + 0.3, 0.14, plat.size.z + 0.3);
      const goldBandMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = plat.size.y * 0.5 - 0.06;
      const band = new THREE.Mesh(goldBandGeo, goldBandMat);
      band.position.y = plat.size.y * 0.5 - 0.28;
      pGroup.add(cap, band);
      disposables.push(capGeo, capMat, goldBandGeo, goldBandMat);
    } else if (plat.kind === 'bridge_arch') {
      // Historic Ponte Velha textured granite parapet walls + carved coping + cutwater stone piers + arch spandrels!
      const parapetMat = new THREE.MeshStandardMaterial({
        color: 0xe6e0d6,
        map: graniteTex.map,
        bumpMap: graniteTex.bumpMap,
        bumpScale: 0.07,
        roughness: 0.84,
      });
      const copingMat = new THREE.MeshStandardMaterial({ color: 0xcbc3b7, roughness: 0.72 });
      const parapetGeo = new THREE.BoxGeometry(0.46, 0.62, plat.size.z);
      const copingGeo = new THREE.BoxGeometry(0.58, 0.12, plat.size.z + 0.14);

      for (const side of [-1, 1]) {
        const px = side * (plat.size.x * 0.5 - 0.23);
        const wall = new THREE.Mesh(parapetGeo, parapetMat);
        wall.position.set(px, plat.size.y * 0.5 + 0.28, 0);
        wall.castShadow = !isSoftwareGl;
        const coping = new THREE.Mesh(copingGeo, copingMat);
        coping.position.set(px, plat.size.y * 0.5 + 0.62, 0);
        pGroup.add(wall, coping);

        // Triangular granite cutwater piers plunging into Rio Vez along both bridge flanks
        for (const pz of [-2.4, 2.4]) {
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 1.45, 3), parapetMat);
          pier.position.set(side * (plat.size.x * 0.5 + 0.12), -0.22, pz);
          pier.rotation.y = side > 0 ? Math.PI / 6 : -Math.PI / 6;
          pGroup.add(pier);
        }
      }
      // Carved granite bridge bollard posts & low stone arch cornice tucked flush along bridge sides
      const postGeo = new THREE.BoxGeometry(0.58, 0.82, 0.58);
      const capGeo = new THREE.SphereGeometry(0.24, 10, 8);
      for (const side of [-1, 1]) {
        const px = side * (plat.size.x * 0.5 - 0.23);
        for (const pz of [-plat.size.z * 0.48, 0, plat.size.z * 0.48]) {
          const post = new THREE.Mesh(postGeo, parapetMat);
          post.position.set(px, plat.size.y * 0.5 + 0.36, pz);
          const orb = new THREE.Mesh(capGeo, copingMat);
          orb.position.set(px, plat.size.y * 0.5 + 0.84, pz);
          pGroup.add(post, orb);
        }
      }
      disposables.push(parapetMat, copingMat, parapetGeo, copingGeo, postGeo, capGeo);
    } else if (plat.kind === 'plaza') {
      // Carved granite coping & stepped cornice around Largo da Lapa terraces
      const trimGeo = new THREE.BoxGeometry(plat.size.x + 0.28, 0.2, plat.size.z + 0.28);
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c7, roughness: 0.7 });
      const trim = new THREE.Mesh(trimGeo, trimMat);
      trim.position.y = plat.size.y * 0.5 - 0.06;
      pGroup.add(trim);
      disposables.push(trimGeo, trimMat);
    } else if (plat.kind === 'shades_bridge') {
      // Luminous crystalline neon-magenta bridge rails + underside starlight trim
      const railGeo = new THREE.BoxGeometry(plat.size.x, 0.13, 0.15);
      const railMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xff80ab,
        emissiveIntensity: 1.35,
      });
      const r1 = new THREE.Mesh(railGeo, railMat);
      r1.position.set(0, 0.22, plat.size.z * 0.5 - 0.08);
      const r2 = r1.clone();
      r2.position.z = -(plat.size.z * 0.5 - 0.08);
      pGroup.add(r1, r2);
      disposables.push(railGeo, railMat);
    }

    pGroup.visible = !plat.hiddenUntilShades || state.shadesVisionActive;
    group.add(pGroup);
    platformMeshes.set(plat.id, pGroup);
  }

  // Pushable Toy Wooden Blocks / Minho Oak Barrels
  const pushBlockMeshes = new Map<string, THREE.Object3D>();
  for (const block of state.pushBlocks) {
    const bGroup = new THREE.Group();
    bGroup.position.set(block.position.x, block.position.y, block.position.z);
    const bodyGeo = new THREE.BoxGeometry(block.size.x, block.size.y, block.size.z);
    const bodyMat = new THREE.MeshStandardMaterial({ color: block.colorHex, roughness: 0.48 });
    const frameGeo = new THREE.BoxGeometry(block.size.x + 0.08, 0.16, block.size.z + 0.08);
    const frameMat = new THREE.MeshStandardMaterial({
      color: biome === 'ARCOS_DE_VALDEVEZ' ? 0x3f434a : 0xe76f51,
      roughness: 0.35,
      metalness: biome === 'ARCOS_DE_VALDEVEZ' ? 0.72 : 0.1,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = !isSoftwareGl;
    const topBand = new THREE.Mesh(frameGeo, frameMat);
    topBand.position.y = block.size.y * 0.5 - 0.08;
    const botBand = topBand.clone();
    botBand.position.y = -(block.size.y * 0.5 - 0.08);
    bGroup.add(body, topBand, botBand);
    group.add(bGroup);
    pushBlockMeshes.set(block.id, bGroup);
    disposables.push(bodyGeo, bodyMat, frameGeo, frameMat);
  }

  // Boost Pads (Glowing directional chevron pads with brushed steel casing)
  if (state.boostPads.length > 0) {
    const padBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.65 });
    const padGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38f2ff,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.35,
      roughness: 0.15,
    });
    disposables.push(padBaseMat, padGlowMat);
    for (const pad of state.boostPads) {
      const bp = new THREE.Group();
      bp.position.set(pad.position.x, pad.position.y, pad.position.z);
      bp.rotation.y = Math.atan2(pad.dirX, pad.dirZ);
      const baseGeo = new THREE.BoxGeometry(pad.size.x, pad.size.y, pad.size.z);
      const base = new THREE.Mesh(baseGeo, padBaseMat);
      const stripeGeo = new THREE.BoxGeometry(pad.size.x * 0.7, pad.size.y + 0.05, 0.36);
      for (let i = -1; i <= 1; i++) {
        const s = new THREE.Mesh(stripeGeo, padGlowMat);
        s.position.z = i * 0.92;
        bp.add(s);
      }
      bp.add(base);
      group.add(bp);
      disposables.push(baseGeo, stripeGeo);
    }
  }

  // Collectibles (Golden Toy Parts & Imagination Masks + luminous ground contact rings)
  const collectibleMeshes = new Map<string, { group: THREE.Group; shadow: THREE.Mesh }>();
  const shadowGeo = new THREE.CircleGeometry(0.5, 18);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  disposables.push(shadowGeo, shadowMat);

  for (const item of state.collectibles) {
    const meshGroup = item.isMask ? buildImaginationMaskMesh() : buildToyPartMesh();
    meshGroup.position.set(item.position.x, item.position.y, item.position.z);
    meshGroup.visible = !item.collected && (!item.hiddenUntilShades || state.shadesVisionActive);

    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(item.position.x, Math.max(0.02, item.position.y - 0.65), item.position.z);
    shadow.visible = meshGroup.visible;

    group.add(meshGroup, shadow);
    collectibleMeshes.set(item.id, { group: meshGroup, shadow });
  }

  // Ball Pit Kinetic Spheres via InstancedMesh with glossy toy plastic clearcoat
  let ballInstancedMesh: THREE.InstancedMesh | null = null;
  if (state.ballSpheres.length > 0) {
    const sphereGeo = new THREE.SphereGeometry(1, 16, 14);
    const sphereMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    ballInstancedMesh = new THREE.InstancedMesh(sphereGeo, sphereMat, state.ballSpheres.length);
    ballInstancedMesh.frustumCulled = false;
    ballInstancedMesh.castShadow = !isSoftwareGl;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    state.ballSpheres.forEach((ball, idx) => {
      dummy.position.set(ball.position.x, ball.position.y, ball.position.z);
      dummy.scale.setScalar(ball.radius);
      dummy.updateMatrix();
      ballInstancedMesh!.setMatrixAt(idx, dummy.matrix);
      color.setHex(ball.colorHex);
      ballInstancedMesh!.setColorAt(idx, color);
    });
    ballInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ballInstancedMesh.instanceColor) ballInstancedMesh.instanceColor.needsUpdate = true;
    group.add(ballInstancedMesh);
    disposables.push(sphereGeo, sphereMat);
  }

  // Biome-Specific Scenic Landmarks, Textured Architecture & Horizon Mountains
  addBiomeDecor(
    biome,
    group,
    cfg.boundsRadius,
    maxAnisotropy,
    isSoftwareGl,
    disposables,
    updaters,
  );

  return {
    group,
    floorMesh,
    floorMaterial,
    platformMeshes,
    pushBlockMeshes,
    collectibleMeshes,
    ballInstancedMesh,
    update: (timeSec, shadesActive) => {
      for (const fn of updaters) fn(timeSec, shadesActive);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function addBiomeDecor(
  biome: BiomeId,
  group: THREE.Group,
  bounds: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  disposables: { dispose: () => void }[],
  updaters: ((timeSec: number, shadesActive: boolean) => void)[],
): void {
  if (biome === 'LIVING_ROOM') {
    // Rich woven tapestry rug with geometric border (offset y = 0.025)
    const rugTex = createWovenRugTexture(maxAnisotropy);
    const rugGeo = new THREE.BoxGeometry(16.4, 0.05, 13.4);
    const rugMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: rugTex, roughness: 0.9 });
    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.position.set(0, 0.025, 0.5);
    rug.receiveShadow = !isSoftwareGl;
    group.add(rug);
    disposables.push(rugTex, rugGeo, rugMat);

    // Warm cream plastered Living Room Back Wall + Crown Molding + Wainscoting + Picture Window + Curtains
    const wallPlaster = createMinhoPlasterTexture('#f6ead4', maxAnisotropy);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallPlaster.map,
      bumpMap: wallPlaster.bumpMap,
      bumpScale: 0.02,
      roughness: 0.86,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.55 });
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.82 });
    const goldRodMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.25, metalness: 0.85 });

    const backWallGeo = new THREE.BoxGeometry(58, 15, 1);
    const backWall = new THREE.Mesh(backWallGeo, wallMat);
    backWall.position.set(0, 7.5, -15.6);
    const baseboardGeo = new THREE.BoxGeometry(58, 0.72, 1.16);
    const baseboard = new THREE.Mesh(baseboardGeo, trimMat);
    baseboard.position.set(0, 0.36, -15.52);
    const crownGeo = new THREE.BoxGeometry(58, 0.55, 1.25);
    const crown = new THREE.Mesh(crownGeo, trimMat);
    crown.position.set(0, 14.5, -15.48);
    group.add(backWall, baseboard, crown);

    // Tall sunlit picture window with draped curtains & brass curtain rod
    const windowGlassMat = new THREE.MeshStandardMaterial({
      color: 0xd4f2ff,
      emissive: 0xffe4a8,
      emissiveIntensity: 0.55,
      roughness: 0.1,
    });
    const winGeo = new THREE.BoxGeometry(9.0, 6.4, 0.22);
    const win = new THREE.Mesh(winGeo, windowGlassMat);
    win.position.set(0, 8.0, -15.0);
    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(9.6, 7.0, 0.15), trimMat);
    frameOuter.position.set(0, 8.0, -15.08);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.6, 0.32), trimMat);
    mullionV.position.set(0, 8.0, -14.92);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 0.32), trimMat);
    mullionH.position.set(0, 8.0, -14.92);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 11.4, 10), goldRodMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 11.65, -14.65);
    for (const side of [-1, 1]) {
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 7.8, 12), curtainMat);
      drape.position.set(side * 4.95, 7.7, -14.68);
      group.add(drape);
    }
    group.add(frameOuter, win, mullionV, mullionH, rod);

    // Oversized Storybook Bookshelf on left flank with varied colorful books
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x6b4125, roughness: 0.58 });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.6, 9.6, 2.0), shelfMat);
    shelf.position.set(-12.5, 4.8, -14.0);
    shelf.castShadow = !isSoftwareGl;
    group.add(shelf);
    const bookColors = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0x8e24aa, 0xfb8c00];
    for (let row = 0; row < 4; row++) {
      for (let b = 0; b < 5; b++) {
        const bm = new THREE.MeshStandardMaterial({
          color: bookColors[(row * 2 + b) % bookColors.length],
          roughness: 0.52,
        });
        const bh = 1.2 + ((row + b) % 3) * 0.22;
        const book = new THREE.Mesh(new THREE.BoxGeometry(0.76, bh, 1.15), bm);
        book.position.set(-14.2 + b * 0.85, 1.55 + row * 2.1, -13.3);
        group.add(book);
        disposables.push(bm);
      }
    }

    // Warm Glowing Mid-Century Floor Lamp beside the sofa
    const lampShadeMat = new THREE.MeshStandardMaterial({
      color: 0xfff3d1,
      emissive: 0xffb74d,
      emissiveIntensity: 0.95,
      roughness: 0.45,
    });
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.4, 10), goldRodMat);
    lampPole.position.set(8.4, 2.7, -12.6);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.22, 16), goldRodMat);
    lampBase.position.set(8.4, 0.11, -12.6);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.15, 1.35, 16), lampShadeMat);
    lampShade.position.set(8.4, 5.4, -12.6);
    group.add(lampPole, lampBase, lampShade);

    // Potted indoor Fiddle-Leaf Tree on right flank
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 0.82, 1.85, 14),
      new THREE.MeshStandardMaterial({ color: 0xc8643a, roughness: 0.72 }),
    );
    pot.position.set(12.2, 0.92, -12.4);
    const plant = buildStylizedTree(1.22, false);
    plant.position.set(12.2, 1.5, -12.4);
    group.add(pot, plant);
    disposables.push(
      wallPlaster.map,
      wallPlaster.bumpMap,
      wallMat,
      trimMat,
      curtainMat,
      goldRodMat,
      backWallGeo,
      baseboardGeo,
      crownGeo,
      windowGlassMat,
      winGeo,
      shelfMat,
      lampShadeMat,
    );
  } else if (biome === 'BALL_PIT') {
    const rimColors = [0xef5350, 0xffca28, 0x26c6da, 0xab47bc];
    const r = bounds - 1.2;
    const sides: [number, number, number, number][] = [
      [0, -r, r * 2 + 2, 1.6],
      [0, r, r * 2 + 2, 1.6],
      [-r, 0, 1.6, r * 2 + 2],
      [r, 0, 1.6, r * 2 + 2],
    ];
    sides.forEach(([x, z, w, d], i) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: rimColors[i],
        roughness: 0.32,
        clearcoat: 0.55,
      });
      const geo = new THREE.BoxGeometry(w, 1.5, d);
      const rail = new THREE.Mesh(geo, mat);
      rail.position.set(x, 0.75, z);
      group.add(rail);
      disposables.push(mat, geo);
    });

    // Giant Rainbow Play Arch at far landmark
    const archColors = [0xff5252, 0xffd740, 0x69f0ae, 0x40c4ff];
    archColors.forEach((hex, idx) => {
      const arcMat = new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.25,
        clearcoat: 0.7,
      });
      const arcGeo = new THREE.TorusGeometry(8.8 - idx * 0.75, 0.38, 14, 36, Math.PI);
      const arc = new THREE.Mesh(arcGeo, arcMat);
      arc.position.set(0, 0, -16.8);
      group.add(arc);
      disposables.push(arcMat, arcGeo);
    });
  } else if (biome === 'SLEIGH_RUN') {
    addHorizonMountainRing(group, disposables, 0x6b8eb3, 0x89a9cc, true, 54, 1.25);

    const treePositions: [number, number, number][] = [
      [-11, -18, 1.6], [-13, -10, 1.4], [-12, -2, 1.5], [-13, 6, 1.3],
      [11, -18, 1.5], [13, -10, 1.6], [12, -2, 1.35], [13, 6, 1.45],
      [-6, -24, 1.8], [0, -26, 2.0], [7, -24, 1.75],
    ];
    for (const [tx, tz, sc] of treePositions) {
      const pine = buildStylizedTree(sc, true);
      pine.position.set(tx, 0, tz);
      group.add(pine);
    }

    const redMat = new THREE.MeshPhysicalMaterial({ color: 0xd32f2f, roughness: 0.25, clearcoat: 0.7 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const goldRibbon = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffa000,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.75,
    });
    disposables.push(redMat, whiteMat, goldRibbon);

    for (const zPos of [5, -6, -17]) {
      for (const side of [-6.5, 6.5]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.4, 12), whiteMat);
        pole.position.set(side, 2.2, zPos);
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 12), redMat);
        stripe.position.set(side, 2.2, zPos);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), goldRibbon);
        bulb.position.set(side, 4.55, zPos);
        group.add(pole, stripe, bulb);
      }
    }

    const giftCoords: [number, number, number][] = [
      [-6.8, -1.5, 0x1565c0],
      [7.2, -13.5, 0xc62828],
      [-7.5, -12.5, 0x2e7d32],
    ];
    for (const [gx, gz, col] of giftCoords) {
      const gMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.35, clearcoat: 0.4 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), gMat);
      box.position.set(gx, 1.1, gz);
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(2.28, 2.26, 0.35), goldRibbon);
      rib1.position.copy(box.position);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.26, 2.28), goldRibbon);
      rib2.position.copy(box.position);
      group.add(box, rib1, rib2);
      disposables.push(gMat);
    }
  } else if (biome === 'GRAND_GARDEN') {
    addHorizonMountainRing(group, disposables, 0x4f9154, 0x6ea884, false, 58, 0.85);

    const fenceMat = new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.65 });
    const postGeo = new THREE.BoxGeometry(0.35, 2.0, 0.35);
    const railGeo = new THREE.BoxGeometry(4.0, 0.2, 0.14);
    disposables.push(fenceMat, postGeo, railGeo);
    const r = bounds - 1.5;
    for (let x = -r; x <= r; x += 4) {
      const pN = new THREE.Mesh(postGeo, fenceMat);
      pN.position.set(x, 1.0, -r);
      const pS = new THREE.Mesh(postGeo, fenceMat);
      pS.position.set(x, 1.0, r);
      group.add(pN, pS);
      if (x < r) {
        const railN = new THREE.Mesh(railGeo, fenceMat);
        railN.position.set(x + 2, 1.4, -r);
        const railS = railN.clone();
        railS.position.z = r;
        group.add(railN, railS);
      }
    }

    const gardenTrees: [number, number, number][] = [
      [-18, -22, 1.7], [-9, -25, 1.9], [4, -26, 1.6], [16, -22, 1.8],
      [-21, -8, 1.6], [-20, 6, 1.5], [20, -10, 1.7], [19, 8, 1.45],
    ];
    for (const [tx, tz, sc] of gardenTrees) {
      const tree = buildStylizedTree(sc, false);
      tree.position.set(tx, 0, tz);
      group.add(tree);
    }

    // Cobblestone garden drive (y = 0.025)
    const driveCobble = createCobblestoneTexture(2, 10, maxAnisotropy);
    const pathMat = new THREE.MeshStandardMaterial({
      color: 0xf0e8dc,
      map: driveCobble.map,
      bumpMap: driveCobble.bumpMap,
      bumpScale: 0.05,
      roughness: 0.85,
    });
    const pathMain = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 32), pathMat);
    pathMain.position.set(0, 0.025, -2);
    group.add(pathMain);
    disposables.push(driveCobble.map, driveCobble.bumpMap, pathMat);

    // Stemmed flower clusters flanking the lawn
    const flowerColors = [0xff5252, 0xffd740, 0xff80ab, 0x7c4dff];
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.72 });
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.55, 8);
    const leafGeo = new THREE.BoxGeometry(0.45, 0.06, 0.22);
    const bloomGeo = new THREE.DodecahedronGeometry(0.28, 0);
    disposables.push(stemMat, stemGeo, leafGeo, bloomGeo);
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const fx = Math.cos(angle) * 14.5;
      const fz = Math.sin(angle) * 14.5 - 3;
      if (Math.abs(fx) < 4.5) continue;
      const fGroup = new THREE.Group();
      fGroup.position.set(fx, 0, fz);
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = 0.28;
      const leaf = new THREE.Mesh(leafGeo, stemMat);
      leaf.position.y = 0.16;
      leaf.rotation.y = angle;
      const fMat = new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.42 });
      const bloom = new THREE.Mesh(bloomGeo, fMat);
      bloom.position.y = 0.62;
      fGroup.add(stem, leaf, bloom);
      group.add(fGroup);
      disposables.push(fMat);
    }
  } else if (biome === 'COBBLESTONE_GP') {
    addHorizonMountainRing(group, disposables, 0x5c7c66, 0x7f93a8, false, 60, 0.95);

    const checkTex = createCheckeredBannerTexture(maxAnisotropy);
    const bannerMat = new THREE.MeshStandardMaterial({ map: checkTex, color: 0xffffff, roughness: 0.42 });
    const pillarMat = new THREE.MeshPhysicalMaterial({ color: 0xe53935, roughness: 0.3, clearcoat: 0.65 });
    const stoneTex = createGraniteMasonryTexture(1, 2, maxAnisotropy);
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stoneTex.map,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.78,
    });
    const curbRed = new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.55 });
    const curbWhite = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.55 });
    disposables.push(
      checkTex,
      bannerMat,
      pillarMat,
      stoneTex.map,
      stoneTex.bumpMap,
      stoneMat,
      curbRed,
      curbWhite,
    );

    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 6.0, 12), pillarMat);
    leftPost.position.set(-5.8, 3.0, 6.5);
    const rightPost = leftPost.clone();
    rightPost.position.x = 5.8;
    const gantryBanner = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.5, 0.45), bannerMat);
    gantryBanner.position.set(0, 5.4, 6.5);
    group.add(leftPost, rightPost, gantryBanner);

    const startLine = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.04, 1.4), bannerMat);
    startLine.position.set(0, 0.03, 6.5);
    group.add(startLine);

    for (let i = 0; i < 12; i++) {
      const mat = i % 2 === 0 ? curbRed : curbWhite;
      const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 2.2), mat);
      curbL.position.set(-11.5, 0.11, 10 - i * 2.4);
      const curbR = curbL.clone();
      curbR.position.x = 11.5;
      group.add(curbL, curbR);
    }

    const colCoords: [number, number][] = [
      [-14, -14], [14, -14], [-14, -22], [14, -22],
    ];
    for (const [cx, cz] of colCoords) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 5.5, 14), stoneMat);
      col.position.set(cx, 2.75, cz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.45, 1.75), stoneMat);
      cap.position.set(cx, 5.6, cz);
      group.add(col, cap);
    }
    for (const [tx, tz, sc] of [
      [-19, -6, 1.6], [19, -6, 1.6], [-18, 8, 1.5], [18, 8, 1.5], [0, -27, 1.9],
    ] as [number, number, number][]) {
      const t = buildStylizedTree(sc, false);
      t.position.set(tx, 0, tz);
      group.add(t);
    }
  } else if (biome === 'ARCOS_DE_VALDEVEZ') {
    // 1. Peneda-Gerês Lush Misty Mountain Ridge encircling the Minho valley horizon
    addHorizonMountainRing(group, disposables, 0x3b6e49, 0x6285a3, false, 62, 1.05);

    // 2. Animated Shimmering Rio Vez River (Custom GLSL water with flow, sun caustics & white pier foam!)
    const riverShader = createAnimatedRiverMaterial();
    const riverGeo = new THREE.PlaneGeometry(120, 7.8, 48, 8);
    const river = new THREE.Mesh(riverGeo, riverShader.material);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, 0.14, -2.5);
    group.add(river);
    updaters.push(riverShader.update);

    // 3. Textured Minho Granite Embankment Walls & Portuguese Calçada Cobblestone Plazas
    const bankTex = createGraniteMasonryTexture(14, 1, maxAnisotropy);
    const bankMat = new THREE.MeshStandardMaterial({
      color: 0xe8e2d8,
      map: bankTex.map,
      bumpMap: bankTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.86,
    });
    const bankGeo = new THREE.BoxGeometry(120, 0.56, 0.82);
    const bankSouth = new THREE.Mesh(bankGeo, bankMat);
    bankSouth.position.set(0, 0.25, 1.62);
    const bankNorth = new THREE.Mesh(bankGeo, bankMat);
    bankNorth.position.set(0, 0.25, -6.62);
    group.add(bankSouth, bankNorth);

    const plazaCobble = createCobblestoneTexture(7, 4, maxAnisotropy);
    const cobbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plazaCobble.map,
      bumpMap: plazaCobble.bumpMap,
      bumpScale: 0.06,
      roughness: 0.8,
    });
    const southPromenade = new THREE.Mesh(new THREE.BoxGeometry(27, 0.06, 13.8), cobbleMat);
    southPromenade.position.set(0, 0.03, 9.1);
    southPromenade.receiveShadow = !isSoftwareGl;
    const northPlaza = new THREE.Mesh(new THREE.BoxGeometry(32, 0.06, 17.5), cobbleMat);
    northPlaza.position.set(0, 0.03, -15.6);
    northPlaza.receiveShadow = !isSoftwareGl;
    group.add(southPromenade, northPlaza);

    // 4. Ornate Cast-Iron Portuguese Street Lanterns flanking Ponte Velha & Largo da Lapa
    const lanternPositions: [number, number][] = [
      [-3.5, 4.4],
      [3.5, 4.4],
      [-3.5, -8.8],
      [3.5, -8.8],
      [-10.8, -8.2],
      [10.8, -8.2],
    ];
    for (const [lx, lz] of lanternPositions) {
      const lamp = buildPortugueseLantern();
      lamp.position.set(lx, 0, lz);
      group.add(lamp);
    }

    // 5. High-Craft Minho Townhouses (Gabled Terracotta Barrel Roofs, Textured Lime Plaster,
    //    Granite Corner Quoins, Glowing Warm Windows, Painted Shutters, Wrought-Iron Balconies & Red Geraniums!)
    const whitePlaster = createMinhoPlasterTexture('#f5f1e6', maxAnisotropy);
    const ochrePlaster = createMinhoPlasterTexture('#f2d69b', maxAnisotropy);
    const rosePlaster = createMinhoPlasterTexture('#ebd0be', maxAnisotropy);
    const roofTex = createTerracottaRoofTexture(3, 2, maxAnisotropy);
    const quoinTex = createGraniteMasonryTexture(1, 3, maxAnisotropy);

    const whitewashMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: whitePlaster.map,
      bumpMap: whitePlaster.bumpMap,
      bumpScale: 0.035,
      roughness: 0.82,
    });
    const ochreWashMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ochrePlaster.map,
      bumpMap: ochrePlaster.bumpMap,
      bumpScale: 0.035,
      roughness: 0.82,
    });
    const roseWashMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rosePlaster.map,
      bumpMap: rosePlaster.bumpMap,
      bumpScale: 0.035,
      roughness: 0.82,
    });
    const terracottaMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.09,
      roughness: 0.72,
    });
    const shutterTealMat = new THREE.MeshStandardMaterial({ color: 0x1b526e, roughness: 0.5 });
    const shutterGreenMat = new THREE.MeshStandardMaterial({ color: 0x265c42, roughness: 0.5 });
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffe9b5,
      emissive: 0xffb74d,
      emissiveIntensity: 0.72,
      roughness: 0.14,
    });
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.55 });
    const graniteTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd9d2c7,
      map: quoinTex.map,
      bumpMap: quoinTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.84,
    });
    const ironRailMat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.4, metalness: 0.8 });
    const geraniumMat = new THREE.MeshStandardMaterial({ color: 0xd62839, roughness: 0.55 });
    const boxLeafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.75 });
    const woodEaveMat = new THREE.MeshStandardMaterial({ color: 0x5c371f, roughness: 0.75 });
    const bronzeBellMat = new THREE.MeshStandardMaterial({ color: 0xc9933b, roughness: 0.28, metalness: 0.88 });

    disposables.push(
      riverShader.material,
      riverGeo,
      bankTex.map,
      bankTex.bumpMap,
      bankMat,
      bankGeo,
      plazaCobble.map,
      plazaCobble.bumpMap,
      cobbleMat,
      whitePlaster.map,
      whitePlaster.bumpMap,
      ochrePlaster.map,
      ochrePlaster.bumpMap,
      rosePlaster.map,
      rosePlaster.bumpMap,
      roofTex.map,
      roofTex.bumpMap,
      quoinTex.map,
      quoinTex.bumpMap,
      whitewashMat,
      ochreWashMat,
      roseWashMat,
      terracottaMat,
      shutterTealMat,
      shutterGreenMat,
      windowGlowMat,
      mullionMat,
      graniteTrimMat,
      ironRailMat,
      geraniumMat,
      boxLeafMat,
      woodEaveMat,
      bronzeBellMat,
    );

    const buildGabledRoof = (w: number, d: number, peakH: number, gableMat: THREE.Material) => {
      const rGroup = new THREE.Group();
      const halfSpan = w * 0.5 + 0.42;
      const slopeLen = Math.hypot(halfSpan, peakH);
      const slopeAngle = Math.atan2(peakH, halfSpan);

      // Left & right sloped terracotta tile roof slabs (crisp planar UVs showing every scalloped barrel tile!)
      const slabGeo = new THREE.BoxGeometry(slopeLen + 0.2, 0.22, d + 0.78);
      const leftSlope = new THREE.Mesh(slabGeo, terracottaMat);
      leftSlope.position.set(-halfSpan * 0.5, peakH * 0.5 + 0.04, 0);
      leftSlope.rotation.z = slopeAngle;
      leftSlope.castShadow = !isSoftwareGl;

      const rightSlope = new THREE.Mesh(slabGeo, terracottaMat);
      rightSlope.position.set(halfSpan * 0.5, peakH * 0.5 + 0.04, 0);
      rightSlope.rotation.z = -slopeAngle;
      rightSlope.castShadow = !isSoftwareGl;

      // Clay ridge cap tiles along roof crest
      const ridgeGeo = new THREE.CylinderGeometry(0.18, 0.18, d + 0.84, 10);
      const ridge = new THREE.Mesh(ridgeGeo, terracottaMat);
      ridge.rotation.x = Math.PI / 2;
      ridge.position.set(0, peakH + 0.1, 0);

      // Plastered triangular front & back gable pediment infill
      const triShape = new THREE.Shape();
      triShape.moveTo(-w * 0.5, 0);
      triShape.lineTo(0, peakH - 0.02);
      triShape.lineTo(w * 0.5, 0);
      triShape.closePath();
      const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: d, bevelEnabled: false });
      triGeo.translate(0, 0, -d * 0.5);
      const gableFill = new THREE.Mesh(triGeo, gableMat);

      rGroup.add(gableFill, leftSlope, rightSlope, ridge);
      disposables.push(slabGeo, ridgeGeo, triGeo);
      return rGroup;
    };

    const buildMinhoHouse = (w: number, h: number, d: number, paletteIdx: number) => {
      const hGroup = new THREE.Group();
      const wallMat =
        paletteIdx === 0 ? whitewashMat : paletteIdx === 1 ? ochreWashMat : roseWashMat;
      const shutterMat = paletteIdx % 2 === 0 ? shutterTealMat : shutterGreenMat;

      // Textured Granite Foundation Plinth
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.85, d + 0.34), graniteTrimMat);
      base.position.y = 0.425;

      // Textured Lime-Plaster Body
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.y = 0.85 + h * 0.5;
      body.castShadow = !isSoftwareGl;

      // Granite Corner Pilaster Quoins (framing the historic facade)
      for (const sx of [-1, 1]) {
        const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.42, h + 0.1, d + 0.16), graniteTrimMat);
        quoin.position.set(sx * (w * 0.5 - 0.12), 0.85 + h * 0.5, 0);
        hGroup.add(quoin);
      }

      // Authentic Gabled Terracotta Barrel-Tile Roof + Wooden Eaves + Terracotta Chimney
      const roof = buildGabledRoof(w, d, 2.25, wallMat);
      roof.position.y = 0.85 + h - 0.02;

      const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 0.85, 0.16, d + 0.85), woodEaveMat);
      eave.position.y = 0.85 + h - 0.08;

      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.45, 0.68), whitewashMat);
      chimney.position.set(w * 0.28, 0.85 + h + 1.55, -d * 0.15);
      const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.88), terracottaMat);
      chimneyCap.position.set(w * 0.28, 0.85 + h + 2.3, -d * 0.15);

      // Upper Story Glowing Windows with Granite Surrounds, White Mullions & Painted Open Shutters
      for (const sx of [-1, 1]) {
        const wx = sx * w * 0.24;
        const wy = 0.85 + h * 0.64;
        const wz = d * 0.5;
        const surround = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.62, 0.16), graniteTrimMat);
        surround.position.set(wx, wy, wz + 0.04);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.32, 0.18), windowGlowMat);
        glass.position.set(wx, wy, wz + 0.07);
        const mV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.34, 0.21), mullionMat);
        mV.position.set(wx, wy, wz + 0.09);
        const mH = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.21), mullionMat);
        mH.position.set(wx, wy, wz + 0.09);

        // Open hinged wooden shutters flanking each window
        const shutL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.36, 0.1), shutterMat);
        shutL.position.set(wx - 0.62, wy, wz + 0.12);
        const shutR = shutL.clone();
        shutR.position.x = wx + 0.62;
        hGroup.add(surround, glass, mV, mH, shutL, shutR);
      }

      // Ground-Floor Carved Granite Doorway + Wooden Panel Door
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.35, 0.22), graniteTrimMat);
      doorFrame.position.set(0, 1.4, d * 0.5 + 0.05);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.1, 0.24), shutterMat);
      door.position.set(0, 1.35, d * 0.5 + 0.08);

      // Granite Juliet Balcony + Wrought-Iron Railing + Blooming Red Geranium Planter Box!
      const balcY = 0.85 + h * 0.38;
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 0.2, 0.72), graniteTrimMat);
      balcony.position.set(0, balcY, d * 0.5 + 0.34);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, 0.07, 0.07), ironRailMat);
      topRail.position.set(0, balcY + 0.65, d * 0.5 + 0.66);
      hGroup.add(balcony, topRail);
      for (let rIdx = -3; rIdx <= 3; rIdx++) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 6), ironRailMat);
        bar.position.set((rIdx / 3.5) * w * 0.3, balcY + 0.34, d * 0.5 + 0.66);
        hGroup.add(bar);
      }
      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 0.28), boxLeafMat);
      planter.position.set(0, balcY + 0.58, d * 0.5 + 0.72);
      hGroup.add(planter);
      for (let f = -2; f <= 2; f++) {
        const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), geraniumMat);
        bloom.position.set(f * 0.26, balcY + 0.74, d * 0.5 + 0.74);
        hGroup.add(bloom);
      }

      hGroup.add(base, body, roof, eave, chimney, chimneyCap, doorFrame, door);
      return hGroup;
    };

    const villageBuildings: [number, number, number, number, number, number][] = [
      [-15.8, -18.5, 5.2, 5.2, 4.6, 0],
      [-9.6, -21.2, 5.6, 6.2, 4.8, 1],
      [9.6, -21.2, 5.4, 5.8, 4.8, 2],
      [15.8, -18.4, 5.0, 5.0, 4.5, 1],
      [-16.8, -10.5, 4.8, 4.7, 4.4, 2],
      [16.8, -10.5, 4.8, 4.9, 4.4, 0],
    ];
    for (const [bx, bz, bw, bh, bd, pIdx] of villageBuildings) {
      const house = buildMinhoHouse(bw, bh, bd, pIdx);
      house.position.set(bx, 0, bz);
      group.add(house);
    }

    // 6. Iconic Igreja Matriz / Baroque Bell Tower Landmark with Rose Window, Scrolled Pediment & Bronze Bell!
    const church = new THREE.Group();
    church.position.set(0, 0, -23.8);

    const nave = new THREE.Mesh(new THREE.BoxGeometry(7.6, 6.8, 5.4), whitewashMat);
    nave.position.y = 3.4;
    nave.castShadow = !isSoftwareGl;
    const naveRoof = buildGabledRoof(7.4, 5.2, 2.65, whitewashMat);
    naveRoof.position.y = 6.75;

    // Granite pilasters, corner pinnacles & horizontal Baroque cornice band on front facade
    for (const sx of [-3.6, 3.6]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.65, 7.0, 0.55), graniteTrimMat);
      pilaster.position.set(sx, 3.5, 2.62);
      const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 6), graniteTrimMat);
      pinnacle.position.set(sx, 7.55, 2.62);
      church.add(pilaster, pinnacle);
    }
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.36, 0.65), graniteTrimMat);
    cornice.position.set(0, 6.82, 2.66);

    // Stone Cross Finial crowning the church gable apex cleanly
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 0.24), graniteTrimMat);
    crossV.position.set(0, 10.15, 2.66);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.24), graniteTrimMat);
    crossH.position.set(0, 10.42, 2.66);

    // Glowing Circular Rose Window + Carved Portal Archway
    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.16, 10, 22), graniteTrimMat);
    roseRing.position.set(0, 5.35, 2.74);
    const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(0.88, 18), windowGlowMat);
    roseGlass.position.set(0, 5.35, 2.72);
    const portalOuter = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.5, 0.48), graniteTrimMat);
    portalOuter.position.set(0, 1.75, 2.68);
    const portalDoor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.85, 0.54), woodEaveMat);
    portalDoor.position.set(0, 1.45, 2.72);

    // Tall Granite-Trimmed Baroque Bell Tower with Open Belfry & Bronze Bell
    const bellTower = new THREE.Mesh(new THREE.BoxGeometry(2.9, 8.6, 2.9), whitewashMat);
    bellTower.position.set(4.9, 4.3, 0);
    bellTower.castShadow = !isSoftwareGl;
    const towerCornice = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.34, 3.35), graniteTrimMat);
    towerCornice.position.set(4.9, 8.65, 0);

    // Open belfry pillars + hanging bronze bell
    for (const [bx, bz] of [
      [-1.1, -1.1],
      [1.1, -1.1],
      [-1.1, 1.1],
      [1.1, 1.1],
    ]) {
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.4, 0.55), graniteTrimMat);
      bPillar.position.set(4.9 + bx, 9.95, bz);
      church.add(bPillar);
    }
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.88, 12), bronzeBellMat);
    bell.position.set(4.9, 10.1, 0);
    const belfryTop = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.3, 3.25), graniteTrimMat);
    belfryTop.position.set(4.9, 11.2, 0);
    const belfryCap = new THREE.Mesh(new THREE.ConeGeometry(2.35, 3.1, 4), terracottaMat);
    belfryCap.position.set(4.9, 12.85, 0);
    belfryCap.rotation.y = Math.PI / 4;

    church.add(
      nave,
      naveRoof,
      cornice,
      crossV,
      crossH,
      roseRing,
      roseGlass,
      portalOuter,
      portalDoor,
      bellTower,
      towerCornice,
      bell,
      belfryTop,
      belfryCap,
    );
    group.add(church);

    // 7. Festive Portuguese Village Bunting Flags strung gracefully across Largo da Lapa!
    const buntingColors = [0xd62828, 0xfbbf24, 0x1b6ee0, 0x2a9d8f];
    const flagGeo = new THREE.ConeGeometry(0.32, 0.62, 3);
    disposables.push(flagGeo);
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const fx = -8.5 + t * 17;
      const sag = Math.sin(t * Math.PI) * 1.15;
      const fMat = new THREE.MeshStandardMaterial({
        color: buntingColors[i % buntingColors.length],
        roughness: 0.55,
      });
      const flag = new THREE.Mesh(flagGeo, fMat);
      flag.position.set(fx, 6.2 - sag, -15.6);
      flag.rotation.z = Math.PI;
      group.add(flag);
      disposables.push(fMat);
    }

    // 8. Ornate Octagonal Granite Fountain (Chafariz) in Largo da Lapa
    const fountain = new THREE.Group();
    fountain.position.set(0, 0, -14.8);
    const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.28, 8), graniteTrimMat);
    stepBase.position.y = 0.14;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.65, 0.78, 8), graniteTrimMat);
    basin.position.y = 0.62;
    const basinRim = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.14, 8, 8), graniteTrimMat);
    basinRim.rotation.x = Math.PI / 2;
    basinRim.position.y = 1.02;
    const basinWater = new THREE.Mesh(new THREE.CircleGeometry(1.75, 16), riverShader.material);
    basinWater.rotation.x = -Math.PI / 2;
    basinWater.position.y = 0.96;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 2.1, 10), graniteTrimMat);
    spire.position.y = 1.65;
    const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.32, 0.38, 10), graniteTrimMat);
    upperBowl.position.y = 2.15;
    const urnFinial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bronzeBellMat);
    urnFinial.position.y = 2.85;
    fountain.add(stepBase, basin, basinRim, basinWater, spire, upperBowl, urnFinial);
    group.add(fountain);

    // 9. Lush Storybook Minho Oak Trees flanking the riverside & hillsides
    for (const [tx, tz, sc] of [
      [-17, 5, 1.48], [-21.5, -2, 1.68], [-22.5, -16, 1.8], [-14, -26.5, 1.85],
      [17, 5, 1.45], [21.5, -2, 1.72], [22.5, -16, 1.78], [14, -26.5, 1.85],
      [-11, 14, 1.35], [11.5, 13.5, 1.4],
    ] as [number, number, number][]) {
      const tree = buildStylizedTree(sc, false);
      tree.position.set(tx, 0, tz);
      group.add(tree);
    }
  }
}
