import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const CHAPTER_CAMERA = {
  systems: { pos: [0.3, 1.35, 9.4], target: [-0.8, 0.1, 0] },
  pipeline: { pos: [0.6, 2.2, 10.6], target: [0.2, 0.0, 0] },
  videolab: { pos: [1.1, 1.65, 9.8], target: [0.0, 0.15, 0] },
  orchard: { pos: [0.4, 3.6, 10.8], target: [0.0, -0.55, 0] }
};

// Spatial positions for clusters 0..10 in Chapter 2 (Pipeline) & linked views
const CLUSTER_CENTERS = [
  [-4.1, 1.85, 0.8],   // 0: PQC Alert (Ext 1)
  [-2.5, 2.35, -0.9],  // 1: LeanPrompt (Ext 2)
  [-3.8, -0.85, 1.2],  // 2: Unplug Me
  [-1.65, -0.25, 1.8], // 3: iPad Class Studio
  [0.35, 1.45, -1.4],  // 4: zerodha-ai-lab
  [2.3, -0.6, 1.45],   // 5: VeilGuard
  [4.0, 1.15, -0.6],   // 6: Zip — Daily Puzzle
  [-2.2, -1.9, -1.2],  // 7: Python + YouTube API
  [0.45, -1.65, 1.1],  // 8: Premiere / AE / Clueso
  [2.95, 2.05, 0.6],   // 9: Figma Make
  [3.95, -1.55, -0.8]  // 10: Suno AI (EN/KN)
];

const PARTICLE_VERTEX_SHADER = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aSeed;

  uniform float uPixelRatio;
  uniform float uTime;
  uniform float uReducedMotion;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;

    vec3 pos = position;
    if (uReducedMotion < 0.5) {
      float wave = sin(uTime * 0.75 + aSeed * 6.28318) * 0.045;
      pos.y += wave;
      pos.x += cos(uTime * 0.55 + aSeed * 6.28318) * 0.03;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(2.2, -mvPosition.z)), 1.5, 42.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float core = smoothstep(0.5, 0.05, dist);
    float halo = pow(core, 1.7);
    gl_FragColor = vec4(vColor, halo * vAlpha);
  }
`;

function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export class PortfolioStage {
  constructor(canvas, pipelineData, callbacks = {}) {
    this.canvas = canvas;
    this.pipelineData = pipelineData || { extensions: [], apps: [], videoLab: [], chapters: [] };
    this.callbacks = callbacks;
    this.disposed = false;
    this.theme = 'dark';
    this.activeChapter = 'systems';
    this.focusedItem = null;
    this.autoOrbit = true;
    this.morphProgress = 1;
    this.frameCount = 0;
    this.lastFpsCheck = performance.now();

    this.motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.reducedMotion = Boolean(this.motionQuery?.matches);
    this.pointer = new THREE.Vector2(0, 0);

    if (!this.checkWebGL()) {
      this.callbacks.onFallback?.('WebGL is unavailable in this browser context.');
      return;
    }

    try {
      this.initScene();
      this.buildTargets();
      this.applyChapterTargets('systems', null, true);
      this.bindEvents();
      this.animate();
    } catch (err) {
      this.callbacks.onFallback?.(err?.message || 'Unable to initialize 3D particle canvas.');
    }
  }

  checkWebGL() {
    try {
      const testCanvas = document.createElement('canvas');
      return Boolean(
        window.WebGLRenderingContext &&
          (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl'))
      );
    } catch {
      return false;
    }
  }

  initScene() {
    const parent = this.canvas.parentElement;
    const width = parent?.clientWidth || window.innerWidth;
    const height = parent?.clientHeight || 620;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0B0D10');
    this.scene.fog = new THREE.FogExp2('#0B0D10', 0.028);

    this.camera = new THREE.PerspectiveCamera(44, width / Math.max(1, height), 0.1, 100);
    this.camera.position.set(...CHAPTER_CAMERA.systems.pos);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.72;
    this.controls.autoRotate = !this.reducedMotion && this.autoOrbit;
    this.controls.autoRotateSpeed = 0.48;
    this.controls.target.set(...CHAPTER_CAMERA.systems.target);

    this.desiredCameraPos = new THREE.Vector3(...CHAPTER_CAMERA.systems.pos);
    this.desiredTargetPos = new THREE.Vector3(...CHAPTER_CAMERA.systems.target);
    this.cameraLerping = false;

    this.particleCount = width < 720 ? 1850 : 3200;
    this.geometry = new THREE.BufferGeometry();

    this.positions = new Float32Array(this.particleCount * 3);
    this.startPositions = new Float32Array(this.particleCount * 3);
    this.targetPositions = new Float32Array(this.particleCount * 3);

    this.colors = new Float32Array(this.particleCount * 3);
    this.startColors = new Float32Array(this.particleCount * 3);
    this.targetColors = new Float32Array(this.particleCount * 3);

    this.sizes = new Float32Array(this.particleCount);
    this.targetSizes = new Float32Array(this.particleCount);

    this.alphas = new Float32Array(this.particleCount);
    this.targetAlphas = new Float32Array(this.particleCount);

    this.seeds = new Float32Array(this.particleCount);
    this.particleClusters = new Int16Array(this.particleCount);

    for (let i = 0; i < this.particleCount; i++) {
      this.seeds[i] = seededRandom(i + 1);
      this.particleClusters[i] = i % CLUSTER_CENTERS.length;
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
    this.geometry.setAttribute('aSeed', new THREE.BufferAttribute(this.seeds, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTime: { value: 0 },
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 }
      }
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    // Subtle geometric spatial grid helper (opacity adjusted cleanly by theme)
    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.45, 0.009, 12, 128),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.22 })
    );
    this.haloRing.rotation.x = Math.PI * 0.42;
    this.scene.add(this.haloRing);
  }

  buildTargets() {
    const N = this.particleCount;
    this.chapterBuffers = {
      systems: { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), size: new Float32Array(N), alpha: new Float32Array(N) },
      pipeline: { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), size: new Float32Array(N), alpha: new Float32Array(N) },
      videolab: { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), size: new Float32Array(N), alpha: new Float32Array(N) },
      orchard: { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), size: new Float32Array(N), alpha: new Float32Array(N) }
    };

    const cIce = new THREE.Color('#F3F5F7');
    const cCyan = new THREE.Color('#38BDF8');
    const cAmber = new THREE.Color('#F59E0B');
    const cTerra = new THREE.Color('#D97757');
    const cSand = new THREE.Color('#E6B17A');
    const cLeaf = new THREE.Color('#4ADE80');
    const cSlate = new THREE.Color('#7DD3FC');

    // 1. Systems & Accessibility Core (geodesic sphere + Peak Design matrix rings)
    {
      const b = this.chapterBuffers.systems;
      for (let i = 0; i < N; i++) {
        const u = seededRandom(i * 3.1);
        const v = seededRandom(i * 5.7);
        let x, y, z;
        let col = cIce;
        let sz = 2.6;
        let al = 0.85;

        if (i < N * 0.52) {
          // Precision geodesic accessible sphere + inner focal shell
          const phi = Math.acos(1 - 2 * ((i + 0.5) / (N * 0.52)));
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          const r = i % 5 === 0 ? 1.15 : 2.35;
          x = r * Math.sin(phi) * Math.cos(theta) + 1.1;
          y = r * Math.cos(phi) * 0.92;
          z = r * Math.sin(phi) * Math.sin(theta);
          col = i % 5 === 0 ? cCyan : cIce;
          sz = i % 7 === 0 ? 4.2 : 2.5;
          al = i % 5 === 0 ? 0.95 : 0.78;
        } else if (i < N * 0.8) {
          // Orthogonal Peak Design System token planes
          const gridIdx = i - Math.floor(N * 0.52);
          const colIdx = gridIdx % 20;
          const rowIdx = Math.floor(gridIdx / 20) % 14;
          x = (colIdx - 9.5) * 0.48 + 0.4;
          y = (rowIdx - 6.5) * 0.36;
          z = -2.1 + Math.sin(colIdx * 0.4) * 0.35;
          col = gridIdx % 4 === 0 ? cCyan : cSlate;
          sz = 2.2;
          al = 0.52;
        } else {
          // Concentric VoiceOver focus ring halo
          const angle = u * Math.PI * 2;
          const radius = 3.2 + (v - 0.5) * 0.25;
          x = Math.cos(angle) * radius + 1.1;
          y = Math.sin(angle) * 0.65;
          z = Math.sin(angle) * radius;
          col = u > 0.7 ? cAmber : cCyan;
          sz = 3.4;
          al = 0.88;
        }

        b.pos[i * 3] = x;
        b.pos[i * 3 + 1] = y;
        b.pos[i * 3 + 2] = z;
        b.col[i * 3] = col.r;
        b.col[i * 3 + 1] = col.g;
        b.col[i * 3 + 2] = col.b;
        b.size[i] = sz;
        b.alpha[i] = al;
      }
    }

    // 2. Extensions & App Pipeline (11 distinct mapped 3D clusters + connecting telemetry filaments)
    {
      const b = this.chapterBuffers.pipeline;
      const clusterCount = CLUSTER_CENTERS.length;
      for (let i = 0; i < N; i++) {
        const u = seededRandom(i * 2.3 + 11);
        const v = seededRandom(i * 4.1 + 17);
        const w = seededRandom(i * 7.9 + 23);

        let x, y, z, col, sz, al;
        if (i < N * 0.84) {
          const cid = i % clusterCount;
          this.particleClusters[i] = cid;
          const center = CLUSTER_CENTERS[cid];
          const phi = Math.acos(2 * u - 1);
          const theta = v * Math.PI * 2;
          const radius = 0.22 + Math.pow(w, 0.6) * 0.72;
          x = center[0] + radius * Math.sin(phi) * Math.cos(theta);
          y = center[1] + radius * Math.cos(phi);
          z = center[2] + radius * Math.sin(phi) * Math.sin(theta);

          col = cid < 2 ? cCyan : cid < 7 ? cIce : cAmber;
          if (w > 0.82) col = cid < 7 ? cCyan : cAmber;
          sz = w > 0.85 ? 4.4 : 2.9;
          al = 0.88;
        } else {
          // Delicate telemetry filaments tying clusters together
          this.particleClusters[i] = -1;
          const cid = i % clusterCount;
          const nextCid = (cid + 1) % clusterCount;
          const cA = CLUSTER_CENTERS[cid];
          const cB = CLUSTER_CENTERS[nextCid];
          const t = u;
          x = THREE.MathUtils.lerp(cA[0], cB[0], t) + (v - 0.5) * 0.14;
          y = THREE.MathUtils.lerp(cA[1], cB[1], t) + Math.sin(t * Math.PI) * 0.35;
          z = THREE.MathUtils.lerp(cA[2], cB[2], t) + (w - 0.5) * 0.14;
          col = cSlate;
          sz = 1.9;
          al = 0.4;
        }

        b.pos[i * 3] = x;
        b.pos[i * 3 + 1] = y;
        b.pos[i * 3 + 2] = z;
        b.col[i * 3] = col.r;
        b.col[i * 3 + 1] = col.g;
        b.col[i * 3 + 2] = col.b;
        b.size[i] = sz;
        b.alpha[i] = al;
      }
    }

    // 3. AI Video & Audio Lab (Dual harmonic audio spectrum + stacked frame cards)
    {
      const b = this.chapterBuffers.videolab;
      for (let i = 0; i < N; i++) {
        const u = seededRandom(i * 1.9 + 5);
        const v = seededRandom(i * 6.3 + 9);
        let x, y, z, col, sz, al;

        if (i < N * 0.65) {
          // Dual waveform ribbons (EN/KN Suno Audio + Voiceover)
          const t = (i / (N * 0.65)) * 10.6 - 5.3;
          const lane = i % 3;
          const amp = 1.25 * Math.exp(-t * t * 0.08);
          y = Math.sin(t * 2.1 + lane * 1.05) * amp + Math.cos(t * 4.2) * 0.25;
          z = (lane - 1) * 0.95 + (u - 0.5) * 0.22;
          x = t;
          col = lane === 1 ? cAmber : lane === 2 ? cIce : cCyan;
          sz = 3.1;
          al = 0.9;
        } else {
          // 4 Stacked Video Frame Planes (YouTube / Excalidraw / Clueso timelines)
          const local = i - Math.floor(N * 0.65);
          const stack = local % 4;
          x = (u - 0.5) * 3.4 + (stack - 1.5) * 1.45;
          y = (v - 0.5) * 1.9 + (stack % 2 === 0 ? 1.55 : -1.55);
          z = -1.6 + stack * 0.65;
          col = stack % 2 === 0 ? cCyan : cAmber;
          sz = 2.4;
          al = 0.62;
        }

        b.pos[i * 3] = x;
        b.pos[i * 3 + 1] = y;
        b.pos[i * 3 + 2] = z;
        b.col[i * 3] = col.r;
        b.col[i * 3 + 1] = col.g;
        b.col[i * 3 + 2] = col.b;
        b.size[i] = sz;
        b.alpha[i] = al;
      }
    }

    // 4. Grounded Engineering & Orchard (65 Mango Trees on 4 Acres + Drip Lattice + Terracotta Contours)
    {
      const b = this.chapterBuffers.orchard;
      const treeTotal = 65; // Nimmakayalahalli 65 mango trees
      for (let i = 0; i < N; i++) {
        const u = seededRandom(i * 3.7 + 31);
        const v = seededRandom(i * 8.1 + 43);
        const w = seededRandom(i * 5.3 + 19);
        let x, y, z, col, sz, al;

        if (i < N * 0.48) {
          // 65 disciplined mango tree canopies across an 8x8 + 1 grid
          const treeIdx = i % treeTotal;
          const row = Math.floor(treeIdx / 8);
          const colIdx = treeIdx % 8;
          const tx = (colIdx - 3.5) * 1.18;
          const tz = (row - 4.0) * 1.05;
          const groundY = -1.35 + Math.sin(tx * 0.42) * 0.22 + Math.cos(tz * 0.35) * 0.18;

          const phi = Math.acos(2 * u - 1);
          const theta = v * Math.PI * 2;
          const canopyR = 0.24 + w * 0.16;
          x = tx + canopyR * Math.sin(phi) * Math.cos(theta);
          y = groundY + 0.55 + canopyR * Math.cos(phi) * 0.85;
          z = tz + canopyR * Math.sin(phi) * Math.sin(theta);
          col = w > 0.68 ? cLeaf : cSand;
          sz = 3.2;
          al = 0.88;
        } else {
          // Warm terracotta & sandstone topographic contours + drip irrigation lines
          const gx = (u - 0.5) * 10.2;
          const gz = (v - 0.5) * 9.4;
          const contour = -1.4 + Math.sin(gx * 0.42) * 0.24 + Math.cos(gz * 0.35) * 0.2;
          x = gx;
          y = contour;
          z = gz;
          const onDripLine = Math.abs((gz % 1.05)) < 0.09;
          col = onDripLine ? cCyan : u > 0.5 ? cTerra : cSand;
          sz = onDripLine ? 2.8 : 2.3;
          al = onDripLine ? 0.78 : 0.64;
        }

        b.pos[i * 3] = x;
        b.pos[i * 3 + 1] = y;
        b.pos[i * 3 + 2] = z;
        b.col[i * 3] = col.r;
        b.col[i * 3 + 1] = col.g;
        b.col[i * 3 + 2] = col.b;
        b.size[i] = sz;
        b.alpha[i] = al;
      }
    }
  }

  applyChapterTargets(chapterId, focusedItem = null, immediate = false) {
    const buffer = this.chapterBuffers[chapterId] || this.chapterBuffers.systems;
    this.activeChapter = chapterId;
    this.focusedItem = focusedItem;

    this.startPositions.set(this.positions);
    this.startColors.set(this.colors);

    this.targetPositions.set(buffer.pos);
    this.targetColors.set(buffer.col);
    this.targetSizes.set(buffer.size);
    this.targetAlphas.set(buffer.alpha);

    // Highlight focused build cluster inside Pipeline or linked chapters
    if (focusedItem && typeof focusedItem.clusterIndex === 'number' && chapterId === 'pipeline') {
      const targetCluster = focusedItem.clusterIndex;
      const highlight = new THREE.Color(focusedItem.accent || '#38BDF8');
      for (let i = 0; i < this.particleCount; i++) {
        if (this.particleClusters[i] === targetCluster) {
          this.targetSizes[i] = buffer.size[i] * 1.65;
          this.targetAlphas[i] = 1.0;
          this.targetColors[i * 3] = highlight.r;
          this.targetColors[i * 3 + 1] = highlight.g;
          this.targetColors[i * 3 + 2] = highlight.b;
        } else {
          this.targetAlphas[i] = buffer.alpha[i] * 0.42;
        }
      }
    }

    // Update halo ring accent & position
    const chapterMeta = (this.pipelineData.chapters || []).find((c) => c.id === chapterId);
    if (this.haloRing) {
      this.haloRing.material.color.set(chapterMeta?.accent || '#38BDF8');
      this.haloRing.visible = chapterId !== 'orchard';
    }

    // Smooth camera focus
    if (focusedItem && typeof focusedItem.clusterIndex === 'number' && chapterId === 'pipeline') {
      const c = CLUSTER_CENTERS[focusedItem.clusterIndex] || [0, 0, 0];
      this.desiredTargetPos.set(c[0] * 0.65, c[1] * 0.55, c[2] * 0.4);
      this.desiredCameraPos.set(c[0] * 0.95 + 0.6, c[1] * 0.6 + 1.15, 7.6);
    } else {
      const preset = CHAPTER_CAMERA[chapterId] || CHAPTER_CAMERA.systems;
      this.desiredCameraPos.set(...preset.pos);
      this.desiredTargetPos.set(...preset.target);
    }
    this.cameraLerping = true;

    if (immediate || this.reducedMotion) {
      this.positions.set(this.targetPositions);
      this.colors.set(this.targetColors);
      this.sizes.set(this.targetSizes);
      this.alphas.set(this.targetAlphas);
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.aColor.needsUpdate = true;
      this.geometry.attributes.aSize.needsUpdate = true;
      this.geometry.attributes.aAlpha.needsUpdate = true;
      this.camera.position.copy(this.desiredCameraPos);
      this.controls.target.copy(this.desiredTargetPos);
      this.controls.update();
      this.morphProgress = 1;
      this.cameraLerping = false;
      this.renderOnce();
    } else {
      this.morphProgress = 0;
    }

    this.announceChange(chapterMeta, focusedItem);
  }

  announceChange(chapterMeta, focusedItem) {
    if (!this.callbacks.onAnnounce) return;
    if (focusedItem) {
      this.callbacks.onAnnounce(
        `Focused build: ${focusedItem.name} (${focusedItem.status}). ${focusedItem.privacyPosture}`
      );
      return;
    }
    if (chapterMeta) {
      this.callbacks.onAnnounce(chapterMeta.voiceOverSummary || `${chapterMeta.title}. ${chapterMeta.summary}`);
    }
  }

  setChapter(chapterId) {
    if (!this.chapterBuffers?.[chapterId]) return;
    this.applyChapterTargets(chapterId, null, false);
  }

  focusBuild(item) {
    if (!item || !this.chapterBuffers) return;
    const chapter = item.group === 'extensions' || item.group === 'apps' ? 'pipeline' : item.chapter || 'videolab';
    this.applyChapterTargets(chapter, item, false);
  }

  setTheme(theme) {
    this.theme = theme === 'light' ? 'light' : 'dark';
    if (!this.scene || !this.material) return;
    if (this.theme === 'light') {
      this.scene.background = new THREE.Color('#eef2f8');
      this.scene.fog = new THREE.FogExp2('#eef2f8', 0.025);
      this.material.blending = THREE.NormalBlending;
    } else {
      this.scene.background = new THREE.Color('#0B0D10');
      this.scene.fog = new THREE.FogExp2('#0B0D10', 0.028);
      this.material.blending = THREE.AdditiveBlending;
    }
    this.material.needsUpdate = true;
    this.renderOnce();
  }

  setAutoOrbit(enabled) {
    this.autoOrbit = Boolean(enabled);
    if (this.controls) {
      this.controls.autoRotate = !this.reducedMotion && this.autoOrbit;
    }
  }

  resetView() {
    this.applyChapterTargets(this.activeChapter, null, this.reducedMotion);
  }

  bindEvents() {
    this.onResize = () => {
      if (!this.renderer || !this.camera) return;
      const parent = this.canvas.parentElement;
      const width = parent?.clientWidth || window.innerWidth;
      const height = parent?.clientHeight || 620;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.camera.aspect = width / Math.max(1, height);
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(width, height, false);
      this.material.uniforms.uPixelRatio.value = dpr;
      if (this.reducedMotion) this.renderOnce();
    };
    window.addEventListener('resize', this.onResize);

    this.onMotionChange = (e) => {
      this.reducedMotion = Boolean(e.matches);
      if (this.material) this.material.uniforms.uReducedMotion.value = this.reducedMotion ? 1.0 : 0.0;
      if (this.controls) this.controls.autoRotate = !this.reducedMotion && this.autoOrbit;
      if (this.reducedMotion) {
        this.applyChapterTargets(this.activeChapter, this.focusedItem, true);
      }
    };
    this.motionQuery?.addEventListener?.('change', this.onMotionChange);

    this.onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', () => {
      this.cameraLerping = false;
    });
  }

  renderOnce() {
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this.animate());

    const now = performance.now();
    this.frameCount += 1;
    if (now - this.lastFpsCheck >= 1000) {
      const fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsCheck));
      this.callbacks.onFps?.(Math.min(60, fps));
      this.frameCount = 0;
      this.lastFpsCheck = now;
    }

    if (!this.reducedMotion && this.material) {
      this.material.uniforms.uTime.value = now * 0.001;
    }

    if (this.morphProgress < 1) {
      this.morphProgress = Math.min(1, this.morphProgress + 0.042);
      const t = 1 - Math.pow(1 - this.morphProgress, 3);
      for (let i = 0; i < this.particleCount * 3; i++) {
        this.positions[i] = THREE.MathUtils.lerp(this.startPositions[i], this.targetPositions[i], t);
        this.colors[i] = THREE.MathUtils.lerp(this.startColors[i], this.targetColors[i], t);
      }
      for (let i = 0; i < this.particleCount; i++) {
        this.sizes[i] = THREE.MathUtils.lerp(this.sizes[i], this.targetSizes[i], 0.14);
        this.alphas[i] = THREE.MathUtils.lerp(this.alphas[i], this.targetAlphas[i], 0.14);
      }
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.aColor.needsUpdate = true;
      this.geometry.attributes.aSize.needsUpdate = true;
      this.geometry.attributes.aAlpha.needsUpdate = true;
    }

    if (this.cameraLerping) {
      this.camera.position.lerp(this.desiredCameraPos, 0.065);
      this.controls.target.lerp(this.desiredTargetPos, 0.08);
      if (this.camera.position.distanceTo(this.desiredCameraPos) < 0.05) {
        this.cameraLerping = false;
      }
    }

    if (!this.reducedMotion && this.points) {
      this.points.rotation.y += (this.pointer.x * 0.08 - this.points.rotation.y) * 0.03;
      this.points.rotation.x += (-this.pointer.y * 0.04 - this.points.rotation.x) * 0.03;
    }

    this.controls?.update();
    this.renderOnce();
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    this.motionQuery?.removeEventListener?.('change', this.onMotionChange);
    this.canvas?.removeEventListener('pointermove', this.onPointerMove);
    this.controls?.dispose();
    this.geometry?.dispose();
    this.material?.dispose();
    this.renderer?.dispose();
  }
}
