import * as THREE from 'three';
import { createDottedCharacterBot } from './dottedPortrait.js?v=20261226h';

export const TOUR_STOPS = [
  {
    id: 'tour-atrium',
    roomId: 'atrium',
    pct: 0,
    camPos: [0, 1.7, 5.2],
    yaw: 0,
    gesture: 'welcome',
    tone: 'warm',
    chime: 528,
    title: '0% · Welcome to Vinod’s 3D World',
    speech: 'Hey! Welcome inside Vinod’s interactive 3D studio! I’m your holographic guide, and I’m excited to take you through his entire journey—from zero to one hundred!'
  },
  {
    id: 'tour-stgi-a11y',
    roomId: 'enterprise',
    pct: 12,
    camPos: [-1.45, 1.7, -9.0],
    yaw: 0.45,
    gesture: 'pointLeft',
    tone: 'proud',
    chime: 554,
    title: '12% · STGI Senior UX & Federal Accessibility',
    speech: 'Starting in Corridor One at STGI, Vinod has led release-scale accessibility since twenty twenty-two—performing WCAG two point one AA, Section five-oh-eight, and Apple VoiceOver audits for USDA, DOD, Perkins, and ProsperUS Borrower.'
  },
  {
    id: 'tour-enablement',
    roomId: 'enterprise',
    pct: 24,
    camPos: [-0.2, 1.7, -11.4],
    yaw: 0.05,
    gesture: 'walk',
    tone: 'calm',
    chime: 587,
    title: '24% · Peak Design System & Enablement',
    speech: 'Look at the exploding glass matrix ahead—it represents his eighty-three-page accessibility playbooks, Figma Make design-to-code workflows, and over one hundred AI-assisted Clueso and Wagtail enablement assets.'
  },
  {
    id: 'tour-adp-temenos',
    roomId: 'enterprise',
    pct: 36,
    camPos: [1.45, 1.7, -9.0],
    yaw: -0.45,
    gesture: 'pointRight',
    tone: 'calm',
    chime: 622,
    title: '36% · ADP Compliance & Temenos Banking',
    speech: 'On your right is his enterprise FinTech track record—streamlining high-stakes payroll tax and wage garnishment workflows at ADP, alongside Customer three-sixty Admin Console and Loan modules at Temenos.'
  },
  {
    id: 'tour-extensions',
    roomId: 'pipeline',
    pct: 48,
    camPos: [-1.25, 1.7, -23.5],
    yaw: 0.36,
    gesture: 'pointLeft',
    tone: 'curious',
    chime: 659,
    title: '48% · Local-First Chrome Extensions',
    speech: 'Entering Corridor Two, we explore his zero-telemetry Manifest V3 Chrome extensions—PQC Alert for real-time quantum-safe security warnings, and LeanPrompt for in-browser LLM token trimming.'
  },
  {
    id: 'tour-apps',
    roomId: 'pipeline',
    pct: 60,
    camPos: [1.15, 1.7, -26.8],
    yaw: -0.34,
    gesture: 'pointRight',
    tone: 'curious',
    chime: 698,
    title: '60% · Five Active Pipeline Applications',
    speech: 'Across this hall sit five synced applications—Unplug Me on Android sixteen, iPad Class Studio for USB lecture recording, zerodha AI lab with Gaussian HMM and LightGBM, VeilGuard on-device auditor, and Zip Daily Puzzle.'
  },
  {
    id: 'tour-kpit-cad',
    roomId: 'spatial',
    pct: 72,
    camPos: [-1.35, 1.7, -40.2],
    yaw: 0.4,
    gesture: 'pointLeft',
    tone: 'proud',
    chime: 740,
    title: '72% · KPIT Electric Bus & 41 GrabCAD Models',
    speech: 'Corridor Three reveals Vinod’s industrial design roots—ranking Top five out of one hundred fifty-seven teams in KPIT’s Electric Bus contest, with forty-one SolidWorks, CATIA, and Rhino CAD models downloaded nearly six thousand times.'
  },
  {
    id: 'tour-vr-media',
    roomId: 'spatial',
    pct: 84,
    camPos: [1.2, 1.7, -43.8],
    yaw: -0.38,
    gesture: 'pointRight',
    tone: 'warm',
    chime: 784,
    title: '84% · Unity VR, AR HUD & AI Media Pipelines',
    speech: 'Here his spatial Unity VR environments meet automated Python and YouTube pipelines powering Chemistry Simplified and Global Shift Daily, Premiere and After Effects edits, and bilingual English-Kannada Suno experiments.'
  },
  {
    id: 'tour-edu',
    roomId: 'aboutme',
    pct: 92,
    camPos: [-1.05, 1.7, -56.4],
    yaw: 0.25,
    gesture: 'pointLeft',
    tone: 'warm',
    chime: 830,
    title: '92% · M.Des (IIITDMJ) & Engineering Roots',
    speech: 'We have arrived at Pavilion Four. Vinod holds a Master of Design from IIITDM Jabalpur, a Mechanical Engineering degree from VTU, and previously taught UX and ergonomics as guest faculty.'
  },
  {
    id: 'tour-finish',
    roomId: 'aboutme',
    pct: 100,
    camPos: [0.25, 1.7, -56.2],
    yaw: -0.1,
    gesture: 'celebrate',
    tone: 'warm',
    chime: 880,
    title: '100% · Grounded Systems & Walkthrough Complete',
    speech: 'That brings us to one hundred percent of the journey—rapid AI design velocity balanced with grounded patience from managing a farm. Feel free to walk around, click any card, or ask me a question anytime!'
  }
];

export const VR_ROOMS = [
  {
    id: 'atrium',
    num: '00',
    shortNav: 'Atrium',
    title: 'Home Atrium',
    subtitle: 'Arrival Rotunda · Holographic Host',
    camPos: [0, 1.7, 5.2],
    lookYaw: 0,
    zRange: [-6, 12],
    accent: '#38BDF8',
    hostCaption: 'Welcome to Vinod’s VR Studio. Drag to look, click glowing sculptures, or use the quick room navigator.'
  },
  {
    id: 'enterprise',
    num: '01',
    shortNav: 'Enterprise UX',
    title: 'Corridor I · Enterprise UX',
    subtitle: 'STGI A11y · ADP · Temenos',
    camPos: [0, 1.7, -9.2],
    lookYaw: 0,
    zRange: [-20, -6],
    accent: '#38BDF8',
    hostCaption: 'Corridor I highlights release-scale WCAG 2.1 AA audits at STGI, ADP compliance, and Temenos Customer 360.'
  },
  {
    id: 'pipeline',
    num: '02',
    shortNav: 'AI & Apps',
    title: 'Corridor II · AI & Apps',
    subtitle: '2 Extensions · 5 Pipeline Apps',
    camPos: [0, 1.7, -25.2],
    lookYaw: 0,
    zRange: [-36, -20],
    accent: '#7DD3FC',
    hostCaption: 'Corridor II houses your local-first extensions & apps. Click any card or quick chip to glide closer.'
  },
  {
    id: 'spatial',
    num: '03',
    shortNav: 'VR & Media',
    title: 'Corridor III · VR, CAD & Media',
    subtitle: 'Unity VR · GrabCAD · Video & Suno AI',
    camPos: [0, 1.7, -41.2],
    lookYaw: 0,
    zRange: [-52, -36],
    accent: '#F59E0B',
    hostCaption: 'Corridor III connects 41 CAD models, Unity VR scenes, automated YouTube pipelines, and EN/KN Suno stems.'
  },
  {
    id: 'aboutme',
    num: '04',
    shortNav: 'About Me',
    title: 'Pavilion IV · About Me & Roots',
    subtitle: 'M.Des IIITDMJ · Mechanical · Managing a Farm',
    camPos: [0, 1.7, -55.8],
    lookYaw: 0,
    zRange: [-75, -52],
    accent: '#D97757',
    hostCaption: 'Mechanical & M.Des engineering discipline balanced by patient perspective from managing a farm.'
  }
];

const VR_SKY_VERTEX_SHADER = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aSeed;

  uniform float uTime;
  uniform float uWalkSpeed;
  uniform float uYaw;
  uniform float uCamZ;
  uniform vec3 uCursorWorld;
  uniform float uCursorActive;
  uniform float uReducedMotion;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 pos = position;

    // Animatic drift + velocity streaming as user navigates the corridor
    if (uReducedMotion < 0.5) {
      float waveY = sin(uTime * 0.65 + aSeed * 12.56 + pos.z * 0.14) * 0.35;
      float waveX = cos(uTime * 0.45 + aSeed * 9.42 + uYaw * 1.8) * 0.28;
      pos.y += waveY;
      pos.x += waveX;

      // Relative endless Z stream wrap when walking fast
      float speedOffset = (uWalkSpeed * 3.2) * sin(aSeed * 6.283);
      pos.z += speedOffset;
    }

    // Cursor hover wave across the outer cosmic backdrop
    float cursorBoost = 0.0;
    if (uCursorActive > 0.5 && uReducedMotion < 0.5) {
      float dist = distance(pos, uCursorWorld);
      if (dist < 11.0 && dist > 0.05) {
        float f = pow(1.0 - dist / 11.0, 2.0);
        vec3 dir = normalize(pos - uCursorWorld);
        pos += dir * f * 1.45;
        cursorBoost = f;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float speedGlow = min(1.0, abs(uWalkSpeed) * 2.2);
    vAlpha = clamp(0.45 + speedGlow * 0.35 + cursorBoost * 0.45, 0.25, 1.0);
    gl_PointSize = clamp((aSize + speedGlow * 1.6 + cursorBoost * 2.8) * uPixelRatio * (28.0 / max(4.0, -mvPos.z)), 1.5, 22.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const VR_SKY_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = pow(smoothstep(0.5, 0.04, d), 1.6);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

function makePlaqueTexture({ eyebrow, title, body, badge = 'CLICK TO INSPECT', accent = '#38BDF8' }) {
  // 1024 x 640 (exact 1.6:1 aspect ratio matching 2.72 x 1.70 planes)
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1024, 640);
  grad.addColorStop(0, '#121a28');
  grad.addColorStop(1, '#090b10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 996, 612);

  ctx.fillStyle = accent;
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(eyebrow.toUpperCase(), 56, 84);

  ctx.fillStyle = '#F3F5F7';
  ctx.font = '700 50px "Space Grotesk", sans-serif';
  const words = title.split(' ');
  let line = '';
  let y = 160;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 900) {
      ctx.fillText(line, 56, y);
      line = w;
      y += 60;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 56, y);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 30px "Plus Jakarta Sans", sans-serif';
  let bodyY = y + 70;
  const bWords = body.split(' ');
  let bLine = '';
  let linesDrawn = 0;
  for (const bw of bWords) {
    const test = bLine ? `${bLine} ${bw}` : bw;
    if (ctx.measureText(test).width > 900) {
      if (linesDrawn < 4) {
        ctx.fillText(bLine, 56, bodyY);
        bodyY += 44;
        linesDrawn++;
      }
      bLine = bw;
    } else {
      bLine = test;
    }
  }
  if (bLine && linesDrawn < 4) ctx.fillText(bLine, 56, bodyY);

  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.fillRect(56, 526, 390, 58);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 526, 390, 58);
  ctx.fillStyle = '#F3F5F7';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(badge, 80, 563);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCaptionStripTexture({ eyebrow, title, body, accent = '#38BDF8' }) {
  // Dedicated 1024 x 320 (exact 3.2:1 aspect ratio matching width x (width/3.2) under-card plaques -> ZERO squashing)
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1024, 320);
  grad.addColorStop(0, '#101622');
  grad.addColorStop(1, '#090c12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 320);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 1008, 304);

  // Eyebrow
  ctx.fillStyle = accent;
  ctx.font = '700 23px "JetBrains Mono", monospace';
  ctx.fillText(eyebrow.toUpperCase().slice(0, 52), 40, 58);

  // Large legible single-line Title
  ctx.fillStyle = '#F3F5F7';
  ctx.font = '700 44px "Space Grotesk", sans-serif';
  let displayTitle = title;
  while (ctx.measureText(displayTitle).width > 940 && displayTitle.length > 8) {
    displayTitle = displayTitle.slice(0, -2) + '…';
  }
  ctx.fillText(displayTitle, 40, 124);

  // Two clean generous body lines max
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 27px "Plus Jakarta Sans", sans-serif';
  const words = (body || '').split(' ');
  let line1 = '';
  let line2 = '';
  let onSecond = false;
  for (const w of words) {
    if (!onSecond) {
      const test = line1 ? `${line1} ${w}` : w;
      if (ctx.measureText(test).width > 940) {
        onSecond = true;
        line2 = w;
      } else {
        line1 = test;
      }
    } else {
      const test2 = `${line2} ${w}`;
      if (ctx.measureText(test2).width <= 840) {
        line2 = test2;
      }
    }
  }
  if (line1) ctx.fillText(line1, 40, 186);
  if (line2) ctx.fillText(line2 + (words.length > 14 ? '…' : ''), 40, 226);

  // Action pill aligned bottom-left
  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.fillRect(40, 252, 270, 44);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 252, 270, 44);
  ctx.fillStyle = '#F3F5F7';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('CLICK TO INSPECT →', 60, 281);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class VRCorridorStage {
  constructor(canvas, { projects = [], pipeline = {}, profile = {} }, callbacks = {}) {
    this.canvas = canvas;
    this.projects = projects;
    this.pipeline = pipeline;
    this.profile = profile;
    this.callbacks = callbacks;
    this.disposed = false;

    this.reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    this.activeRoomId = 'atrium';

    this.camPos = new THREE.Vector3(0, 1.7, 5.2);
    this.prevCamZ = 5.2;
    this.targetCamPos = new THREE.Vector3(0, 1.7, 5.2);
    this.yaw = 0;
    this.targetYaw = 0;
    this.pitch = -0.02;
    this.targetPitch = -0.02;
    this.isAutoGliding = false;
    this.walkPhase = 0;

    this.keys = new Set();
    this.isDragging = false;
    this.dragDist = 0;
    this.lastPointer = { x: 0, y: 0 };

    this.exhibitEntries = [];
    this.interactiveMeshes = [];
    this.hoveredEntry = null;
    this.animatedObjects = [];
    this.parallaxRings = [];
    this.skyMaterial = null;
    this.uxMatrixSlabs = [];
    this.uxMatrixExploded = false;

    this.assistantBot = null;
    this.botTargetPos = new THREE.Vector3(1.55, 1.68, 1.85);
    this.tourActive = false;
    this.tourIndex = 0;
    this.tourTimer = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.skyPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 12);
    this.cursorWorld = new THREE.Vector3(0, 3, -12);
    this.textureLoader = new THREE.TextureLoader();

    try {
      this.initEngine();
      this.buildArchitecture();
      this.buildSculptures();
      this.buildExhibits();
      this.bindEvents();
      this.animate();
      this.emitRoomChange('atrium', true);
    } catch (err) {
      this.callbacks.onError?.(err?.message || 'Unable to launch VR Corridor mode.');
    }
  }

  initEngine() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#06080c');
    this.scene.fog = new THREE.FogExp2('#06080c', 0.022);

    this.camera = new THREE.PerspectiveCamera(58, w / Math.max(1, h), 0.1, 160);
    this.camera.position.copy(this.camPos);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);

    const hemi = new THREE.HemisphereLight('#cdeafe', '#0d1320', 0.95);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#f8fafc', 0.95);
    keyLight.position.set(5, 11, 8);
    this.scene.add(keyLight);

    const zoneLights = [
      { pos: [0, 3.6, 2], color: '#38BDF8', intensity: 2.6, dist: 18 },
      { pos: [0, 3.6, -12], color: '#38BDF8', intensity: 2.8, dist: 18 },
      { pos: [0, 3.6, -29], color: '#7DD3FC', intensity: 2.8, dist: 20 },
      { pos: [0, 3.6, -45], color: '#F59E0B', intensity: 3.1, dist: 20 },
      { pos: [0, 3.8, -60], color: '#D97757', intensity: 3.2, dist: 22 }
    ];
    for (const zl of zoneLights) {
      const pLight = new THREE.PointLight(zl.color, zl.intensity, zl.dist, 1.5);
      pLight.position.set(...zl.pos);
      this.scene.add(pLight);
    }
  }

  buildArchitecture() {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 86),
      new THREE.MeshStandardMaterial({
        color: '#0b0e14',
        roughness: 0.28,
        metalness: 0.68
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -28);
    this.scene.add(floor);

    const grid = new THREE.GridHelper(86, 44, '#24476e', '#111826');
    grid.position.set(0, 0.01, -28);
    this.scene.add(grid);

    [-1.45, 1.45].forEach((x) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.012, 74),
        new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.34 })
      );
      strip.position.set(x, 0.016, -28);
      this.scene.add(strip);
    });

    const archPositions = [
      { z: 1.5, color: '#38BDF8' },
      { z: -6, color: '#38BDF8' },
      { z: -13, color: '#38BDF8' },
      { z: -20, color: '#7DD3FC' },
      { z: -28, color: '#7DD3FC' },
      { z: -36, color: '#F59E0B' },
      { z: -44, color: '#F59E0B' },
      { z: -52, color: '#D97757' },
      { z: -62, color: '#D97757' }
    ];

    const colGeo = new THREE.BoxGeometry(0.2, 4.5, 0.2);
    const beamGeo = new THREE.BoxGeometry(9.0, 0.16, 0.2);
    const stripGeo = new THREE.BoxGeometry(0.045, 4.3, 0.045);

    archPositions.forEach(({ z, color }) => {
      const darkMat = new THREE.MeshStandardMaterial({ color: '#141a26', roughness: 0.4, metalness: 0.72 });
      const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 });

      [-4.4, 4.4].forEach((x) => {
        const col = new THREE.Mesh(colGeo, darkMat);
        col.position.set(x, 2.25, z);
        this.scene.add(col);

        const strip = new THREE.Mesh(stripGeo, glowMat);
        strip.position.set(x + (x < 0 ? 0.12 : -0.12), 2.2, z);
        this.scene.add(strip);
      });

      const beam = new THREE.Mesh(beamGeo, darkMat);
      beam.position.set(0, 4.5, z);
      this.scene.add(beam);

      const topStrip = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.03, 0.04),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 })
      );
      topStrip.position.set(0, 4.4, z);
      this.scene.add(topStrip);
    });

    // Animatic Parallax Wireframe Rings Surrounding Outer Corridor Space
    const ringZones = [
      { z: -10, radius: 13.5, color: '#38BDF8', tilt: 0.18 },
      { z: -26, radius: 14.5, color: '#7DD3FC', tilt: -0.22 },
      { z: -42, radius: 15.0, color: '#F59E0B', tilt: 0.24 },
      { z: -58, radius: 16.0, color: '#D97757', tilt: -0.16 }
    ];
    ringZones.forEach((rz, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rz.radius, 0.04, 12, 128),
        new THREE.MeshBasicMaterial({ color: rz.color, transparent: true, opacity: 0.22 })
      );
      ring.position.set(0, 2.2, rz.z);
      ring.rotation.x = rz.tilt;
      ring.rotation.y = idx * 0.4;
      this.scene.add(ring);
      this.parallaxRings.push({ mesh: ring, baseTilt: rz.tilt, dir: idx % 2 === 0 ? 1 : -1 });
    });

    // Animatic Navigation-Reactive Sky & Background Shader Particles (2,600 motes)
    const count = 2600;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);

    const cCyan = new THREE.Color('#38BDF8');
    const cSky = new THREE.Color('#7DD3FC');
    const cAmber = new THREE.Color('#F59E0B');
    const cTerra = new THREE.Color('#D97757');
    const cIce = new THREE.Color('#F3F5F7');

    for (let i = 0; i < count; i++) {
      const z = 14 - Math.random() * 94;
      // Wide flanking star field + overhead dome outside main corridor floor
      const angle = Math.random() * Math.PI * 2;
      const dist = 5.2 + Math.pow(Math.random(), 0.7) * 22;
      pos[i * 3] = Math.cos(angle) * dist;
      pos[i * 3 + 1] = Math.max(-2.5, Math.sin(angle) * dist * 0.58 + 3.2);
      pos[i * 3 + 2] = z;

      const paletteCol = z < -50 ? cTerra : z < -35 ? cAmber : z < -18 ? cSky : i % 4 === 0 ? cIce : cCyan;
      col[i * 3] = paletteCol.r;
      col[i * 3 + 1] = paletteCol.g;
      col[i * 3 + 2] = paletteCol.b;
      size[i] = 1.6 + Math.random() * 3.2;
      seed[i] = Math.random();
    }

    const skyGeo = new THREE.BufferGeometry();
    skyGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    skyGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    skyGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    skyGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

    this.skyMaterial = new THREE.ShaderMaterial({
      vertexShader: VR_SKY_VERTEX_SHADER,
      fragmentShader: VR_SKY_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uWalkSpeed: { value: 0 },
        uYaw: { value: 0 },
        uCamZ: { value: 5.2 },
        uCursorWorld: { value: this.cursorWorld },
        uCursorActive: { value: 0 },
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      }
    });

    const skyPoints = new THREE.Points(skyGeo, this.skyMaterial);
    this.scene.add(skyPoints);
  }

  makePedestal(x, z, color = '#38BDF8') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.78, 0.12, 32),
      new THREE.MeshStandardMaterial({ color: '#141a25', roughness: 0.35, metalness: 0.8 })
    );
    base.position.set(x, 0.06, z);
    this.scene.add(base);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.82, 36),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.13, z);
    this.scene.add(ring);
    return ring;
  }

  buildSculptures() {
    // 00 ATRIUM / MOBILE ESCORT: Photorealistic Unified 3D Dotted Studio Character
    this.assistantBot = createDottedCharacterBot('./assets/flow-host/vinod_real_studio.jpg', {
      gridW: 148,
      gridH: 176,
      scale: 0.92
    });
    this.assistantBot.group.position.copy(this.botTargetPos);
    this.assistantBot.hitProxy.userData = {
      label: 'Vinod 3D Digital Guide · Click for summary & intro',
      onToggleSculpture: () => {
        const moods = ['welcome', 'pointRight', 'celebrate', 'pointLeft'];
        const pick = moods[Math.floor(Math.random() * moods.length)];
        this.assistantBot.setGesture(pick, 1.0);
        this.callbacks.onAssistantClick?.();
      }
    };
    this.interactiveMeshes.push(this.assistantBot.hitProxy);
    this.scene.add(this.assistantBot.group);
    this.makePedestal(2.38, 1.65, '#38BDF8');

    // 01 CORRIDOR I CENTERPIECE: Interactive Explodable Glass UX Matrix Slabs (z = -14.2)
    this.makePedestal(0, -14.2, '#38BDF8');
    const matrixGroup = new THREE.Group();
    matrixGroup.position.set(0, 1.35, -14.2);
    for (let i = 0; i < 4; i++) {
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.62, 0.035),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? '#38BDF8' : '#818CF8',
          emissive: i % 2 === 0 ? '#0c4a6e' : '#312e81',
          transparent: true,
          opacity: 0.78,
          roughness: 0.2
        })
      );
      slab.position.z = (i - 1.5) * 0.12;
      slab.userData = {
        label: 'Peak Design System Matrix · Click to explode/collapse layers',
        baseZ: slab.position.z,
        idx: i,
        onToggleSculpture: () => {
          this.uxMatrixExploded = !this.uxMatrixExploded;
          this.callbacks.onSculpturePulse?.(
            this.uxMatrixExploded
              ? 'Expanded Peak Design System tokens & WCAG contrast layers.'
              : 'Collapsed Peak Design System matrix cube.'
          );
        }
      };
      this.uxMatrixSlabs.push(slab);
      this.interactiveMeshes.push(slab);
      matrixGroup.add(slab);
    }
    this.scene.add(matrixGroup);
    this.animatedObjects.push({ mesh: matrixGroup, baseY: 1.35, phase: 0.6, spin: 0.35 });

    // 02 CORRIDOR II CENTERPIECE: 7-Satellite Pipeline Constellation Mobile (z = -29)
    this.makePedestal(0, -29.0, '#7DD3FC');
    const mobGroup = new THREE.Group();
    mobGroup.position.set(0, 1.5, -29.0);
    const coreOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshStandardMaterial({ color: '#7DD3FC', emissive: '#0284c7', roughness: 0.25 })
    );
    coreOrb.userData = {
      label: 'Local-First Build Constellation (7 Synced Apps) · Click to spin',
      onToggleSculpture: () => {
        mobGroup.rotation.y += 1.2;
        this.callbacks.onSculpturePulse?.('Pulsed 7-build Local-First Constellation.');
      }
    };
    this.interactiveMeshes.push(coreOrb);
    mobGroup.add(coreOrb);

    const satColors = ['#38BDF8', '#7DD3FC', '#F59E0B', '#34D399', '#818CF8', '#FBBF24', '#F3F5F7'];
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const sat = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 16, 16),
        new THREE.MeshBasicMaterial({ color: satColors[i] })
      );
      sat.position.set(Math.cos(angle) * 0.72, Math.sin(angle * 2) * 0.2, Math.sin(angle) * 0.72);
      mobGroup.add(sat);
    }
    this.scene.add(mobGroup);
    this.animatedObjects.push({ mesh: mobGroup, baseY: 1.5, phase: 1.4, spin: 0.55 });

    // 03 CORRIDOR III CENTERPIECE: Interactive Polyhedron Resonance Sculpture (z = -44.8)
    this.makePedestal(0, -44.8, '#F59E0B');
    const crystal = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.68, 1),
      new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: '#92400e',
        wireframe: true,
        roughness: 0.2
      })
    );
    crystal.position.set(0, 1.55, -44.8);
    crystal.userData = {
      label: 'Spatial XR & Audio Resonance Core · Click to pulse frequency',
      onToggleSculpture: () => {
        crystal.rotation.y += 1.4;
        crystal.scale.setScalar(1.18);
        setTimeout(() => crystal.scale.setScalar(1), 240);
        this.callbacks.onSculpturePulse?.('Triggered Spatial XR & EN/KN Audio Resonance pulse.');
      }
    };
    this.interactiveMeshes.push(crystal);
    this.scene.add(crystal);
    this.animatedObjects.push({ mesh: crystal, baseY: 1.55, phase: 1.2, spin: 0.65 });

    // 04 PAVILION IV CENTERPIECE: Precision Mechanical CAD & Topographic Gyro (z = -58.8)
    const rootSculpture = new THREE.Group();
    rootSculpture.position.set(0, 1.25, -58.8);
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.032, 16, 64),
      new THREE.MeshStandardMaterial({ color: '#D97757', emissive: '#7c2d12', roughness: 0.3 })
    );
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.025, 14, 48),
      new THREE.MeshStandardMaterial({ color: '#E6B17A', emissive: '#78350f', roughness: 0.25 })
    );
    innerRing.rotation.x = Math.PI * 0.35;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 1),
      new THREE.MeshStandardMaterial({ color: '#F3F5F7', wireframe: true })
    );
    outerRing.userData = {
      label: 'Engineering & Grounded Systems Core · Click to rotate',
      onToggleSculpture: () => {
        rootSculpture.rotation.y += 1.1;
        this.callbacks.onSculpturePulse?.('Mechanical CAD & Grounded Systems craft.');
      }
    };
    this.interactiveMeshes.push(outerRing);
    rootSculpture.add(outerRing, innerRing, core);
    this.scene.add(rootSculpture);
    this.makePedestal(0, -58.8, '#D97757');
    this.animatedObjects.push({ mesh: rootSculpture, baseY: 1.25, phase: 2.0, spin: 0.3 });
  }

  addExhibitFrame({
    roomId,
    x,
    y = 2.02,
    z,
    rotY = 0,
    width = 2.6,
    height = 1.5,
    texPath,
    plaque,
    action,
    accent = '#38BDF8',
    label
  }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    const floorSpot = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 32),
      new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
    );
    floorSpot.rotation.x = -Math.PI / 2;
    floorSpot.position.set(x, 0.02, z);
    this.scene.add(floorSpot);

    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.16, height + 0.16, 0.09),
      new THREE.MeshStandardMaterial({ color: '#101622', roughness: 0.35, metalness: 0.78 })
    );
    group.add(frameMesh);

    const rimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.22, height + 0.22, 0.045),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.3 })
    );
    rimMesh.position.z = -0.02;
    group.add(rimMesh);

    let mat;
    if (texPath) {
      const tex = this.textureLoader.load(texPath);
      tex.colorSpace = THREE.SRGBColorSpace;
      mat = new THREE.MeshBasicMaterial({ map: tex });
    } else if (plaque) {
      const tex = makePlaqueTexture({ ...plaque, accent });
      mat = new THREE.MeshBasicMaterial({ map: tex });
    } else {
      mat = new THREE.MeshBasicMaterial({ color: '#172030' });
    }

    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    screenMesh.position.z = 0.05;

    const entry = {
      roomId,
      group,
      rimMesh,
      floorSpot,
      baseY: y,
      basePos: new THREE.Vector3(x, y, z),
      rotY,
      hoverProgress: 0,
      isHovered: false,
      title: plaque?.title || label || 'Exhibit',
      label: label || plaque?.title || 'Inspect Exhibit',
      action
    };

    screenMesh.userData = { entry, action, label: entry.label };
    this.interactiveMeshes.push(screenMesh);
    group.add(screenMesh);

    // Un-squashed 3.2:1 proportional gallery caption strip cleanly below image frames
    if (texPath && plaque?.title) {
      const stripW = width * 0.98;
      const stripH = stripW / 3.2; // exact 3.2:1 ratio matching 1024x320 canvas!
      const labelTex = makeCaptionStripTexture({
        eyebrow: plaque.eyebrow || 'EXHIBIT',
        title: plaque.title,
        body: plaque.body || '',
        accent
      });
      const captionBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(stripW, stripH),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      captionBoard.position.set(0, -(height / 2 + stripH / 2 + 0.14), 0.045);
      captionBoard.userData = { entry, action, label: entry.label };
      this.interactiveMeshes.push(captionBoard);
      group.add(captionBoard);
    }

    this.exhibitEntries.push(entry);
    this.scene.add(group);
    return group;
  }

  buildExhibits() {
    // 00 WELCOME ATRIUM
    this.addExhibitFrame({
      roomId: 'atrium',
      x: -1.65,
      y: 1.42,
      z: 1.55,
      rotY: 0.28,
      width: 2.42,
      height: 1.52,
      plaque: {
        eyebrow: '00 · WELCOME ATRIUM',
        title: 'Vinod N — Spatial Studio',
        body: 'Walk through 4 curated corridors: Enterprise A11y, Local-First AI Pipeline, VR/CAD Media, and Grounded Roots.',
        badge: 'JUMP TO ABOUT ME →'
      },
      action: { type: 'room', roomId: 'aboutme' },
      accent: '#38BDF8',
      label: 'Welcome Atrium · Jump to About Me'
    });

    // 01 CORRIDOR I · ENTERPRISE UX & ACCESSIBILITY
    this.addExhibitFrame({
      roomId: 'enterprise',
      x: -3.25,
      y: 1.95,
      z: -11.2,
      rotY: 0.62,
      width: 2.72,
      height: 1.7,
      plaque: {
        eyebrow: 'CORRIDOR 01 · STGI SENIOR UX',
        title: 'Federal Lending & WCAG AA Audits',
        body: 'VoiceOver + Chrome audits for USDA, DOD, Perkins & ProsperUS Borrower powered by Peak Design System.',
        badge: 'OPEN CASE DEEP DIVE →'
      },
      action: { type: 'project', id: 'stgi-lending-accessibility' },
      accent: '#38BDF8',
      label: 'Federal Lending & WCAG AA'
    });

    this.addExhibitFrame({
      roomId: 'enterprise',
      x: 3.25,
      y: 1.95,
      z: -11.2,
      rotY: -0.62,
      width: 2.72,
      height: 1.7,
      plaque: {
        eyebrow: 'CORRIDOR 01 · ADP & TEMENOS',
        title: 'Tax Compliance & Admin Console 360',
        body: 'W2/W2C wage garnishments at ADP paired with omnichannel Campaign & T&C banking flows at Temenos.',
        badge: 'OPEN TEMENOS CASE →'
      },
      action: { type: 'project', id: 'temenos-customer360' },
      accent: '#818CF8',
      label: 'ADP & Temenos Console'
    });

    // 02 CORRIDOR II · AI & APP PIPELINE CONSTELLATION
    const pipeItems = [...(this.pipeline.extensions || []), ...(this.pipeline.apps || [])];
    const pipeSlots = [
      { x: -3.3, z: -25.0, rotY: 0.62 },
      { x: 3.3, z: -25.0, rotY: -0.62 },
      { x: -3.3, z: -29.0, rotY: 0.56 },
      { x: 3.3, z: -29.0, rotY: -0.56 },
      { x: -3.3, z: -33.0, rotY: 0.52 },
      { x: 3.3, z: -33.0, rotY: -0.52 }
    ];
    pipeItems.slice(0, pipeSlots.length).forEach((item, idx) => {
      const slot = pipeSlots[idx];
      const tex = item.thumbnail && item.thumbnail.endsWith('.jpg') ? item.thumbnail : null;
      this.addExhibitFrame({
        roomId: 'pipeline',
        x: slot.x,
        y: 2.05,
        z: slot.z,
        rotY: slot.rotY,
        width: tex ? 2.52 : 2.72,
        height: tex ? 1.42 : 1.7,
        texPath: tex,
        plaque: {
          eyebrow: `${item.group.toUpperCase()} · ${item.status}`,
          title: item.name,
          body: item.summary,
          badge: 'INSPECT SPEC SHEET →'
        },
        action: { type: 'pipeline', id: item.id },
        accent: item.accent || '#7DD3FC',
        label: item.shortLabel || item.name
      });
    });

    // 03 CORRIDOR III · SPATIAL VR, GRABCAD & AI MEDIA LAB
    this.addExhibitFrame({
      roomId: 'spatial',
      x: -3.25,
      y: 2.05,
      z: -42.5,
      rotY: 0.58,
      width: 2.6,
      height: 1.5,
      texPath: './assets/images/kpit_rath_bus.jpg',
      plaque: {
        eyebrow: 'TOP 5 / 157 TEAMS · KPIT EV',
        title: 'Rath Electric Transit',
        body: 'Aerodynamic EV fascia in SolidWorks, Rhino & KeyShot.',
        badge: 'OPEN 3D CASE STUDY →'
      },
      action: { type: 'project', id: 'kpit-electric-bus' },
      accent: '#F59E0B',
      label: 'KPIT Rath EV Bus'
    });

    this.addExhibitFrame({
      roomId: 'spatial',
      x: 3.25,
      y: 2.05,
      z: -42.5,
      rotY: -0.58,
      width: 2.6,
      height: 1.5,
      texPath: './assets/images/ux_ar_glass.jpg',
      plaque: {
        eyebrow: 'SPATIAL XR & UNITY VR',
        title: 'Unity VR & AR HUD',
        body: 'Immersive camera ergonomics & gaze navigation.',
        badge: 'OPEN VR ARCHITECTURE →'
      },
      action: { type: 'project', id: 'unity-vr-environment' },
      accent: '#38BDF8',
      label: 'Unity VR & AR HUD'
    });

    this.addExhibitFrame({
      roomId: 'spatial',
      x: -3.25,
      y: 2.05,
      z: -47.0,
      rotY: 0.52,
      width: 2.6,
      height: 1.5,
      texPath: './assets/pipeline/yt_pipeline.jpg',
      plaque: {
        eyebrow: 'AI VIDEO & AUDIO LAB',
        title: 'YouTube Auto + Suno AI',
        body: 'Chemistry Simplified, Global Shift Daily & EN/KN audio.',
        badge: 'INSPECT PIPELINE →'
      },
      action: { type: 'pipeline', id: 'python-youtube-api' },
      accent: '#F59E0B',
      label: 'YouTube Auto & Suno'
    });

    this.addExhibitFrame({
      roomId: 'spatial',
      x: 3.25,
      y: 2.05,
      z: -47.0,
      rotY: -0.52,
      width: 2.6,
      height: 1.5,
      texPath: './assets/images/cad_smart_luggage.jpg',
      plaque: {
        eyebrow: '41 GRABCAD MODELS · 5,976+ DOWNLOADS',
        title: 'Industrial CAD Shells',
        body: 'Ergonomic product shells, watch housings & modular builds.',
        badge: 'OPEN CAD BREAKDOWN →'
      },
      action: { type: 'project', id: 'smart-luggage-cad' },
      accent: '#F59E0B',
      label: 'Industrial CAD Lab'
    });

    // 04 PAVILION IV · ABOUT ME & FARM STEWARDSHIP (PRIVATE VILLAGE DETAILS OMITTED)
    this.addExhibitFrame({
      roomId: 'aboutme',
      x: -2.05,
      y: 2.05,
      z: -60.8,
      rotY: 0.24,
      width: 2.15,
      height: 2.15,
      texPath: './assets/images/vinod_portrait.jpg',
      plaque: {
        eyebrow: 'ABOUT VINOD N NAGABHUSHANA',
        title: 'M.Des · B.E. Mechanical',
        body: 'UX since 2008. Bridging digital AI systems with durable physical craft.',
        badge: 'VIEW TIMELINE & RESUME →'
      },
      action: { type: 'layer', layer: 'journey' },
      accent: '#D97757',
      label: 'Career Timeline & Bio'
    });

    this.addExhibitFrame({
      roomId: 'aboutme',
      x: 2.05,
      y: 1.95,
      z: -60.8,
      rotY: -0.24,
      width: 2.72,
      height: 1.7,
      plaque: {
        eyebrow: 'PAVILION 04 · GROUNDED ROOTS',
        title: 'Engineering & Managing a Farm',
        body: 'Mechanical engineering & IIITDMJ design precision grounded by patient stewardship managing a farm.',
        badge: 'EXIT TO REGULAR PORTFOLIO →'
      },
      action: { type: 'exit' },
      accent: '#E6B17A',
      label: 'Managing a Farm · Return'
    });
  }

  getRoomExhibits(roomId) {
    return this.exhibitEntries
      .filter((e) => e.roomId === roomId)
      .map((e, idx) => ({ index: idx, label: e.label, entry: e }));
  }

  jumpToRoom(roomId) {
    const room = VR_ROOMS.find((r) => r.id === roomId);
    if (!room) return;
    this.targetCamPos.set(...room.camPos);
    this.targetYaw = room.lookYaw || 0;
    this.targetPitch = -0.02;
    this.isAutoGliding = true;
    this.emitRoomChange(room.id, true);
    if (this.reducedMotion) {
      this.camPos.copy(this.targetCamPos);
      this.yaw = this.targetYaw;
      this.pitch = this.targetPitch;
      this.isAutoGliding = false;
    }
  }

  focusExhibitEntry(entry) {
    if (!entry) return;
    const normal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), entry.rotY);
    const standPoint = entry.basePos.clone().addScaledVector(normal, 2.75);
    this.targetCamPos.set(standPoint.x, 1.7, standPoint.z);
    this.clampPosition(this.targetCamPos);
    this.targetYaw = entry.rotY;
    this.targetPitch = -0.03;
    this.isAutoGliding = true;
  }

  focusExhibitByIndex(roomId, index) {
    const matches = this.exhibitEntries.filter((e) => e.roomId === roomId);
    const entry = matches[index];
    if (!entry) return;
    this.pauseTour();
    this.focusExhibitEntry(entry);
    if (entry.action && entry.action.type !== 'room' && entry.action.type !== 'exit') {
      this.callbacks.onExhibitSelect?.(entry.action);
    }
  }

  startTour(startIdx = 0) {
    this.tourActive = true;
    this.jumpToTourStop(startIdx);
  }

  pauseTour() {
    if (!this.tourActive) return;
    this.tourActive = false;
    this.callbacks.onTourStateChange?.({ active: false, index: this.tourIndex });
  }

  nextTourStop() {
    if (this.tourIndex >= TOUR_STOPS.length - 1) {
      this.tourActive = false;
      this.callbacks.onTourStateChange?.({ active: false, index: this.tourIndex, completed: true });
      return;
    }
    this.jumpToTourStop(this.tourIndex + 1);
  }

  advanceTourFromAudio() {
    if (!this.tourActive) return;
    if (this.tourIndex >= TOUR_STOPS.length - 1) {
      this.tourActive = false;
      this.callbacks.onTourStateChange?.({ active: false, index: this.tourIndex, completed: true });
      return;
    }
    this.jumpToTourStop(this.tourIndex + 1);
  }

  jumpToTourStop(index) {
    const stop = TOUR_STOPS[index];
    if (!stop) return;
    this.tourIndex = index;
    this.tourTimer = 0;
    this.targetCamPos.set(...stop.camPos);
    this.targetYaw = stop.yaw;
    this.targetPitch = -0.02;
    this.isAutoGliding = true;
    this.activeBotGesture = stop.gesture || 'welcome';
    this.assistantBot?.setGesture(this.activeBotGesture, 1.0);
    this.emitRoomChange(stop.roomId, true);
    this.callbacks.onTourStateChange?.({ active: this.tourActive, index, stop });
  }

  pulseAssistant(gesture = 'welcome') {
    this.activeBotGesture = gesture;
    this.assistantBot?.setGesture(gesture, 1.0);
  }
  nudgeStep(deltaZ = -3.0) {
    this.pauseTour();
    this.isAutoGliding = false;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.targetCamPos.addScaledVector(forward, -deltaZ);
    this.clampPosition(this.targetCamPos);
  }

  nudgeTurn(deltaYaw = 0.28) {
    this.pauseTour();
    this.isAutoGliding = false;
    this.targetYaw += deltaYaw;
  }

  emitRoomChange(roomId, announce = true) {
    this.activeRoomId = roomId;
    const room = VR_ROOMS.find((r) => r.id === roomId);
    if (room && announce) {
      this.callbacks.onRoomChange?.(room, this.getRoomExhibits(roomId));
    }
  }

  bindEvents() {
    this.onResize = () => {
      if (!this.renderer || !this.camera) return;
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h, false);
      if (this.skyMaterial) this.skyMaterial.uniforms.uPixelRatio.value = dpr;
    };
    window.addEventListener('resize', this.onResize);

    this.onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.pauseTour();
        this.keys.add(k);
        this.isAutoGliding = false;
      } else if (e.key === 'Escape') {
        this.callbacks.onRequestExit?.();
      }
    };
    this.onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.onPointerDown = (e) => {
      this.isDragging = true;
      this.dragDist = 0;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.isAutoGliding = false;
    };
    this.onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

      if (this.camera && this.skyMaterial) {
        this.skyPlane.constant = -(this.camPos.z - 16);
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        if (this.raycaster.ray.intersectPlane(this.skyPlane, this.cursorWorld)) {
          this.skyMaterial.uniforms.uCursorActive.value = 1.0;
        }
      }

      // Pass local cursor ray to 3D Dotted Character hologram so face dots ripple on hover!
      if (this.assistantBot && this.camera) {
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        const botPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -this.assistantBot.group.position.z);
        const pHit = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(botPlane, pHit)) {
          this.assistantBot.group.worldToLocal(pHit);
          this.assistantBot.material.uniforms.uPointerLocal.value.copy(pHit);
          this.assistantBot.material.uniforms.uPointerActive.value = 1.0;
        }
      }

      if (this.isDragging) {
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        this.dragDist += Math.hypot(dx, dy);
        this.lastPointer = { x: e.clientX, y: e.clientY };
        this.targetYaw += dx * 0.0034;
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * 0.0025, -0.55, 0.55);
      } else {
        this.updateHover(e.clientX, e.clientY);
      }
    };
    this.onPointerLeave = () => {
      if (this.skyMaterial) this.skyMaterial.uniforms.uCursorActive.value = 0.0;
    };
    this.onPointerUp = () => {
      if (this.isDragging && this.dragDist < 6) {
        this.triggerClick();
      }
      this.isDragging = false;
    };
    this.onWheel = (e) => {
      this.isAutoGliding = false;
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this.targetCamPos.addScaledVector(forward, -e.deltaY * 0.016);
      this.clampPosition(this.targetCamPos);
    };

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
  }

  clampPosition(vec) {
    vec.x = THREE.MathUtils.clamp(vec.x, -3.5, 3.5);
    vec.y = 1.7;
    vec.z = THREE.MathUtils.clamp(vec.z, -58.8, 6.8);
  }

  updateHover(clientX = 0, clientY = 0) {
    if (!this.camera) return;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    const topObj = hits[0]?.object || null;
    const entry = topObj?.userData?.entry || null;

    if (this.hoveredEntry && this.hoveredEntry !== entry) {
      this.hoveredEntry.isHovered = false;
    }
    this.hoveredEntry = entry;
    if (entry) entry.isHovered = true;

    const label = topObj?.userData?.label || entry?.label || '';
    this.callbacks.onHoverChange?.(label ? { label, x: clientX, y: clientY } : null);
    this.canvas.style.cursor = topObj ? 'pointer' : this.isDragging ? 'grabbing' : 'grab';
  }

  triggerClick() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    const topObj = hits[0]?.object;
    if (!topObj) return;

    if (topObj.userData?.onToggleSculpture) {
      topObj.userData.onToggleSculpture();
      return;
    }

    const entry = topObj.userData?.entry;
    const action = topObj.userData?.action || entry?.action;
    if (entry && action && action.type !== 'room' && action.type !== 'exit') {
      this.focusExhibitEntry(entry);
    }
    if (action) {
      this.callbacks.onExhibitSelect?.(action);
    }
  }

  animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this.animate());

    const speed = 0.145;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let moving = false;

    if (this.keys.has('w') || this.keys.has('arrowup')) {
      this.targetCamPos.addScaledVector(forward, speed);
      moving = true;
    }
    if (this.keys.has('s') || this.keys.has('arrowdown')) {
      this.targetCamPos.addScaledVector(forward, -speed);
      moving = true;
    }
    if (this.keys.has('a')) {
      this.targetCamPos.addScaledVector(right, -speed);
      moving = true;
    }
    if (this.keys.has('d')) {
      this.targetCamPos.addScaledVector(right, speed);
      moving = true;
    }
    if (this.keys.has('arrowleft')) this.targetYaw += 0.025;
    if (this.keys.has('arrowright')) this.targetYaw -= 0.025;

    this.clampPosition(this.targetCamPos);

    const posLerp = this.isAutoGliding ? 0.075 : 0.18;
    this.camPos.lerp(this.targetCamPos, this.reducedMotion ? 1 : posLerp);
    this.yaw += (this.targetYaw - this.yaw) * (this.reducedMotion ? 1 : 0.16);
    this.pitch += (this.targetPitch - this.pitch) * (this.reducedMotion ? 1 : 0.16);

    const walkDelta = this.camPos.z - this.prevCamZ;
    this.prevCamZ = this.camPos.z;

    if (this.isAutoGliding && this.camPos.distanceTo(this.targetCamPos) < 0.08) {
      this.isAutoGliding = false;
    }

    if (moving && !this.reducedMotion) {
      this.walkPhase += 0.18;
    }
    const bobOffset = moving && !this.reducedMotion ? Math.sin(this.walkPhase) * 0.028 : 0;

    this.camera.position.set(this.camPos.x, this.camPos.y + bobOffset, this.camPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    this.callbacks.onPositionUpdate?.({ x: this.camPos.x, z: this.camPos.z, yaw: this.yaw });

    const currentRoom = VR_ROOMS.find((r) => this.camPos.z >= r.zRange[0] && this.camPos.z < r.zRange[1]);
    if (currentRoom && currentRoom.id !== this.activeRoomId && !this.isAutoGliding) {
      this.emitRoomChange(currentRoom.id, true);
    }

    const t = performance.now() * 0.001;

    // Update animatic cosmic background shader uniforms
    if (this.skyMaterial) {
      this.skyMaterial.uniforms.uTime.value = t;
      this.skyMaterial.uniforms.uWalkSpeed.value = walkDelta * 4.5;
      this.skyMaterial.uniforms.uYaw.value = this.yaw;
      this.skyMaterial.uniforms.uCamZ.value = this.camPos.z;
    }

    // Parallax orbital corridor sky rings respond dynamically to navigation depth & yaw
    for (const r of this.parallaxRings) {
      r.mesh.rotation.z = (this.camPos.z * 0.04 + this.yaw * 0.5) * r.dir;
      r.mesh.rotation.y = Math.sin(t * 0.25) * 0.15 * r.dir;
    }

    for (const entry of this.exhibitEntries) {
      const dist = this.camPos.distanceTo(entry.basePos);
      const near = dist < 5.5 ? 1 - dist / 5.5 : 0;
      const targetH = entry.isHovered ? 1 : 0;
      entry.hoverProgress += (targetH - entry.hoverProgress) * (this.reducedMotion ? 1 : 0.16);

      const scale = 1 + entry.hoverProgress * 0.048;
      entry.group.scale.setScalar(scale);
      entry.group.position.y = entry.baseY + entry.hoverProgress * 0.09;
      if (entry.rimMesh) {
        entry.rimMesh.material.opacity = 0.28 + near * 0.3 + entry.hoverProgress * 0.48;
      }
      if (entry.floorSpot) {
        entry.floorSpot.material.opacity = 0.16 + near * 0.38 + entry.hoverProgress * 0.35;
      }
    }

    for (const slab of this.uxMatrixSlabs) {
      const targetZ = this.uxMatrixExploded ? (slab.userData.idx - 1.5) * 0.34 : slab.userData.baseZ;
      slab.position.z += (targetZ - slab.position.z) * (this.reducedMotion ? 1 : 0.12);
    }

    if (!this.reducedMotion) {
      for (const obj of this.animatedObjects) {
        obj.mesh.position.y = obj.baseY + Math.sin(t * 1.4 + obj.phase) * 0.055;
        if (obj.spin) obj.mesh.rotation.y += obj.spin * 0.01;
      }
    }

    // Update 3D Dotted Character Bot: stay clear on the opposite aisle rail & lip-sync live audio
    if (this.assistantBot) {
      if (this.camPos.z > 0.2) {
        this.botTargetPos.set(2.38, 1.24, 1.65);
      } else {
        const hoverX = this.hoveredEntry?.basePos?.x ?? 0;
        const pointRight = this.activeBotGesture === 'pointRight' || hoverX > 0.35;
        const safeSideX = pointRight ? -2.92 : 2.92;
        this.botTargetPos.set(safeSideX, 1.08, Math.max(-58.2, this.camPos.z - 4.45));
      }
      this.assistantBot.group.position.lerp(this.botTargetPos, this.reducedMotion ? 1 : 0.065);
      const lookAtAngle = Math.atan2(
        this.camPos.x - this.assistantBot.group.position.x,
        this.camPos.z - this.assistantBot.group.position.z
      );
      this.assistantBot.group.rotation.y += (lookAtAngle - this.assistantBot.group.rotation.y) * 0.08;
      this.assistantBot.setMouthLevel(this.callbacks.getSpeechLevel?.() || 0);
      this.assistantBot.update(t, 0.016);
    }

    // Safety fallback timer ONLY when voice is muted or speech takes > 18s cleanly (never cuts off active speech mid-clause)
    if (this.tourActive && !this.isAutoGliding) {
      this.tourTimer += 0.016;
      const limit = this.callbacks.isVoiceBlocking?.() ? 18.0 : 5.8;
      if (this.tourTimer > limit) {
        this.nextTourStop();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas?.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas?.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas?.removeEventListener('wheel', this.onWheel);
    this.renderer?.dispose();
  }
}
