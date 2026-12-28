import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createClientFace } from './faceBuilder.js';
import { createToolRig, TOOL_META } from './tools3d.js';
import { BlemishSystem } from './pimples.js';
import { spaAudio } from './audio.js';

// ---------- Scene & Renderer ----------
const wrap = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();

// HDR-style studio reflections for realistic stainless steel tools, wet blood & skin pores
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.52;

const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.05, 40);
camera.position.set(0, 0.08, 3.65);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minDistance = 0.95; // true macro zoom right into pores!
controls.maxDistance = 5.2;
controls.minPolarAngle = Math.PI * 0.22;
controls.maxPolarAngle = Math.PI * 0.74;
controls.minAzimuthAngle = -Math.PI * 0.5;
controls.maxAzimuthAngle = Math.PI * 0.5;
controls.mouseButtons = {
  LEFT: null,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.ROTATE,
};
controls.target.set(0, -0.04, 0.22);
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Clinical Macro Lighting ----------
const hemi = new THREE.HemisphereLight(0xfffcf6, 0xbec8c1, 0.56);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.75);
keyLight.position.set(2.5, 2.4, 2.9);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xd8e8ee, 0.38);
fillLight.position.set(-2.8, 0.8, 2.0);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffe2c7, 0.68);
rimLight.position.set(0, 2.1, -2.5);
scene.add(rimLight);

// ---------- Tool Rig ----------
const toolRig = createToolRig();
scene.add(toolRig.root);

// ---------- Camera Presets ----------
const CAM_PRESETS = {
  front: { pos: new THREE.Vector3(0, 0.1, 4.1), target: new THREE.Vector3(0, -0.02, 0.2) },
  left: { pos: new THREE.Vector3(-1.45, -0.06, 1.75), target: new THREE.Vector3(-0.28, -0.14, 0.52) },
  right: { pos: new THREE.Vector3(1.45, -0.06, 1.75), target: new THREE.Vector3(0.28, -0.14, 0.52) },
  nose: { pos: new THREE.Vector3(0.0, -0.02, 1.48), target: new THREE.Vector3(0, -0.12, 0.78) },
  forehead: { pos: new THREE.Vector3(0, 0.62, 1.85), target: new THREE.Vector3(0, 0.44, 0.56) },
  chin: { pos: new THREE.Vector3(0, -0.76, 1.78), target: new THREE.Vector3(0, -0.64, 0.58) },
};
let camGoal = null;

// ---------- UI Refs ----------
const ui = {
  clientName: document.getElementById('client-name'),
  progress: document.getElementById('blemish-progress'),
  timer: document.getElementById('session-timer'),
  bleedBadge: document.getElementById('bleed-badge'),
  bleedCount: document.getElementById('bleed-count'),
  satValue: document.getElementById('sat-value'),
  satStars: document.getElementById('sat-stars'),
  satFill: document.getElementById('sat-fill'),
  painFill: document.getElementById('pain-fill'),
  painText: document.getElementById('pain-text'),
  painVignette: document.getElementById('pain-vignette'),
  whisperLayer: document.getElementById('whisper-layer'),
  tooltip: document.getElementById('blemish-tooltip'),
  ttName: document.getElementById('tt-name'),
  ttMeta: document.getElementById('tt-meta'),
  ttBarFill: document.getElementById('tt-bar-fill'),
  toolHint: document.getElementById('tool-hint-pill'),
  btnMute: document.getElementById('btn-mute'),
  btnAmbient: document.getElementById('btn-ambient'),
  btnNewSkin: document.getElementById('btn-new-skin'),
  btnFinish: document.getElementById('btn-finish'),
  summaryModal: document.getElementById('summary-modal'),
  summaryTitle: document.getElementById('summary-title'),
  summaryStars: document.getElementById('summary-stars'),
  summaryScore: document.getElementById('summary-score'),
  summaryQuote: document.getElementById('summary-quote'),
  statCleared: document.getElementById('stat-cleared'),
  statClean: document.getElementById('stat-clean'),
  statBleeds: document.getElementById('stat-bleeds'),
  statSoothed: document.getElementById('stat-soothed'),
  statTime: document.getElementById('stat-time'),
  btnKeepWorking: document.getElementById('btn-keep-working'),
  btnNextClient: document.getElementById('btn-next-client'),
};

// ---------- Session State ----------
let client = null;
let blemishSys = null;
let clientSeed = Math.floor(Math.random() * 100);
let session = {
  satisfaction: 100,
  pain: 0,
  cleanPops: 0,
  bleeds: 0,
  treated: 0,
  elapsed: 0,
  finished: false,
  lastWhisperAt: 0,
  lastPainAt: 0,
};

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getStars(sat) {
  if (sat >= 90) return '★★★★★';
  if (sat >= 75) return '★★★★☆';
  if (sat >= 55) return '★★★☆☆';
  if (sat >= 35) return '★★☆☆☆';
  return '★☆☆☆☆';
}

function spawnWhisper(text, kind, x, y) {
  const now = performance.now();
  if (now - session.lastWhisperAt < 380 && kind !== 'pain') return;
  session.lastWhisperAt = now;
  const el = document.createElement('div');
  el.className = `whisper ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y - 18}px`;
  ui.whisperLayer.appendChild(el);
  setTimeout(() => el.remove(), 1450);
}

function addPain(amount, blemish, faceUV, x, y, message) {
  const now = performance.now();
  session.pain = Math.min(100, session.pain + amount);
  session.satisfaction = Math.max(0, session.satisfaction - amount * 0.5);

  const side = blemish ? Math.sign(blemish.localPos.x || 0) : (faceUV ? (faceUV.x < 0.25 ? -1 : 1) : 0);
  client.triggerWince(Math.min(1.0, 0.55 + amount / 24), side);
  ui.painVignette.style.opacity = String(Math.min(0.88, session.pain / 92));

  if (faceUV) {
    client.skinTex.paintRedness(faceUV, 0.9, 0.14);
  }

  if (now - session.lastPainAt > 440) {
    session.lastPainAt = now;
    spaAudio.playOuch();
    if (blemish) {
      if (!blemish.bleeding) {
        blemish.bleeding = true;
        blemish.bloodAmount = 1.0;
        session.bleeds += 1;
      } else {
        blemish.bloodAmount = Math.min(2.0, blemish.bloodAmount + 0.4);
      }
      blemishSys.spawnBloodRivulet(blemish, 2);
      client.skinTex.paintRedness(blemish.uv, 1.25, 0.34);
    }
    spawnWhisper(message || 'Ouch! Wrong tool.', 'pain', x, y);
  }
}

function updateHUD() {
  const { cleared, total } = blemishSys.getProgress();
  ui.progress.textContent = `${cleared} / ${total} cleared`;
  ui.timer.textContent = formatTime(session.elapsed);

  const satRounded = Math.round(session.satisfaction);
  ui.satValue.textContent = `${satRounded}%`;
  ui.satStars.textContent = getStars(satRounded);
  ui.satFill.style.width = `${satRounded}%`;

  if (satRounded >= 75) {
    ui.satFill.style.background = 'linear-gradient(90deg, #5c8a72, #7fb696)';
  } else if (satRounded >= 45) {
    ui.satFill.style.background = 'linear-gradient(90deg, #d9a038, #e6c26b)';
  } else {
    ui.satFill.style.background = 'linear-gradient(90deg, #b52430, #e05c5c)';
  }

  ui.painFill.style.width = `${Math.round(session.pain)}%`;
  if (session.pain > 60) {
    ui.painText.textContent = 'Sharp';
    ui.painText.style.color = '#b52430';
  } else if (session.pain > 26) {
    ui.painText.textContent = 'Tender';
    ui.painText.style.color = '#c77a24';
  } else {
    ui.painText.textContent = 'Calm';
    ui.painText.style.color = '#5c8a72';
  }

  const activeBleeds = blemishSys.getActiveBleedingCount();
  if (activeBleeds > 0) {
    ui.bleedBadge.classList.remove('hidden');
    ui.bleedCount.textContent = `${activeBleeds} bleeding · use Gauze (6)`;
  } else {
    ui.bleedBadge.classList.add('hidden');
  }
}

function showSummary() {
  session.finished = true;
  spaAudio.setVacuumActive(false);
  spaAudio.playComplete();

  const { cleared, total } = blemishSys.getProgress();
  const sat = Math.round(session.satisfaction);
  ui.summaryStars.textContent = getStars(sat);
  ui.summaryScore.textContent = `${sat}% Client Satisfaction`;

  if (sat >= 90) {
    ui.summaryTitle.textContent = 'Clean Clinical Finish';
    ui.summaryQuote.textContent = '“Incredibly gentle extraction. Skin feels completely reset.”';
  } else if (sat >= 70) {
    ui.summaryTitle.textContent = 'Solid Session';
    ui.summaryQuote.textContent = '“Great pore work overall, just a slight sting on one spot.”';
  } else if (sat >= 45) {
    ui.summaryTitle.textContent = 'A Little Rough';
    ui.summaryQuote.textContent = '“Pores are clearer, though there is a bit too much redness and bleeding.”';
  } else {
    ui.summaryTitle.textContent = 'Too Painful';
    ui.summaryQuote.textContent = '“Please use the proper instruments, gauze, and antiseptic next time.”';
  }

  ui.statCleared.textContent = `${cleared}/${total}`;
  ui.statClean.textContent = String(session.cleanPops);
  ui.statBleeds.textContent = String(session.bleeds);
  ui.statSoothed.textContent = String(session.treated);
  ui.statTime.textContent = formatTime(session.elapsed);
  ui.summaryModal.classList.remove('hidden');
}

function spawnClient(seed) {
  if (blemishSys) blemishSys.clearAll();
  if (client) {
    scene.remove(client.root);
    client.dispose();
  }

  client = createClientFace(seed);
  scene.add(client.root);
  blemishSys = new BlemishSystem(client.headPivot, client.headMesh, client.skinTex, client.carvePhysicalHole, scene);
  blemishSys.populate(36, seed, client.nostrilCenters);

  session = {
    satisfaction: 100,
    pain: 0,
    cleanPops: 0,
    bleeds: 0,
    treated: 0,
    elapsed: 0,
    finished: false,
    lastWhisperAt: 0,
    lastPainAt: 0,
  };

  ui.clientName.textContent = client.name;
  ui.summaryModal.classList.add('hidden');
  ui.painVignette.style.opacity = '0';
  camGoal = CAM_PRESETS.front;
  document.querySelectorAll('.cam-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.cam === 'front');
  });
  updateHUD();
}

spawnClient(clientSeed);

// ---------- Pointer & Input ----------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(-10, -10);
const pointerScreen = { x: 0, y: 0 };
let isPointerDown = false;
let isOrbiting = false;
let hoveredBlemish = null;
let lastMistAt = 0;

window.addEventListener('pointermove', (e) => {
  pointerScreen.x = e.clientX;
  pointerScreen.y = e.clientY;
  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  spaAudio.ensure();
  if (e.button === 2 || e.button === 1) {
    isOrbiting = true;
    wrap.classList.add('orbiting');
    camGoal = null;
    return;
  }
  if (e.button === 0 && !session.finished) {
    isPointerDown = true;
    const t = toolRig.getTool();
    if (t === 'tweezers') spaAudio.playClick(1350);
    if (t === 'extractor') spaAudio.playClick(780);
    if (t === 'vacuum') spaAudio.setVacuumActive(true);
    if (t === 'lancet' || t === 'scalpel') {
      spaAudio.playLancet();
      handleSharpTap(t);
    }
  }
});

window.addEventListener('pointerup', (e) => {
  if (e.button === 2 || e.button === 1) {
    isOrbiting = false;
    wrap.classList.remove('orbiting');
  }
  if (e.button === 0) {
    isPointerDown = false;
    spaAudio.setVacuumActive(false);
  }
});

function handleSharpTap(tool) {
  if (!hoveredBlemish || hoveredBlemish.cleared) return;
  const b = hoveredBlemish;

  if (tool === 'scalpel') {
    if (b.meta.requiresScalpel && !b.lanced) {
      b.lanced = true;
      client.skinTex.paintRedness(b.uv, 1.15, 0.22);
      blemishSys.spawnBloodRivulet(b, 1);
      b.bleeding = true;
      b.bloodAmount = 0.65;
      client.triggerWince(0.32, Math.sign(b.localPos.x || 0));
      spawnWhisper('Incision made — drain with Loop (3)', 'good', pointerScreen.x, pointerScreen.y);
    } else {
      // Scalpel on anything smaller than a cyst causes real bleeding & recoil!
      addPain(24, b, b.uv, pointerScreen.x, pointerScreen.y, 'Too sharp. Use Lancet or Loop.');
    }
    return;
  }

  // Lancet
  if (b.meta.requiresScalpel && !b.lanced) {
    addPain(12, b, b.uv, pointerScreen.x, pointerScreen.y, 'Deep cyst — use Scalpel (5)');
  } else if (b.meta.requiresLance && !b.lanced) {
    b.lanced = true;
    client.skinTex.paintRedness(b.uv, 0.85, 0.16);
    spawnWhisper('Opened cleanly — extract now', 'good', pointerScreen.x, pointerScreen.y);
  } else if (b.type === 'whitehead' && !b.lanced) {
    b.lanced = true;
    spawnWhisper('Nick made', 'good', pointerScreen.x, pointerScreen.y);
  } else {
    addPain(15, b, b.uv, pointerScreen.x, pointerScreen.y, 'Unnecessary poke — bleeding');
  }
}

// ---------- Tool Dock & Hotkeys ----------
function selectTool(name) {
  toolRig.setTool(name);
  spaAudio.setVacuumActive(false);
  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === name);
  });
  ui.toolHint.textContent = TOOL_META[name].hint;
}

document.querySelectorAll('.tool-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    spaAudio.ensure();
    spaAudio.playClick(950);
    selectTool(btn.dataset.tool);
  });
});

window.addEventListener('keydown', (e) => {
  const map = {
    '1': 'vacuum',
    '2': 'tweezers',
    '3': 'extractor',
    '4': 'lancet',
    '5': 'scalpel',
    '6': 'gauze',
    '7': 'antiseptic',
    '8': 'gel',
  };
  if (map[e.key]) selectTool(map[e.key]);
  if (e.key.toLowerCase() === 'm') ui.btnMute.click();
});

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.cam;
    if (!CAM_PRESETS[key]) return;
    camGoal = CAM_PRESETS[key];
    document.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

ui.btnMute.addEventListener('click', () => {
  spaAudio.ensure();
  const next = !spaAudio.muted;
  spaAudio.setMuted(next);
  ui.btnMute.textContent = next ? 'Audio Off' : 'Audio On';
  ui.btnMute.classList.toggle('muted', next);
});

ui.btnAmbient.addEventListener('click', () => {
  spaAudio.ensure();
  const on = spaAudio.toggleAmbient();
  ui.btnAmbient.textContent = on ? 'Ambience On' : 'Ambience Off';
  ui.btnAmbient.classList.toggle('muted', !on);
});

ui.btnNewSkin.addEventListener('click', () => {
  clientSeed += 1;
  spawnClient(clientSeed);
});

ui.btnFinish.addEventListener('click', showSummary);
ui.btnKeepWorking.addEventListener('click', () => {
  session.finished = false;
  ui.summaryModal.classList.add('hidden');
});
ui.btnNextClient.addEventListener('click', () => {
  clientSeed += 1;
  spawnClient(clientSeed);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Main Loop ----------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsedTime = clock.elapsedTime;

  if (!session.finished) session.elapsed += dt;

  if (camGoal) {
    camera.position.lerp(camGoal.pos, Math.min(1, dt * 5.2));
    controls.target.lerp(camGoal.target, Math.min(1, dt * 5.2));
    if (camera.position.distanceTo(camGoal.pos) < 0.02) camGoal = null;
  }
  controls.update();

  client.update(elapsedTime, dt);
  blemishSys.update(dt);

  if (session.pain > 0) {
    session.pain = Math.max(0, session.pain - dt * 10);
    ui.painVignette.style.opacity = String(Math.max(0, (session.pain - 15) / 108));
  }

  const activeBleeds = blemishSys.getActiveBleedingCount();
  if (activeBleeds > 0 && !session.finished) {
    session.satisfaction = Math.max(0, session.satisfaction - activeBleeds * dt * 0.42);
  }

  // Raycast face & blemishes
  raycaster.setFromCamera(pointerNDC, camera);
  const faceHits = raycaster.intersectObject(client.headMesh, false);
  const blemishHits = raycaster.intersectObjects(blemishSys.getHitMeshes(), false);
  hoveredBlemish = blemishHits.length > 0 ? blemishHits[0].object.userData.blemish : null;
  const activeFaceHit = faceHits.length > 0 ? faceHits[0] : null;

  if (activeFaceHit && !isOrbiting && !session.finished) {
    const worldNormal = activeFaceHit.face.normal.clone().transformDirection(client.headMesh.matrixWorld).normalize();
    toolRig.update(activeFaceHit.point, worldNormal, isPointerDown, elapsedTime, dt);
  } else {
    toolRig.update(null, null, false, elapsedTime, dt);
  }

  // Hover tooltip
  if (hoveredBlemish && !isOrbiting && !session.finished) {
    ui.tooltip.classList.remove('hidden');
    ui.tooltip.style.left = `${pointerScreen.x}px`;
    ui.tooltip.style.top = `${pointerScreen.y}px`;
    ui.ttName.textContent = hoveredBlemish.cleared
      ? (hoveredBlemish.bleeding ? 'Bleeding Pore' : hoveredBlemish.disinfected ? 'Clean Pore Crater' : 'Open Pore Crater')
      : hoveredBlemish.meta.name;

    if (hoveredBlemish.bleeding) {
      ui.ttMeta.textContent = 'Blot with Gauze (6)';
      ui.ttBarFill.style.width = `${Math.max(0, 100 - hoveredBlemish.bloodAmount * 60)}%`;
      ui.ttBarFill.style.background = '#e05c5c';
    } else if (hoveredBlemish.cleared) {
      ui.ttMeta.textContent = hoveredBlemish.disinfected ? 'Calm redness with Aloe Gel (8)' : 'Disinfect with Antiseptic (7)';
      ui.ttBarFill.style.width = `${Math.max(0, 100 - hoveredBlemish.redness * 90)}%`;
      ui.ttBarFill.style.background = '#73e3cf';
    } else if (hoveredBlemish.lanced) {
      ui.ttMeta.textContent = `Opened — extract with ${hoveredBlemish.meta.bestTools[0]}`;
      ui.ttBarFill.style.width = `${Math.round(hoveredBlemish.progress * 100)}%`;
      ui.ttBarFill.style.background = '#8ee0b4';
    } else {
      ui.ttMeta.textContent = hoveredBlemish.meta.hint;
      ui.ttBarFill.style.width = `${Math.round(hoveredBlemish.progress * 100)}%`;
      ui.ttBarFill.style.background = '#8ee0b4';
    }
  } else {
    ui.tooltip.classList.add('hidden');
  }

  // Active tool interactions
  if (isPointerDown && !isOrbiting && !session.finished && activeFaceHit) {
    const activeTool = toolRig.getTool();
    const uv = activeFaceHit.uv;

    if (activeTool === 'gauze' && uv) {
      // Wipe wet blood trails directly off the curved face!
      client.skinTex.wipeBloodAt(uv, 34);
      if (hoveredBlemish && hoveredBlemish.bleeding) {
        hoveredBlemish.bloodAmount = Math.max(0, hoveredBlemish.bloodAmount - dt * 1.65);
        if (hoveredBlemish.bloodAmount <= 0.02) {
          hoveredBlemish.bleeding = false;
          session.treated += 1;
          session.satisfaction = Math.min(100, session.satisfaction + 3.5);
          spawnWhisper('Blotted clean', 'calm', pointerScreen.x, pointerScreen.y);
        }
      }
    } else if (activeTool === 'antiseptic' && uv) {
      if (performance.now() - lastMistAt > 140) {
        lastMistAt = performance.now();
        const wn = activeFaceHit.face.normal.clone().transformDirection(client.headMesh.matrixWorld);
        blemishSys.spawnParticles(activeFaceHit.point, wn, 0xd8f4fa, 4, 0.45, true);
        spaAudio.playSoothe();
      }
      if (hoveredBlemish && hoveredBlemish.cleared && !hoveredBlemish.disinfected) {
        hoveredBlemish.disinfected = true;
        session.treated += 1;
        session.satisfaction = Math.min(100, session.satisfaction + 1.5);
        spawnWhisper('Disinfected', 'calm', pointerScreen.x, pointerScreen.y);
      }
    } else if (activeTool === 'gel' && uv) {
      // Calm painted redness back toward natural skin tone!
      client.skinTex.calmRednessAt(uv, 1.35);
      if (performance.now() - lastMistAt > 160) {
        lastMistAt = performance.now();
        const wn = activeFaceHit.face.normal.clone().transformDirection(client.headMesh.matrixWorld);
        blemishSys.spawnParticles(activeFaceHit.point, wn, 0x73e3cf, 2, 0.3, true);
        spaAudio.playSoothe();
      }
      if (hoveredBlemish) {
        hoveredBlemish.redness = Math.max(0, hoveredBlemish.redness - dt * 0.9);
        session.pain = Math.max(0, session.pain - dt * 22);
      }
    } else if (hoveredBlemish && !hoveredBlemish.cleared && activeTool !== 'lancet' && activeTool !== 'scalpel') {
      const b = hoveredBlemish;
      const isGoodTool = b.meta.bestTools.includes(activeTool);
      const needsOpen = b.meta.requiresLance && !b.lanced;

      if (needsOpen) {
        addPain(28 * dt, b, b.uv, pointerScreen.x, pointerScreen.y, b.meta.requiresScalpel ? 'Use Scalpel (5) first' : 'Use Lancet (4) first');
      } else if (!isGoodTool) {
        addPain(22 * dt, b, b.uv, pointerScreen.x, pointerScreen.y, `Wrong tool · ${b.meta.hint}`);
        b.progress += (dt / b.meta.duration) * 0.25;
      } else {
        b.progress += (dt / b.meta.duration) * (b.lanced ? 1.25 : 1.0);
        const shrink = 1 - b.progress * 0.28;
        b.coreGroup.scale.set(shrink, shrink, 1 + b.progress * 0.42);
        b.coreGroup.position.z = Math.sin(b.progress * Math.PI * 0.5) * 0.014;
      }

      if (b.progress >= 1 && !b.cleared) {
        b.cleared = true;
        b.coreGroup.visible = false;
        blemishSys.markExtracted(b); // leaves real recessed pore crater + lingering redness!

        const wp = b.mesh.getWorldPosition(new THREE.Vector3());
        const wn = b.localNormal.clone().transformDirection(client.headPivot.matrixWorld);
        blemishSys.spawnParticles(wp, wn, b.meta.extractColor, b.type === 'cyst' ? 14 : 8, 0.72, activeTool === 'vacuum');
        spaAudio.playPop(b.meta.popPitch);

        if (b.type === 'nosehair') {
          client.triggerWince(0.68, Math.sign(b.localPos.x || 0));
          session.pain = Math.min(100, session.pain + 14);
          spawnWhisper('Plucked! Eyes watering...', 'calm', pointerScreen.x, pointerScreen.y);
        } else if (!b.bleeding) {
          session.cleanPops += 1;
          session.satisfaction = Math.min(100, session.satisfaction + 1.2);
          spawnWhisper('Clean extraction', 'good', pointerScreen.x, pointerScreen.y);
        }

        const { cleared, total } = blemishSys.getProgress();
        if (cleared === total && total > 0) {
          setTimeout(() => {
            if (!session.finished) showSummary();
          }, 900);
        }
      }
    }
  }

  updateHUD();
  renderer.render(scene, camera);
}

animate();
