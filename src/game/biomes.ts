import type {
  BallPitSphere,
  BiomeConfig,
  BiomeId,
  BoostPad,
  Collectible,
  Platform,
  PushBlock,
} from './types';

export const BIOME_ORDER: BiomeId[] = [
  'LIVING_ROOM',
  'BALL_PIT',
  'SLEIGH_RUN',
  'GRAND_GARDEN',
  'COBBLESTONE_GP',
  'ARCOS_DE_VALDEVEZ',
];

export const BIOME_CONFIGS: Record<BiomeId, BiomeConfig> = {
  LIVING_ROOM: {
    id: 'LIVING_ROOM',
    index: 0,
    displayName: 'The Great Living Room',
    shortName: 'Living Room',
    description: 'Cushion mountains, coffee table tunnels, and hidden Cool Shades bridges',
    floorColorHex: 0x9c6b3e,
    skyColorHex: 0xf4e3c1,
    fogColorHex: 0xf4e3c1,
    accentHex: '#F59E0B',
    spawnPos: { x: 0, y: 0, z: 6.5 },
    maraOffset: { x: 1.8, y: 0, z: 0.4 },
    hasToyCar: false,
    boundsRadius: 24,
  },
  BALL_PIT: {
    id: 'BALL_PIT',
    index: 1,
    displayName: 'The Endless Ball Pit',
    shortName: 'Ball Pit',
    description: 'Sea of colorful kinetic spheres and bouncy stepping pads',
    floorColorHex: 0x1976d2,
    skyColorHex: 0xfff5c2,
    fogColorHex: 0xfff3b8,
    accentHex: '#0EA5E9',
    spawnPos: { x: 0, y: 0, z: 11 },
    maraOffset: { x: 1.8, y: 0, z: 0.2 },
    hasToyCar: false,
    boundsRadius: 25,
  },
  SLEIGH_RUN: {
    id: 'SLEIGH_RUN',
    index: 2,
    displayName: 'The Festive Sleigh Run',
    shortName: 'Sleigh Run',
    description: 'Frosted wooden ramps, holiday gifts, and alpine bells',
    floorColorHex: 0xe6eff5,
    skyColorHex: 0x89d6eb,
    fogColorHex: 0xb7e4f2,
    accentHex: '#EF4444',
    spawnPos: { x: 0, y: 0, z: 9 },
    maraOffset: { x: 1.8, y: 0, z: 0.2 },
    hasToyCar: false,
    boundsRadius: 28,
  },
  GRAND_GARDEN: {
    id: 'GRAND_GARDEN',
    index: 3,
    displayName: 'The Grand Garden',
    shortName: 'Grand Garden',
    description: 'Sunlit lawn trails navigated with a drivable electric toy car',
    floorColorHex: 0x4caf50,
    skyColorHex: 0x8fd8fa,
    fogColorHex: 0xbbe7fa,
    accentHex: '#10B981',
    spawnPos: { x: 0, y: 0, z: 11 },
    maraOffset: { x: 2.0, y: 0, z: 0.3 },
    hasToyCar: true,
    carSpawn: { x: -3.2, y: 0, z: 7.5 },
    boundsRadius: 34,
  },
  COBBLESTONE_GP: {
    id: 'COBBLESTONE_GP',
    index: 4,
    displayName: 'The Cobblestone Grand Prix',
    shortName: 'Grand Prix',
    description: 'High-speed flagstone circuit with boost pads and the Grand Trophy Tower',
    floorColorHex: 0x787672,
    skyColorHex: 0xffd28c,
    fogColorHex: 0xffdba3,
    accentHex: '#F97316',
    spawnPos: { x: 0, y: 0, z: 13 },
    maraOffset: { x: 2.0, y: 0, z: 0.2 },
    hasToyCar: true,
    carSpawn: { x: -3.0, y: 0, z: 9.5 },
    isTimeTrial: true,
    boundsRadius: 34,
  },
  ARCOS_DE_VALDEVEZ: {
    id: 'ARCOS_DE_VALDEVEZ',
    index: 5,
    displayName: 'Arcos de Valdevez',
    shortName: 'Arcos',
    description: 'Historic Minho village, granite Ponte Velha over Rio Vez, and sunlit stone plazas',
    floorColorHex: 0x4b7438,
    skyColorHex: 0x9bd7f5,
    fogColorHex: 0xcbe9fa,
    accentHex: '#0284C7',
    spawnPos: { x: 0, y: 0, z: 12.5 },
    maraOffset: { x: 1.9, y: 0, z: 0.3 },
    hasToyCar: true,
    carSpawn: { x: -3.6, y: 0, z: 9.2 },
    boundsRadius: 34,
  },
};

export interface BiomeLayout {
  platforms: Platform[];
  pushBlocks: PushBlock[];
  collectibles: Collectible[];
  ballSpheres: BallPitSphere[];
  boostPads: BoostPad[];
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildBiomeLayout(biomeId: BiomeId): BiomeLayout {
  const platforms: Platform[] = [];
  const pushBlocks: PushBlock[] = [];
  const collectibles: Collectible[] = [];
  const ballSpheres: BallPitSphere[] = [];
  const boostPads: BoostPad[] = [];

  switch (biomeId) {
    case 'LIVING_ROOM': {
      // Plush ottoman & stepping cushions leading up to the Grand Sofa Castle
      platforms.push(
        {
          id: 'ottoman_step',
          position: { x: -4.2, y: 0.55, z: 1.5 },
          size: { x: 3.4, y: 1.1, z: 3.0 },
          kind: 'cushion',
          colorHex: 0xd97757,
        },
        {
          id: 'cushion_1',
          position: { x: -4.5, y: 1.35, z: -3.2 },
          size: { x: 3.2, y: 1.0, z: 3.2 },
          kind: 'cushion',
          colorHex: 0xe8985e,
        },
        {
          id: 'cushion_2',
          position: { x: 4.5, y: 1.65, z: -3.2 },
          size: { x: 3.2, y: 1.1, z: 3.2 },
          kind: 'cushion',
          colorHex: 0x3b8ea5,
        },
        {
          id: 'coffee_table_top',
          position: { x: 4.2, y: 1.15, z: 2.2 },
          size: { x: 4.2, y: 0.32, z: 2.8 },
          kind: 'table',
          colorHex: 0x7c4d2b,
          allowUnderpass: true, // Clearance underneath is 0.99m: Mara crawls right under!
        },
        {
          id: 'sofa_seat',
          position: { x: 0, y: 1.1, z: -9.0 },
          size: { x: 13.5, y: 2.2, z: 4.8 },
          kind: 'sofa',
          colorHex: 0x2d6a6a,
        },
        {
          id: 'sofa_back',
          position: { x: 0, y: 2.8, z: -11.4 },
          size: { x: 13.5, y: 3.2, z: 1.6 },
          kind: 'sofa',
          colorHex: 0x245656,
        },
        {
          id: 'sofa_arm_left',
          position: { x: -6.4, y: 1.8, z: -9.0 },
          size: { x: 1.4, y: 2.6, z: 5.0 },
          kind: 'sofa',
          colorHex: 0x245656,
        },
        {
          id: 'sofa_arm_right',
          position: { x: 6.4, y: 1.8, z: -9.0 },
          size: { x: 1.4, y: 2.6, z: 5.0 },
          kind: 'sofa',
          colorHex: 0x245656,
        },
        // Hidden Cool Shades Bridge connecting the two giant cushions!
        {
          id: 'shades_bridge',
          position: { x: 0, y: 2.05, z: -3.2 },
          size: { x: 6.4, y: 0.36, z: 2.2 },
          kind: 'shades_bridge',
          colorHex: 0xff4081,
          hiddenUntilShades: true,
        },
      );

      // Pushable toy wooden block for Santiago
      pushBlocks.push({
        id: 'toy_block_1',
        position: { x: 0.4, y: 0.65, z: 2.0 },
        size: { x: 1.3, y: 1.3, z: 1.3 },
        colorHex: 0xf4a261,
      });

      collectibles.push(
        {
          id: 'lr_part_1',
          label: 'Golden Gear',
          position: { x: -4.2, y: 1.75, z: 1.5 },
          collected: false,
          isMask: false,
        },
        {
          id: 'lr_part_2',
          label: 'Cushion Star',
          position: { x: -4.5, y: 2.6, z: -3.2 },
          collected: false,
          isMask: false,
        },
        {
          id: 'lr_part_3',
          label: 'Tabletop Sprocket',
          position: { x: 4.2, y: 0.45, z: 2.2 }, // Tucked underneath coffee table for Mara's Tiny Crawl!
          collected: false,
          isMask: false,
        },
        {
          id: 'lr_part_4',
          label: 'Sofa Crown',
          position: { x: 0, y: 2.95, z: -8.6 },
          collected: false,
          isMask: false,
        },
        {
          id: 'mask_living_room',
          label: 'Living Room Mask',
          position: { x: 0, y: 3.1, z: -3.2 },
          collected: false,
          isMask: true,
          hiddenUntilShades: true,
        },
      );
      break;
    }

    case 'BALL_PIT': {
      // Stepping foam pads meandering over the colorful ball pit
      const padCoords = [
        { x: -3.2, y: 0.65, z: 6.5 },
        { x: 2.8, y: 1.05, z: 2.5 },
        { x: -3.0, y: 1.45, z: -1.5 },
        { x: 3.0, y: 1.75, z: -5.5 },
        { x: -2.4, y: 2.05, z: -9.5 },
        { x: 0, y: 2.2, z: -13.5 },
      ];
      const padColors = [0xff7043, 0xffca28, 0x66bb6a, 0x26c6da, 0xab47bc, 0xef5350];

      padCoords.forEach((p, idx) => {
        platforms.push({
          id: `pit_pad_${idx}`,
          position: p,
          size: { x: 3.2, y: 0.55, z: 3.2 },
          kind: 'pad',
          colorHex: padColors[idx % padColors.length],
        });
        if (idx < 4) {
          collectibles.push({
            id: `pit_part_${idx}`,
            label: `Pit Toy #${idx + 1}`,
            position: { x: p.x, y: p.y + 1.0, z: p.z },
            collected: false,
            isMask: false,
          });
        }
      });

      // Secret Cool Shades Bridge running right down the center above the balls
      platforms.push({
        id: 'pit_secret_bridge',
        position: { x: 0, y: 2.25, z: -5.5 },
        size: { x: 3.4, y: 0.36, z: 11.5 },
        kind: 'shades_bridge',
        colorHex: 0xff4081,
        hiddenUntilShades: true,
      });

      collectibles.push({
        id: 'mask_ball_pit',
        label: 'Ball Pit Mask',
        position: { x: 0, y: 3.3, z: -5.5 },
        collected: false,
        isMask: true,
        hiddenUntilShades: true,
      });

      // 56 kinetic colorful rolling spheres
      const rand = seededRandom(4207);
      const spherePalette = [0xff5252, 0xffd740, 0x40c4ff, 0x69f0ae, 0xe040fb, 0xffab40];
      for (let i = 0; i < 56; i++) {
        const sx = (rand() - 0.5) * 24;
        const sz = (rand() - 0.5) * 26 - 2;
        const radius = 0.42 + rand() * 0.24;
        // Keep immediate spawn pad slightly clear
        if (Math.hypot(sx, sz - 11) < 3.0) continue;
        ballSpheres.push({
          id: `ball_${i}`,
          position: { x: sx, y: radius, z: sz },
          velocity: { x: (rand() - 0.5) * 0.8, y: 0, z: (rand() - 0.5) * 0.8 },
          radius,
          colorHex: spherePalette[i % spherePalette.length],
        });
      }
      break;
    }

    case 'SLEIGH_RUN': {
      // Elevated festive ramps & gift-box jumps
      platforms.push(
        {
          id: 'sleigh_step_0',
          position: { x: 0, y: 0.7, z: 3.5 },
          size: { x: 6.5, y: 0.7, z: 4.5 },
          kind: 'ramp',
          colorHex: 0xc62828,
        },
        {
          id: 'sleigh_ramp_1',
          position: { x: 0, y: 1.5, z: -2.2 },
          size: { x: 6.5, y: 0.7, z: 5.5 },
          kind: 'ramp',
          colorHex: 0x2e7d32,
        },
        {
          id: 'sleigh_ramp_2',
          position: { x: 3.2, y: 2.2, z: -9.0 },
          size: { x: 5.6, y: 0.7, z: 5.6 },
          kind: 'ramp',
          colorHex: 0xc62828,
        },
        {
          id: 'sleigh_ramp_3',
          position: { x: -2.8, y: 1.4, z: -15.5 },
          size: { x: 6.0, y: 0.7, z: 5.8 },
          kind: 'ramp',
          colorHex: 0x1565c0,
        },
        {
          id: 'sleigh_shades_shortcut',
          position: { x: -3.2, y: 2.2, z: -9.0 },
          size: { x: 4.5, y: 0.36, z: 7.5 },
          kind: 'shades_bridge',
          colorHex: 0xff4081,
          hiddenUntilShades: true,
        },
      );

      boostPads.push(
        {
          id: 'sleigh_boost_1',
          position: { x: 0, y: 1.88, z: -2.2 },
          size: { x: 2.6, y: 0.12, z: 3.2 },
          dirX: 0,
          dirZ: -1,
        },
        {
          id: 'sleigh_boost_2',
          position: { x: 3.2, y: 2.58, z: -9.0 },
          size: { x: 2.6, y: 0.12, z: 3.2 },
          dirX: -0.5,
          dirZ: -0.86,
        },
      );

      collectibles.push(
        {
          id: 'sleigh_bell_1',
          label: 'Silver Bell',
          position: { x: 0, y: 1.8, z: 3.5 },
          collected: false,
          isMask: false,
        },
        {
          id: 'sleigh_bell_2',
          label: 'Candy Gear',
          position: { x: 0, y: 2.6, z: -2.2 },
          collected: false,
          isMask: false,
        },
        {
          id: 'sleigh_bell_3',
          label: 'North Star',
          position: { x: 3.2, y: 3.3, z: -9.0 },
          collected: false,
          isMask: false,
        },
        {
          id: 'sleigh_bell_4',
          label: 'Frost Token',
          position: { x: -3.2, y: 3.15, z: -9.0 },
          collected: false,
          isMask: false,
          hiddenUntilShades: true,
        },
        {
          id: 'mask_sleigh',
          label: 'Festive Sleigh Mask',
          position: { x: -2.8, y: 2.6, z: -15.5 },
          collected: false,
          isMask: true,
        },
      );
      break;
    }

    case 'GRAND_GARDEN': {
      // Wide sunlit lawn with stone patio slabs, hedge crawl-under arch, and hidden bridge
      platforms.push(
        {
          id: 'garden_slab_1',
          position: { x: -7.5, y: 0.5, z: -2.5 },
          size: { x: 5.0, y: 1.0, z: 5.0 },
          kind: 'stone',
          colorHex: 0xbdbdbd,
        },
        {
          id: 'garden_slab_2',
          position: { x: 7.5, y: 1.1, z: -9.0 },
          size: { x: 5.0, y: 1.0, z: 5.0 },
          kind: 'stone',
          colorHex: 0xb0bec5,
        },
        {
          id: 'garden_slab_3',
          position: { x: -6.5, y: 1.3, z: -14.0 },
          size: { x: 5.2, y: 1.0, z: 5.2 },
          kind: 'stone',
          colorHex: 0xcfd8dc,
        },
        {
          id: 'garden_hedge_arch',
          position: { x: 6.0, y: 1.12, z: 2.0 },
          size: { x: 4.0, y: 0.44, z: 2.8 },
          kind: 'tunnel_roof',
          colorHex: 0x2e7d32,
          allowUnderpass: true, // Mara can crawl underneath to grab the hidden garden gear!
        },
        {
          id: 'garden_shades_bridge',
          position: { x: 0.5, y: 1.7, z: -11.5 },
          size: { x: 10.5, y: 0.36, z: 2.6 },
          kind: 'shades_bridge',
          colorHex: 0xff4081,
          hiddenUntilShades: true,
        },
      );

      boostPads.push({
        id: 'garden_boost_1',
        position: { x: 0, y: 0.08, z: 1.5 },
        size: { x: 3.2, y: 0.12, z: 4.2 },
        dirX: 0,
        dirZ: -1,
      });

      collectibles.push(
        {
          id: 'garden_gear_1',
          label: 'Sunflower Cog',
          position: { x: -7.5, y: 1.75, z: -2.5 },
          collected: false,
          isMask: false,
        },
        {
          id: 'garden_gear_2',
          label: 'Hedge Sprocket',
          position: { x: 6.0, y: 0.45, z: 2.0 },
          collected: false,
          isMask: false,
        },
        {
          id: 'garden_gear_3',
          label: 'Patio Wheel',
          position: { x: 7.5, y: 2.3, z: -9.0 },
          collected: false,
          isMask: false,
        },
        {
          id: 'garden_gear_4',
          label: 'Orchard Star',
          position: { x: -6.5, y: 2.5, z: -14.0 },
          collected: false,
          isMask: false,
        },
        {
          id: 'mask_garden',
          label: 'Grand Garden Mask',
          position: { x: 0.5, y: 2.8, z: -11.5 },
          collected: false,
          isMask: true,
          hiddenUntilShades: true,
        },
      );
      break;
    }

    case 'COBBLESTONE_GP': {
      // Racing circuit leading to stepped climb onto the Grand Prix Trophy Tower
      platforms.push(
        {
          id: 'gp_step_1',
          position: { x: -6.5, y: 0.65, z: -8.0 },
          size: { x: 4.5, y: 1.3, z: 4.5 },
          kind: 'stone',
          colorHex: 0x8d877f,
        },
        {
          id: 'gp_step_2',
          position: { x: -4.2, y: 1.6, z: -14.5 },
          size: { x: 4.2, y: 1.4, z: 4.2 },
          kind: 'stone',
          colorHex: 0x9e978e,
        },
        {
          id: 'gp_tower',
          position: { x: 0, y: 1.75, z: -17.5 },
          size: { x: 5.2, y: 3.5, z: 5.2 },
          kind: 'tower',
          colorHex: 0x6d6861,
        },
        {
          id: 'gp_shades_ramp',
          position: { x: 5.0, y: 2.35, z: -14.5 },
          size: { x: 5.2, y: 0.36, z: 3.0 },
          kind: 'shades_bridge',
          colorHex: 0xff4081,
          hiddenUntilShades: true,
        },
      );

      boostPads.push(
        {
          id: 'gp_boost_1',
          position: { x: 0, y: 0.08, z: 4.5 },
          size: { x: 3.8, y: 0.12, z: 4.2 },
          dirX: 0,
          dirZ: -1,
        },
        {
          id: 'gp_boost_2',
          position: { x: 7.5, y: 0.08, z: -4.0 },
          size: { x: 3.8, y: 0.12, z: 4.2 },
          dirX: -0.35,
          dirZ: -0.94,
        },
      );

      collectibles.push(
        {
          id: 'gp_part_1',
          label: 'Apex Rim',
          position: { x: 0, y: 0.9, z: 2.5 },
          collected: false,
          isMask: false,
        },
        {
          id: 'gp_part_2',
          label: 'Turbo Piston',
          position: { x: 7.5, y: 0.9, z: -4.5 },
          collected: false,
          isMask: false,
        },
        {
          id: 'gp_part_3',
          label: 'Checkered Gear',
          position: { x: -6.5, y: 2.0, z: -8.0 },
          collected: false,
          isMask: false,
        },
        {
          id: 'gp_part_4',
          label: 'Secret Spark',
          position: { x: 5.0, y: 3.3, z: -14.5 },
          collected: false,
          isMask: false,
          hiddenUntilShades: true,
        },
        {
          id: 'gp_trophy_mask',
          label: 'Grand Prix Trophy Mask',
          position: { x: 0, y: 4.35, z: -17.5 },
          collected: false,
          isMask: true,
        },
      );
      break;
    }

    case 'ARCOS_DE_VALDEVEZ': {
      // Historic Ponte Velha granite arch bridge crossing Rio Vez (river runs east-west at z = -2.5)
      platforms.push(
        {
          id: 'ponte_velha_approach_s',
          position: { x: 0, y: 0.38, z: 3.4 },
          size: { x: 5.6, y: 0.76, z: 4.0 },
          kind: 'stone',
          colorHex: 0x8d8882,
        },
        {
          id: 'ponte_velha_span',
          position: { x: 0, y: 0.92, z: -2.5 },
          size: { x: 5.8, y: 0.9, z: 8.6 },
          kind: 'bridge_arch',
          colorHex: 0x96918a,
        },
        {
          id: 'ponte_velha_approach_n',
          position: { x: 0, y: 0.38, z: -8.4 },
          size: { x: 5.6, y: 0.76, z: 4.0 },
          kind: 'stone',
          colorHex: 0x8d8882,
        },
        // Largo da Lapa stepped granite plaza terraces on the north village bank
        {
          id: 'lapa_terrace_west',
          position: { x: -8.2, y: 0.85, z: -13.5 },
          size: { x: 5.4, y: 1.7, z: 5.0 },
          kind: 'plaza',
          colorHex: 0xa69f95,
        },
        {
          id: 'lapa_terrace_east',
          position: { x: 8.2, y: 1.25, z: -13.5 },
          size: { x: 5.4, y: 2.5, z: 5.0 },
          kind: 'plaza',
          colorHex: 0x9c958b,
        },
        // Low granite wine-cellar arch on south riverside promenade (Mara Tiny Crawl!)
        {
          id: 'arcos_cellar_arch',
          position: { x: 7.4, y: 1.12, z: 6.5 },
          size: { x: 4.2, y: 0.44, z: 3.0 },
          kind: 'tunnel_roof',
          colorHex: 0x7d776f,
          allowUnderpass: true,
        },
        // Hidden Cool Shades Vez Mist Bridge high above the river to the Minho Mask!
        {
          id: 'vez_shades_bridge',
          position: { x: 8.2, y: 2.45, z: -5.2 },
          size: { x: 3.4, y: 0.36, z: 11.8 },
          kind: 'shades_bridge',
          colorHex: 0xff4081,
          hiddenUntilShades: true,
        },
      );

      // Pushable Minho oak wine barrel / wooden crate for Santiago near the west stairs
      pushBlocks.push({
        id: 'arcos_oak_crate',
        position: { x: -4.8, y: 0.65, z: -11.2 },
        size: { x: 1.3, y: 1.3, z: 1.3 },
        colorHex: 0xa46635,
      });

      boostPads.push({
        id: 'arcos_bridge_boost',
        position: { x: 0, y: 1.4, z: -2.5 },
        size: { x: 3.0, y: 0.1, z: 3.6 },
        dirX: 0,
        dirZ: -1,
      });

      collectibles.push(
        {
          id: 'arcos_part_1',
          label: 'Bridge Keystone',
          position: { x: 0, y: 2.15, z: -2.5 },
          collected: false,
          isMask: false,
        },
        {
          id: 'arcos_part_2',
          label: 'Azulejo Gear',
          position: { x: 7.4, y: 0.45, z: 6.5 }, // Underneath the low granite cellar arch for Mara's Tiny Crawl!
          collected: false,
          isMask: false,
        },
        {
          id: 'arcos_part_3',
          label: 'Vez Waterwheel',
          position: { x: -8.2, y: 2.45, z: -13.5 },
          collected: false,
          isMask: false,
        },
        {
          id: 'arcos_part_4',
          label: 'Plaza Lantern',
          position: { x: 8.2, y: 3.25, z: -13.5 },
          collected: false,
          isMask: false,
        },
        {
          id: 'mask_arcos',
          label: 'Minho Heritage Mask',
          position: { x: 8.2, y: 3.55, z: -2.5 },
          collected: false,
          isMask: true,
          hiddenUntilShades: true,
        },
      );
      break;
    }
  }

  return { platforms, pushBlocks, collectibles, ballSpheres, boostPads };
}
