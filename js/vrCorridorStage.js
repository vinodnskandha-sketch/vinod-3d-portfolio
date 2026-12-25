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
    hostCaption: 'Welcome to Vinod’s VR Studio. Walk forward with W/Arrow keys, drag to look, or click any gallery exhibit.'
  },
  {
    id: 'enterprise',
    num: '01',
    title: 'Corridor I · Enterprise UX',
    subtitle: 'STGI A11y · ADP · Temenos',
    camPos: [0, 1.7, -9.5],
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
    camPos: [0, 1.7, -25.5],
    lookYaw: 0,
    zRange: [-36, -20],
    accent: '#7DD3FC',
    hostCaption: 'Corridor II showcases your synced local-first extensions and apps. Click any illuminated panel to inspect.'
  },
  {
    id: 'spatial',
    num: '03',
    title: 'Corridor III · VR, CAD & Media',
    subtitle: 'Unity VR · GrabCAD · Video & Suno AI',
    camPos: [0, 1.7, -41.5],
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
    camPos: [0, 1.7, -56.2],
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

  // Deep obsidian background with delicate grid gradient
  const grad = ctx.createLinearGradient(0, 0, 768, 460);
  grad.addColorStop(0, '#0f141c');
  grad.addColorStop(1, '#090b0f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 460);

  // Subtle accent border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 748, 440);

  // Eyebrow
  ctx.fillStyle = accent;
  ctx.font = '600 21px "JetBrains Mono", monospace';
  ctx.fillText(eyebrow.toUpperCase(), 42, 62);

  // Title (wrap up to 2 lines cleanly)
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

  // Body lines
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

  // Action footer pill
  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.fillRect(42, 378, 280, 44);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 378, 280, 44);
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

    this.keys = new Set();
    this.isDragging = false;
    this.dragDist = 0;
    this.lastPointer = { x: 0, y: 0 };

    this.interactiveMeshes = [];
    this.hoveredMesh = null;
    this.animatedObjects = [];
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.textureLoader = new THREE.TextureLoader();

    try {
      this.initEngine();
      this.buildArchitecture();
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
    this.scene.background = new THREE.Color('#080A0E');
    this.scene.fog = new THREE.FogExp2('#080A0E', 0.032);

    this.camera = new THREE.PerspectiveCamera(58, w / Math.max(1, h), 0.1, 140);
    this.camera.position.copy(this.camPos);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);

    // Architectural Studio Lighting
    const hemi = new THREE.HemisphereLight('#bae6fd', '#0f172a', 0.75);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#f8fafc', 0.9);
    keyLight.position.set(4, 9, 6);
    this.scene.add(keyLight);

    const warmLight = new THREE.PointLight('#D97757', 2.2, 24);
    warmLight.position.set(0, 3.8, -59);
    this.scene.add(warmLight);
  }

  buildArchitecture() {
    // Obsidian reflective walkway floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 84),
      new THREE.MeshStandardMaterial({
        color: '#0b0e14',
        roughness: 0.35,
        metalness: 0.6
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -28);
    this.scene.add(floor);

    // Clean luminous perspective floor guide rails
    const grid = new THREE.GridHelper(84, 42, '#1e3a5f', '#111826');
    grid.position.set(0, 0.01, -28);
    this.scene.add(grid);

    // Center glowing aisle guide strips
    [-1.4, 1.4].forEach((x) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.01, 74),
        new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.25 })
      );
      strip.position.set(x, 0.015, -28);
      this.scene.add(strip);
    });

    // Architectural obsidian ribs / illuminated portals spanning Z from +4 down to -62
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

    const colGeo = new THREE.BoxGeometry(0.18, 4.4, 0.18);
    const beamGeo = new THREE.BoxGeometry(8.6, 0.14, 0.18);
    const stripGeo = new THREE.BoxGeometry(0.04, 4.2, 0.04);

    archPositions.forEach(({ z, color }) => {
      const darkMat = new THREE.MeshStandardMaterial({ color: '#131823', roughness: 0.45, metalness: 0.7 });
      const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65 });

      [-4.2, 4.2].forEach((x) => {
        const col = new THREE.Mesh(colGeo, darkMat);
        col.position.set(x, 2.2, z);
        this.scene.add(col);

        const strip = new THREE.Mesh(stripGeo, glowMat);
        strip.position.set(x + (x < 0 ? 0.11 : -0.11), 2.15, z);
        this.scene.add(strip);
      });

      const beam = new THREE.Mesh(beamGeo, darkMat);
      beam.position.set(0, 4.4, z);
      this.scene.add(beam);
    });

    // Subtle Starfield Dome overhead
    const starCount = 700;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 46;
      starPos[i * 3 + 1] = 4.6 + Math.random() * 14;
      starPos[i * 3 + 2] = 10 - Math.random() * 82;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#93c5fd', size: 0.09, transparent: true, opacity: 0.55 })
    );
    this.scene.add(stars);
  }

  addExhibitFrame({ x, y = 1.9, z, rotY = 0, width = 2.6, height = 1.55, texPath, plaque, action, accent = '#38BDF8' }) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    // Backing obsidian slab
    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.16, height + 0.16, 0.09),
      new THREE.MeshStandardMaterial({ color: '#10151f', roughness: 0.4, metalness: 0.75 })
    );
    group.add(frameMesh);

    // Glow bezel trim
    const rimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.2, height + 0.2, 0.04),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.28 })
    );
    rimMesh.position.z = -0.02;
    group.add(rimMesh);

    // Artwork / Plaque face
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
    screenMesh.userData = { action, rimMesh, baseOpacity: 0.28 };
    this.interactiveMeshes.push(screenMesh);
    group.add(screenMesh);

    // Optional caption bar under texture frames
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
      captionBoard.userData = { action, rimMesh, baseOpacity: 0.28 };
      this.interactiveMeshes.push(captionBoard);
      group.add(captionBoard);
    }

    this.scene.add(group);
    return group;
  }

  buildExhibits() {
    // 00 HOME ATRIUM: Holographic Google Flow Character Guide + Welcome Plaque
    const hostTex = this.textureLoader.load('./assets/flow-host/host_act1.jpg');
    hostTex.colorSpace = THREE.SRGBColorSpace;
    const guideStand = new THREE.Group();
    guideStand.position.set(1.65, 1.48, 1.8);
    guideStand.rotation.y = -0.35;

    const avatarPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ map: hostTex, transparent: true, opacity: 0.94 })
    );
    avatarPlane.userData = {
      action: { type: 'room', roomId: 'aboutme' },
      rimMesh: null
    };
    this.interactiveMeshes.push(avatarPlane);
    guideStand.add(avatarPlane);

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.018, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.7 })
    );
    guideStand.add(haloRing);
    this.scene.add(guideStand);
    this.animatedObjects.push({ mesh: guideStand, baseY: 1.48, phase: 0, spin: 0.18 });

    // Welcome intro plaque left of Atrium
    this.addExhibitFrame({
      x: -2.0,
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
      accent: '#38BDF8'
    });

    // 01 CORRIDOR I · ENTERPRISE UX & ACCESSIBILITY (z = -9 .. -16)
    this.addExhibitFrame({
      x: -3.2,
      y: 1.85,
      z: -11.5,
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
      accent: '#38BDF8'
    });

    this.addExhibitFrame({
      x: 3.2,
      y: 1.85,
      z: -11.5,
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
      accent: '#818CF8'
    });

    // 02 CORRIDOR II · AI & APP PIPELINE CONSTELLATION (z = -24 .. -33)
    const pipeItems = [...(this.pipeline.extensions || []), ...(this.pipeline.apps || [])];
    const pipeSlots = [
      { x: -3.25, z: -25.0, rotY: 0.62 },
      { x: 3.25, z: -25.0, rotY: -0.62 },
      { x: -3.25, z: -29.0, rotY: 0.56 },
      { x: 3.25, z: -29.0, rotY: -0.56 },
      { x: -3.25, z: -33.0, rotY: 0.52 },
      { x: 3.25, z: -33.0, rotY: -0.52 }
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
        accent: item.accent || '#7DD3FC'
      });
    });

    // 03 CORRIDOR III · SPATIAL VR, GRABCAD & AI MEDIA LAB (z = -40 .. -49)
    this.addExhibitFrame({
      x: -3.2,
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
      accent: '#F59E0B'
    });

    this.addExhibitFrame({
      x: 3.2,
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
      accent: '#38BDF8'
    });

    this.addExhibitFrame({
      x: -3.2,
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
      accent: '#F59E0B'
    });

    this.addExhibitFrame({
      x: 3.2,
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
      accent: '#F59E0B'
    });

    // Center floating kinetic polyhedron pedestal in Corridor III
    const crystal = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.68, 1),
      new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        emissive: '#78350f',
        wireframe: true,
        roughness: 0.2
      })
    );
    crystal.position.set(0, 1.55, -44.8);
    this.scene.add(crystal);
    this.animatedObjects.push({ mesh: crystal, baseY: 1.55, phase: 1.2, spin: 0.5 });

    // 04 PAVILION IV · ABOUT ME & 4-ACRE ORCHARD HORIZON (z = -60)
    this.addExhibitFrame({
      x: -1.85,
      y: 1.85,
      z: -60.5,
      rotY: 0.22,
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
      accent: '#D97757'
    });

    this.addExhibitFrame({
      x: 1.9,
      y: 1.85,
      z: -60.5,
      rotY: -0.22,
      width: 2.75,
      height: 1.75,
      plaque: {
        eyebrow: 'PAVILION 04 · ROOTED SYSTEMS',
        title: '4-Acre Nimmakayalahalli Orchard',
        body: '65 mango trees managed through tuned drip lines, patient water cycles, and mechanical engineering discipline.',
        badge: 'EXIT TO REGULAR PORTFOLIO →'
      },
      action: { type: 'exit' },
      accent: '#E6B17A'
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
        this.targetYaw += dx * 0.0032;
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * 0.0024, -0.55, 0.55);
      } else {
        this.updateHover();
      }
    };
    this.onPointerUp = () => {
      if (this.isDragging && this.dragDist < 6) {
        this.triggerClick();
      }
      this.isDragging = false;
    };
    this.onWheel = (e) => {
      // Smooth corridor glide via mouse wheel inside VR mode
      this.isAutoGliding = false;
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this.targetCamPos.addScaledVector(forward, -e.deltaY * 0.015);
      this.clampPosition(this.targetCamPos);
    };

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
  }

  clampPosition(vec) {
    vec.x = THREE.MathUtils.clamp(vec.x, -3.4, 3.4);
    vec.y = 1.7;
    vec.z = THREE.MathUtils.clamp(vec.z, -59.0, 6.8);
  }

  updateHover() {
    if (!this.camera) return;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    const top = hits[0]?.object || null;

    if (this.hoveredMesh && this.hoveredMesh !== top && this.hoveredMesh.userData?.rimMesh) {
      this.hoveredMesh.userData.rimMesh.material.opacity = this.hoveredMesh.userData.baseOpacity;
    }
    this.hoveredMesh = top;
    if (this.hoveredMesh?.userData?.rimMesh) {
      this.hoveredMesh.userData.rimMesh.material.opacity = 0.92;
    }
    this.canvas.style.cursor = top ? 'pointer' : this.isDragging ? 'grabbing' : 'grab';
  }

  triggerClick() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    const action = hits[0]?.object?.userData?.action;
    if (action) {
      this.callbacks.onExhibitSelect?.(action);
    }
  }

  animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this.animate());

    const speed = 0.14;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    if (this.keys.has('w') || this.keys.has('arrowup')) this.targetCamPos.addScaledVector(forward, speed);
    if (this.keys.has('s') || this.keys.has('arrowdown')) this.targetCamPos.addScaledVector(forward, -speed);
    if (this.keys.has('a')) this.targetCamPos.addScaledVector(right, -speed);
    if (this.keys.has('d')) this.targetCamPos.addScaledVector(right, speed);
    if (this.keys.has('arrowleft')) this.targetYaw += 0.025;
    if (this.keys.has('arrowright')) this.targetYaw -= 0.025;

    this.clampPosition(this.targetCamPos);

    const posLerp = this.isAutoGliding ? 0.07 : 0.18;
    this.camPos.lerp(this.targetCamPos, this.reducedMotion ? 1 : posLerp);
    this.yaw += (this.targetYaw - this.yaw) * (this.reducedMotion ? 1 : 0.16);
    this.pitch += (this.targetPitch - this.pitch) * (this.reducedMotion ? 1 : 0.16);

    if (this.isAutoGliding && this.camPos.distanceTo(this.targetCamPos) < 0.08) {
      this.isAutoGliding = false;
    }

    this.camera.position.copy(this.camPos);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    // Detect corridor room boundary transitions cleanly
    const currentRoom = VR_ROOMS.find((r) => this.camPos.z >= r.zRange[0] && this.camPos.z < r.zRange[1]);
    if (currentRoom && currentRoom.id !== this.activeRoomId && !this.isAutoGliding) {
      this.emitRoomChange(currentRoom.id, true);
    }

    // Subtle floating animation on 3D atrium avatar & corridor crystals
    if (!this.reducedMotion) {
      const t = performance.now() * 0.001;
      for (const obj of this.animatedObjects) {
        obj.mesh.position.y = obj.baseY + Math.sin(t * 1.4 + obj.phase) * 0.06;
        if (obj.spin) obj.mesh.rotation.y += obj.spin * 0.01;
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
