import * as THREE from 'three';

export const VR_ROOMS = [
  {
    id: 'atrium',
    num: '00',
    title: 'Home Atrium',
    subtitle: 'Arrival Rotunda · Holographic Host',
    camPos: [0, 1.7, 5.2],
    lookYaw: 0,
    zRange: [-6, 12],
    accent: '#38BDF8',
    hostCaption: 'Welcome to Vinod’s VR Studio. Drag to look, click glowing sculptures, or hover any frame to inspect.'
  },
  {
    id: 'enterprise',
    num: '01',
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
    title: 'Corridor II · AI & Apps',
    subtitle: '2 Extensions · 5 Pipeline Apps',
    camPos: [0, 1.7, -25.2],
    lookYaw: 0,
    zRange: [-36, -20],
    accent: '#7DD3FC',
    hostCaption: 'Corridor II houses your local-first extensions & apps. Click any illuminated panel to fly closer and inspect.'
  },
  {
    id: 'spatial',
    num: '03',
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
    title: 'Pavilion IV · About Me & Orchard',
    subtitle: 'M.Des IIITDMJ · Mechanical · 4-Acre Orchard',
    camPos: [0, 1.7, -55.8],
    lookYaw: 0,
    zRange: [-75, -52],
    accent: '#D97757',
    hostCaption: 'At the horizon pavilion: Mechanical & M.Des roots grounded by 65 mango trees in Nimmakayalahalli.'
  }
];

function makePlaqueTexture({ eyebrow, title, body, badge = 'CLICK TO INSPECT', accent = '#38BDF8' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 768, 460);
  grad.addColorStop(0, '#111824');
  grad.addColorStop(1, '#090b10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 460);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 748, 440);

  ctx.fillStyle = accent;
  ctx.font = '600 21px "JetBrains Mono", monospace';
  ctx.fillText(eyebrow.toUpperCase(), 42, 62);

  ctx.fillStyle = '#F3F5F7';
  ctx.font = '700 40px "Space Grotesk", sans-serif';
  const words = title.split(' ');
  let line = '';
  let y = 122;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 680) {
      ctx.fillText(line, 42, y);
      line = w;
      y += 48;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 42, y);

  ctx.fillStyle = '#B8C4D9';
  ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
  let bodyY = y + 54;
  const bWords = body.split(' ');
  let bLine = '';
  let linesDrawn = 0;
  for (const bw of bWords) {
    const test = bLine ? `${bLine} ${bw}` : bw;
    if (ctx.measureText(test).width > 680) {
      if (linesDrawn < 4) {
        ctx.fillText(bLine, 42, bodyY);
        bodyY += 34;
        linesDrawn++;
      }
      bLine = bw;
    } else {
      bLine = test;
    }
  }
  if (bLine && linesDrawn < 4) ctx.fillText(bLine, 42, bodyY);

  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.fillRect(42, 378, 300, 44);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 378, 300, 44);
  ctx.fillStyle = '#F3F5F7';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(badge, 60, 406);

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
    this.targetCamPos = new THREE.Vector3(0, 1.7, 5.2);
    this.yaw = 0;
    this.targetYaw = 0;
    this.pitch = -0.02;
    this.targetPitch = -0.02;
    this.isAutoGliding = false;
    this.walkPhase = 0;

    this.keys = new Set();
    this.stepVelocity = 0;
    this.isDragging = false;
    this.dragDist = 0;
    this.lastPointer = { x: 0, y: 0 };

    this.exhibitEntries = [];
    this.interactiveMeshes = [];
    this.hoveredEntry = null;
    this.sculptureHandlers = [];
    this.animatedObjects = [];
    this.ambientMotes = null;
    this.uxMatrixSlabs = [];
    this.uxMatrixExploded = false;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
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
    this.scene.background = new THREE.Color('#07090d');
    this.scene.fog = new THREE.FogExp2('#07090d', 0.026);

    this.camera = new THREE.PerspectiveCamera(58, w / Math.max(1, h), 0.1, 150);
    this.camera.position.copy(this.camPos);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);

    // Balanced gallery lighting + dedicated corridor accent pools
    const hemi = new THREE.HemisphereLight('#cdeafe', '#0d1320', 0.9);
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
    // Obsidian reflective gallery walkway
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

    // Dual glowing aisle guide rails
    [-1.45, 1.45].forEach((x) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.012, 74),
        new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.34 })
      );
      strip.position.set(x, 0.016, -28);
      this.scene.add(strip);
    });

    // Architectural portal arches spanning Atrium to Pavilion IV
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

      // Overhead light bar underside
      const topStrip = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.03, 0.04),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 })
      );
      topStrip.position.set(0, 4.4, z);
      this.scene.add(topStrip);
    });

    // Ambient volumetric corridor motes (drifting particles down the hall)
    const moteCount = 1100;
    const motePos = new Float32Array(moteCount * 3);
    const moteCol = new Float32Array(moteCount * 3);
    const cCyan = new THREE.Color('#38BDF8');
    const cAmber = new THREE.Color('#F59E0B');
    const cTerra = new THREE.Color('#D97757');
    const cIce = new THREE.Color('#F3F5F7');

    for (let i = 0; i < moteCount; i++) {
      const z = 8 - Math.random() * 76;
      motePos[i * 3] = (Math.random() - 0.5) * 18;
      motePos[i * 3 + 1] = 0.25 + Math.random() * 7.5;
      motePos[i * 3 + 2] = z;

      const c = z < -50 ? cTerra : z < -35 ? cAmber : i % 3 === 0 ? cIce : cCyan;
      moteCol[i * 3] = c.r;
      moteCol[i * 3 + 1] = c.g;
      moteCol[i * 3 + 2] = c.b;
    }

    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    moteGeo.setAttribute('color', new THREE.BufferAttribute(moteCol, 3));
    this.ambientMotes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ size: 0.085, vertexColors: true, transparent: true, opacity: 0.72 })
    );
    this.scene.add(this.ambientMotes);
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
    // 00 ATRIUM: Holographic Google Flow Host + Gyroscope Accessibility Shield
    const hostTex = this.textureLoader.load('./assets/flow-host/host_act1.jpg');
    hostTex.colorSpace = THREE.SRGBColorSpace;
    const guideStand = new THREE.Group();
    guideStand.position.set(1.65, 1.55, 1.8);
    guideStand.rotation.y = -0.35;

    const avatarPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 1.18),
      new THREE.MeshBasicMaterial({ map: hostTex, transparent: true, opacity: 0.95 })
    );
    avatarPlane.userData = {
      label: 'Flow Character Guide · Click to visit About Me Pavilion',
      action: { type: 'room', roomId: 'aboutme' }
    };
    this.interactiveMeshes.push(avatarPlane);
    guideStand.add(avatarPlane);

    const gyroOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.02, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.78 })
    );
    guideStand.add(gyroOuter);
    this.scene.add(guideStand);
    this.makePedestal(1.65, 1.8, '#38BDF8');
    this.animatedObjects.push({ mesh: guideStand, baseY: 1.55, phase: 0, spin: 0.18 });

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
          opacity: 0.76,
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

    // 04 PAVILION IV CENTERPIECE: 65-Tree Nimmakayalahalli Orchard Topographic Disc (z = -58.8)
    const orchardBase = new THREE.Group();
    orchardBase.position.set(0, 0.95, -58.8);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.1, 36),
      new THREE.MeshStandardMaterial({ color: '#452418', roughness: 0.7 })
    );
    orchardBase.add(disc);
    const leafMat = new THREE.MeshBasicMaterial({ color: '#4ADE80' });
    const sandMat = new THREE.MeshBasicMaterial({ color: '#E6B17A' });
    for (let i = 0; i < 65; i++) {
      const row = Math.floor(i / 8);
      const col = i % 8;
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), i % 3 === 0 ? sandMat : leafMat);
      canopy.position.set((col - 3.5) * 0.2, 0.12 + Math.sin(col + row) * 0.025, (row - 4) * 0.19);
      orchardBase.add(canopy);
    }
    disc.userData = {
      label: '4-Acre Nimmakayalahalli Orchard · 65 Mango Trees & Drip Lattice',
      onToggleSculpture: () => {
        orchardBase.rotation.y += 0.9;
        this.callbacks.onSculpturePulse?.('Inspecting 65-tree Nimmakayalahalli Orchard water-systems relief.');
      }
    };
    this.interactiveMeshes.push(disc);
    this.scene.add(orchardBase);
    this.makePedestal(0, -58.8, '#D97757');
    this.animatedObjects.push({ mesh: orchardBase, baseY: 0.95, phase: 2.0, spin: 0.22 });
  }

  addExhibitFrame({ x, y = 1.9, z, rotY = 0, width = 2.6, height = 1.55, texPath, plaque, action, accent = '#38BDF8', label }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    // Floor spotlight halo directly beneath exhibit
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
      group,
      rimMesh,
      floorSpot,
      baseY: y,
      basePos: new THREE.Vector3(x, y, z),
      rotY,
      hoverProgress: 0,
      isHovered: false,
      label: label || plaque?.title || 'Inspect Exhibit',
      action
    };

    screenMesh.userData = { entry, action, label: entry.label };
    this.interactiveMeshes.push(screenMesh);
    group.add(screenMesh);

    if (texPath && plaque?.title) {
      const labelTex = makePlaqueTexture({
        eyebrow: plaque.eyebrow || 'EXHIBIT',
        title: plaque.title,
        body: plaque.body || '',
        badge: plaque.badge || 'CLICK TO INSPECT →',
        accent
      });
      const captionBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(width * 0.92, 0.56),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      captionBoard.position.set(0, -(height / 2 + 0.36), 0.04);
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
      x: -2.05,
      y: 1.65,
      z: 1.9,
      rotY: 0.36,
      width: 2.35,
      height: 1.45,
      plaque: {
        eyebrow: '00 · WELCOME ATRIUM',
        title: 'Vinod N — Spatial Studio',
        body: 'Walk through 4 curated corridors: Enterprise A11y, Local-First AI Pipeline, VR/CAD Media, and Rooted Systems.',
        badge: 'JUMP TO ABOUT ME →'
      },
      action: { type: 'room', roomId: 'aboutme' },
      accent: '#38BDF8',
      label: 'Welcome Atrium · Jump to About Me Pavilion'
    });

    // 01 CORRIDOR I · ENTERPRISE UX & ACCESSIBILITY
    this.addExhibitFrame({
      x: -3.25,
      y: 1.85,
      z: -11.2,
      rotY: 0.62,
      width: 2.7,
      height: 1.62,
      plaque: {
        eyebrow: 'CORRIDOR 01 · STGI SENIOR UX',
        title: 'Federal Lending & WCAG AA Audits',
        body: 'VoiceOver + Chrome audits for USDA, DOD, Perkins & ProsperUS Borrower powered by Peak Design System.',
        badge: 'OPEN CASE DEEP DIVE →'
      },
      action: { type: 'project', id: 'stgi-lending-accessibility' },
      accent: '#38BDF8',
      label: 'STGI Federal Lending & WCAG AA Audits'
    });

    this.addExhibitFrame({
      x: 3.25,
      y: 1.85,
      z: -11.2,
      rotY: -0.62,
      width: 2.7,
      height: 1.62,
      plaque: {
        eyebrow: 'CORRIDOR 01 · ADP & TEMENOS',
        title: 'Tax Compliance & Admin Console 360',
        body: 'W2/W2C wage garnishments at ADP paired with omnichannel Campaign & T&C banking flows at Temenos.',
        badge: 'OPEN TEMENOS CASE →'
      },
      action: { type: 'project', id: 'temenos-customer360' },
      accent: '#818CF8',
      label: 'ADP Compliance & Temenos Customer 360'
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
        x: slot.x,
        y: 1.85,
        z: slot.z,
        rotY: slot.rotY,
        width: 2.45,
        height: 1.38,
        texPath: tex,
        plaque: {
          eyebrow: `${item.group.toUpperCase()} · ${item.status}`,
          title: item.name,
          body: item.summary,
          badge: 'INSPECT SPEC SHEET →'
        },
        action: { type: 'pipeline', id: item.id },
        accent: item.accent || '#7DD3FC',
        label: `${item.name} — ${item.status}`
      });
    });

    // 03 CORRIDOR III · SPATIAL VR, GRABCAD & AI MEDIA LAB
    this.addExhibitFrame({
      x: -3.25,
      y: 1.9,
      z: -42.5,
      rotY: 0.58,
      width: 2.6,
      height: 1.5,
      texPath: './assets/images/kpit_rath_bus.jpg',
      plaque: {
        eyebrow: 'TOP 5 / 157 TEAMS · KPIT EV',
        title: 'Rath Electric Transit Concept',
        body: 'Aerodynamic EV front fascia sculpted in SolidWorks & Rhino with KeyShot visualization.',
        badge: 'OPEN 3D CASE STUDY →'
      },
      action: { type: 'project', id: 'kpit-electric-bus' },
      accent: '#F59E0B',
      label: 'KPIT Rath EV Bus 3D Case Study'
    });

    this.addExhibitFrame({
      x: 3.25,
      y: 1.9,
      z: -42.5,
      rotY: -0.58,
      width: 2.6,
      height: 1.5,
      texPath: './assets/images/ux_ar_glass.jpg',
      plaque: {
        eyebrow: 'SPATIAL XR & UNITY VR',
        title: 'Unity VR & AR HUD Interfaces',
        body: 'Immersive camera ergonomics, spatial menus, and gaze-assisted heads-up navigation.',
        badge: 'OPEN VR ARCHITECTURE →'
      },
      action: { type: 'project', id: 'unity-vr-environment' },
      accent: '#38BDF8',
      label: 'Unity VR & AR HUD Spatial Architecture'
    });

    this.addExhibitFrame({
      x: -3.25,
      y: 1.9,
      z: -47.0,
      rotY: 0.52,
      width: 2.6,
      height: 1.5,
      texPath: './assets/pipeline/yt_pipeline.jpg',
      plaque: {
        eyebrow: 'AI VIDEO & AUDIO LAB',
        title: 'YouTube Auto + Suno EN/KN',
        body: 'Automated pipelines driving Chemistry Simplified, Global Shift Daily & bilingual audio.',
        badge: 'INSPECT PIPELINE →'
      },
      action: { type: 'pipeline', id: 'python-youtube-api' },
      accent: '#F59E0B',
      label: 'Python + YouTube API & Suno EN/KN Pipeline'
    });

    this.addExhibitFrame({
      x: 3.25,
      y: 1.9,
      z: -47.0,
      rotY: -0.52,
      width: 2.6,
      height: 1.5,
      texPath: './assets/images/cad_smart_luggage.jpg',
      plaque: {
        eyebrow: '41 GRABCAD MODELS · 5,976+ DOWNLOADS',
        title: 'Industrial CAD & Prototyping',
        body: 'Ergonomic product shells, watch housings, and modular travel mechanics.',
        badge: 'OPEN CAD BREAKDOWN →'
      },
      action: { type: 'project', id: 'smart-luggage-cad' },
      accent: '#F59E0B',
      label: 'GrabCAD Industrial CAD Breakdown'
    });

    // 04 PAVILION IV · ABOUT ME & 4-ACRE ORCHARD HORIZON
    this.addExhibitFrame({
      x: -2.0,
      y: 1.85,
      z: -60.8,
      rotY: 0.24,
      width: 2.1,
      height: 2.1,
      texPath: './assets/images/vinod_portrait.jpg',
      plaque: {
        eyebrow: 'ABOUT VINOD N NAGABHUSHANA',
        title: 'M.Des (IIITDMJ) · B.E. Mech (VTU)',
        body: 'UX since 2008. Bridging software systems with calm, durable physical craft.',
        badge: 'VIEW TIMELINE & RESUME →'
      },
      action: { type: 'layer', layer: 'journey' },
      accent: '#D97757',
      label: 'About Vinod N · Open Career Timeline'
    });

    this.addExhibitFrame({
      x: 2.0,
      y: 1.85,
      z: -60.8,
      rotY: -0.24,
      width: 2.75,
      height: 1.75,
      plaque: {
        eyebrow: 'PAVILION 04 · ROOTED SYSTEMS',
        title: '4-Acre Nimmakayalahalli Orchard',
        body: '65 mango trees managed through tuned drip lines, patient water cycles, and mechanical engineering discipline.',
        badge: 'EXIT TO REGULAR PORTFOLIO →'
      },
      action: { type: 'exit' },
      accent: '#E6B17A',
      label: '4-Acre Orchard Story · Return to Regular View'
    });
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
    const standPoint = entry.basePos.clone().addScaledVector(normal, 2.85);
    this.targetCamPos.set(standPoint.x, 1.7, standPoint.z);
    this.clampPosition(this.targetCamPos);
    this.targetYaw = entry.rotY;
    this.targetPitch = -0.03;
    this.isAutoGliding = true;
  }

  nudgeStep(deltaZ = -3.0) {
    this.isAutoGliding = false;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.targetCamPos.addScaledVector(forward, -deltaZ);
    this.clampPosition(this.targetCamPos);
  }

  emitRoomChange(roomId, announce = true) {
    this.activeRoomId = roomId;
    const room = VR_ROOMS.find((r) => r.id === roomId);
    if (room && announce) {
      this.callbacks.onRoomChange?.(room);
    }
  }

  bindEvents() {
    this.onResize = () => {
      if (!this.renderer || !this.camera) return;
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', this.onResize);

    this.onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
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

    if (this.isAutoGliding && this.camPos.distanceTo(this.targetCamPos) < 0.08) {
      this.isAutoGliding = false;
    }

    // Subtle step bob when walking without reduced motion
    if (moving && !this.reducedMotion) {
      this.walkPhase += 0.18;
    }
    const bobOffset = moving && !this.reducedMotion ? Math.sin(this.walkPhase) * 0.028 : 0;

    this.camera.position.set(this.camPos.x, this.camPos.y + bobOffset, this.camPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    // Live radar position callback
    this.callbacks.onPositionUpdate?.({ x: this.camPos.x, z: this.camPos.z, yaw: this.yaw });

    // Corridor room boundary detection
    const currentRoom = VR_ROOMS.find((r) => this.camPos.z >= r.zRange[0] && this.camPos.z < r.zRange[1]);
    if (currentRoom && currentRoom.id !== this.activeRoomId && !this.isAutoGliding) {
      this.emitRoomChange(currentRoom.id, true);
    }

    // Spring hover levitation + proximity glow on every exhibit monolith
    const t = performance.now() * 0.001;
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

    // UX Matrix Slab explode animation
    for (const slab of this.uxMatrixSlabs) {
      const targetZ = this.uxMatrixExploded ? (slab.userData.idx - 1.5) * 0.34 : slab.userData.baseZ;
      slab.position.z += (targetZ - slab.position.z) * (this.reducedMotion ? 1 : 0.12);
    }

    if (!this.reducedMotion) {
      for (const obj of this.animatedObjects) {
        obj.mesh.position.y = obj.baseY + Math.sin(t * 1.4 + obj.phase) * 0.055;
        if (obj.spin) obj.mesh.rotation.y += obj.spin * 0.01;
      }
      if (this.ambientMotes) {
        this.ambientMotes.position.y = Math.sin(t * 0.4) * 0.15;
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
    this.canvas?.removeEventListener('wheel', this.onWheel);
    this.renderer?.dispose();
  }
}
