import * as THREE from 'three';

export const SKIN_PRESETS = [
  { name: 'Porcelain', base: [232, 198, 174], blush: [212, 122, 114], lip: [182, 102, 104], brow: '#4d372b', poreDark: [148, 108, 88] },
  { name: 'Warm Ivory', base: [222, 184, 152], blush: [198, 112, 100], lip: [172, 94, 92], brow: '#3d2a20', poreDark: [132, 92, 72] },
  { name: 'Honey Olive', base: [196, 152, 118], blush: [178, 98, 84], lip: [148, 82, 80], brow: '#2a1d15', poreDark: [112, 74, 52] },
  { name: 'Golden Tan', base: [174, 126, 92], blush: [160, 86, 74], lip: [130, 70, 68], brow: '#211611', poreDark: [94, 60, 40] },
  { name: 'Deep Bronze', base: [132, 88, 62], blush: [126, 62, 54], lip: [102, 54, 52], brow: '#18100c', poreDark: [68, 42, 28] },
];

const CLIENT_NAMES = [
  'Maya Lin', 'Chloe Rivera', 'Kenji Sato', 'Amara Okafor',
  'Sofia Conti', 'Liam Brooks', 'Hana Park', 'Noah Patel',
  'Zoe Laurent', 'Theo Morales', 'Priya Nair', 'Elena Novak',
];

function gaussian(dx, dy, sx, sy) {
  return Math.exp(-((dx * dx) / (2 * sx * sx) + (dy * dy) / (2 * sy * sy)));
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function createSkinCanvasSystem(preset, seed = 1) {
  const size = 2048;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  // Dedicated transparent glossy wet blood overlay canvas
  const bloodSize = 1024;
  const bloodCanvas = document.createElement('canvas');
  bloodCanvas.width = bloodSize;
  bloodCanvas.height = bloodSize;
  const blctx = bloodCanvas.getContext('2d');

  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  const [br, bg, bb] = preset.base;
  const [pdr, pdg, pdb] = preset.poreDark;

  ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = 'rgb(138,138,138)';
  bctx.fillRect(0, 0, size, size);

  rctx.fillStyle = 'rgb(166,166,166)';
  rctx.fillRect(0, 0, size, size);

  // Subtle organic skin mottling (warmth + melanin variation)
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 82;
    const mode = rand();
    const col = mode < 0.5
      ? `rgba(${clamp(br + 14, 0, 255)},${clamp(bg - 4, 0, 255)},${clamp(bb - 6, 0, 255)},0.04)`
      : `rgba(${clamp(br - 16, 0, 255)},${clamp(bg - 14, 0, 255)},${clamp(bb - 12, 0, 255)},0.035)`;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const faceU = 0.25 * size;
  const paintRadial = (targetCtx, u, v, rx, ry, colorStr) => {
    targetCtx.save();
    targetCtx.translate(u * size, v * size);
    targetCtx.scale(rx, ry);
    const g = targetCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, colorStr);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    targetCtx.fillStyle = g;
    targetCtx.beginPath();
    targetCtx.arc(0, 0, 1, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  };

  const [blr, blg, blb] = preset.blush;
  // Natural cheek & nose warmth
  paintRadial(ctx, 0.195, 0.535, 96, 76, `rgba(${blr},${blg},${blb},0.19)`);
  paintRadial(ctx, 0.305, 0.535, 96, 76, `rgba(${blr},${blg},${blb},0.19)`);
  paintRadial(ctx, 0.25, 0.53, 46, 36, `rgba(${blr},${blg},${blb},0.25)`);
  paintRadial(ctx, 0.25, 0.675, 48, 36, `rgba(${blr},${blg},${blb},0.11)`);

  // Under-eye & socket subtle contour
  paintRadial(ctx, 0.205, 0.435, 62, 34, `rgba(${Math.max(0, br - 36)},${Math.max(0, bg - 38)},${Math.max(0, bb - 32)},0.24)`);
  paintRadial(ctx, 0.295, 0.435, 62, 34, `rgba(${Math.max(0, br - 36)},${Math.max(0, bg - 38)},${Math.max(0, bb - 32)},0.24)`);

  // Realistic subtle side-of-nose contour shadows
  paintRadial(ctx, 0.228, 0.505, 16, 48, `rgba(${Math.max(0, br - 32)},${Math.max(0, bg - 30)},${Math.max(0, bb - 28)},0.22)`);
  paintRadial(ctx, 0.272, 0.505, 16, 48, `rgba(${Math.max(0, br - 32)},${Math.max(0, bg - 30)},${Math.max(0, bb - 28)},0.22)`);

  // Subtle T-zone sheen
  paintRadial(rctx, 0.25, 0.35, 108, 68, 'rgba(98,98,98,0.62)');
  paintRadial(rctx, 0.25, 0.50, 44, 96, 'rgba(84,84,84,0.72)');
  paintRadial(rctx, 0.25, 0.675, 50, 40, 'rgba(112,112,112,0.45)');

  // Smooth natural lips (NO barcode vertical stripes!)
  const [lr, lg, lb] = preset.lip;
  paintRadial(ctx, 0.25, 0.614, 52, 20, `rgba(${lr},${lg},${lb},0.88)`);
  paintRadial(ctx, 0.25, 0.638, 48, 22, `rgba(${clamp(lr + 10, 0, 255)},${clamp(lg + 4, 0, 255)},${clamp(lb + 4, 0, 255)},0.84)`);
  // Subtle lower lip soft highlight
  paintRadial(ctx, 0.25, 0.639, 26, 8, 'rgba(255,235,232,0.28)');
  // Natural soft parting line
  ctx.strokeStyle = `rgba(${Math.max(0, lr - 72)},${Math.max(0, lg - 60)},${Math.max(0, lb - 56)},0.78)`;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(faceU - 48, 0.624 * size);
  ctx.quadraticCurveTo(faceU - 18, 0.630 * size, faceU, 0.626 * size);
  ctx.quadraticCurveTo(faceU + 18, 0.630 * size, faceU + 48, 0.624 * size);
  ctx.stroke();
  paintRadial(rctx, 0.25, 0.628, 52, 22, 'rgba(68,68,68,0.8)');

  // Realistic freckles
  for (let i = 0; i < 95; i++) {
    const fx = (0.185 + rand() * 0.13) * size;
    const fy = (0.48 + rand() * 0.085) * size;
    const fr = 1.0 + rand() * 2.0;
    ctx.fillStyle = `rgba(${Math.max(0, br - 54)},${Math.max(0, bg - 52)},${Math.max(0, bb - 48)},${0.08 + rand() * 0.14})`;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine crisp micro-pores across nose, cheeks, forehead, chin
  for (let i = 0; i < 20000; i++) {
    const u = 0.14 + rand() * 0.22;
    const v = 0.28 + rand() * 0.44;
    const px = u * size;
    const py = v * size;

    const dNose = Math.hypot((u - 0.25) / 0.025, (v - 0.515) / 0.048);
    const dCheekL = Math.hypot((u - 0.215) / 0.036, (v - 0.535) / 0.048);
    const dCheekR = Math.hypot((u - 0.285) / 0.036, (v - 0.535) / 0.048);
    const dForehead = Math.hypot((u - 0.25) / 0.055, (v - 0.345) / 0.045);
    const dChin = Math.hypot((u - 0.25) / 0.032, (v - 0.675) / 0.032);

    const density = Math.max(
      dNose < 1 ? 1.15 - dNose * 0.4 : 0,
      dCheekL < 1 ? 0.9 - dCheekL * 0.45 : 0,
      dCheekR < 1 ? 0.9 - dCheekR * 0.45 : 0,
      dForehead < 1 ? 0.72 - dForehead * 0.35 : 0,
      dChin < 1 ? 0.8 - dChin * 0.4 : 0
    );

    if (density <= 0.05 && rand() > 0.1) continue;
    if (v > 0.415 && v < 0.465 && Math.abs(u - 0.25) > 0.02 && Math.abs(u - 0.25) < 0.068) continue;
    if (v > 0.602 && v < 0.652 && Math.abs(u - 0.25) < 0.034) continue;

    const pr = 0.5 + rand() * (density > 0.6 ? 0.9 : 0.55);
    const alpha = clamp(0.08 + density * 0.18, 0.06, 0.26);

    ctx.fillStyle = `rgba(${pdr},${pdg},${pdb},${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = `rgba(34,34,34,${alpha * 1.5})`;
    bctx.beginPath();
    bctx.arc(px, py, pr * 1.05, 0, Math.PI * 2);
    bctx.fill();
  }

  // Painted realistic hair-stroke eyebrows right onto the skin texture (NO chunky pipe tubes!)
  const drawNaturalBrow = (side) => {
    for (let i = 0; i < 160; i++) {
      const t = i / 160;
      const arch = Math.sin(Math.pow(t, 0.85) * Math.PI) * 0.014;
      const u = 0.25 + side * (0.020 + t * 0.044);
      const v = 0.398 - arch + (rand() - 0.5) * (0.0085 - t * 0.004);
      const bx = u * size;
      const by = v * size;
      const len = 10 + rand() * 14;
      const ang = side > 0 ? -0.45 + t * 0.72 : Math.PI + 0.45 - t * 0.72;
      ctx.strokeStyle = preset.brow;
      ctx.globalAlpha = 0.28 + rand() * 0.46;
      ctx.lineWidth = 1.6 + rand() * 1.3;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len * 0.36);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  drawNaturalBrow(-1);
  drawNaturalBrow(1);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bloodMap = new THREE.CanvasTexture(bloodCanvas);
  bloodMap.colorSpace = THREE.SRGBColorSpace;

  let dirtyColor = false;
  let dirtyBump = false;
  let dirtyBlood = false;

  // STRONG realistic inflammatory erythema (redness) around pimples & extracted holes!
  const paintRedness = (uv, scale = 1.0, alpha = 0.58) => {
    const x = uv.x * size;
    const y = (1 - uv.y) * size;
    const r = 34 * scale;
    const g = ctx.createRadialGradient(x, y, r * 0.06, x, y, r);
    g.addColorStop(0, `rgba(176, 28, 36, ${alpha})`);
    g.addColorStop(0.38, `rgba(198, 52, 58, ${alpha * 0.72})`);
    g.addColorStop(0.72, `rgba(212, 82, 82, ${alpha * 0.3})`);
    g.addColorStop(1, 'rgba(212, 82, 82, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    dirtyColor = true;
  };

  const paintPoreCrater = (uv, scale = 1.0) => {
    const x = uv.x * size;
    const y = (1 - uv.y) * size;
    const r = 7.2 * scale;

    // Bold lingering irritated redness around extracted hole
    paintRedness(uv, scale * 1.45, 0.72);

    // Deep dark recessed hole shading inside the physical 3D crater
    const holeG = ctx.createRadialGradient(x, y, 0, x, y, r * 1.45);
    holeG.addColorStop(0, 'rgba(18, 9, 8, 0.98)');
    holeG.addColorStop(0.5, 'rgba(58, 22, 20, 0.88)');
    holeG.addColorStop(0.82, 'rgba(138, 42, 42, 0.55)');
    holeG.addColorStop(1, 'rgba(138, 42, 42, 0)');
    ctx.fillStyle = holeG;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Deep pit in bump map + swollen rim
    const pitG = bctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    pitG.addColorStop(0, 'rgba(0, 0, 0, 1)');
    pitG.addColorStop(0.45, 'rgba(14, 14, 14, 0.92)');
    pitG.addColorStop(0.76, 'rgba(215, 215, 215, 0.7)');
    pitG.addColorStop(1, 'rgba(138, 138, 138, 0)');
    bctx.fillStyle = pitG;
    bctx.beginPath();
    bctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    bctx.fill();

    dirtyColor = true;
    dirtyBump = true;
  };

  const calmRednessAt = (uv, scale = 1.0) => {
    const x = uv.x * size;
    const y = (1 - uv.y) * size;
    const r = 28 * scale;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${br},${bg},${bb},0.09)`);
    g.addColorStop(0.65, `rgba(${br},${bg},${bb},0.04)`);
    g.addColorStop(1, `rgba(${br},${bg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    dirtyColor = true;
  };

  const paintBlood = (uv, radiusPx = 4.6, alpha = 0.84) => {
    const x = uv.x * bloodSize;
    const y = (1 - uv.y) * bloodSize;
    const g = blctx.createRadialGradient(x, y, radiusPx * 0.12, x, y, radiusPx);
    g.addColorStop(0, `rgba(92, 4, 10, ${alpha})`);
    g.addColorStop(0.62, `rgba(146, 12, 20, ${alpha * 0.88})`);
    g.addColorStop(1, 'rgba(146, 12, 20, 0)');
    blctx.fillStyle = g;
    blctx.beginPath();
    blctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    blctx.fill();
    dirtyBlood = true;
  };

  const wipeBloodAt = (uv, radiusPx = 28) => {
    const x = uv.x * bloodSize;
    const y = (1 - uv.y) * bloodSize;
    blctx.save();
    blctx.globalCompositeOperation = 'destination-out';
    const g = blctx.createRadialGradient(x, y, 0, x, y, radiusPx);
    g.addColorStop(0, 'rgba(0,0,0,0.48)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    blctx.fillStyle = g;
    blctx.beginPath();
    blctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    blctx.fill();
    blctx.restore();
    dirtyBlood = true;
  };

  const flushTextures = () => {
    if (dirtyColor) { colorMap.needsUpdate = true; dirtyColor = false; }
    if (dirtyBump) { bumpMap.needsUpdate = true; dirtyBump = false; }
    if (dirtyBlood) { bloodMap.needsUpdate = true; dirtyBlood = false; }
  };

  const dispose = () => {
    colorMap.dispose();
    bumpMap.dispose();
    roughnessMap.dispose();
    bloodMap.dispose();
  };

  return {
    colorMap,
    bumpMap,
    roughnessMap,
    bloodMap,
    paintPoreCrater,
    paintRedness,
    calmRednessAt,
    paintBlood,
    wipeBloodAt,
    flushTextures,
    dispose,
  };
}

// High-resolution oval human head (NO rhombus diamond pinching!)
function sculptHeadGeometry() {
  const geo = new THREE.SphereGeometry(1, 160, 128);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Natural broad rounded cranium & smooth human oval silhouette
    let x = v.x * 0.84;
    let y = v.y * 1.12;
    let z = v.z * 0.94;

    // Gentle cranial fullness across temples & upper forehead (prevents pinched diamond top!)
    if (y > 0.15) {
      const topT = clamp((y - 0.15) / 0.97, 0, 1);
      x *= 1.0 + Math.sin(topT * Math.PI * 0.72) * 0.06;
    }

    // Smooth natural oval jaw taper (soft rounding, no sharp rhombus!)
    if (y < -0.15) {
      const jt = clamp((-y - 0.15) / 0.97, 0, 1);
      x *= 1.0 - Math.pow(jt, 1.85) * 0.28;
    }

    if (z < 0) z *= 0.94;

    if (z > 0.05) {
      const fx = x;
      const fy = y;
      // Brow ridge
      z += 0.04 * gaussian(fx, fy - 0.28, 0.34, 0.075);
      // Forehead fullness
      z += 0.055 * gaussian(fx, fy - 0.54, 0.48, 0.28);
      // Gentle eye socket recess
      z -= 0.08 * gaussian(fx - 0.275, fy - 0.125, 0.13, 0.08);
      z -= 0.08 * gaussian(fx + 0.275, fy - 0.125, 0.13, 0.08);
      // Closed eyelid mounds
      z += 0.042 * gaussian(fx - 0.275, fy - 0.12, 0.088, 0.048);
      z += 0.042 * gaussian(fx + 0.275, fy - 0.12, 0.088, 0.048);
      // Natural cheekbones (subtle — NOT pushing head into rhombus!)
      z += 0.058 * gaussian(fx - 0.33, fy + 0.06, 0.17, 0.14);
      z += 0.058 * gaussian(fx + 0.33, fy + 0.06, 0.17, 0.14);
      // Soft lower cheeks
      z += 0.04 * gaussian(fx - 0.28, fy + 0.30, 0.19, 0.18);
      z += 0.04 * gaussian(fx + 0.28, fy + 0.30, 0.19, 0.18);

      // Sculpted nose bridge & rounded tip
      z += 0.115 * gaussian(fx, fy - 0.02, 0.062, 0.185);
      z += 0.168 * gaussian(fx, fy + 0.175, 0.072, 0.066);
      // Nose alae / wings
      z += 0.072 * gaussian(fx - 0.088, fy + 0.205, 0.048, 0.042);
      z += 0.072 * gaussian(fx + 0.088, fy + 0.205, 0.048, 0.042);
      // Slight under-tip flat bevel
      y += 0.024 * gaussian(fx, fy + 0.235, 0.09, 0.026);
      // Real recessed nostril cavities indented physically!
      z -= 0.068 * gaussian(fx - 0.06, fy + 0.228, 0.026, 0.019);
      z -= 0.068 * gaussian(fx + 0.06, fy + 0.228, 0.026, 0.019);

      // Philtrum
      z -= 0.028 * gaussian(fx, fy + 0.325, 0.032, 0.048);
      // Upper & lower lips
      z += 0.062 * gaussian(fx, fy + 0.425, 0.135, 0.04);
      z -= 0.018 * gaussian(fx, fy + 0.46, 0.125, 0.018);
      z += 0.068 * gaussian(fx, fy + 0.50, 0.12, 0.042);
      z -= 0.032 * gaussian(fx, fy + 0.575, 0.115, 0.035);
      // Chin
      z += 0.078 * gaussian(fx, fy + 0.70, 0.135, 0.095);
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function buildSurfaceCurve(headMesh, pointsXY, zOffset, radius, mat) {
  headMesh.updateMatrixWorld(true);
  const rc = new THREE.Raycaster();
  const hitPts = [];
  for (const [x, y] of pointsXY) {
    rc.set(new THREE.Vector3(x, y, 2.2), new THREE.Vector3(0, 0, -1));
    const hits = rc.intersectObject(headMesh, false);
    if (hits.length) {
      const p = hits[0].point.clone();
      const n = hits[0].face.normal.clone().normalize();
      p.addScaledVector(n, zOffset);
      hitPts.push(p);
    }
  }
  if (hitPts.length < 2) return new THREE.Group();
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hitPts), 20, radius, 8, false), mat);
}

export function createClientFace(seed = Math.floor(Math.random() * 10000)) {
  const preset = SKIN_PRESETS[seed % SKIN_PRESETS.length];
  const name = CLIENT_NAMES[(seed * 7) % CLIENT_NAMES.length];
  const root = new THREE.Group();
  const headPivot = new THREE.Group();
  root.add(headPivot);

  const skinTex = createSkinCanvasSystem(preset, seed);

  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinTex.colorMap,
    bumpMap: skinTex.bumpMap,
    bumpScale: 0.014,
    roughnessMap: skinTex.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.56,
    sheen: 0.22,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0xffd0be),
  });

  const headGeo = sculptHeadGeometry();
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headMesh.name = 'face_skin';
  headPivot.add(headMesh);

  // Glossy wet blood layer sharing the EXACT headGeo (so it conforms inside carved 3D pore holes too!)
  const bloodOverlayMat = new THREE.MeshPhysicalMaterial({
    map: skinTex.bloodMap,
    transparent: true,
    depthWrite: false,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const bloodOverlay = new THREE.Mesh(headGeo, bloodOverlayMat);
  bloodOverlay.scale.setScalar(1.0014);
  headPivot.add(bloodOverlay);

  // Dark recessed physical nostril holes under the nose wings!
  const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x22100d, roughness: 0.95 });
  const nostrilGeo = new THREE.SphereGeometry(0.032, 16, 12);
  nostrilGeo.scale(1.15, 0.58, 0.85);
  const leftNostril = new THREE.Mesh(nostrilGeo, nostrilMat);
  leftNostril.position.set(-0.06, -0.226, 0.985);
  leftNostril.rotation.set(0.55, 0.28, -0.35);
  const rightNostril = new THREE.Mesh(nostrilGeo, nostrilMat);
  rightNostril.position.set(0.06, -0.226, 0.985);
  rightNostril.rotation.set(0.55, -0.28, 0.35);
  headPivot.add(leftNostril, rightNostril);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.16, 22, 18);
  earGeo.scale(0.36, 1.1, 0.78);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.83, -0.04, -0.06);
  leftEar.rotation.set(0.08, -0.22, 0.1);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.83, -0.04, -0.06);
  rightEar.rotation.set(0.08, 0.22, -0.1);
  headPivot.add(leftEar, rightEar);

  // Delicate closed eyelashes (raycast-anchored cleanly to eyelids)
  const browMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(preset.brow), roughness: 0.92 });
  const makeLashPts = (side) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([side * (0.16 + t * 0.21), 0.125 - Math.sin(t * Math.PI) * 0.018 + (t - 0.5) * 0.006]);
    }
    return pts;
  };
  const leftLash = buildSurfaceCurve(headMesh, makeLashPts(-1), 0.006, 0.007, browMat);
  const rightLash = buildSurfaceCurve(headMesh, makeLashPts(1), 0.006, 0.007, browMat);
  headPivot.add(leftLash, rightLash);

  // Subtle grimace mouth overlay (shows when in pain!)
  const winceMouthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(preset.brow).multiplyScalar(0.8),
    transparent: true,
    opacity: 0,
    roughness: 0.9,
  });
  const winceMouthPts = [];
  for (let i = -6; i <= 6; i++) {
    const t = i / 6;
    winceMouthPts.push([t * 0.12, -0.46 - Math.abs(t) * 0.02 + Math.sin(t * 3.14) * 0.005]);
  }
  const winceMouth = buildSurfaceCurve(headMesh, winceMouthPts, 0.007, 0.006, winceMouthMat);
  headPivot.add(winceMouth);

  // Natural fitted hairline cap (NO sticking-out ram-horn headband!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.915, 48, 36, 0, Math.PI * 2, 0, Math.PI * 0.5),
    browMat
  );
  hairCap.position.set(0, 0.28, -0.07);
  hairCap.scale.set(0.94, 1.03, 1.02);
  hairCap.rotation.x = -0.62;
  headPivot.add(hairCap);

  // Neck & shoulders
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.44, 0.98, 32), skinMat);
  neck.position.set(0, -1.25, -0.08);
  neck.castShadow = true;
  neck.receiveShadow = true;
  root.add(neck);

  const towelMat = new THREE.MeshStandardMaterial({ color: 0xe6eae7, roughness: 0.96 });
  const shoulders = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.42, 22, 42), towelMat);
  shoulders.position.set(0, -1.82, -0.08);
  shoulders.rotation.x = Math.PI / 2 - 0.12;
  shoulders.scale.set(1.22, 0.72, 0.85);
  root.add(shoulders);

  // REAL PHYSICAL 3D HOLE CARVING: deforms actual vertices of headGeo inward!
  const carvePhysicalHole = (localCenter, localNormal, radius = 0.036, depth = 0.026) => {
    const pos = headGeo.attributes.position;
    const vtx = new THREE.Vector3();
    let changed = false;

    for (let i = 0; i < pos.count; i++) {
      vtx.fromBufferAttribute(pos, i);
      const dist = vtx.distanceTo(localCenter);
      if (dist < radius * 1.65) {
        const t = dist / radius;
        if (t < 1.0) {
          // Smooth deep concave pore crater pit
          const pit = Math.cos(t * Math.PI * 0.5);
          vtx.addScaledVector(localNormal, -depth * pit * pit);
        } else {
          // Subtle swollen crater rim
          const rim = Math.sin(((t - 1.0) / 0.65) * Math.PI);
          vtx.addScaledVector(localNormal, depth * 0.14 * rim);
        }
        pos.setXYZ(i, vtx.x, vtx.y, vtx.z);
        changed = true;
      }
    }

    if (changed) {
      pos.needsUpdate = true;
      headGeo.computeVertexNormals();
    }
  };

  // Spring-driven expressive pain recoil
  let winceAmount = 0;
  let winceVel = 0;
  let winceTarget = 0;
  let winceSide = 0;
  let flushTick = 0;

  const update = (time, dt) => {
    const stiffness = 125;
    const damping = 13.5;
    winceVel += ((winceTarget - winceAmount) * stiffness - winceVel * damping) * dt;
    winceAmount = clamp(winceAmount + winceVel * dt, 0, 1.25);
    winceTarget = Math.max(0, winceTarget - dt * 1.35);

    const breath = Math.sin(time * 1.38) * 0.009;
    headPivot.position.y = breath - winceAmount * 0.028;
    headPivot.position.z = -winceAmount * 0.14;
    headPivot.position.x = -winceSide * winceAmount * 0.07;

    headPivot.rotation.x = Math.sin(time * 1.05) * 0.009 - winceAmount * 0.18;
    headPivot.rotation.y = -winceSide * winceAmount * 0.25;
    headPivot.rotation.z = Math.sin(time * 0.7) * 0.006 + winceSide * winceAmount * 0.08;

    leftLash.position.y = -winceAmount * 0.02;
    rightLash.position.y = -winceAmount * 0.02;
    leftLash.scale.y = 1 + winceAmount * 0.52;
    rightLash.scale.y = 1 + winceAmount * 0.52;

    winceMouthMat.opacity = clamp(winceAmount * 0.75, 0, 0.75);
    winceMouth.rotation.z = winceSide * winceAmount * 0.09;

    flushTick += dt;
    if (flushTick > 0.04) {
      skinTex.flushTextures();
      flushTick = 0;
    }
  };

  const triggerWince = (strength = 0.95, side = 0) => {
    winceTarget = Math.min(1.0, Math.max(winceTarget, strength));
    winceVel += strength * 4.2;
    if (Math.abs(side) > 0.05) winceSide = Math.sign(side);
  };

  const dispose = () => {
    skinTex.dispose();
    headGeo.dispose();
    skinMat.dispose();
    bloodOverlayMat.dispose();
  };

  return {
    root,
    headPivot,
    headMesh,
    name,
    preset,
    skinTex,
    carvePhysicalHole,
    update,
    triggerWince,
    dispose,
  };
}
