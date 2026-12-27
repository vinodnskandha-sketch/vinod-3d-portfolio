import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { createDottedCharacterBot } from './dottedPortrait.js?v=20261227a';
import { createCosmicBackdrop } from './cosmicBackdrop.js?v=20261227a';

const CHAPTER_CAMERA = {
  systems: { pos: [0.25, 1.35, 9.2], target: [-0.7, 0.05, 0] },
  pipeline: { pos: [0.55, 2.25, 10.5], target: [0.2, 0.0, 0] },
  videolab: { pos: [1.05, 1.65, 9.6], target: [0.0, 0.15, 0] },
  orchard: { pos: [0.35, 3.6, 10.6], target: [0.0, -0.5, 0] }
};

// Spatial positions for clusters 0..10 in Act II (The Build Constellation)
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
  uniform float uAmbientMotion;
  uniform float uScrubPhase;
  uniform vec3 uPointerWorld;
  uniform float uPointerActive;
  uniform float uRepelRadius;
  uniform float uRepelStrength;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vHoverGlow;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vHoverGlow = 0.0;

    vec3 pos = position;
    float allowDrift = (1.0 - uReducedMotion) * uAmbientMotion;

    if (allowDrift > 0.5) {
      float wave = sin(uTime * 0.78 + aSeed * 6.28318 + uScrubPhase * 3.14) * 0.05;
      pos.y += wave;
      pos.x += cos(uTime * 0.55 + aSeed * 6.28318) * 0.032;
    }

    // Pointer-driven particle repulsion & contrast-probe highlight
    if (uPointerActive > 0.5 && uReducedMotion < 0.5) {
      vec3 diff = pos - uPointerWorld;
      float d = length(diff);
      if (d < uRepelRadius && d > 0.001) {
        float force = pow(1.0 - (d / uRepelRadius), 2.0);
        vec3 dir = normalize(diff);
        pos += dir * force * uRepelStrength;
        pos.z += force * (uRepelStrength * 0.65);
        vHoverGlow = force;
      }
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((aSize + vHoverGlow * 2.4) * uPixelRatio * (18.0 / max(2.2, -mvPosition.z)), 1.5, 44.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vHoverGlow;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float core = smoothstep(0.46, 0.08, dist);
    float halo = pow(core, 2.15);
    vec3 highlightCol = mix(vColor, vec3(0.22, 0.74, 0.97), clamp(vHoverGlow * 0.85, 0.0, 0.85));
    gl_FragColor = vec4(highlightCol, halo * min(1.0, vAlpha + vHoverGlow * 0.42));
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
    this.morphProgress = 1;
    this.frameCount = 0;
    this.lastFpsCheck = performance.now();

    this.motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.reducedMotion = Boolean(this.motionQuery?.matches);
    this.ambientMotion = !this.reducedMotion;

    this.pointer = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.pointerWorld = new THREE.Vector3(999, 999, 0);
    this.pointerActive = 0;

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
    this.scene.background = null;
    this.scene.fog = new THREE.FogExp2('#0B0D10', 0.022);

    this.camera = new THREE.PerspectiveCamera(44, width / Math.max(1, height), 0.1, 100);
    this.camera.position.set(...CHAPTER_CAMERA.systems.pos);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.72;
    this.controls.autoRotate = !this.reducedMotion && this.ambientMotion;
    this.controls.autoRotateSpeed = 0.45;
    this.controls.target.set(...CHAPTER_CAMERA.systems.target);

    this.desiredCameraPos = new THREE.Vector3(...CHAPTER_CAMERA.systems.pos);
    this.desiredTargetPos = new THREE.Vector3(...CHAPTER_CAMERA.systems.target);
    this.cameraLerping = false;

    this.particleCount = width < 720 ? 1900 : 3400;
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
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 },
        uAmbientMotion: { value: this.ambientMotion ? 1.0 : 0.0 },
        uScrubPhase: { value: 0.0 },
        uPointerWorld: { value: new THREE.Vector3(999, 999, 0) },
        uPointerActive: { value: 0.0 },
        uRepelRadius: { value: 1.7 },
        uRepelStrength: { value: 0.65 }
      }
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.45, 0.009, 12, 128),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.24 })
    );
    this.haloRing.rotation.x = Math.PI * 0.42;
    this.scene.add(this.haloRing);

    // Realistic Unified 3D Digital Avatar anchored in the right-side spatial background
    this.heroAvatar = createDottedCharacterBot('./assets/flow-host/vinod_real_studio.jpg', {
      gridW: 132,
      gridH: 156,
      scale: 2.15,
      showPedestal: false
    });
    this.heroAvatar.group.position.set(2.35, 0.12, 0.65);
    this.scene.add(this.heroAvatar.group);
    this.avatarCamForward = new THREE.Vector3();
    this.avatarCamRight = new THREE.Vector3();
    this.avatarTargetPos = new THREE.Vector3();
    this.avatarPointerLocal = new THREE.Vector3();
    // Diagonal Milky Way Spiral Galaxy & Animated Space Shuttles in upper cosmic sky
    this.cosmic = createCosmicBackdrop(this.scene, {
      starCount: 2400,
      galaxyRadius: 17,
      galaxyCenter: [2.8, 4.8, -14],
      galaxyTilt: [0.55, 0.25, -0.38],
      shuttleConfigs: [
        { rx: 11.5, rz: 7.5, yBase: 3.1, yAmp: 0.9, speed: 0.24, phase: 0.4, scale: 0.48, accent: '#38BDF8' },
        { rx: 14.5, rz: 9.0, yBase: 4.4, yAmp: 1.1, speed: -0.18, phase: 3.2, scale: 0.56, accent: '#F59E0B' }
      ],
      orbitScale: 0.44,
      reducedMotion: this.reducedMotion
    });
    this.cosmic.root.visible = this.theme !== 'light';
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

    // Act I — Signal & Shield (Scanline grid + Contrast/Focus Geodesic Shield)
    {
      const b = this.chapterBuffers.systems;
      for (let i = 0; i < N; i++) {
        const u = seededRandom(i * 3.1);
        const v = seededRandom(i * 5.7);
        let x, y, z;
        let col = cIce;
        let sz = 2.6;
        let al = 0.85;

        if (i < N * 0.46) {
          // Precision geodesic accessible core & protective focus ring
          const phi = Math.acos(1 - 2 * ((i + 0.5) / (N * 0.46)));
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          const r = i % 4 === 0 ? 1.12 : 2.15;
          x = r * Math.sin(phi) * Math.cos(theta) + 1.15;
          y = r * Math.cos(phi) * 0.94;
          z = r * Math.sin(phi) * Math.sin(theta);
          col = i % 4 === 0 ? cCyan : cIce;
          sz = i % 7 === 0 ? 4.3 : 2.55;
          al = i % 4 === 0 ? 0.96 : 0.78;
        } else if (i < N * 0.84) {
          // Crisp horizontal scanline probe grid (hover/drag tests contrast & focus rings)
          const idx = i - Math.floor(N * 0.46);
          const scanRows = 18;
          const row = idx % scanRows;
          const along = seededRandom(idx * 2.13);
          x = (along - 0.5) * 9.8 + 0.45;
          y = (row / (scanRows - 1) - 0.5) * 4.8;
          z = -1.6 + Math.sin(x * 0.55) * 0.25;
          col = row % 3 === 0 ? cCyan : cSlate;
          sz = row % 3 === 0 ? 2.6 : 1.95;
          al = 0.58;
        } else {
          // Dual WCAG focus rings
          const angle = u * Math.PI * 2;
          const radius = 3.15 + (v - 0.5) * 0.22;
          x = Math.cos(angle) * radius + 1.15;
          y = Math.sin(angle) * 0.62;
          z = Math.sin(angle) * radius;
          col = u > 0.75 ? cAmber : cCyan;
          sz = 3.5;
          al = 0.9;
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

    // Act II — The Build Constellation (2 Extensions + 5 Apps + 4 Lab Nodes)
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
          al = 0.42;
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

    // Act III — Frame & Frequency (AI Video & Sound Ribbon + Frame Stacks)
    {
      const b = this.chapterBuffers.videolab;
      for (let i = 0; i < N; i++) {
        const u = seededRandom(i * 1.9 + 5);
        const v = seededRandom(i * 6.3 + 9);
        let x, y, z, col, sz, al;

        if (i < N * 0.65) {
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

    // Act IV — Mechanical Roots & Systems Craft (Terracotta & Sandstone Topographic Precision Grid)
    {
      const b = this.chapterBuffers.orchard;
      for (let i = 0; i < N; i++) {
        const u = seededRandom(i * 3.7 + 31);
        const v = seededRandom(i * 8.1 + 43);
        const w = seededRandom(i * 5.3 + 19);
        let x, y, z, col, sz, al;

        if (i < N * 0.42) {
          // Suspended concentric mechanical engineering / CAD flywheel rings above terrain
          const ring = i % 3;
          const angle = u * Math.PI * 2;
          const rad = 1.4 + ring * 0.85 + (w - 0.5) * 0.14;
          x = Math.cos(angle) * rad;
          y = 0.6 + Math.sin(angle * 2) * 0.16 + (ring - 1) * 0.25;
          z = Math.sin(angle) * rad;
          col = ring === 1 ? cSand : cLeaf;
          sz = 3.0;
          al = 0.86;
        } else {
          // Warm terracotta & sandstone topographic terrain contours
          const gx = (u - 0.5) * 10.2;
          const gz = (v - 0.5) * 9.4;
          const contour = -1.35 + Math.sin(gx * 0.45) * 0.28 + Math.cos(gz * 0.38) * 0.24;
          x = gx;
          y = contour;
          z = gz;
          const onGrid = Math.abs(gz % 1.1) < 0.08;
          col = onGrid ? cCyan : u > 0.5 ? cTerra : cSand;
          sz = onGrid ? 2.7 : 2.3;
          al = onGrid ? 0.75 : 0.64;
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

    if (this.material) {
      this.material.uniforms.uRepelStrength.value = chapterId === 'systems' ? 0.92 : 0.62;
    }

    if (focusedItem && typeof focusedItem.clusterIndex === 'number' && chapterId === 'pipeline') {
      const targetCluster = focusedItem.clusterIndex;
      const highlight = new THREE.Color(focusedItem.accent || '#38BDF8');
      for (let i = 0; i < this.particleCount; i++) {
        if (this.particleClusters[i] === targetCluster) {
          this.targetSizes[i] = buffer.size[i] * 1.68;
          this.targetAlphas[i] = 1.0;
          this.targetColors[i * 3] = highlight.r;
          this.targetColors[i * 3 + 1] = highlight.g;
          this.targetColors[i * 3 + 2] = highlight.b;
        } else {
          this.targetAlphas[i] = buffer.alpha[i] * 0.42;
        }
      }
    }

    const chapterMeta = (this.pipelineData.chapters || []).find((c) => c.id === chapterId);
    if (this.haloRing) {
      this.haloRing.material.color.set(chapterMeta?.accent || '#38BDF8');
      this.haloRing.visible = chapterId !== 'orchard';
    }
    if (this.heroAvatar) {
      const gestureMap = {
        systems: 'welcome',
        pipeline: 'pointLeft',
        videolab: 'pointRight',
        orchard: 'celebrate'
      };
      this.heroAvatar.setGesture(gestureMap[chapterId] || 'welcome', 0.85);
    }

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
      const caption = focusedItem.hostCaption || `${focusedItem.name} (${focusedItem.status}). ${focusedItem.privacyPosture}`;
      this.callbacks.onAnnounce(`Selected build: ${caption}`);
      return;
    }
    if (chapterMeta) {
      this.callbacks.onAnnounce(
        chapterMeta.voiceOverSummary || `${chapterMeta.title}. ${chapterMeta.hostCaption || chapterMeta.summary}`
      );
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

  scrubTimeline(progress01) {
    if (!this.material) return;
    this.material.uniforms.uScrubPhase.value = THREE.MathUtils.clamp(progress01, 0, 1);
  }

  setTheme(theme) {
    this.theme = theme === 'light' ? 'light' : 'dark';
    if (!this.scene || !this.material) return;
    if (this.theme === 'light') {
      this.scene.background = new THREE.Color('#eef2f8');
      this.scene.fog = new THREE.FogExp2('#eef2f8', 0.025);
      this.renderer?.setClearColor(0xeef2f8, 1);
      this.material.blending = THREE.NormalBlending;
      if (this.cosmic) this.cosmic.root.visible = false;
    } else {
      this.scene.background = null;
      this.scene.fog = new THREE.FogExp2('#0B0D10', 0.022);
      this.renderer?.setClearColor(0x000000, 0);
      this.material.blending = THREE.AdditiveBlending;
      if (this.cosmic) this.cosmic.root.visible = true;
    }
    this.material.needsUpdate = true;
    this.renderOnce();
  }

  setAmbientMotion(enabled) {
    this.ambientMotion = Boolean(enabled);
    if (this.material) {
      this.material.uniforms.uAmbientMotion.value = !this.reducedMotion && this.ambientMotion ? 1.0 : 0.0;
    }
    if (this.controls) {
      this.controls.autoRotate = !this.reducedMotion && this.ambientMotion;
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
      if (this.material) {
        this.material.uniforms.uReducedMotion.value = this.reducedMotion ? 1.0 : 0.0;
        this.material.uniforms.uAmbientMotion.value = !this.reducedMotion && this.ambientMotion ? 1.0 : 0.0;
      }
      if (this.controls) this.controls.autoRotate = !this.reducedMotion && this.ambientMotion;
      if (this.reducedMotion) {
        this.applyChapterTargets(this.activeChapter, this.focusedItem, true);
      }
      this.callbacks.onMotionPolicyChange?.(this.reducedMotion);
    };
    this.motionQuery?.addEventListener?.('change', this.onMotionChange);

    this.onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerActive = 1.0;

      if (this.camera && this.material) {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        if (this.raycaster.ray.intersectPlane(this.hitPlane, this.pointerWorld)) {
          this.material.uniforms.uPointerWorld.value.copy(this.pointerWorld);
          this.material.uniforms.uPointerActive.value = 1.0;
        }
        if (this.heroAvatar?.group.visible) {
          this.avatarWorldPlane.setFromNormalAndCoplanarPoint(
            this.camera.getWorldDirection(this.avatarCamForward).negate(),
            this.heroAvatar.group.position
          );
          if (this.raycaster.ray.intersectPlane(this.avatarWorldPlane, this.avatarPointerLocal)) {
            this.heroAvatar.group.worldToLocal(this.avatarPointerLocal);
            this.heroAvatar.material.uniforms.uPointerLocal.value.copy(this.avatarPointerLocal);
            this.heroAvatar.material.uniforms.uPointerActive.value = 1.0;
          }
        }
      }
    };
    this.onPointerLeave = () => {
      this.pointerActive = 0.0;
      if (this.material) this.material.uniforms.uPointerActive.value = 0.0;
      if (this.heroAvatar) this.heroAvatar.material.uniforms.uPointerActive.value = 0.0;
    };

    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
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

    if (!this.reducedMotion && this.ambientMotion && this.material) {
      this.material.uniforms.uTime.value = now * 0.001;
    }

    if (this.morphProgress < 1) {
      this.morphProgress = Math.min(1, this.morphProgress + 0.045);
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
      this.camera.position.lerp(this.desiredCameraPos, 0.068);
      this.controls.target.lerp(this.desiredTargetPos, 0.085);
      if (this.camera.position.distanceTo(this.desiredCameraPos) < 0.05) {
        this.cameraLerping = false;
      }
    }

    if (!this.reducedMotion && this.ambientMotion && this.points) {
      this.points.rotation.y += (this.pointer.x * 0.08 - this.points.rotation.y) * 0.03;
      this.points.rotation.x += (-this.pointer.y * 0.04 - this.points.rotation.x) * 0.03;
    }

    this.controls?.update();

    if (this.cosmic) {
      this.cosmic.update(now * 0.001, this.reducedMotion || !this.ambientMotion);
    }

    if (this.heroAvatar && this.camera) {
      const w = this.canvas?.clientWidth || window.innerWidth;
      const showRightSide = w >= 900;
      this.heroAvatar.group.visible = showRightSide;
      if (showRightSide) {
        this.camera.getWorldDirection(this.avatarCamForward);
        this.avatarCamForward.y = 0;
        if (this.avatarCamForward.lengthSq() < 0.0001) this.avatarCamForward.set(0, 0, -1);
        this.avatarCamForward.normalize();
        this.avatarCamRight.crossVectors(this.avatarCamForward, new THREE.Vector3(0, 1, 0)).normalize();

        const tPos = this.controls?.target || this.desiredTargetPos;
        this.avatarTargetPos
          .copy(tPos)
          .addScaledVector(this.avatarCamRight, 2.35)
          .addScaledVector(this.avatarCamForward, -1.75);
        this.avatarTargetPos.y += 0.16;
        this.heroAvatar.group.position.lerp(this.avatarTargetPos, 0.12);

        const lookAngle = Math.atan2(
          this.camera.position.x - this.heroAvatar.group.position.x,
          this.camera.position.z - this.heroAvatar.group.position.z
        );
        // Broad open 3/4 stance in front of spatial backdrop particles (no lateral squeeze)
        this.heroAvatar.group.rotation.y += (lookAngle - 0.14 - this.heroAvatar.group.rotation.y) * 0.08;
        this.heroAvatar.setMouthLevel(this.callbacks.getSpeechLevel?.() || 0);
        this.heroAvatar.update(now * 0.001, 0.016);
      }
    }

    this.renderOnce();
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this.onResize);
    this.motionQuery?.removeEventListener?.('change', this.onMotionChange);
    this.canvas?.removeEventListener('pointermove', this.onPointerMove);
    this.canvas?.removeEventListener('pointerleave', this.onPointerLeave);
    this.controls?.dispose();
    this.geometry?.dispose();
    this.material?.dispose();
    this.renderer?.dispose();
  }
}
