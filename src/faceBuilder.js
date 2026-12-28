import * as THREE from 'three';

export const SKIN_PRESETS = [
  { name: 'Porcelain', base: [232, 196, 172], blush: [212, 118, 110], lip: [182, 98, 102], brow: '#3b281d', poreDark: [142, 100, 80] },
  { name: 'Warm Ivory', base: [222, 182, 150], blush: [198, 108, 96], lip: [172, 90, 90], brow: '#312016', poreDark: [128, 86, 66] },
  { name: 'Honey Olive', base: [196, 150, 116], blush: [178, 94, 80], lip: [148, 80, 78], brow: '#241811', poreDark: [108, 70, 50] },
  { name: 'Golden Tan', base: [172, 124, 90], blush: [158, 84, 72], lip: [128, 68, 66], brow: '#1d130e', poreDark: [90, 56, 38] },
  { name: 'Deep Bronze', base: [130, 86, 60], blush: [124, 60, 52], lip: [100, 52, 50], brow: '#140e0a', poreDark: [64, 38, 24] },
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

  const bloodSize = 2048;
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

  rctx.fillStyle = 'rgb(164,164,164)';
  rctx.fillRect(0, 0, size, size);

  // Subtle multi-scale organic skin mottling
  for (let i = 0; i < 1100; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 14 + rand() * 82;
    const mode = rand();
    const col = mode < 0.5
      ? `rgba(${clamp(br + 16, 0, 255)},${clamp(bg - 4, 0, 255)},${clamp(bb - 6, 0, 255)},0.042)`
      : `rgba(${clamp(br - 18, 0, 255)},${clamp(bg - 15, 0, 255)},${clamp(bb - 13, 0, 255)},0.038)`;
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
  // Natural cheek & nose subsurface warmth
  paintRadial(ctx, 0.195, 0.535, 96, 76, `rgba(${blr},${blg},${blb},0.22)`);
  paintRadial(ctx, 0.305, 0.535, 96, 76, `rgba(${blr},${blg},${blb},0.22)`);
  paintRadial(ctx, 0.25, 0.528, 48, 36, `rgba(${blr},${blg},${blb},0.28)`);
  paintRadial(ctx, 0.25, 0.675, 48, 36, `rgba(${blr},${blg},${blb},0.12)`);

  // Eye socket depth & natural eyelid crease shadows
  paintRadial(ctx, 0.205, 0.432, 66, 36, `rgba(${Math.max(0, br - 42)},${Math.max(0, bg - 44)},${Math.max(0, bb - 38)},0.28)`);
  paintRadial(ctx, 0.295, 0.432, 66, 36, `rgba(${Math.max(0, br - 42)},${Math.max(0, bg - 44)},${Math.max(0, bb - 38)},0.28)`);

  // Eyelid fold crease lines
  [-1, 1].forEach((side) => {
    const cx = (0.25 + side * 0.044) * size;
    ctx.strokeStyle = `rgba(${Math.max(0, br - 68)},${Math.max(0, bg - 64)},${Math.max(0, bb - 58)},0.42)`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - side * 42, 0.435 * size);
    ctx.quadraticCurveTo(cx, 0.421 * size, cx + side * 42, 0.436 * size);
    ctx.stroke();
  });

  // Stronger nose bridge side contours for 3D sculptural pop
  paintRadial(ctx, 0.228, 0.505, 18, 52, `rgba(${Math.max(0, br - 44)},${Math.max(0, bg - 42)},${Math.max(0, bb - 38)},0.30)`);
  paintRadial(ctx, 0.272, 0.505, 18, 52, `rgba(${Math.max(0, br - 44)},${Math.max(0, bg - 42)},${Math.max(0, bb - 38)},0.30)`);
  // Subtle nose tip highlight
  paintRadial(ctx, 0.25, 0.522, 16, 14, 'rgba(255,244,238,0.22)');

  // T-zone & lip roughness
  paintRadial(rctx, 0.25, 0.35, 108, 68, 'rgba(92,92,92,0.65)');
  paintRadial(rctx, 0.25, 0.50, 44, 96, 'rgba(78,78,78,0.75)');
  paintRadial(rctx, 0.25, 0.675, 50, 40, 'rgba(108,108,108,0.48)');

  // Smooth sculpted lips
  const [lr, lg, lb] = preset.lip;
  paintRadial(ctx, 0.25, 0.614, 52, 20, `rgba(${lr},${lg},${lb},0.9)`);
  paintRadial(ctx, 0.25, 0.638, 48, 22, `rgba(${clamp(lr + 10, 0, 255)},${clamp(lg + 4, 0, 255)},${clamp(lb + 4, 0, 255)},0.86)`);
  paintRadial(ctx, 0.25, 0.639, 26, 8, 'rgba(255,235,232,0.32)');
  ctx.strokeStyle = `rgba(${Math.max(0, lr - 76)},${Math.max(0, lg - 62)},${Math.max(0, lb - 58)},0.82)`;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(faceU - 48, 0.624 * size);
  ctx.quadraticCurveTo(faceU - 18, 0.630 * size, faceU, 0.626 * size);
  ctx.quadraticCurveTo(faceU + 18, 0.630 * size, faceU + 48, 0.624 * size);
  ctx.stroke();
  paintRadial(rctx, 0.25, 0.628, 52, 22, 'rgba(62,62,62,0.82)');

  // Freckles
  for (let i = 0; i < 110; i++) {
    const fx = (0.185 + rand() * 0.13) * size;
    const fy = (0.48 + rand() * 0.085) * size;
    const fr = 1.0 + rand() * 2.0;
    ctx.fillStyle = `rgba(${Math.max(0, br - 54)},${Math.max(0, bg - 52)},${Math.max(0, bb - 48)},${0.09 + rand() * 0.15})`;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp realistic micro-pores
  for (let i = 0; i < 24000; i++) {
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
      dNose < 1 ? 1.2 - dNose * 0.4 : 0,
      dCheekL < 1 ? 0.92 - dCheekL * 0.45 : 0,
      dCheekR < 1 ? 0.92 - dCheekR * 0.45 : 0,
      dForehead < 1 ? 0.72 - dForehead * 0.35 : 0,
      dChin < 1 ? 0.8 - dChin * 0.4 : 0
    );

    if (density <= 0.05 && rand() > 0.1) continue;
    if (v > 0.415 && v < 0.465 && Math.abs(u - 0.25) > 0.02 && Math.abs(u - 0.25) < 0.068) continue;
    if (v > 0.602 && v < 0.652 && Math.abs(u - 0.25) < 0.034) continue;

    const pr = 0.55 + rand() * (density > 0.6 ? 1.05 : 0.6);
    const alpha = clamp(0.1 + density * 0.22, 0.08, 0.34);

    ctx.fillStyle = `rgba(${pdr},${pdg},${pdb},${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = `rgba(22,22,22,${alpha * 1.8})`;
    bctx.beginPath();
    bctx.arc(px, py, pr * 1.1, 0, Math.PI * 2);
    bctx.fill();
  }

  // HIGH-CRAFT LAYERED EYEBROWS (380 crisp individually tapered hair strokes per brow!)
  const drawDetailedBrow = (side) => {
    // Soft subtle skin tint base directly underneath brow hairs
    paintRadial(ctx, 0.25 + side * 0.043, 0.391, 44, 9, `rgba(${Math.max(0, br - 52)},${Math.max(0, bg - 52)},${Math.max(0, bb - 48)},0.22)`);

    for (let i = 0; i < 380; i++) {
      const t = Math.pow(rand(), 0.92); // fuller inner brow, natural tapered tail
      const thickness = (1 - t * 0.68) * 0.011 + 0.0022;
      const arch = Math.sin(Math.pow(t, 0.82) * Math.PI) * 0.0135;
      const u = 0.25 + side * (0.017 + t * 0.049);
      const v = 0.399 - arch + (rand() - 0.5) * thickness;
      const bx = u * size;
      const by = v * size;

      const len = 10 + (1 - t * 0.45) * 14 + rand() * 8;
      // Inner hairs sweep upward-outward; outer tail sweeps smoothly downward-outward
      const baseAngle = t < 0.28 ? -1.05 + t * 1.4 : -0.35 + (t - 0.28) * 0.78;
      const ang = side > 0 ? baseAngle : Math.PI - baseAngle;

      ctx.strokeStyle = preset.brow;
      ctx.globalAlpha = (0.34 + rand() * 0.52) * (1 - t * 0.25);
      ctx.lineWidth = 1.2 + rand() * 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(
        bx + Math.cos(ang) * len * 0.55,
        by + Math.sin(ang) * len * 0.42 - 2.2,
        bx + Math.cos(ang) * len,
        by + Math.sin(ang) * len * 0.52
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  drawDetailedBrow(-1);
  drawDetailedBrow(1);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 8;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bloodMap = new THREE.CanvasTexture(bloodCanvas);
  bloodMap.colorSpace = THREE.SRGBColorSpace;
  bloodMap.anisotropy = 8;

  let dirtyColor = false;
  let dirtyBump = false;
  let dirtyBlood = false;

  const paintRedness = (uv, scale = 1.0, alpha = 0.6) => {
    const x = uv.x * size;
    const y = (1 - uv.y) * size;
    const r = 36 * scale;
    const g = ctx.createRadialGradient(x, y, r * 0.05, x, y, r);
    g.addColorStop(0, `rgba(176, 24, 34, ${alpha})`);
    g.addColorStop(0.38, `rgba(198, 48, 56, ${alpha * 0.72})`);
    g.addColorStop(0.74, `rgba(212, 82, 82, ${alpha * 0.28})`);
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
    const r = Math.max(2.6, 3.8 * scale);

    // Subtle lingering localized redness around the extracted pore hole (not a huge clown ring)
    paintRedness(uv, scale * 0.85, 0.54);

    // Tight, crisp, steep-walled DARK PORE HOLE (looks like a real hole, NOT a moon crater!)
    const holeG = ctx.createRadialGradient(x, y, r * 0.45, x, y, r * 1.15);
    holeG.addColorStop(0, 'rgba(8, 3, 3, 1)');
    holeG.addColorStop(0.72, 'rgba(22, 8, 8, 0.96)');
    holeG.addColorStop(0.92, 'rgba(92, 28, 28, 0.65)');
    holeG.addColorStop(1, 'rgba(92, 28, 28, 0)');
    ctx.fillStyle = holeG;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Tight steep pinhole pit on bump map (no puffy raised volcano crater rim)
    const pitG = bctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.25);
    pitG.addColorStop(0, 'rgba(0, 0, 0, 1)');
    pitG.addColorStop(0.78, 'rgba(10, 10, 10, 0.95)');
    pitG.addColorStop(1, 'rgba(138, 138, 138, 0)');
    bctx.fillStyle = pitG;
    bctx.beginPath();
    bctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
    bctx.fill();

    dirtyColor = true;
    dirtyBump = true;
  };

  const calmRednessAt = (uv, scale = 1.0) => {
    const x = uv.x * size;
    const y = (1 - uv.y) * size;
    const r = 28 * scale;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${br},${bg},${bb},0.095)`);
    g.addColorStop(0.65, `rgba(${br},${bg},${bb},0.042)`);
    g.addColorStop(1, `rgba(${br},${bg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    dirtyColor = true;
  };

  const paintBlood = (uv, radiusPx = 4.6, alpha = 0.9) => {
    const x = uv.x * bloodSize;
    const y = (1 - uv.y) * bloodSize;
    const r = radiusPx * 1.6; // crisp high-res radius on 2048 blood map
    const g = blctx.createRadialGradient(x, y, r * 0.55, x, y, r);
    g.addColorStop(0, `rgba(82, 3, 9, ${alpha})`);
    g.addColorStop(0.78, `rgba(136, 10, 18, ${alpha * 0.94})`);
    g.addColorStop(1, 'rgba(136, 10, 18, 0)');
    blctx.fillStyle = g;
    blctx.beginPath();
    blctx.arc(x, y, r, 0, Math.PI * 2);
    blctx.fill();
    dirtyBlood = true;
  };

  const wipeBloodAt = (uv, radiusPx = 28) => {
    const x = uv.x * bloodSize;
    const y = (1 - uv.y) * bloodSize;
    blctx.save();
    blctx.globalCompositeOperation = 'destination-out';
    const r = radiusPx * 1.9;
    const g = blctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,0.58)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    blctx.fillStyle = g;
    blctx.beginPath();
    blctx.arc(x, y, r, 0, Math.PI * 2);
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

// High-density 224x180 oval human head mesh (40,000+ verts for razor-sharp carved 3D pore craters!)
function sculptHeadGeometry() {
  const geo = new THREE.SphereGeometry(1, 224, 180);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let x = v.x * 0.84;
    let y = v.y * 1.12;
    let z = v.z * 0.94;

    if (y > 0.15) {
      const topT = clamp((y - 0.15) / 0.97, 0, 1);
      x *= 1.0 + Math.sin(topT * Math.PI * 0.72) * 0.06;
    }
    if (y < -0.15) {
      const jt = clamp((-y - 0.15) / 0.97, 0, 1);
      x *= 1.0 - Math.pow(jt, 1.85) * 0.28;
    }
    if (z < 0) z *= 0.94;

    if (z > 0.05) {
      const fx = x;
      const fy = y;
      z += 0.042 * gaussian(fx, fy - 0.28, 0.34, 0.075);
      z += 0.055 * gaussian(fx, fy - 0.54, 0.48, 0.28);
      z -= 0.088 * gaussian(fx - 0.275, fy - 0.125, 0.13, 0.08);
      z -= 0.088 * gaussian(fx + 0.275, fy - 0.125, 0.13, 0.08);
      z += 0.046 * gaussian(fx - 0.275, fy - 0.12, 0.088, 0.048);
      z += 0.046 * gaussian(fx + 0.275, fy - 0.12, 0.088, 0.048);
      z += 0.062 * gaussian(fx - 0.33, fy + 0.06, 0.17, 0.14);
      z += 0.062 * gaussian(fx + 0.33, fy + 0.06, 0.17, 0.14);
      z += 0.042 * gaussian(fx - 0.28, fy + 0.30, 0.19, 0.18);
      z += 0.042 * gaussian(fx + 0.28, fy + 0.30, 0.19, 0.18);

      // Prominent sculpted nose bridge, rounded tip, and nostril wings
      z += 0.128 * gaussian(fx, fy - 0.02, 0.06, 0.185);
      z += 0.188 * gaussian(fx, fy + 0.175, 0.072, 0.066);
      z += 0.082 * gaussian(fx - 0.092, fy + 0.205, 0.048, 0.042);
      z += 0.082 * gaussian(fx + 0.092, fy + 0.205, 0.048, 0.042);
      y += 0.028 * gaussian(fx, fy + 0.238, 0.09, 0.026);
      // Deep physical nostril tunnels carved straight into the nose base!
      z -= 0.105 * gaussian(fx - 0.058, fy + 0.228, 0.027, 0.021);
      z -= 0.105 * gaussian(fx + 0.058, fy + 0.228, 0.027, 0.021);

      z -= 0.03 * gaussian(fx, fy + 0.325, 0.032, 0.048);
      z += 0.066 * gaussian(fx, fy + 0.425, 0.135, 0.04);
      z -= 0.02 * gaussian(fx, fy + 0.46, 0.125, 0.018);
      z += 0.072 * gaussian(fx, fy + 0.50, 0.12, 0.042);
      z -= 0.036 * gaussian(fx, fy + 0.575, 0.115, 0.035);
      z += 0.082 * gaussian(fx, fy + 0.70, 0.135, 0.095);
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
    bumpScale: 0.019,
    roughnessMap: skinTex.roughnessMap,
    roughness: 0.7,
    metalness: 0.0,
    clearcoat: 0.09,
    clearcoatRoughness: 0.54,
    sheen: 0.24,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffd0be),
  });

  const headGeo = sculptHeadGeometry();
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headMesh.name = 'face_skin';
  headPivot.add(headMesh);

  // Glossy wet blood layer sharing the EXACT 224x180 headGeo
  const bloodOverlayMat = new THREE.MeshPhysicalMaterial({
    map: skinTex.bloodMap,
    transparent: true,
    depthWrite: false,
    roughness: 0.07,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const bloodOverlay = new THREE.Mesh(headGeo, bloodOverlayMat);
  bloodOverlay.scale.setScalar(1.0014);
  headPivot.add(bloodOverlay);

  // UNMISTAKABLE deep dark physical nostril openings raycast straight onto the nose base!
  headPivot.updateMatrixWorld(true);
  const rc = new THREE.Raycaster();
  const nostrilCenters = [];
  const nostrilMat = new THREE.MeshBasicMaterial({ color: 0x0b0403 });
  [-1, 1].forEach((side) => {
    const nx = side * 0.058;
    const ny = -0.228;
    rc.set(new THREE.Vector3(nx, ny, 2.2), new THREE.Vector3(0, 0, -1));
    const hits = rc.intersectObject(headMesh, false);
    const hitPt = hits.length ? hits[0].point.clone() : new THREE.Vector3(nx, ny, 1.04);
    nostrilCenters.push({ side, point: hitPt });

    const nostrilHole = new THREE.Mesh(new THREE.SphereGeometry(0.036, 18, 14), nostrilMat);
    nostrilHole.scale.set(1.08, 0.72, 0.6);
    nostrilHole.position.copy(hitPt).add(new THREE.Vector3(0, 0, 0.004));
    nostrilHole.rotation.set(0.32, side * -0.26, side * 0.34);
    headPivot.add(nostrilHole);
  });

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

  // Delicate closed eyelashes
  const browMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(preset.brow), roughness: 0.9 });
  const makeLashPts = (side) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push([side * (0.16 + t * 0.21), 0.125 - Math.sin(t * Math.PI) * 0.018 + (t - 0.5) * 0.006]);
    }
    return pts;
  };
  const leftLash = buildSurfaceCurve(headMesh, makeLashPts(-1), 0.006, 0.0072, browMat);
  const rightLash = buildSurfaceCurve(headMesh, makeLashPts(1), 0.006, 0.0072, browMat);
  headPivot.add(leftLash, rightLash);

  // Grimace mouth overlay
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

  // Clean tucked hair cap (zero protruding temple slivers!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 48, 36, 0, Math.PI * 2, 0, Math.PI * 0.48),
    browMat
  );
  hairCap.position.set(0, 0.3, -0.14);
  hairCap.scale.set(0.92, 1.02, 0.98);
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

  // Tight, steep physical pinhole indent (NO raised volcano crater rim!)
  const carvePhysicalHole = (localCenter, localNormal, radius = 0.015, depth = 0.018) => {
    const pos = headGeo.attributes.position;
    const vtx = new THREE.Vector3();
    let changed = false;

    for (let i = 0; i < pos.count; i++) {
      vtx.fromBufferAttribute(pos, i);
      const dist = vtx.distanceTo(localCenter);
      if (dist < radius) {
        const t = dist / radius;
        const drop = 1.0 - t * t;
        vtx.addScaledVector(localNormal, -depth * drop);
        pos.setXYZ(i, vtx.x, vtx.y, vtx.z);
        changed = true;
      }
    }

    if (changed) {
      pos.needsUpdate = true;
      headGeo.computeVertexNormals();
    }
  };

  let winceAmount = 0;
  let winceVel = 0;
  let winceTarget = 0;
  let winceSide = 0;
  let flushTick = 0;

  const update = (time, dt) => {
    const stiffness = 130;
    const damping = 13;
    winceVel += ((winceTarget - winceAmount) * stiffness - winceVel * damping) * dt;
    winceAmount = clamp(winceAmount + winceVel * dt, 0, 1.3);
    winceTarget = Math.max(0, winceTarget - dt * 1.3);

    const breath = Math.sin(time * 1.38) * 0.009;
    headPivot.position.y = breath - winceAmount * 0.03;
    headPivot.position.z = -winceAmount * 0.15;
    headPivot.position.x = -winceSide * winceAmount * 0.075;

    headPivot.rotation.x = Math.sin(time * 1.05) * 0.009 - winceAmount * 0.19;
    headPivot.rotation.y = -winceSide * winceAmount * 0.26;
    headPivot.rotation.z = Math.sin(time * 0.7) * 0.006 + winceSide * winceAmount * 0.085;

    leftLash.position.y = -winceAmount * 0.022;
    rightLash.position.y = -winceAmount * 0.022;
    leftLash.scale.y = 1 + winceAmount * 0.58;
    rightLash.scale.y = 1 + winceAmount * 0.58;

    winceMouthMat.opacity = clamp(winceAmount * 0.78, 0, 0.78);
    winceMouth.rotation.z = winceSide * winceAmount * 0.09;

    flushTick += dt;
    if (flushTick > 0.04) {
      skinTex.flushTextures();
      flushTick = 0;
    }
  };

  const triggerWince = (strength = 0.95, side = 0) => {
    winceTarget = Math.min(1.0, Math.max(winceTarget, strength));
    winceVel += strength * 4.4;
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
    nostrilCenters,
    name,
    preset,
    skinTex,
    carvePhysicalHole,
    update,
    triggerWince,
    dispose,
  };
}
