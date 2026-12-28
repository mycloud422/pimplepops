import * as THREE from 'three';

export const TOOL_META = {
  vacuum: {
    label: 'Vacuum',
    hint: 'Vacuum — gentle suction for Blackheads & open sebaceous filaments.',
  },
  tweezers: {
    label: 'Tweezers',
    hint: 'Tweezers — precision forceps for Ingrown Hairs & nicked Milia pearls.',
  },
  extractor: {
    label: 'Loop',
    hint: 'Loop Extractor — stainless ring press for Whiteheads & lanced Pustules.',
  },
  lancet: {
    label: 'Lancet',
    hint: 'Lancet — micro sterile needle to gently open Pustules & Milia before extraction.',
  },
  scalpel: {
    label: 'Scalpel',
    hint: 'Scalpel (#11) — precision blade for stubborn Deep Cysts. Careful: easy to bleed.',
  },
  gauze: {
    label: 'Gauze',
    hint: 'Gauze — wipe across wet blood trails & excess sebum to blot them clean.',
  },
  antiseptic: {
    label: 'Antiseptic',
    hint: 'Antiseptic — sterile mist to disinfect open pore craters & calm irritation.',
  },
  gel: {
    label: 'Aloe Gel',
    hint: 'Aloe Gel — cooling hydrogel to fade lingering post-extraction redness & swelling.',
  },
};

const steelMat = new THREE.MeshStandardMaterial({
  color: 0xd0d6dc,
  roughness: 0.2,
  metalness: 0.92,
});

const brushedSteelMat = new THREE.MeshStandardMaterial({
  color: 0x9aa4ae,
  roughness: 0.42,
  metalness: 0.85,
});

function buildVacuumModel() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f2ee, roughness: 0.24, metalness: 0.04, clearcoat: 0.65 });
  const tipMat = new THREE.MeshPhysicalMaterial({ color: 0xe6f4f8, transparent: true, opacity: 0.48, roughness: 0.08, clearcoat: 0.85 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x52c7d8, emissive: 0x2a9db0, emissiveIntensity: 0.4 });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.078, 0.72, 24), bodyMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.56;
  g.add(handle);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.12, 24), steelMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = 0.19;
  g.add(collar);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.009, 12, 28), ringMat);
  glowRing.position.z = 0.26;
  g.add(glowRing);

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.16, 24, 1, true), tipMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = 0.08;
  g.add(nozzle);

  g.userData.glowRing = glowRing;
  g.userData.ringMat = ringMat;
  return g;
}

function buildTweezersModel() {
  const g = new THREE.Group();
  const armPivotL = new THREE.Group();
  armPivotL.position.set(0, 0, 0.6);
  const armPivotR = new THREE.Group();
  armPivotR.position.set(0, 0, 0.6);

  const makeArm = (sign) => {
    const arm = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.58), steelMat);
    shaft.position.set(sign * 0.022, 0, -0.29);
    arm.add(shaft);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.14), steelMat);
    tip.position.set(sign * 0.014, 0, -0.58);
    tip.rotation.y = -sign * 0.16;
    arm.add(tip);
    return arm;
  };
  armPivotL.add(makeArm(-1));
  armPivotR.add(makeArm(1));
  g.add(armPivotL, armPivotR);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.026, 0.08), brushedSteelMat);
  bridge.position.set(0, 0, 0.64);
  g.add(bridge);

  g.userData.armPivotL = armPivotL;
  g.userData.armPivotR = armPivotR;
  return g;
}

function buildExtractorModel() {
  const g = new THREE.Group();
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 10, 24), steelMat);
  loop.scale.set(0.86, 1.12, 1);
  loop.position.z = 0.006;
  g.add(loop);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.16, 12), steelMat);
  neck.rotation.x = Math.PI / 2;
  neck.position.set(0, 0.038, 0.08);
  g.add(neck);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.64, 18), brushedSteelMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(0, 0.038, 0.48);
  g.add(shaft);
  return g;
}

function buildLancetModel() {
  const g = new THREE.Group();
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.12, 12), steelMat);
  needle.rotation.x = -Math.PI / 2;
  needle.position.z = 0.06;
  g.add(needle);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.08, 16), steelMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = 0.16;
  g.add(collar);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.62, 18), brushedSteelMat);
  body.rotation.x = Math.PI / 2;
  body.position.z = 0.5;
  g.add(body);
  return g;
}

function buildScalpelModel() {
  const g = new THREE.Group();
  // #11 triangular stainless blade
  const bladeGeo = new THREE.BoxGeometry(0.004, 0.036, 0.16);
  const blade = new THREE.Mesh(bladeGeo, steelMat);
  blade.position.set(0, 0.01, 0.08);
  blade.rotation.x = 0.14;
  g.add(blade);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.028, 0.12), steelMat);
  neck.position.set(0, 0.0, 0.21);
  g.add(neck);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.052, 0.62), brushedSteelMat);
  handle.position.set(0, 0.0, 0.56);
  g.add(handle);
  return g;
}

function buildGauzeModel() {
  const g = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: 0xf9f8f5, roughness: 0.96, metalness: 0.0 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.038), padMat);
  pad.position.z = 0.022;
  g.add(pad);

  // Held by steel forceps
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.58), steelMat);
  armL.position.set(-0.024, 0, 0.32);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.58), steelMat);
  armR.position.set(0.024, 0, 0.32);
  g.add(armL, armR);
  return g;
}

function buildAntisepticModel() {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2f7,
    transparent: true,
    opacity: 0.62,
    roughness: 0.12,
    clearcoat: 0.9,
  });
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.12, 16), steelMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = 0.16;
  g.add(nozzle);

  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.52, 22), glassMat);
  bottle.rotation.x = Math.PI / 2;
  bottle.position.z = 0.48;
  g.add(bottle);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.1, 18), new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.4 }));
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.24;
  g.add(cap);
  return g;
}

function buildGelSwabModel() {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.68, 14), new THREE.MeshStandardMaterial({ color: 0xf1f4f2, roughness: 0.6 }));
  stick.rotation.x = Math.PI / 2;
  stick.position.z = 0.42;
  g.add(stick);

  const cotton = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), new THREE.MeshStandardMaterial({ color: 0xfafcfa, roughness: 0.95 }));
  cotton.scale.set(0.92, 0.92, 1.32);
  cotton.position.z = 0.058;
  g.add(cotton);

  const gelDrop = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 14, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x62d9c6, transparent: true, opacity: 0.68, roughness: 0.08, clearcoat: 0.95 })
  );
  gelDrop.position.z = 0.022;
  g.add(gelDrop);
  g.userData.gelDrop = gelDrop;
  return g;
}

export function createToolRig() {
  const root = new THREE.Group();
  root.visible = false;

  const models = {
    vacuum: buildVacuumModel(),
    tweezers: buildTweezersModel(),
    extractor: buildExtractorModel(),
    lancet: buildLancetModel(),
    scalpel: buildScalpelModel(),
    gauze: buildGauzeModel(),
    antiseptic: buildAntisepticModel(),
    gel: buildGelSwabModel(),
  };

  Object.entries(models).forEach(([k, m]) => {
    m.visible = k === 'vacuum';
    root.add(m);
  });

  let activeTool = 'vacuum';
  let pressAmount = 0;

  const setTool = (name) => {
    if (!models[name]) return;
    activeTool = name;
    Object.entries(models).forEach(([k, m]) => {
      m.visible = k === name;
    });
  };

  const targetPos = new THREE.Vector3();
  const targetQuat = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  const update = (hitPoint, hitNormal, isPressing, time, dt) => {
    if (hitPoint && hitNormal) {
      root.visible = true;
      const targetPress = isPressing ? 1 : 0;
      pressAmount += (targetPress - pressAmount) * Math.min(1, dt * 16);

      let offset = 0.038 - pressAmount * 0.028;
      if (activeTool === 'antiseptic') offset = 0.14 - pressAmount * 0.02;
      if (activeTool === 'lancet' || activeTool === 'scalpel') offset = 0.055 - pressAmount * 0.048;
      if (activeTool === 'gauze') offset = 0.024 - pressAmount * 0.02;

      targetPos.copy(hitPoint).addScaledVector(hitNormal, offset);
      targetQuat.setFromUnitVectors(zAxis, hitNormal);
      const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.26, 0.16, 0));
      targetQuat.multiply(tilt);

      root.position.lerp(targetPos, Math.min(1, dt * 28));
      root.quaternion.slerp(targetQuat, Math.min(1, dt * 24));

      if (activeTool === 'vacuum') {
        const ringMat = models.vacuum.userData.ringMat;
        if (ringMat) ringMat.emissiveIntensity = isPressing ? 1.25 + Math.sin(time * 24) * 0.45 : 0.35;
      } else if (activeTool === 'tweezers') {
        const pinch = pressAmount * 0.052;
        models.tweezers.userData.armPivotL.rotation.y = -pinch;
        models.tweezers.userData.armPivotR.rotation.y = pinch;
      } else if (activeTool === 'gel') {
        const gelDrop = models.gel.userData.gelDrop;
        if (gelDrop) {
          const squish = 1 + pressAmount * 0.16;
          gelDrop.scale.set(squish, squish, 1 - pressAmount * 0.25);
        }
      }
    } else {
      root.visible = false;
    }
  };

  return {
    root,
    setTool,
    getTool: () => activeTool,
    update,
  };
}
