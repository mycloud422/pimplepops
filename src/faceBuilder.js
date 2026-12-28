import * as THREE from 'three';

export const SKIN_PRESETS = [
  { name: 'Porcelain', base: [236, 206, 184], blush: [214, 128, 122], lip: [186, 108, 108], brow: '#4d372b', poreDark: [152, 114, 96] },
  { name: 'Warm Ivory', base: [224, 188, 158], blush: [204, 118, 106], lip: [176, 98, 96], brow: '#3d2a20', poreDark: [138, 98, 78] },
  { name: 'Honey Olive', base: [198, 156, 122], blush: [182, 102, 88], lip: [152, 86, 84], brow: '#2a1d15', poreDark: [116, 78, 56] },
  { name: 'Golden Tan', base: [176, 128, 94], blush: [164, 88, 76], lip: [134, 72, 70], brow: '#211611', poreDark: [98, 62, 42] },
  { name: 'Deep Bronze', base: [134, 90, 64], blush: [128, 64, 56], lip: [104, 56, 54], brow: '#18100c', poreDark: [72, 44, 30] },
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

  rctx.fillStyle = 'rgb(162,162,162)';
  rctx.fillRect(0, 0, size, size);

  // Subtle multi-scale organic skin mottling (capillary warmth + melanin variation)
  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 16 + rand() * 78;
    const mode = rand();
    let col;
    if (mode < 0.45) {
      col = `rgba(${clamp(br + 14, 0, 255)},${clamp(bg - 4, 0, 255)},${clamp(bb - 6, 0, 255)},0.036)`;
    } else if (mode < 0.8) {
      col = `rgba(${clamp(br - 16, 0, 255)},${clamp(bg - 14, 0, 255)},${clamp(bb - 12, 0, 255)},0.032)`;
    } else {
      col = `rgba(${clamp(br + 8, 0, 255)},${clamp(bg + 8, 0, 255)},${clamp(bb + 4, 0, 255)},0.028)`;
    }
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front face center on Three.js SphereGeometry is u = 0.25, v = 0.5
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
  // Natural cheek & nose subsurface warmth
  paintRadial(ctx, 0.195, 0.535, 92, 74, `rgba(${blr},${blg},${blb},0.16)`);
  paintRadial(ctx, 0.305, 0.535, 92, 74, `rgba(${blr},${blg},${blb},0.16)`);
  paintRadial(ctx, 0.25, 0.525, 42, 34, `rgba(${blr},${blg},${blb},0.22)`);
  paintRadial(ctx, 0.25, 0.675, 48, 38, `rgba(${blr},${blg},${blb},0.09)`);

  // Under-eye & socket subtle contour
  paintRadial(ctx, 0.205, 0.435, 62, 34, `rgba(${Math.max(0, br - 34)},${Math.max(0, bg - 36)},${Math.max(0, bb - 30)},0.22)`);
  paintRadial(ctx, 0.295, 0.435, 62, 34, `rgba(${Math.max(0, br - 34)},${Math.max(0, bg - 36)},${Math.max(0, bb - 30)},0.22)`);
  // Nasolabial soft crease shadow
  paintRadial(ctx, 0.228, 0.575, 18, 48, `rgba(${Math.max(0, br - 28)},${Math.max(0, bg - 26)},${Math.max(0, bb - 24)},0.12)`);
  paintRadial(ctx, 0.272, 0.575, 18, 48, `rgba(${Math.max(0, br - 28)},${Math.max(0, bg - 26)},${Math.max(0, bb - 24)},0.12)`);

  // Subtle T-zone sebum sheen in roughness map (lower value = shinier skin)
  paintRadial(rctx, 0.25, 0.35, 108, 68, 'rgba(98,98,98,0.62)');
  paintRadial(rctx, 0.25, 0.495, 46, 98, 'rgba(84,84,84,0.75)');
  paintRadial(rctx, 0.25, 0.675, 52, 42, 'rgba(112,112,112,0.48)');
  // Cheek pores area slightly satin
  paintRadial(rctx, 0.215, 0.53, 56, 56, 'rgba(118,118,118,0.42)');
  paintRadial(rctx, 0.285, 0.53, 56, 56, 'rgba(118,118,118,0.42)');

  // Painted realistic lips + subtle vertical lip lines
  const [lr, lg, lb] = preset.lip;
  paintRadial(ctx, 0.25, 0.616, 54, 22, `rgba(${lr},${lg},${lb},0.84)`);
  paintRadial(ctx, 0.25, 0.638, 48, 22, `rgba(${clamp(lr + 8, 0, 255)},${clamp(lg + 4, 0, 255)},${clamp(lb + 4, 0, 255)},0.8)`);
  ctx.strokeStyle = `rgba(${Math.max(0, lr - 68)},${Math.max(0, lg - 56)},${Math.max(0, lb - 52)},0.68)`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(faceU - 52, 0.625 * size);
  ctx.quadraticCurveTo(faceU, 0.632 * size, faceU + 52, 0.625 * size);
  ctx.stroke();
  for (let i = -22; i <= 22; i += 2) {
    ctx.strokeStyle = `rgba(${Math.max(0, lr - 42)},${Math.max(0, lg - 36)},${Math.max(0, lb - 34)},0.22)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(faceU + i * 2.1, 0.618 * size);
    ctx.lineTo(faceU + i * 2.15 + (rand() - 0.5) * 3, 0.648 * size);
    ctx.stroke();
  }
  paintRadial(rctx, 0.25, 0.628, 52, 24, 'rgba(72,72,72,0.75)');

  // Subtle realistic freckles across nose bridge & upper cheeks
  for (let i = 0; i < 110; i++) {
    const fx = (0.185 + rand() * 0.13) * size;
    const fy = (0.48 + rand() * 0.085) * size;
    const fr = 1.2 + rand() * 2.4;
    ctx.fillStyle = `rgba(${Math.max(0, br - 54)},${Math.max(0, bg - 52)},${Math.max(0, bb - 48)},${0.09 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  // HIGH-DENSITY VISIBLE REALISTIC PORES (concentrated on nose, inner cheeks, forehead, chin)
  for (let i = 0; i < 19000; i++) {
    const u = 0.14 + rand() * 0.22;
    const v = 0.28 + rand() * 0.44;
    const px = u * size;
    const py = v * size;

    const dNose = Math.hypot((u - 0.25) / 0.026, (v - 0.515) / 0.048);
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

    if (density <= 0.05 && rand() > 0.12) continue;

    // Avoid eyes & lips
    if (v > 0.415 && v < 0.465 && Math.abs(u - 0.25) > 0.02 && Math.abs(u - 0.25) < 0.068) continue;
    if (v > 0.602 && v < 0.652 && Math.abs(u - 0.25) < 0.034) continue;

    const pr = 0.52 + rand() * (density > 0.6 ? 0.88 : 0.55);
    const alpha = clamp(0.08 + density * 0.16, 0.06, 0.24);

    // Subtle crisp micro-pore recess on albedo
    ctx.fillStyle = `rgba(${pdr},${pdg},${pdb},${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    // Fine pore pit on bump map
    bctx.fillStyle = `rgba(38,38,38,${alpha * 1.45})`;
    bctx.beginPath();
    bctx.arc(px, py, pr * 1.05, 0, Math.PI * 2);
    bctx.fill();

    // Subtle pore rim catchlight for macro realism
    if (density > 0.62 && rand() < 0.35) {
      bctx.strokeStyle = 'rgba(176,176,176,0.22)';
      bctx.lineWidth = 0.7;
      bctx.beginPath();
      bctx.arc(px, py, pr * 1.32, 0, Math.PI * 2);
      bctx.stroke();
    }
  }

  // Painted eyebrow shadow omitted so the single 3D raycast-anchored eyebrow reads cleanly

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bloodMap = new THREE.CanvasTexture(bloodCanvas);
  bloodMap.colorSpace = THREE.SRGBColorSpace;

  // Dynamic UV painting helpers (real holes, redness, blood smears!)
  let dirtyColor = false;
  let dirtyBump = false;
  let dirtyBlood = false;

  const paintPoreCrater = (uv, scale = 1.0) => {
    const x = uv.x * size;
    const y = (1 - uv.y) * size;
    const r = 5.5 * scale;

    // 1. Soft lingering redness around extracted pore
    const redG = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 4.8);
    redG.addColorStop(0, 'rgba(182, 42, 48, 0.56)');
    redG.addColorStop(0.45, 'rgba(196, 62, 66, 0.28)');
    redG.addColorStop(1, 'rgba(196, 62, 66, 0)');
    ctx.fillStyle = redG;
    ctx.beginPath();
    ctx.arc(x, y, r * 4.8, 0, Math.PI * 2);
    ctx.fill();

    // 2. Real dark recessed pore crater / hole center
    const holeG = ctx.createRadialGradient(x, y, 0, x, y, r * 1.15);
    holeG.addColorStop(0, 'rgba(24, 14, 12, 0.94)');
    holeG.addColorStop(0.55, 'rgba(68, 36, 30, 0.82)');
    holeG.addColorStop(0.85, 'rgba(138, 66, 58, 0.45)');
    holeG.addColorStop(1, 'rgba(138, 66, 58, 0)');
    ctx.fillStyle = holeG;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 3. Deep indented pit on bump map + raised irritated rim
    const pitG = bctx.createRadialGradient(x, y, 0, x, y, r * 2.1);
    pitG.addColorStop(0, 'rgba(0, 0, 0, 1)');
    pitG.addColorStop(0.45, 'rgba(18, 18, 18, 0.9)');
    pitG.addColorStop(0.75, 'rgba(192, 192, 192, 0.55)');
    pitG.addColorStop(1, 'rgba(138, 138, 138, 0)');
    bctx.fillStyle = pitG;
    bctx.beginPath();
    bctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
    bctx.fill();

    dirtyColor = true;
    dirtyBump = true;
  };

  const paintRedness = (uv, scale = 1.0, alpha = 0.26) => {
    const x = uv.x * size;
    const y = (1 - uv.y) * size;
    const r = 18 * scale;
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(188, 36, 44, ${alpha})`);
    g.addColorStop(0.55, `rgba(202, 58, 62, ${alpha * 0.48})`);
    g.addColorStop(1, 'rgba(202, 58, 62, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    dirtyColor = true;
  };

  const calmRednessAt = (uv, scale = 1.0) => {
    // Gently blend back toward natural base skin tone where Aloe Gel is applied
    const x = uv.x * size;
    const y = (1 - uv.y) * size;
    const r = 20 * scale;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${br},${bg},${bb},0.085)`);
    g.addColorStop(0.65, `rgba(${br},${bg},${bb},0.035)`);
    g.addColorStop(1, `rgba(${br},${bg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    dirtyColor = true;
  };

  const paintBlood = (uv, radiusPx = 4.2, alpha = 0.72) => {
    const x = uv.x * bloodSize;
    const y = (1 - uv.y) * bloodSize;
    const g = blctx.createRadialGradient(x, y, radiusPx * 0.15, x, y, radiusPx);
    g.addColorStop(0, `rgba(98, 4, 12, ${alpha})`);
    g.addColorStop(0.65, `rgba(142, 12, 22, ${alpha * 0.85})`);
    g.addColorStop(1, 'rgba(142, 12, 22, 0)');
    blctx.fillStyle = g;
    blctx.beginPath();
    blctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    blctx.fill();
    dirtyBlood = true;
  };

  const wipeBloodAt = (uv, radiusPx = 24) => {
    const x = uv.x * bloodSize;
    const y = (1 - uv.y) * bloodSize;
    blctx.save();
    blctx.globalCompositeOperation = 'destination-out';
    const g = blctx.createRadialGradient(x, y, 0, x, y, radiusPx);
    g.addColorStop(0, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    blctx.fillStyle = g;
    blctx.beginPath();
    blctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    blctx.fill();
    blctx.restore();
    dirtyBlood = true;
  };

  const flushTextures = () => {
    if (dirtyColor) {
      colorMap.needsUpdate = true;
      dirtyColor = false;
    }
    if (dirtyBump) {
      bumpMap.needsUpdate = true;
      dirtyBump = false;
    }
    if (dirtyBlood) {
      bloodMap.needsUpdate = true;
      dirtyBlood = false;
    }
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

function sculptHeadGeometry() {
  const geo = new THREE.SphereGeometry(1, 112, 96);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let x = v.x * 0.88;
    let y = v.y * 1.16;
    let z = v.z * 0.95;

    if (y < 0.05) {
      const t = clamp(-y / 1.16, 0, 1);
      const jawNarrow = 1.0 - t * 0.34 - Math.pow(t, 2.2) * 0.18;
      x *= jawNarrow;
      if (z > 0) z *= 1.0 - t * 0.06;
    }
    if (z < 0) z *= 0.92;

    if (z > 0.05) {
      const fx = x;
      const fy = y;
      // Brow ridge
      z += 0.046 * gaussian(fx, fy - 0.275, 0.34, 0.075);
      // Forehead
      z += 0.048 * gaussian(fx, fy - 0.56, 0.42, 0.24);
      // Eye sockets
      z -= 0.09 * gaussian(fx - 0.285, fy - 0.12, 0.135, 0.085);
      z -= 0.09 * gaussian(fx + 0.285, fy - 0.12, 0.135, 0.085);
      // Closed eyelid mounds
      z += 0.042 * gaussian(fx - 0.285, fy - 0.115, 0.09, 0.05);
      z += 0.042 * gaussian(fx + 0.285, fy - 0.115, 0.09, 0.05);
      // Cheekbones
      z += 0.078 * gaussian(fx - 0.37, fy + 0.08, 0.18, 0.14);
      z += 0.078 * gaussian(fx + 0.37, fy + 0.08, 0.18, 0.14);
      // Lower cheeks
      z += 0.052 * gaussian(fx - 0.32, fy + 0.32, 0.21, 0.18);
      z += 0.052 * gaussian(fx + 0.32, fy + 0.32, 0.21, 0.18);
      // Sculpted nose bridge & tip
      z += 0.115 * gaussian(fx, fy - 0.02, 0.066, 0.18);
      z += 0.17 * gaussian(fx, fy + 0.18, 0.076, 0.07);
      // Nostrils / alae
      z += 0.068 * gaussian(fx - 0.094, fy + 0.21, 0.054, 0.046);
      z += 0.068 * gaussian(fx + 0.094, fy + 0.21, 0.054, 0.046);
      y += 0.022 * gaussian(fx - 0.068, fy + 0.24, 0.03, 0.022);
      y += 0.022 * gaussian(fx + 0.068, fy + 0.24, 0.03, 0.022);
      // Philtrum
      z -= 0.028 * gaussian(fx, fy + 0.33, 0.035, 0.05);
      // Upper & lower lips
      z += 0.066 * gaussian(fx, fy + 0.43, 0.142, 0.042);
      z -= 0.016 * gaussian(fx, fy + 0.465, 0.13, 0.018);
      z += 0.072 * gaussian(fx, fy + 0.505, 0.125, 0.044);
      z -= 0.034 * gaussian(fx, fy + 0.585, 0.12, 0.035);
      // Chin
      z += 0.084 * gaussian(fx, fy + 0.72, 0.14, 0.105);
      // Jawline
      z += 0.026 * gaussian(Math.abs(fx) - 0.48, fy + 0.45, 0.11, 0.18);
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

// Raycast a curve directly onto the actual head mesh so eyebrows & lashes ALWAYS sit flush on skin!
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
  const curve = new THREE.CatmullRomCurve3(hitPts);
  const tube = new THREE.TubeGeometry(curve, 20, radius, 8, false);
  return new THREE.Mesh(tube, mat);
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
    bumpScale: 0.015,
    roughnessMap: skinTex.roughnessMap,
    roughness: 0.72,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.56,
    sheen: 0.25,
    sheenRoughness: 0.74,
    sheenColor: new THREE.Color(0xffd0be),
  });

  const headGeo = sculptHeadGeometry();
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headMesh.name = 'face_skin';
  headPivot.add(headMesh);

  // Glossy wet blood layer hugging the face surface directly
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
  bloodOverlay.scale.setScalar(1.0018);
  headPivot.add(bloodOverlay);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.18, 22, 18);
  earGeo.scale(0.36, 1.12, 0.78);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.85, -0.04, -0.05);
  leftEar.rotation.set(0.08, -0.25, 0.12);
  headPivot.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.85, -0.04, -0.05);
  rightEar.rotation.set(0.08, 0.25, -0.12);
  headPivot.add(rightEar);

  // Raycast-anchored eyebrows & closed eyelashes (guaranteed visible on skin!)
  const browMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(preset.brow),
    roughness: 0.92,
    metalness: 0.0,
  });

  const makeBrowPts = (side) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([side * (0.135 + t * 0.265), 0.285 + Math.sin(t * Math.PI) * 0.042 - t * 0.018]);
    }
    return pts;
  };
  const makeLashPts = (side) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([side * (0.165 + t * 0.22), 0.12 - Math.sin(t * Math.PI) * 0.02 + (t - 0.5) * 0.006]);
    }
    return pts;
  };

  // Put brows in pivot groups centered on each brow so furrow rotation looks realistic
  const leftBrowPivot = new THREE.Group();
  const rightBrowPivot = new THREE.Group();
  const leftBrow = buildSurfaceCurve(headMesh, makeBrowPts(-1), 0.009, 0.014, browMat);
  const rightBrow = buildSurfaceCurve(headMesh, makeBrowPts(1), 0.009, 0.014, browMat);
  leftBrowPivot.add(leftBrow);
  rightBrowPivot.add(rightBrow);
  headPivot.add(leftBrowPivot, rightBrowPivot);

  const leftLash = buildSurfaceCurve(headMesh, makeLashPts(-1), 0.007, 0.008, browMat);
  const rightLash = buildSurfaceCurve(headMesh, makeLashPts(1), 0.007, 0.008, browMat);
  headPivot.add(leftLash, rightLash);

  // Subtle grimace mouth overlay (shows briefly when in pain!)
  const winceMouthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(preset.brow).multiplyScalar(0.85),
    transparent: true,
    opacity: 0,
    roughness: 0.9,
  });
  const winceMouthPts = [];
  for (let i = -6; i <= 6; i++) {
    const t = i / 6;
    winceMouthPts.push([t * 0.125, -0.465 - Math.abs(t) * 0.022 + Math.sin(t * 3.14) * 0.006]);
  }
  const winceMouth = buildSurfaceCurve(headMesh, winceMouthPts, 0.008, 0.0065, winceMouthMat);
  headPivot.add(winceMouth);

  // Spa headband & hair
  const headbandMat = new THREE.MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.96 });
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.12, 18, 56), headbandMat);
  headband.position.set(0, 0.72, -0.06);
  headband.rotation.x = Math.PI / 2 + 0.54;
  headband.scale.set(1.01, 1.05, 0.9);
  headPivot.add(headband);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 42, 32, 0, Math.PI * 2, 0, Math.PI * 0.54),
    browMat
  );
  hairCap.position.set(0, 0.21, -0.09);
  hairCap.scale.set(0.96, 1.05, 1.01);
  hairCap.rotation.x = -0.68;
  headPivot.add(hairCap);

  // Neck & draped clinic gown/towel
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.46, 0.98, 32), skinMat);
  neck.position.set(0, -1.28, -0.08);
  neck.castShadow = true;
  neck.receiveShadow = true;
  root.add(neck);

  const towelMat = new THREE.MeshStandardMaterial({ color: 0xe6eae7, roughness: 0.96 });
  const shoulders = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.42, 22, 42), towelMat);
  shoulders.position.set(0, -1.85, -0.08);
  shoulders.rotation.x = Math.PI / 2 - 0.12;
  shoulders.scale.set(1.22, 0.72, 0.85);
  root.add(shoulders);

  // Spring-driven expressive pain recoil & facial wince state
  let winceAmount = 0;
  let winceVel = 0;
  let winceTarget = 0;
  let winceSide = 0;
  let flushTick = 0;

  const update = (time, dt) => {
    // Spring recoil for believable snap-back head flinch
    const stiffness = 120;
    const damping = 14;
    winceVel += ((winceTarget - winceAmount) * stiffness - winceVel * damping) * dt;
    winceAmount = clamp(winceAmount + winceVel * dt, 0, 1.25);
    winceTarget = Math.max(0, winceTarget - dt * 1.4);

    const breath = Math.sin(time * 1.38) * 0.01;
    headPivot.position.y = breath - winceAmount * 0.025;
    headPivot.position.z = -winceAmount * 0.12;
    headPivot.position.x = -winceSide * winceAmount * 0.06;

    headPivot.rotation.x = Math.sin(time * 1.05) * 0.01 - winceAmount * 0.16;
    headPivot.rotation.y = -winceSide * winceAmount * 0.22;
    headPivot.rotation.z = Math.sin(time * 0.7) * 0.007 + winceSide * winceAmount * 0.07;

    // Dramatic brow furrow & pinch inward
    leftBrowPivot.position.y = -winceAmount * 0.048;
    rightBrowPivot.position.y = -winceAmount * 0.048;
    leftBrowPivot.position.x = winceAmount * 0.035;
    rightBrowPivot.position.x = -winceAmount * 0.035;
    leftBrowPivot.rotation.z = -winceAmount * 0.18;
    rightBrowPivot.rotation.z = winceAmount * 0.18;

    // Eye squeeze tighter
    leftLash.position.y = -winceAmount * 0.018;
    rightLash.position.y = -winceAmount * 0.018;
    leftLash.scale.y = 1 + winceAmount * 0.45;
    rightLash.scale.y = 1 + winceAmount * 0.45;

    // Grimace crease
    winceMouthMat.opacity = clamp(winceAmount * 0.72, 0, 0.72);
    winceMouth.rotation.z = winceSide * winceAmount * 0.09;

    // Flush dynamic canvas texture updates ~20fps max for smooth performance
    flushTick += dt;
    if (flushTick > 0.045) {
      skinTex.flushTextures();
      flushTick = 0;
    }
  };

  const triggerWince = (strength = 0.9, side = 0) => {
    winceTarget = Math.min(1.0, Math.max(winceTarget, strength));
    winceVel += strength * 3.8;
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
    update,
    triggerWince,
    dispose,
  };
}
