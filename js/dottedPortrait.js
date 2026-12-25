import * as THREE from 'three';

const DOTTED_VERT = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aSeed;

  uniform float uTime;
  uniform float uSpeakPulse;
  uniform float uReducedMotion;
  uniform float uPixelRatio;
  uniform vec3 uPointerLocal;
  uniform float uPointerActive;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 pos = position;

    if (uReducedMotion < 0.5) {
      float breath = sin(uTime * 2.1 + aSeed * 6.283) * (0.007 + uSpeakPulse * 0.02);
      pos.z += breath;
      pos.x += cos(uTime * 1.4 + pos.y * 3.0) * 0.004;
    }

    float hoverBoost = 0.0;
    if (uPointerActive > 0.5 && uReducedMotion < 0.5) {
      float d = distance(pos, uPointerLocal);
      if (d < 0.45 && d > 0.001) {
        float f = pow(1.0 - d / 0.45, 2.0);
        vec3 dir = normalize(pos - uPointerLocal);
        pos += dir * f * 0.14;
        pos.z += f * 0.18;
        hoverBoost = f;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vAlpha = clamp(0.92 + uSpeakPulse * 0.08 + hoverBoost * 0.15, 0.0, 1.0);
    gl_PointSize = clamp((aSize + hoverBoost * 1.4 + uSpeakPulse * 0.35) * uPixelRatio * (6.4 / max(1.6, -mvPos.z)), 1.6, 8.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DOTTED_FRAG = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float disc = smoothstep(0.48, 0.22, d);
    if (disc < 0.08) discard;
    gl_FragColor = vec4(vColor, disc * vAlpha);
  }
`;

function makeBodyDotLimb({ height, radiusTop, radiusBot, rings = 12, segs = 14, colorHex = '#38BDF8', material }) {
  const pos = [];
  const col = [];
  const size = [];
  const seed = [];
  const baseCol = new THREE.Color(colorHex);
  const iceCol = new THREE.Color('#F3F5F7');

  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const rad = THREE.MathUtils.lerp(radiusTop, radiusBot, t);
    const y = -t * height;
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      pos.push(Math.cos(a) * rad, y, Math.sin(a) * rad * 0.72);
      const c = baseCol.clone().lerp(iceCol, (r % 3 === 0 ? 0.45 : 0.12));
      col.push(c.r, c.g, c.b);
      size.push(r % 2 === 0 ? 2.1 : 1.55);
      seed.push((r * 7 + s * 13) % 59 / 59);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  return new THREE.Points(geo, material);
}

/**
 * Creates a full animated 3D Dotted Virtual Assistant Character:
 * - Upper bust & face sculpted directly from Vinod's LinkedIn portrait DP (dotted relief)
 * - Articulated holographic dotted torso, left arm, right arm, and hover ring
 * - Motion actions: 'welcome', 'pointLeft', 'pointRight', 'walk', 'celebrate'
 */
export function createDottedCharacterBot(
  imageUrl = './assets/images/vinod_portrait.jpg',
  { gridW = 50, gridH = 62, scale = 0.96 } = {}
) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.36 * scale, 0);
  bodyPivot.add(headPivot);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, -0.05 * scale, 0);
  bodyPivot.add(torsoPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.32 * scale, -0.08 * scale, 0.02);
  bodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.32 * scale, -0.08 * scale, 0.02);
  bodyPivot.add(rightArmPivot);

  root.add(bodyPivot);

  const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const material = new THREE.ShaderMaterial({
    vertexShader: DOTTED_VERT,
    fragmentShader: DOTTED_FRAG,
    transparent: true,
    depthWrite: true,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpeakPulse: { value: 0 },
      uReducedMotion: { value: reduced ? 1.0 : 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uPointerLocal: { value: new THREE.Vector3(99, 99, 0) },
      uPointerActive: { value: 0.0 }
    }
  });

  // Load LinkedIn DP into the sculpted 3D dotted head + shoulders
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = imageUrl;

  img.onload = () => {
    const off = document.createElement('canvas');
    off.width = gridW;
    off.height = gridH;
    const ctx = off.getContext('2d');
    ctx.drawImage(img, 0, 0, gridW, gridH);
    const pixels = ctx.getImageData(0, 0, gridW, gridH).data;

    const positions = [];
    const colors = [];
    const sizes = [];
    const seeds = [];
    const cyanTint = new THREE.Color('#38BDF8');

    for (let y = 0; y < gridH; y++) {
      const v = y / (gridH - 1);
      for (let x = 0; x < gridW; x++) {
        const u = x / (gridW - 1);
        if (u < 0.06 || u > 0.94 || v < 0.05 || v > 0.95) continue;

        const idx = (y * gridW + x) * 4;
        const r = pixels[idx] / 255;
        const g = pixels[idx + 1] / 255;
        const b = pixels[idx + 2] / 255;
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);

        // Clean background cut around face/shoulders
        if (v < 0.64 && luma > 0.68 && sat < 0.14) continue;
        if (v < 0.72 && (u < 0.14 || u > 0.86) && luma > 0.62 && sat < 0.15) continue;

        const nx = (u - 0.5) * 2;
        const ny = (0.5 - v) * 2;

        const faceDist = nx * nx * 1.9 + (ny - 0.18) * (ny - 0.18) * 1.45;
        const bustRelief = 0.24 * Math.max(0, 1.0 - faceDist);
        const edgeRelief = 0.08 * Math.max(0, 1.0 - Math.abs(nx));
        const nz = bustRelief + edgeRelief + (1.0 - luma) * 0.05;

        positions.push(nx * scale * 0.36, ny * scale * 0.44, nz * scale);

        const pCol = new THREE.Color(r, g, b).lerp(cyanTint, 0.26);
        pCol.multiplyScalar(0.96 + (1.0 - luma) * 0.25);
        colors.push(pCol.r, pCol.g, pCol.b);
        sizes.push(1.8 + (1.0 - luma) * 1.15);
        seeds.push(((x * 13 + y * 31) % 97) / 97);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
    headPivot.add(new THREE.Points(geo, material));
  };

  // Articulated dotted holographic lower torso & gesture arms
  const torsoDots = makeBodyDotLimb({
    height: 0.55 * scale,
    radiusTop: 0.24 * scale,
    radiusBot: 0.13 * scale,
    rings: 10,
    segs: 18,
    colorHex: '#38BDF8',
    material
  });
  torsoPivot.add(torsoDots);

  const leftArmDots = makeBodyDotLimb({
    height: 0.42 * scale,
    radiusTop: 0.068 * scale,
    radiusBot: 0.048 * scale,
    rings: 8,
    segs: 10,
    colorHex: '#7DD3FC',
    material
  });
  leftArmPivot.add(leftArmDots);

  const rightArmDots = makeBodyDotLimb({
    height: 0.42 * scale,
    radiusTop: 0.068 * scale,
    radiusBot: 0.048 * scale,
    rings: 8,
    segs: 10,
    colorHex: '#7DD3FC',
    material
  });
  rightArmPivot.add(rightArmDots);

  // Subtle holographic hover aura ring underneath the assistant
  const hoverRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46 * scale, 0.012, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.58 })
  );
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.set(0, -0.66 * scale, 0);
  bodyPivot.add(hoverRing);

  // Invisible raycast proxy so hovering/clicking the dotted character always registers smoothly
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48 * scale, 0.48 * scale, 1.45 * scale, 16),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitProxy.position.set(0, 0.05 * scale, 0);
  root.add(hitProxy);

  let currentGesture = 'welcome';
  let speakEnergy = 0;

  const setGesture = (gesture = 'welcome', pulse = 0.85) => {
    currentGesture = gesture;
    speakEnergy = Math.max(speakEnergy, pulse);
  };

  const update = (t, dt = 0.016) => {
    material.uniforms.uTime.value = t;
    speakEnergy = Math.max(0, speakEnergy - dt * 0.45);
    material.uniforms.uSpeakPulse.value = speakEnergy;

    if (material.uniforms.uReducedMotion.value > 0.5) return;

    // Gentle body levitation
    bodyPivot.position.y = Math.sin(t * 2.0) * 0.045;
    hoverRing.rotation.z = t * 0.8;

    let targetLArmZ = 0.14;
    let targetLArmX = 0;
    let targetRArmZ = -0.14;
    let targetRArmX = 0;
    let targetHeadY = Math.sin(t * 0.9) * 0.1;
    let targetHeadX = Math.sin(t * 1.5) * 0.04 * (0.3 + speakEnergy);

    if (currentGesture === 'welcome') {
      targetRArmZ = -1.85 + Math.sin(t * 5.2) * 0.25;
      targetRArmX = 0.35;
      targetLArmZ = 0.2;
    } else if (currentGesture === 'pointLeft') {
      targetLArmZ = 1.25;
      targetLArmX = 0.35;
      targetHeadY = 0.32;
    } else if (currentGesture === 'pointRight') {
      targetRArmZ = -1.25;
      targetRArmX = 0.35;
      targetHeadY = -0.32;
    } else if (currentGesture === 'walk') {
      targetLArmX = Math.sin(t * 4.5) * 0.32;
      targetRArmX = -Math.sin(t * 4.5) * 0.32;
      bodyPivot.rotation.x = 0.08;
    } else if (currentGesture === 'celebrate') {
      targetLArmZ = 2.1 + Math.sin(t * 3.5) * 0.15;
      targetRArmZ = -2.1 - Math.sin(t * 3.5) * 0.15;
    }

    if (currentGesture !== 'walk') {
      bodyPivot.rotation.x += (0 - bodyPivot.rotation.x) * 0.08;
    }

    leftArmPivot.rotation.z += (targetLArmZ - leftArmPivot.rotation.z) * 0.1;
    leftArmPivot.rotation.x += (targetLArmX - leftArmPivot.rotation.x) * 0.1;
    rightArmPivot.rotation.z += (targetRArmZ - rightArmPivot.rotation.z) * 0.1;
    rightArmPivot.rotation.x += (targetRArmX - rightArmPivot.rotation.x) * 0.1;
    headPivot.rotation.y += (targetHeadY - headPivot.rotation.y) * 0.08;
    headPivot.rotation.x += (targetHeadX - headPivot.rotation.x) * 0.1;
  };

  return { group: root, material, hitProxy, setGesture, update };
}

/**
 * Interactive standalone 3D Dotted Portrait Viewer for inner studio layer.
 */
export class DottedPortraitViewer {
  constructor(canvas, imageUrl = './assets/images/vinod_portrait.jpg') {
    this.canvas = canvas;
    this.disposed = false;
    if (!this.canvas) return;

    const w = canvas.clientWidth || 340;
    const h = canvas.clientHeight || 340;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0B0D10');

    this.camera = new THREE.PerspectiveCamera(40, w / Math.max(1, h), 0.1, 20);
    this.camera.position.set(0, 0.04, 2.55);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);

    this.bot = createDottedCharacterBot(imageUrl, { gridW: 54, gridH: 66, scale: 1.18 });
    this.scene.add(this.bot.group);

    this.pointer = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.hitPoint = new THREE.Vector3();

    this.onMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      if (this.raycaster.ray.intersectPlane(this.hitPlane, this.hitPoint)) {
        this.bot.group.worldToLocal(this.hitPoint);
        this.bot.material.uniforms.uPointerLocal.value.copy(this.hitPoint);
        this.bot.material.uniforms.uPointerActive.value = 1.0;
      }
    };
    this.onLeave = () => {
      this.bot.material.uniforms.uPointerActive.value = 0.0;
    };
    this.onClick = () => {
      const moods = ['welcome', 'pointRight', 'celebrate', 'pointLeft'];
      const next = moods[Math.floor(Math.random() * moods.length)];
      this.bot.setGesture(next, 1.0);
    };

    this.canvas.addEventListener('pointermove', this.onMove);
    this.canvas.addEventListener('pointerleave', this.onLeave);
    this.canvas.addEventListener('click', this.onClick);

    this.animate();
  }

  animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this.animate());
    const t = performance.now() * 0.001;
    this.bot.update(t, 0.016);
    if (this.bot.material.uniforms.uReducedMotion.value < 0.5) {
      this.bot.group.rotation.y += (this.pointer.x * 0.34 - this.bot.group.rotation.y) * 0.05;
      this.bot.group.rotation.x += (-this.pointer.y * 0.14 - this.bot.group.rotation.x) * 0.05;
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.canvas?.removeEventListener('pointermove', this.onMove);
    this.canvas?.removeEventListener('pointerleave', this.onLeave);
    this.canvas?.removeEventListener('click', this.onClick);
    this.renderer?.dispose();
  }
}
