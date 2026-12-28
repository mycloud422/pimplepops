import * as THREE from 'three';

export const BLEMISH_TYPES = {
  blackhead: {
    id: 'blackhead',
    name: 'Blackhead',
    bestTools: ['vacuum', 'extractor'],
    requiresLance: false,
    requiresScalpel: false,
    hint: 'Best: Vacuum',
    duration: 0.56,
    popPitch: 1.22,
    craterScale: 0.95,
    extractColor: 0x3a2e25,
  },
  whitehead: {
    id: 'whitehead',
    name: 'Whitehead',
    bestTools: ['extractor', 'vacuum'],
    requiresLance: false,
    requiresScalpel: false,
    hint: 'Best: Loop Extractor',
    duration: 0.7,
    popPitch: 1.04,
    craterScale: 1.15,
    extractColor: 0xf4eed8,
  },
  pustule: {
    id: 'pustule',
    name: 'Pustule',
    bestTools: ['extractor', 'vacuum'],
    requiresLance: true,
    requiresScalpel: false,
    hint: 'Lancet (4) → Loop (3)',
    duration: 0.92,
    popPitch: 0.88,
    craterScale: 1.45,
    extractColor: 0xf2e4b0,
  },
  cyst: {
    id: 'cyst',
    name: 'Deep Cyst',
    bestTools: ['extractor'],
    requiresLance: true,
    requiresScalpel: true,
    hint: 'Scalpel (5) → Loop (3)',
    duration: 1.12,
    popPitch: 0.74,
    craterScale: 1.9,
    extractColor: 0xe8d59b,
  },
  ingrown: {
    id: 'ingrown',
    name: 'Ingrown Hair',
    bestTools: ['tweezers'],
    requiresLance: false,
    requiresScalpel: false,
    hint: 'Best: Tweezers (2)',
    duration: 0.65,
    popPitch: 1.32,
    craterScale: 1.0,
    extractColor: 0x1e1612,
  },
  nosehair: {
    id: 'nosehair',
    name: 'Nose Hair',
    bestTools: ['tweezers'],
    requiresLance: false,
    requiresScalpel: false,
    hint: 'Pluck with Tweezers (2)',
    duration: 0.52,
    popPitch: 1.48,
    craterScale: 0.6,
    extractColor: 0x16110e,
  },
  milia: {
    id: 'milia',
    name: 'Milia',
    bestTools: ['tweezers', 'extractor'],
    requiresLance: true,
    requiresScalpel: false,
    hint: 'Lancet (4) → Tweezers (2)',
    duration: 0.68,
    popPitch: 1.4,
    craterScale: 0.85,
    extractColor: 0xfffcf2,
  },
};

const particleGeo = new THREE.SphereGeometry(0.011, 8, 8);

function jitterGeo(geo, amount = 0.0018) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = Math.sin(x * 190 + y * 130) * Math.cos(z * 170 - y * 110);
    pos.setXYZ(i, x + n * amount, y + n * amount * 0.8, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBlemishMesh(type) {
  const g = new THREE.Group();
  const coreGroup = new THREE.Group();
  g.add(coreGroup);
  g.userData.coreGroup = coreGroup;

  // Natural skin-integrated organic blemishes (NOT glossy plastic balls!)
  if (type === 'blackhead') {
    const plug = new THREE.Mesh(
      jitterGeo(new THREE.SphereGeometry(0.0105, 12, 10), 0.001),
      new THREE.MeshStandardMaterial({ color: 0x221913, roughness: 0.92, metalness: 0.0 })
    );
    plug.scale.set(1.0, 0.92, 0.24); // flush oxidized keratin plug, not a floating pebble!
    plug.position.z = 0.0008;
    coreGroup.add(plug);
  } else if (type === 'whitehead') {
    const bump = new THREE.Mesh(
      jitterGeo(new THREE.SphereGeometry(0.0185, 14, 12), 0.0015),
      new THREE.MeshPhysicalMaterial({ color: 0xc98a7c, roughness: 0.68, clearcoat: 0.06 })
    );
    bump.scale.set(1.18, 1.08, 0.28);
    bump.position.z = 0.0005;
    coreGroup.add(bump);

    const head = new THREE.Mesh(
      jitterGeo(new THREE.SphereGeometry(0.0082, 12, 10), 0.0008),
      new THREE.MeshStandardMaterial({ color: 0xeee6cf, roughness: 0.56, transparent: true, opacity: 0.88 })
    );
    head.scale.set(1.0, 0.95, 0.36);
    head.position.z = 0.0042;
    coreGroup.add(head);
  } else if (type === 'pustule') {
    const swelling = new THREE.Mesh(
      jitterGeo(new THREE.SphereGeometry(0.026, 16, 14), 0.0022),
      new THREE.MeshPhysicalMaterial({ color: 0xb95854, roughness: 0.62, clearcoat: 0.1 })
    );
    swelling.scale.set(1.2, 1.08, 0.32);
    swelling.position.z = 0.0006;
    coreGroup.add(swelling);

    const head = new THREE.Mesh(
      jitterGeo(new THREE.SphereGeometry(0.011, 14, 12), 0.0011),
      new THREE.MeshStandardMaterial({ color: 0xebe0b2, roughness: 0.48, transparent: true, opacity: 0.9 })
    );
    head.scale.set(1.08, 0.96, 0.38);
    head.position.z = 0.0068;
    coreGroup.add(head);
  } else if (type === 'cyst') {
    const swelling = new THREE.Mesh(
      jitterGeo(new THREE.SphereGeometry(0.036, 18, 14), 0.003),
      new THREE.MeshPhysicalMaterial({ color: 0xa84644, roughness: 0.6, clearcoat: 0.12 })
    );
    swelling.scale.set(1.22, 1.1, 0.36);
    swelling.position.z = 0.001;
    coreGroup.add(swelling);
  } else if (type === 'ingrown') {
    const bump = new THREE.Mesh(
      jitterGeo(new THREE.SphereGeometry(0.017, 14, 12), 0.0014),
      new THREE.MeshStandardMaterial({ color: 0xb86660, roughness: 0.68 })
    );
    bump.scale.set(1.12, 0.98, 0.28);
    bump.position.z = 0.0005;
    coreGroup.add(bump);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.004, -0.002, 0.004),
      new THREE.Vector3(0.002, 0.008, 0.016),
      new THREE.Vector3(0.012, 0.002, 0.02),
      new THREE.Vector3(0.006, -0.007, 0.01),
    ]);
    const hair = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.0019, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x16110e, roughness: 0.88 })
    );
    coreGroup.add(hair);
  } else if (type === 'nosehair') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3((Math.random() - 0.5) * 0.012, -0.018, 0.022),
      new THREE.Vector3((Math.random() - 0.5) * 0.02, -0.042, 0.036),
    ]);
    const strand = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.0024, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x120e0b, roughness: 0.88 })
    );
    coreGroup.add(strand);
  } else if (type === 'milia') {
    const pearl = new THREE.Mesh(
      jitterGeo(new THREE.SphereGeometry(0.01, 14, 12), 0.0006),
      new THREE.MeshPhysicalMaterial({ color: 0xf4f0e4, roughness: 0.42, clearcoat: 0.25 })
    );
    pearl.scale.set(1.0, 0.96, 0.42);
    pearl.position.z = 0.0025;
    coreGroup.add(pearl);
  }

  // Comfortable invisible hit sphere for smooth macro targeting
  const hitRadius = type === 'cyst' ? 0.056 : type === 'pustule' ? 0.048 : 0.036;
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(hitRadius, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.z = 0.01;
  g.add(hitMesh);
  g.userData.hitMesh = hitMesh;
  return g;
}

function generateSpawnPoints(count = 36, seed = 1) {
  let s = seed * 48271 + 12345;
  const rand = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };

  const zones = [
    // Nose bridge & wings — natural dense blackhead cluster!
    { x: [-0.095, 0.095], y: [-0.23, 0.0], types: ['blackhead', 'blackhead', 'blackhead', 'whitehead'] },
    { x: [-0.11, 0.11], y: [-0.24, -0.13], types: ['blackhead', 'blackhead'] },
    // Forehead
    { x: [-0.38, 0.38], y: [0.36, 0.63], types: ['blackhead', 'whitehead', 'pustule', 'milia'] },
    // Left cheek
    { x: [-0.54, -0.16], y: [-0.42, 0.04], types: ['whitehead', 'blackhead', 'pustule', 'milia', 'ingrown', 'cyst'] },
    // Right cheek
    { x: [0.16, 0.54], y: [-0.42, 0.04], types: ['whitehead', 'blackhead', 'pustule', 'milia', 'ingrown'] },
    // Chin & jawline
    { x: [-0.26, 0.26], y: [-0.84, -0.58], types: ['ingrown', 'whitehead', 'blackhead', 'pustule', 'cyst'] },
    // Under-eye milia
    { x: [-0.42, -0.20], y: [-0.03, 0.05], types: ['milia', 'whitehead'] },
    { x: [0.20, 0.42], y: [-0.03, 0.05], types: ['milia', 'whitehead'] },
  ];

  const chosen = [];
  let cysts = 0;
  for (let attempt = 0; attempt < 900 && chosen.length < count; attempt++) {
    const z = zones[attempt % zones.length];
    const x = z.x[0] + rand() * (z.x[1] - z.x[0]);
    const y = z.y[0] + rand() * (z.y[1] - z.y[0]);

    const minSpacing = Math.abs(x) < 0.12 && y > -0.25 && y < 0.02 ? 0.046 : 0.072;
    if (chosen.some((c) => Math.hypot(c.x - x, c.y - y) < minSpacing)) continue;

    // Avoid eyes & lips
    if (y > 0.04 && y < 0.24 && Math.abs(x) > 0.13 && Math.abs(x) < 0.44) continue;
    if (y > -0.56 && y < -0.36 && Math.abs(x) < 0.2) continue;

    let type = z.types[Math.floor(rand() * z.types.length)];
    if (type === 'cyst') {
      if (cysts >= 2) type = 'pustule';
      else cysts += 1;
    }
    chosen.push({ x, y, type });
  }
  return chosen;
}

// Shared crisp hole interior texture (sharp edge, deep pitch-black cavity, subtle wall shading)
function createHoleTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 68, 8, 64, 64, 56);
  g.addColorStop(0, '#040101');
  g.addColorStop(0.68, '#0b0303');
  g.addColorStop(0.86, '#260b0a');
  g.addColorStop(0.95, 'rgba(92, 28, 26, 0.72)');
  g.addColorStop(1, 'rgba(92, 28, 26, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const holeTex = createHoleTexture();

function createOpenHoleMesh(scale = 1.0) {
  const r = 0.0085 * scale;
  const mat = new THREE.MeshBasicMaterial({
    map: holeTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.4, r * 2.4), mat);
  hole.position.z = 0.003;
  return hole;
}

export class BlemishSystem {
  constructor(headPivot, headMesh, skinTex, carvePhysicalHole, scene) {
    this.headPivot = headPivot;
    this.headMesh = headMesh;
    this.skinTex = skinTex;
    this.carvePhysicalHole = carvePhysicalHole;
    this.scene = scene;
    this.blemishes = [];
    this.rivulets = [];
    this.particles = [];
    this.raycaster = new THREE.Raycaster();
    this.zAxis = new THREE.Vector3(0, 0, 1);
    this.gravity = new THREE.Vector3(0, -1, 0);
  }

  populate(count = 36, seed = 1, nostrilCenters = []) {
    this.clearAll();
    this.headPivot.updateMatrixWorld(true);
    const points = generateSpawnPoints(count, seed);

    points.forEach((pt, idx) => {
      const origin = new THREE.Vector3(pt.x, pt.y, 2.2);
      const dir = new THREE.Vector3(0, 0, -1);
      origin.applyMatrix4(this.headPivot.matrixWorld);
      dir.transformDirection(this.headPivot.matrixWorld);

      this.raycaster.set(origin, dir);
      const hits = this.raycaster.intersectObject(this.headMesh, false);
      if (!hits.length) return;

      const hit = hits[0];
      const localPos = this.headPivot.worldToLocal(hit.point.clone());
      const localNormal = hit.face.normal.clone().normalize();
      const uv = hit.uv ? hit.uv.clone() : new THREE.Vector2(0.25, 0.5);

      // Bold realistic inflammatory redness painted right into skin texture!
      if (pt.type === 'cyst') {
        this.skinTex.paintRedness(uv, 2.2, 0.72);
      } else if (pt.type === 'pustule') {
        this.skinTex.paintRedness(uv, 1.55, 0.56);
      } else if (pt.type === 'ingrown') {
        this.skinTex.paintRedness(uv, 1.15, 0.44);
      } else if (pt.type === 'whitehead') {
        this.skinTex.paintRedness(uv, 0.95, 0.34);
      } else if (pt.type === 'blackhead') {
        this.skinTex.paintRedness(uv, 0.5, 0.14);
      }

      const mesh = createBlemishMesh(pt.type);
      mesh.position.copy(localPos);
      mesh.quaternion.setFromUnitVectors(this.zAxis, localNormal);
      this.headPivot.add(mesh);

      const b = {
        id: idx,
        type: pt.type,
        meta: BLEMISH_TYPES[pt.type],
        mesh,
        hitMesh: mesh.userData.hitMesh,
        coreGroup: mesh.userData.coreGroup,
        localPos,
        localNormal,
        uv,
        progress: 0,
        lanced: false,
        cleared: false,
        bleeding: false,
        disinfected: false,
        bloodAmount: 0,
        redness: pt.type === 'cyst' ? 0.85 : pt.type === 'pustule' ? 0.65 : 0.18,
      };
      mesh.userData.hitMesh.userData.blemish = b;
      this.blemishes.push(b);
    });

    // Spawn 10 pickable 3D nose hairs peeking out of both dark nostril holes!
    if (nostrilCenters && nostrilCenters.length) {
      nostrilCenters.forEach(({ side, point }, nIdx) => {
        for (let h = 0; h < 5; h++) {
          const offset = new THREE.Vector3(
            (h - 2) * 0.009 + (Math.random() - 0.5) * 0.006,
            (Math.random() - 0.5) * 0.008,
            0.016
          );
          const localPos = point.clone().add(offset);
          const localNormal = new THREE.Vector3(side * 0.16, -0.62, 0.78).normalize();
          const mesh = createBlemishMesh('nosehair');
          mesh.position.copy(localPos);
          mesh.quaternion.setFromUnitVectors(this.zAxis, localNormal);
          this.headPivot.add(mesh);

          const b = {
            id: 2000 + nIdx * 10 + h,
            type: 'nosehair',
            meta: BLEMISH_TYPES.nosehair,
            mesh,
            hitMesh: mesh.userData.hitMesh,
            coreGroup: mesh.userData.coreGroup,
            localPos,
            localNormal,
            uv: new THREE.Vector2(0.25 + side * 0.01, 0.54),
            progress: 0,
            lanced: false,
            cleared: false,
            bleeding: false,
            disinfected: false,
            bloodAmount: 0,
            redness: 0,
          };
          mesh.userData.hitMesh.userData.blemish = b;
          this.blemishes.push(b);
        }
      });
    }

    this.skinTex.flushTextures();
  }

  clearAll() {
    this.blemishes.forEach((b) => this.headPivot.remove(b.mesh));
    this.blemishes = [];
    this.rivulets = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
  }

  getHitMeshes() {
    return this.blemishes.map((b) => b.hitMesh);
  }

  markExtracted(b) {
    if (b.type === 'nosehair') return;
    // Place a crisp, unmistakable open dark HOLE right where the blemish was (zero volcano dent!)
    const holeMesh = createOpenHoleMesh(b.meta.craterScale);
    b.mesh.add(holeMesh);
    b.holeMesh = holeMesh;
    this.skinTex.paintRedness(b.uv, b.meta.craterScale * 0.9, 0.52);
    b.redness = Math.min(1, b.redness + 0.62);
  }

  spawnBloodRivulet(blemish, count = 1) {
    // Initial glossy pool right at the pore opening
    this.skinTex.paintBlood(blemish.uv, 5.2 + Math.random() * 2.8, 0.82);

    for (let i = 0; i < count; i++) {
      this.rivulets.push({
        localPos: blemish.localPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.012, 0, 0)),
        speed: 0.08 + Math.random() * 0.09,
        life: 0.9 + Math.random() * 1.4,
        width: 2.8 + Math.random() * 2.4,
        blemish,
      });
    }

    // Small realistic crimson droplets splashing away slightly
    const wp = blemish.mesh.getWorldPosition(new THREE.Vector3());
    const wn = blemish.localNormal.clone().transformDirection(this.headPivot.matrixWorld);
    this.spawnParticles(wp, wn, 0x8f0d18, 4, 0.52, false);
  }

  spawnParticles(worldPos, worldNorm, colorHex, count = 7, speed = 0.72, suctionMode = false) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.35, clearcoat: 0.35 });
      const m = new THREE.Mesh(particleGeo, mat);
      m.scale.setScalar(0.45 + Math.random() * 0.8);
      m.position.copy(worldPos);
      this.scene.add(m);

      const spread = new THREE.Vector3(
        (Math.random() - 0.5) * 0.65,
        (Math.random() - 0.5) * 0.65,
        (Math.random() - 0.5) * 0.65
      );
      const vel = worldNorm.clone().multiplyScalar(speed * (0.6 + Math.random() * 0.7)).add(spread.multiplyScalar(0.3));
      this.particles.push({
        mesh: m,
        mat,
        vel,
        life: 0.45 + Math.random() * 0.42,
        gravity: suctionMode ? 0.35 : -2.1,
      });
    }
  }

  getActiveBleedingCount() {
    return this.blemishes.filter((b) => b.bleeding).length;
  }

  getProgress() {
    return {
      cleared: this.blemishes.filter((b) => b.cleared).length,
      total: this.blemishes.length,
    };
  }

  update(dt) {
    // Advance gravity-driven surface-conforming blood rivulets across the curved face!
    this.headPivot.updateMatrixWorld(true);
    for (let i = this.rivulets.length - 1; i >= 0; i--) {
      const r = this.rivulets[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rivulets.splice(i, 1);
        continue;
      }

      // Raycast slightly below current position from outside inward to hug nose/cheek/chin slope
      const nextGuess = r.localPos.clone();
      nextGuess.y -= r.speed * dt;
      nextGuess.x += Math.sin(r.life * 11 + i) * 0.0018;

      const worldGuess = nextGuess.clone().applyMatrix4(this.headPivot.matrixWorld);
      const rayDir = worldGuess.clone().negate().normalize();
      const rayOrigin = worldGuess.clone().addScaledVector(rayDir, -0.35);

      this.raycaster.set(rayOrigin, rayDir);
      const hits = this.raycaster.intersectObject(this.headMesh, false);
      if (hits.length) {
        const hit = hits[0];
        r.localPos.copy(this.headPivot.worldToLocal(hit.point.clone()));
        if (hit.uv) {
          this.skinTex.paintBlood(hit.uv, r.width, 0.78);
        }
        // Slow down as it nears bottom edge / thickens
        r.width = Math.max(1.8, r.width * 0.996);
        r.speed *= 0.992;
      } else {
        r.life = 0;
      }
    }

    // Update ejected particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.multiplyScalar(0.95);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
      }
    }
  }
}
