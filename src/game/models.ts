import * as THREE from 'three';

export interface SiblingRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  specialVisual: THREE.Object3D; // Dash aura ring for Santiago; Cool Shades visor for Mara
}

export interface ToyCarRig {
  root: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivots: THREE.Group[];
}

function addExpressiveFace(
  headGroup: THREE.Group,
  skinMat: THREE.Material,
  eyeY: number,
  eyeZ: number,
  eyeSpread: number,
  cheekColor: number,
  browColor: number,
) {
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.05 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x1a1428, roughness: 0.08, metalness: 0.2 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: cheekColor,
    roughness: 0.72,
    transparent: true,
    opacity: 0.55,
  });
  const browMat = new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.75 });

  for (const side of [-1, 1]) {
    // Glossy white sclera + dark pupil + crisp Pixar specular catchlight
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), scleraMat);
    sclera.scale.set(0.95, 1.12, 0.58);
    sclera.position.set(side * eyeSpread, eyeY, eyeZ);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 10), irisMat);
    iris.scale.set(0.95, 1.1, 0.55);
    iris.position.set(side * eyeSpread, eyeY, eyeZ + 0.017);

    const highlight = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), catchlightMat);
    highlight.position.set(side * eyeSpread + 0.011, eyeY + 0.013, eyeZ + 0.03);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.045, 4, 8), browMat);
    brow.rotation.z = Math.PI / 2 - side * 0.12;
    brow.position.set(side * eyeSpread, eyeY + 0.06, eyeZ + 0.005);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), cheekMat);
    cheek.scale.set(1.25, 0.65, 0.45);
    cheek.position.set(side * (eyeSpread + 0.042), eyeY - 0.045, eyeZ - 0.014);

    headGroup.add(sclera, iris, highlight, brow, cheek);
  }

  // Cute sculpted button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), skinMat);
  nose.scale.set(1.0, 0.85, 1.15);
  nose.position.set(0, eyeY - 0.028, eyeZ + 0.024);
  headGroup.add(nose);
}

export function buildSantiagoRig(): SiblingRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c5a3, roughness: 0.58, metalness: 0.02 });
  const jerseyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b6ee0,
    roughness: 0.48,
    metalness: 0.05,
    sheen: 0.35,
    sheenColor: new THREE.Color(0x60a5fa),
  });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.28, metalness: 0.35 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x1a3357, roughness: 0.72, metalness: 0.02 });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe53935,
    roughness: 0.32,
    metalness: 0.1,
    clearcoat: 0.4,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0xd83a28, roughness: 0.55, metalness: 0.08 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.72 });
  const capMat = new THREE.MeshPhysicalMaterial({
    color: 0xe53935,
    roughness: 0.38,
    clearcoat: 0.25,
  });

  // Sculpted Legs with Sneakers + Toe Caps (pivoted at hip y = 0.46)
  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.46, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.14, 6, 12), shortsMat);
    thigh.position.y = -0.11;
    thigh.castShadow = true;

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.018, 8, 14), stripeMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.21;

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.11, 6, 10), skinMat);
    calf.position.y = -0.29;

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.064, 0.065, 10), soleMat);
    sock.position.y = -0.34;

    const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.13, 6, 12), shoeMat);
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.position.set(0, -0.39, 0.04);
    shoeBody.castShadow = true;

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), soleMat);
    toeCap.scale.set(1.0, 0.72, 0.9);
    toeCap.position.set(0, -0.405, 0.135);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.31), soleMat);
    sole.position.set(0, -0.44, 0.045);

    leg.add(thigh, cuff, calf, sock, shoeBody, toeCap, sole);
    return leg;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  bodyPivot.add(leftLeg, rightLeg);

  // Rounded Sculpted Torso + Collar + Golden Chest Emblem + Adventure Backpack with Straps
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.24, 8, 16), jerseyMat);
  torso.scale.set(1.06, 1.0, 0.78);
  torso.position.y = 0.72;
  torso.castShadow = true;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.96;

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.236, 0.085, 16), stripeMat);
  stripe.scale.set(1.06, 1.0, 0.79);
  stripe.position.y = 0.75;

  const packBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.14, 6, 12), packMat);
  packBody.scale.set(1.12, 1.0, 0.62);
  packBody.position.set(0, 0.74, -0.2);
  packBody.castShadow = true;

  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.08), shoeMat);
  packPocket.position.set(0, 0.67, -0.28);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), stripeMat);
  buckle.position.set(0, 0.77, -0.295);

  bodyPivot.add(torso, collar, stripe, packBody, packPocket, buckle);

  // Articulated Rounded Arms
  const makeArm = (xOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 0.88, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), jerseyMat);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.1, 6, 10), jerseyMat);
    sleeve.position.y = -0.08;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.14, 6, 10), skinMat);
    forearm.position.y = -0.23;
    const wristBand = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 8, 12), stripeMat);
    wristBand.rotation.x = Math.PI / 2;
    wristBand.position.y = -0.3;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
    hand.position.y = -0.36;
    arm.add(shoulder, sleeve, forearm, wristBand, hand);
    return arm;
  };
  const leftArm = makeArm(-0.3);
  const rightArm = makeArm(0.3);
  bodyPivot.add(leftArm, rightArm);

  // Expressive Head + Layered Hair + Curved Sporty Explorer Cap
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.0, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 20, 16), skinMat);
  head.scale.set(1.0, 1.02, 0.98);
  head.position.y = 0.18;
  head.castShadow = true;

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
    ear.scale.set(0.6, 1.0, 0.75);
    ear.position.set(side * 0.22, 0.17, -0.01);
    headGroup.add(ear);
  }

  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.228, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairBack.position.set(0, 0.185, -0.02);

  // Sculpted cap crown + rounded curved brim + front emblem button
  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.246, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
    capMat,
  );
  capCrown.position.y = 0.235;
  const capButton = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), stripeMat);
  capButton.position.y = 0.485;
  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.035, 16, 1, false, -0.95, 1.9), jerseyMat);
  capBrim.position.set(0, 0.255, 0.13);
  capBrim.rotation.x = 0.14;
  const capBadge = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), stripeMat);
  capBadge.position.set(0, 0.315, 0.222);
  capBadge.rotation.x = -0.35;

  headGroup.add(head, hairBack, capCrown, capButton, capBrim, capBadge);
  addExpressiveFace(headGroup, skinMat, 0.185, 0.195, 0.075, 0xf28482, 0x3a2416);
  bodyPivot.add(headGroup);

  // Turbo Dash Golden Dual Speed Rings (hidden unless dashing)
  const dashGroup = new THREE.Group();
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xff9f1c,
    emissiveIntensity: 1.25,
    roughness: 0.15,
    metalness: 0.7,
  });
  const dashRingOuter = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 10, 28), dashMat);
  const dashRingInner = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 24), dashMat);
  dashRingInner.rotation.x = Math.PI / 4;
  dashGroup.add(dashRingOuter, dashRingInner);
  dashGroup.position.y = 0.72;
  dashGroup.visible = false;
  root.add(dashGroup);

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    specialVisual: dashGroup,
  };
}

export function buildMaraRig(): SiblingRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf8cdb2, roughness: 0.56, metalness: 0.02 });
  const tunicMat = new THREE.MeshPhysicalMaterial({
    color: 0xe63578,
    roughness: 0.44,
    metalness: 0.06,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xff80ab),
  });
  const sashMat = new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.25, metalness: 0.42 });
  const leggingsMat = new THREE.MeshStandardMaterial({ color: 0x43236b, roughness: 0.7 });
  const bootMat = new THREE.MeshPhysicalMaterial({
    color: 0x8b23ab,
    roughness: 0.3,
    metalness: 0.15,
    clearcoat: 0.45,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2115, roughness: 0.68 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.55 });

  // Sculpted Legs with Cuffed Explorer Boots
  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.4, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.15, 6, 10), leggingsMat);
    upper.position.y = -0.11;
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.07, 0.14, 12), bootMat);
    bootShaft.position.y = -0.26;
    const bootCuff = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.02, 8, 12), sashMat);
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.y = -0.19;
    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.1, 6, 12), bootMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.position.set(0, -0.34, 0.04);
    bootFoot.castShadow = true;
    leg.add(upper, bootShaft, bootCuff, bootFoot);
    return leg;
  };
  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);
  bodyPivot.add(leftLeg, rightLeg);

  // Lathed Bell-Shaped Explorer Tunic + Peter Pan Collar + Golden Star Sash
  const dressProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.3, 0.0),
    new THREE.Vector2(0.28, 0.12),
    new THREE.Vector2(0.22, 0.28),
    new THREE.Vector2(0.19, 0.46),
    new THREE.Vector2(0.14, 0.5),
    new THREE.Vector2(0.0, 0.5),
  ];
  const tunic = new THREE.Mesh(new THREE.LatheGeometry(dressProfile, 20), tunicMat);
  tunic.position.y = 0.37;
  tunic.castShadow = true;

  const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.018, 8, 22), sashMat);
  hemTrim.rotation.x = Math.PI / 2;
  hemTrim.position.y = 0.39;

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.036, 10, 20), sashMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.58;

  const starBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), sashMat);
  starBuckle.position.set(0, 0.58, 0.24);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.028, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.855;

  bodyPivot.add(tunic, hemTrim, sash, starBuckle, collar);

  // Articulated Rounded Arms with Puff Sleeves
  const makeArm = (xOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 0.78, 0);
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), tunicMat);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 6, 10), skinMat);
    lower.position.y = -0.14;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), skinMat);
    hand.position.y = -0.27;
    arm.add(sleeve, lower, hand);
    return arm;
  };
  const leftArm = makeArm(-0.24);
  const rightArm = makeArm(0.24);
  bodyPivot.add(leftArm, rightArm);

  // Expressive Head + Wavy Bangs + Twin Bouncy Pigtails + Signature Cool Shades!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.87, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.208, 20, 16), skinMat);
  head.position.y = 0.17;
  head.castShadow = true;

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.set(0, 0.185, -0.02);

  // Cute swept hair bangs
  const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), hairMat);
  bangL.scale.set(1.25, 0.7, 0.7);
  bangL.position.set(-0.075, 0.305, 0.14);
  const bangR = bangL.clone();
  bangR.position.x = 0.085;

  // Sculpted double-puff pigtails + golden bows
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
    ear.scale.set(0.6, 1.0, 0.75);
    ear.position.set(side * 0.2, 0.16, -0.01);

    const puffUpper = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), hairMat);
    puffUpper.position.set(side * 0.23, 0.22, -0.05);
    const puffLower = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), hairMat);
    puffLower.position.set(side * 0.28, 0.13, -0.07);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.02, 8, 12), sashMat);
    tie.position.set(side * 0.175, 0.21, -0.04);
    tie.rotation.y = Math.PI / 2;
    headGroup.add(ear, puffUpper, puffLower, tie);
  }

  // Signature Cool Shades Visor Group (rests on forehead when off, flips down over eyes + glows when active!)
  const shadesGroup = new THREE.Group();
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0xff2a85,
    emissive: 0xd500f9,
    emissiveIntensity: 0.6,
    roughness: 0.15,
    metalness: 0.5,
    clearcoat: 0.9,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x240b4d,
    emissive: 0x5c18a8,
    emissiveIntensity: 0.35,
    roughness: 0.06,
    metalness: 0.9,
    clearcoat: 1.0,
  });
  const rimGeo = new THREE.TorusGeometry(0.068, 0.016, 8, 18);
  const lensGeo = new THREE.CircleGeometry(0.062, 18);
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(rimGeo, frameMat);
    rim.scale.set(1.12, 0.88, 1);
    rim.position.set(side * 0.082, 0, 0.008);
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.scale.set(1.12, 0.88, 1);
    lens.position.set(side * 0.082, 0, 0.009);
    shadesGroup.add(rim, lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.03), frameMat);
  bridge.position.set(0, 0.045, 0.006);
  shadesGroup.add(bridge);
  shadesGroup.position.set(0, 0.285, 0.185);
  shadesGroup.rotation.x = -0.35;

  headGroup.add(head, hairCap, bangL, bangR, shadesGroup);
  addExpressiveFace(headGroup, skinMat, 0.165, 0.185, 0.072, 0xff7aa2, 0x3b2115);
  bodyPivot.add(headGroup);

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    specialVisual: shadesGroup,
  };
}

/**
 * Vintage-Modern Sculpted Electric Toy Roadster with beveled curved fenders,
 * chrome radiator grille, glowing bezel headlamps, clearcoat car paint, and 5-spoke alloys!
 */
export function buildToyCarRig(): ToyCarRig {
  const root = new THREE.Group();

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: 0xd92626,
    roughness: 0.16,
    metalness: 0.3,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const creamStripe = new THREE.MeshPhysicalMaterial({
    color: 0xfff8e6,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.85,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.95,
  });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.72, metalness: 0.04 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.55, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb3e5fc,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.55,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff9c4,
    emissive: 0xffd54f,
    emissiveIntensity: 1.35,
    roughness: 0.12,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xff1744,
    emissive: 0xd50000,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1c22, roughness: 0.86, metalness: 0.06 });

  // Sculpted side-profile extruded chassis with smooth rounded bevels!
  const sideProfile = new THREE.Shape();
  sideProfile.moveTo(-1.32, 0.26);
  sideProfile.lineTo(1.32, 0.26);
  sideProfile.quadraticCurveTo(1.42, 0.5, 1.24, 0.72);
  sideProfile.lineTo(0.45, 0.82);
  sideProfile.lineTo(0.28, 0.62);
  sideProfile.lineTo(-0.56, 0.62);
  sideProfile.lineTo(-0.72, 0.86);
  sideProfile.quadraticCurveTo(-1.34, 0.86, -1.38, 0.54);
  sideProfile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(sideProfile, {
    depth: 1.34,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 4,
  });
  bodyGeo.translate(0, 0, -0.67);
  bodyGeo.rotateY(Math.PI / 2); // Align profile length along Z (+Z = front)
  const chassis = new THREE.Mesh(bodyGeo, bodyPaint);
  chassis.castShadow = true;
  chassis.receiveShadow = true;

  // Dual cream racing stripes along hood & trunk
  for (const sx of [-0.16, 0.16]) {
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.92), creamStripe);
    hoodStripe.position.set(sx, 0.87, 0.84);
    hoodStripe.rotation.x = 0.09;
    const trunkStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.62), creamStripe);
    trunkStripe.position.set(sx, 0.96, -0.96);
    root.add(hoodStripe, trunkStripe);
  }

  // Sculpted Front Chrome Radiator Grille & Slats
  const grilleRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 20), chromeMat);
  grilleRim.scale.set(1.6, 0.85, 1);
  grilleRim.position.set(0, 0.52, 1.42);
  const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.08), dashMat);
  grilleBack.position.set(0, 0.52, 1.38);

  // Leather quilted bucket seat + dashboard + chrome steering column
  const seatBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.62, 6, 12), seatMat);
  seatBack.rotation.z = Math.PI / 2;
  seatBack.position.set(0, 0.86, -0.34);
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.2, 0.52), seatMat);
  seatBase.position.set(0, 0.68, -0.14);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.2, 0.28), dashMat);
  dash.position.set(0, 0.82, 0.34);
  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 10, 20), chromeMat);
  steeringWheel.position.set(0, 0.96, 0.22);
  steeringWheel.rotation.x = 0.55;

  // Curved Windshield with Chrome Frame + Rear Chrome Rollbar
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.42, 0.06), glassMat);
  windshield.position.set(0, 1.04, 0.38);
  windshield.rotation.x = -0.38;
  const wsTopBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.28, 10), chromeMat);
  wsTopBar.rotation.z = Math.PI / 2;
  wsTopBar.position.set(0, 1.23, 0.3);
  const rollbar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.042, 10, 20, Math.PI), chromeMat);
  rollbar.position.set(0, 0.92, -0.58);

  // Curved Chrome Front & Rear Bumpers + Bezel Headlights + Tail Lights
  const frontBumper = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 1.46, 6, 12), chromeMat);
  frontBumper.rotation.z = Math.PI / 2;
  frontBumper.position.set(0, 0.32, 1.48);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = -1.48;

  for (const side of [-1, 1]) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16), chromeMat);
    bezel.position.set(side * 0.55, 0.64, 1.38);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), headlightMat);
    bulb.scale.set(1, 1, 0.55);
    bulb.position.set(side * 0.55, 0.64, 1.37);

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), taillightMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(side * 0.54, 0.68, -1.41);

    // Side exhaust chrome pipe
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 10), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(side * 0.82, 0.25, -0.1);

    root.add(bezel, bulb, tail, exhaust);
  }

  // Sculpted Rear Racing Wing
  const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.3), creamStripe);
  spoilerWing.position.set(0, 1.16, -1.24);
  for (const sx of [-0.48, 0.48]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.14), chromeMat);
    strut.position.set(sx, 1.0, -1.2);
    root.add(strut);
  }

  root.add(
    chassis,
    grilleRim,
    grilleBack,
    seatBack,
    seatBase,
    dash,
    steeringWheel,
    windshield,
    wsTopBar,
    rollbar,
    frontBumper,
    rearBumper,
    spoilerWing,
  );

  // 4 Sculpted Treaded Wheels with 5-Spoke Chrome Alloy Rims
  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const wheelCoords: [number, number, boolean][] = [
    [-0.86, 0.86, true],
    [0.86, 0.86, true],
    [-0.86, -0.84, false],
    [0.86, -0.84, false],
  ];

  for (const [wx, wz, isFront] of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.34, wz);
    const spinGroup = new THREE.Group();

    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.115, 12, 22), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;

    const rimDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.19, 16), chromeMat);
    rimDrum.rotation.z = Math.PI / 2;
    const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), bodyPaint);
    hubCap.scale.set(0.4, 1, 1);
    hubCap.position.x = wx > 0 ? 0.1 : -0.1;

    spinGroup.add(tire, rimDrum, hubCap);
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.32), chromeMat);
      spoke.rotation.x = (s / 5) * Math.PI;
      spinGroup.add(spoke);
    }

    steerPivot.add(spinGroup);
    root.add(steerPivot);
    wheels.push(spinGroup);
    if (isFront) frontSteerPivots.push(steerPivot);
  }

  return { root, wheels, frontSteerPivots };
}

export function buildToyPartMesh(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd147,
    emissive: 0xff9800,
    emissiveIntensity: 0.32,
    roughness: 0.14,
    metalness: 0.92,
    clearcoat: 0.85,
  });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0x38d9ff,
    emissive: 0x0288d1,
    emissiveIntensity: 0.85,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffe57f,
    transparent: true,
    opacity: 0.42,
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.095, 14, 28), goldMat);
  const innerBevel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 10, 20), goldMat);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gemMat);
  const shimmerRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 8, 28), haloMat);
  shimmerRing.rotation.x = Math.PI / 3;
  group.add(ring, innerBevel, core, shimmerRing);

  // 8 Precision beveled gear teeth
  const toothGeo = new THREE.BoxGeometry(0.12, 0.12, 0.14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, goldMat);
    tooth.position.set(Math.cos(a) * 0.39, Math.sin(a) * 0.39, 0);
    tooth.rotation.z = a;
    group.add(tooth);
  }
  return group;
}

export function buildImaginationMaskMesh(): THREE.Group {
  const group = new THREE.Group();
  const maskGold = new THREE.MeshPhysicalMaterial({
    color: 0xffd740,
    emissive: 0xffab00,
    emissiveIntensity: 0.5,
    roughness: 0.14,
    metalness: 0.94,
    clearcoat: 0.9,
  });
  const gemViolet = new THREE.MeshPhysicalMaterial({
    color: 0xea80fc,
    emissive: 0xaa00ff,
    emissiveIntensity: 1.15,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  const eyeCutMat = new THREE.MeshStandardMaterial({ color: 0x160a2c, roughness: 0.35, metalness: 0.2 });

  // Sculpted Venetian/Carnival curved golden mask silhouette
  const face = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.44, 8, 16), maskGold);
  face.rotation.z = Math.PI / 2;
  face.scale.set(0.95, 1.0, 0.42);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 8), maskGold);
    wing.position.set(side * 0.48, 0.14, 0);
    wing.rotation.z = -side * 0.68;

    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 6), gemViolet);
    plume.position.set(side * 0.38, 0.26, -0.02);
    plume.rotation.z = -side * 0.42;

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), eyeCutMat);
    eye.scale.set(1.25, 0.72, 0.6);
    eye.position.set(side * 0.17, 0.02, 0.075);

    group.add(wing, plume, eye);
  }

  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), gemViolet);
  crownGem.position.set(0, 0.28, 0.06);

  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.032, 10, 28), gemViolet);
  halo1.rotation.x = Math.PI / 5;
  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 8, 24), maskGold);
  halo2.rotation.y = Math.PI / 3;

  group.add(face, crownGem, halo1, halo2);
  return group;
}

/**
 * Lush Multi-Cluster Pixar/Nintendo Storybook Tree (replaces basic 2-cone primitives!)
 */
export function buildStylizedTree(scale = 1, snowy = false): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4734, roughness: 0.9, metalness: 0.02 });

  if (snowy) {
    // Sculpted 3-tier Alpine Spruce with frosted snowy crests & golden trunk
    const pineDark = new THREE.MeshStandardMaterial({ color: 0x1d5b49, roughness: 0.76 });
    const pineLight = new THREE.MeshStandardMaterial({ color: 0x2c7860, roughness: 0.7 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf5fbff, roughness: 0.42, metalness: 0.05 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 1.8, 10), trunkMat);
    trunk.position.y = 0.9;
    tree.add(trunk);

    const tiers: [number, number, number, number][] = [
      [1.75, 2.0, 2.1, 0],
      [1.38, 1.85, 3.25, 1],
      [0.96, 1.55, 4.3, 0],
    ];
    for (const [rad, h, y, pick] of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 10), pick === 0 ? pineDark : pineLight);
      cone.position.y = y;
      const frost = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.78, h * 0.55, 10), snowMat);
      frost.position.y = y + h * 0.28;
      tree.add(cone, frost);
    }
  } else {
    // Storybook Mediterranean / Minho Oak with flared roots, twin branches & warm-lit layered canopy clusters!
    const canopySunlit = new THREE.MeshStandardMaterial({ color: 0x56a844, roughness: 0.72 });
    const canopyMid = new THREE.MeshStandardMaterial({ color: 0x3b8637, roughness: 0.78 });
    const canopyDeep = new THREE.MeshStandardMaterial({ color: 0x2b6b2c, roughness: 0.84 });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.46, 2.3, 10), trunkMat);
    trunk.position.y = 1.15;
    const branchL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 1.2, 8), trunkMat);
    branchL.position.set(-0.42, 2.15, 0.1);
    branchL.rotation.z = 0.55;
    const branchR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 1.1, 8), trunkMat);
    branchR.position.set(0.45, 2.2, -0.1);
    branchR.rotation.z = -0.5;
    tree.add(trunk, branchL, branchR);

    // 7 organic clustered foliage puffs (creating soft Pixar dappled silhouette)
    const clusters: [number, number, number, number, THREE.Material][] = [
      [0, 3.65, 0, 1.32, canopySunlit],
      [-0.85, 2.95, 0.35, 0.96, canopyMid],
      [0.9, 3.0, -0.25, 0.94, canopyMid],
      [0.25, 3.05, 0.85, 0.88, canopyMid],
      [-0.3, 2.95, -0.82, 0.92, canopyDeep],
      [0.55, 3.95, 0.25, 0.82, canopySunlit],
      [-0.5, 3.85, -0.2, 0.78, canopySunlit],
    ];
    for (const [cx, cy, cz, r, mat] of clusters) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      puff.scale.set(1.06, 0.88, 1.06);
      puff.position.set(cx, cy, cz);
      tree.add(puff);
    }
  }

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Ornate Cast-Iron Portuguese Street Lantern with Warm Glowing Amber Glass Bulb
 */
export function buildPortugueseLantern(): THREE.Group {
  const lamp = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.42, metalness: 0.78 });
  const amberGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffa726,
    emissiveIntensity: 1.5,
    roughness: 0.18,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.55, 8), ironMat);
  plinth.position.y = 0.275;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 2.6, 8), ironMat);
  post.position.y = 1.75;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 12), ironMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 2.95;

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.15, 0.48, 6), amberGlassMat);
  glass.position.y = 3.24;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), ironMat);
  cap.position.y = 3.62;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), ironMat);
  finial.position.y = 3.8;

  lamp.add(plinth, post, collar, glass, cap, finial);
  return lamp;
}
