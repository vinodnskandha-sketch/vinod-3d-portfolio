import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const MODE_META = {
  ux: {
    title: 'UX Systems Matrix',
    desc: 'Layered spatial UI architecture with glowing journey splines and WCAG AA accessibility rings. Drag to orbit or slide Explode to inspect Z-depth.',
    layer: 'LAYER: ENTERPRISE_UX_MATRIX'
  },
  ai: {
    title: 'Agentic AI Core',
    desc: 'Autonomous multi-agent orbital topology above a live generative inference mesh. Move cursor to energize the core.',
    layer: 'LAYER: AGENTIC_ORCHESTRATION'
  },
  cad: {
    title: '3D CAD Precision Assembly',
    desc: 'Machined multi-part turbine & bezel assembly inspired by SolidWorks & CATIA. Drag Explode (0–100%) for engineering exploded view.',
    layer: 'LAYER: CAD_EXPLODED_ASSEMBLY'
  },
  spatial: {
    title: 'Spatial Kinetic Field',
    desc: '2,200+ interactive GPU particles forming a parametric torus-knot ribbon that ripples dynamically with your cursor.',
    layer: 'LAYER: SPATIAL_PARTICLE_WAVE'
  }
};

const FINISH_PRESETS = {
  obsidian: {
    primary: 0x1e293b,
    secondary: 0x38bdf8,
    accent: 0x818cf8,
    metalness: 0.72,
    roughness: 0.24,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.22,
    keyColor: 0x7dd3fc,
    rimColor: 0x818cf8,
    bgFog: 0x06080f
  },
  blueprint: {
    primary: 0x0f2942,
    secondary: 0x38bdf8,
    accent: 0xe0f2fe,
    metalness: 0.25,
    roughness: 0.45,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    keyColor: 0x38bdf8,
    rimColor: 0xbae6fd,
    bgFog: 0x04111f
  },
  glass: {
    primary: 0x312e81,
    secondary: 0xf472b6,
    accent: 0x2dd4bf,
    metalness: 0.35,
    roughness: 0.12,
    emissive: 0x6366f1,
    emissiveIntensity: 0.28,
    keyColor: 0xc084fc,
    rimColor: 0x2dd4bf,
    bgFog: 0x090714
  },
  copper: {
    primary: 0x451a03,
    secondary: 0xf59e0b,
    accent: 0xfdba74,
    metalness: 0.88,
    roughness: 0.22,
    emissive: 0xd97706,
    emissiveIntensity: 0.16,
    keyColor: 0xfde68a,
    rimColor: 0xf97316,
    bgFog: 0x0c0805
  }
};

export class HeroStudio3D {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.mode = 'ai';
    this.finish = 'obsidian';
    this.explode = 0.14;
    this.autoSpin = true;
    this.wireframe = false;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.pointer = new THREE.Vector2(0, 0);
    this.pointerWorld = new THREE.Vector3(0, 0, 0);
    this.raycaster = new THREE.Raycaster();
    this.clock = new THREE.Clock();
    this.frameCount = 0;
    this.lastFpsCheck = performance.now();

    this.groups = {};
    this.cadParts = [];
    this.uxLayers = [];
    this.aiSatellites = [];
    this.trackedMaterials = [];

    this.initRenderer();
    this.initScene();
    this.initLights();
    this.initStudioEnvironment();
    this.buildUXGroup();
    this.buildAIGroup();
    this.buildCADGroup();
    this.buildSpatialGroup();
    this.setMode('ai');
    this.bindEvents();
    this.animate();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.resize();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x06080f, 0.032);

    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(1.6, 1.85, 6.4);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enableZoom = false; // preserve smooth page scroll
    this.controls.enablePan = false;
    this.controls.minPolarAngle = Math.PI * 0.2;
    this.controls.maxPolarAngle = Math.PI * 0.65;
    this.controls.target.set(1.45, 0.15, 0);

    // Position the interactive 3D stage cleanly in the open right zone on desktop
    this.stageRoot = new THREE.Group();
    this.updateStageOffset();
    this.scene.add(this.stageRoot);
  }

  updateStageOffset() {
    const isWide = window.innerWidth > 1040;
    this.stageRoot.position.x = isWide ? 1.55 : 0;
    this.stageRoot.position.y = isWide ? 0.35 : -0.15;
    if (this.controls) {
      this.controls.target.set(isWide ? 1.45 : 0, isWide ? 0.25 : -0.1, 0);
    }
  }

  initLights() {
    this.ambient = new THREE.AmbientLight(0xe2e8f0, 0.95);
    this.scene.add(this.ambient);

    this.keyLight = new THREE.DirectionalLight(0x7dd3fc, 2.8);
    this.keyLight.position.set(5, 7, 5);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x818cf8, 2.2);
    this.rimLight.position.set(-6, 3, -5);
    this.scene.add(this.rimLight);

    this.cursorLight = new THREE.PointLight(0x38bdf8, 3.0, 10);
    this.cursorLight.position.set(1.5, 1.4, 2.8);
    this.scene.add(this.cursorLight);
  }

  initStudioEnvironment() {
    const polarGrid = new THREE.PolarGridHelper(5.8, 12, 6, 64, 0x1e293b, 0x0f172a);
    polarGrid.position.y = -2.05;
    polarGrid.material.transparent = true;
    polarGrid.material.opacity = 0.55;
    this.stageRoot.add(polarGrid);

    const ringGeo = new THREE.RingGeometry(2.35, 2.4, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3
    });
    const baseRing = new THREE.Mesh(ringGeo, ringMat);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = -2.04;
    this.stageRoot.add(baseRing);

    // Subtle floating background dust particles
    const count = 240;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.035,
      transparent: true,
      opacity: 0.45
    });
    this.dust = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dust);
    this.polarGrid = polarGrid;
    this.baseRing = baseRing;
  }

  setTheme(theme) {
    this.theme = theme === 'light' ? 'light' : 'dark';
    const isLight = this.theme === 'light';
    if (this.scene?.fog) {
      this.scene.fog.color.setHex(isLight ? 0xf1f5f9 : FINISH_PRESETS[this.finish].bgFog);
    }
    if (this.ambient) {
      this.ambient.intensity = isLight ? 1.35 : 0.95;
    }
    if (this.baseRing) {
      this.baseRing.material.opacity = isLight ? 0.5 : 0.3;
    }
    if (this.polarGrid) {
      this.polarGrid.material.opacity = isLight ? 0.35 : 0.55;
    }
    if (this.dust) {
      this.dust.material.color.setHex(isLight ? 0x0284c7 : 0x7dd3fc);
      this.dust.material.opacity = isLight ? 0.3 : 0.45;
    }
  }

  createMaterial(role = 'primary', extra = {}) {
    const preset = FINISH_PRESETS[this.finish];
    const color = preset[role] ?? preset.primary;
    const mat = new THREE.MeshStandardMaterial({
      color,
      metalness: preset.metalness,
      roughness: preset.roughness,
      emissive: preset.emissive,
      emissiveIntensity: role === 'accent' ? preset.emissiveIntensity * 1.4 : preset.emissiveIntensity * 0.5,
      wireframe: this.wireframe,
      ...extra
    });
    this.trackedMaterials.push({ mat, role, isGlass: Boolean(extra.transparent) });
    return mat;
  }

  buildUXGroup() {
    const g = new THREE.Group();
    const layerSpecs = [
      { w: 2.8, h: 1.75, baseZ: -0.9, role: 'primary', opacity: 0.55 },
      { w: 2.4, h: 1.5, baseZ: -0.3, role: 'secondary', opacity: 0.35 },
      { w: 2.1, h: 1.3, baseZ: 0.3, role: 'primary', opacity: 0.65 },
      { w: 1.5, h: 0.95, baseZ: 0.9, role: 'accent', opacity: 0.4 }
    ];

    layerSpecs.forEach((spec, idx) => {
      const layer = new THREE.Group();
      const cardGeo = new THREE.BoxGeometry(spec.w, spec.h, 0.05);
      const cardMat = this.createMaterial(spec.role, {
        transparent: true,
        opacity: spec.opacity
      });
      const card = new THREE.Mesh(cardGeo, cardMat);
      layer.add(card);

      // Crisp wireframe border edge
      const edges = new THREE.EdgesGeometry(cardGeo);
      const edgeLine = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
      );
      layer.add(edgeLine);

      // Modular UI widget blocks inside each artboard
      for (let b = 0; b < 3; b++) {
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(spec.w * 0.25, spec.h * 0.26, 0.03),
          this.createMaterial(b === 0 ? 'accent' : 'secondary')
        );
        block.position.set((b - 1) * (spec.w * 0.3), (idx % 2 === 0 ? 0.12 : -0.1), 0.05);
        layer.add(block);
      }

      layer.userData = { baseZ: spec.baseZ, idx };
      layer.position.set((idx - 1.5) * 0.18, (idx - 1.5) * 0.08, spec.baseZ);
      g.add(layer);
      this.uxLayers.push(layer);
    });

    // Orbiting WCAG Accessibility Ring
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.025, 16, 100),
      this.createMaterial('accent')
    );
    halo.rotation.x = Math.PI * 0.35;
    halo.rotation.y = Math.PI * 0.15;
    g.add(halo);
    g.userData.halo = halo;

    // Connecting spline curves
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.3, -0.5, -1.0),
      new THREE.Vector3(-0.4, 0.55, -0.2),
      new THREE.Vector3(0.5, -0.35, 0.4),
      new THREE.Vector3(1.1, 0.35, 1.0)
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.018, 8, false);
    const tube = new THREE.Mesh(tubeGeo, this.createMaterial('secondary'));
    g.add(tube);

    this.groups.ux = g;
    this.stageRoot.add(g);
  }

  buildAIGroup() {
    const g = new THREE.Group();

    // Central faceted neural core
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.85, 1),
      this.createMaterial('secondary', { flatShading: true })
    );
    g.add(core);
    g.userData.core = core;

    const cage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.12, 1),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.45 })
    );
    g.add(cage);
    g.userData.cage = cage;

    // 3 gyroscopic agent rings + 6 autonomous satellites
    for (let r = 0; r < 3; r++) {
      const ringGroup = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.55 + r * 0.32, 0.018, 12, 96),
        this.createMaterial(r === 1 ? 'accent' : 'secondary')
      );
      ringGroup.add(ring);
      ringGroup.rotation.set(r * 0.8 + 0.4, r * 0.6, r * 0.3);

      for (let s = 0; s < 2; s++) {
        const sat = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.14, 0),
          this.createMaterial('accent')
        );
        const angle = s * Math.PI + r;
        const radius = 1.55 + r * 0.32;
        sat.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
        sat.userData = { baseRadius: radius, angle, speed: 0.7 + r * 0.25 };
        ringGroup.add(sat);
        this.aiSatellites.push(sat);
      }

      g.add(ringGroup);
      if (!g.userData.rings) g.userData.rings = [];
      g.userData.rings.push(ringGroup);
    }

    // Generative inference wave mesh underneath
    const planeGeo = new THREE.PlaneGeometry(4.6, 4.6, 24, 24);
    planeGeo.rotateX(-Math.PI / 2);
    const waveMesh = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.24 })
    );
    waveMesh.position.y = -1.35;
    g.add(waveMesh);
    g.userData.waveMesh = waveMesh;

    this.groups.ai = g;
    this.stageRoot.add(g);
  }

  buildCADGroup() {
    const g = new THREE.Group();

    // Part 1: Outer chamfered bezel ring + 24 machined lugs
    const bezelGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.16, 20, 64),
      this.createMaterial('primary')
    );
    outerRing.rotation.x = Math.PI / 2;
    bezelGroup.add(outerRing);

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const tooth = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.14, 0.18),
        this.createMaterial('secondary')
      );
      tooth.position.set(Math.cos(a) * 1.72, 0, Math.sin(a) * 1.72);
      tooth.rotation.y = -a;
      bezelGroup.add(tooth);
    }
    bezelGroup.userData = { axis: new THREE.Vector3(0, 0.45, 0) };
    g.add(bezelGroup);
    this.cadParts.push(bezelGroup);

    // Part 2: 8 radial aerodynamic turbine blades
    const rotorGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.06, 0.28),
        this.createMaterial('secondary')
      );
      blade.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85);
      blade.rotation.y = -a;
      blade.rotation.x = 0.42;
      blade.userData = { radialDir: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) };
      rotorGroup.add(blade);
    }
    rotorGroup.userData = { axis: new THREE.Vector3(0, 0, 0), isRotor: true };
    g.add(rotorGroup);
    this.cadParts.push(rotorGroup);

    // Part 3: Central planetary gear hub
    const hubGroup = new THREE.Group();
    const coreCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.65, 24),
      this.createMaterial('accent')
    );
    hubGroup.add(coreCyl);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1.45, 16),
      this.createMaterial('primary')
    );
    hubGroup.add(shaft);
    hubGroup.userData = { axis: new THREE.Vector3(0, -0.75, 0) };
    g.add(hubGroup);
    this.cadParts.push(hubGroup);

    // Part 4: Upper optical crystal dome
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.32, 0.14, 48),
      this.createMaterial('secondary', { transparent: true, opacity: 0.34 })
    );
    dome.userData = { axis: new THREE.Vector3(0, 1.25, 0) };
    g.add(dome);
    this.cadParts.push(dome);

    // Part 5: Lower stepped bearing collar
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.22, 0.24, 36),
      this.createMaterial('primary')
    );
    collar.position.y = -0.5;
    collar.userData = { baseY: -0.5, axis: new THREE.Vector3(0, -1.25, 0) };
    g.add(collar);
    this.cadParts.push(collar);

    // CAD Wireframe Bounding Cage
    const bbox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.6, 2.2, 3.6)),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25 })
    );
    g.add(bbox);

    g.rotation.x = 0.28;
    this.groups.cad = g;
    this.stageRoot.add(g);
  }

  buildSpatialGroup() {
    const g = new THREE.Group();
    const count = 2200;
    const positions = new Float32Array(count * 3);
    const basePositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const c1 = new THREE.Color(0x38bdf8);
    const c2 = new THREE.Color(0x818cf8);
    const c3 = new THREE.Color(0xfbbf24);

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2 * 3;
      const p = 2;
      const q = 3;
      const r = 1.45 + 0.48 * Math.cos(q * t);
      const spread = (Math.random() - 0.5) * 0.32;

      const x = (r + spread) * Math.cos(p * t);
      const y = 0.58 * Math.sin(q * t) + (Math.random() - 0.5) * 0.28;
      const z = (r + spread) * Math.sin(p * t);

      positions[i * 3] = basePositions[i * 3] = x;
      positions[i * 3 + 1] = basePositions[i * 3 + 1] = y;
      positions[i * 3 + 2] = basePositions[i * 3 + 2] = z;

      const mixed = i % 7 === 0 ? c3 : c1.clone().lerp(c2, (Math.sin(t) + 1) * 0.5);
      colors[i * 3] = mixed.r;
      colors[i * 3 + 1] = mixed.g;
      colors[i * 3 + 2] = mixed.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending
    });

    const cloud = new THREE.Points(geo, mat);
    cloud.userData = { basePositions };
    g.add(cloud);
    g.userData.cloud = cloud;

    this.groups.spatial = g;
    this.stageRoot.add(g);
  }

  setMode(mode) {
    if (!this.groups[mode]) return;
    this.mode = mode;
    Object.entries(this.groups).forEach(([key, grp]) => {
      grp.visible = key === mode;
    });
    const meta = MODE_META[mode];
    if (this.callbacks.onModeChange) this.callbacks.onModeChange(meta, mode);
  }

  setExplode(val01) {
    this.explode = Math.max(0, Math.min(1, val01));
  }

  setFinish(finishKey) {
    if (!FINISH_PRESETS[finishKey]) return;
    this.finish = finishKey;
    const preset = FINISH_PRESETS[finishKey];
    this.scene.fog.color.setHex(preset.bgFog);
    this.keyLight.color.setHex(preset.keyColor);
    this.rimLight.color.setHex(preset.rimColor);
    this.cursorLight.color.setHex(preset.secondary);

    this.trackedMaterials.forEach(({ mat, role, isGlass }) => {
      mat.color.setHex(preset[role] ?? preset.primary);
      mat.metalness = preset.metalness;
      mat.roughness = isGlass ? 0.12 : preset.roughness;
      mat.emissive.setHex(preset.emissive);
      mat.emissiveIntensity = role === 'accent' ? preset.emissiveIntensity * 1.4 : preset.emissiveIntensity * 0.5;
    });
  }

  setWireframe(enabled) {
    this.wireframe = Boolean(enabled);
    this.trackedMaterials.forEach(({ mat }) => {
      mat.wireframe = this.wireframe;
    });
  }

  setAutoSpin(enabled) {
    this.autoSpin = Boolean(enabled);
  }

  resetCamera() {
    const isWide = window.innerWidth > 1040;
    this.camera.position.set(1.6, 1.85, 6.4);
    this.controls.target.set(isWide ? 1.45 : 0, isWide ? 0.25 : -0.1, 0);
    this.controls.update();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    if (this.camera) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    if (this.stageRoot) this.updateStageOffset();
  }

  bindEvents() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.cursorLight.position.x = this.pointer.x * 3.5;
      this.cursorLight.position.y = this.pointer.y * 2.5 + 0.5;
    };
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const t = this.clock.getElapsedTime();
    const spinFactor = this.autoSpin && !this.reducedMotion ? 1 : 0;

    // Update FPS telemetry ~once per second
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsCheck >= 1000) {
      const fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsCheck));
      if (this.callbacks.onFps) this.callbacks.onFps(fps);
      this.frameCount = 0;
      this.lastFpsCheck = now;
    }

    // Gentle cursor tilt
    if (!this.reducedMotion) {
      this.stageRoot.rotation.y += (this.pointer.x * 0.22 - this.stageRoot.rotation.y) * 0.04;
      this.stageRoot.rotation.x += (-this.pointer.y * 0.12 - this.stageRoot.rotation.x) * 0.04;
    }

    // Mode-specific interactive choreography
    if (this.mode === 'ux' && this.groups.ux) {
      const g = this.groups.ux;
      if (spinFactor) g.rotation.y = Math.sin(t * 0.35) * 0.45;
      this.uxLayers.forEach((layer) => {
        const { baseZ, idx } = layer.userData;
        const targetZ = baseZ * (0.65 + this.explode * 1.9);
        layer.position.z += (targetZ - layer.position.z) * 0.1;
        layer.position.y = (idx - 1.5) * 0.08 + Math.sin(t * 1.1 + idx) * 0.05 * spinFactor;
      });
      if (g.userData.halo) {
        g.userData.halo.rotation.z += 0.008 * spinFactor;
      }
    }

    if (this.mode === 'ai' && this.groups.ai) {
      const g = this.groups.ai;
      if (g.userData.core) {
        g.userData.core.rotation.y += 0.01 * spinFactor;
        g.userData.core.rotation.x += 0.006 * spinFactor;
        const pulse = 1 + Math.sin(t * 2.2) * 0.05 * spinFactor;
        g.userData.core.scale.setScalar(pulse);
      }
      if (g.userData.cage) g.userData.cage.rotation.y -= 0.006 * spinFactor;
      if (g.userData.rings) {
        g.userData.rings.forEach((rg, idx) => {
          rg.rotation.z += (0.006 + idx * 0.003) * spinFactor;
        });
      }
      this.aiSatellites.forEach((sat) => {
        const { baseRadius, angle, speed } = sat.userData;
        const r = baseRadius * (1 + this.explode * 0.45);
        const a = angle + t * speed * spinFactor;
        sat.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      });
      if (g.userData.waveMesh) {
        const pos = g.userData.waveMesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          pos.setY(i, Math.sin(x * 1.5 + t * 1.8) * 0.14 + Math.cos(z * 1.5 + t * 1.4) * 0.14);
        }
        pos.needsUpdate = true;
      }
    }

    if (this.mode === 'cad' && this.groups.cad) {
      const g = this.groups.cad;
      if (spinFactor) g.rotation.y += 0.008;
      this.cadParts.forEach((part) => {
        const { axis, baseY = 0, isRotor } = part.userData;
        if (axis) {
          part.position.y += (baseY + axis.y * this.explode * 1.35 - part.position.y) * 0.12;
        }
        if (isRotor) {
          part.rotation.y += 0.025 * spinFactor;
          part.children.forEach((blade) => {
            if (blade.userData.radialDir) {
              const dist = 0.85 + this.explode * 0.75;
              blade.position.x = blade.userData.radialDir.x * dist;
              blade.position.z = blade.userData.radialDir.z * dist;
            }
          });
        }
      });
    }

    if (this.mode === 'spatial' && this.groups.spatial) {
      const cloud = this.groups.spatial.userData.cloud;
      if (cloud) {
        cloud.rotation.y += 0.004 * spinFactor;
        const pos = cloud.geometry.attributes.position;
        const base = cloud.userData.basePositions;
        const scale = 1 + this.explode * 0.7;
        for (let i = 0; i < pos.count; i++) {
          const bx = base[i * 3] * scale;
          const by = base[i * 3 + 1] * scale;
          const bz = base[i * 3 + 2] * scale;
          const wave = Math.sin(bx * 2.2 + t * 1.6) * 0.08;
          const mouseKick = Math.max(0, 1 - Math.hypot(bx - this.pointer.x * 2, by - this.pointer.y * 2)) * 0.25;
          pos.setXYZ(i, bx + wave, by + mouseKick, bz + wave);
        }
        pos.needsUpdate = true;
      }
    }

    if (this.dust && spinFactor) {
      this.dust.rotation.y -= 0.0008;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
