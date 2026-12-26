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
      float breath = sin(uTime * 2.1 + aSeed * 6.283) * (0.006 + uSpeakPulse * 0.015);
      pos.z += breath;
      pos.x += cos(uTime * 1.4 + pos.y * 3.5) * 0.0035;
    }

    float hoverBoost = 0.0;
    if (uPointerActive > 0.5 && uReducedMotion < 0.5) {
      float d = distance(pos, uPointerLocal);
      if (d < 0.48 && d > 0.001) {
        float f = pow(1.0 - d / 0.48, 2.0);
        vec3 dir = normalize(pos - uPointerLocal);
        pos += dir * f * 0.14;
        pos.z += f * 0.18;
        hoverBoost = f;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vAlpha = clamp(0.92 + uSpeakPulse * 0.08 + hoverBoost * 0.12, 0.0, 1.0);
    gl_PointSize = clamp((aSize + hoverBoost * 1.2 + uSpeakPulse * 0.25) * uPixelRatio * (5.2 / max(1.6, -mvPos.z)), 1.35, 5.4);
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
    float disc = smoothstep(0.46, 0.18, d);
    if (disc < 0.08) discard;
    gl_FragColor = vec4(vColor, disc * vAlpha);
  }
`;

function makeArticulatedLimbCluster({ length, radiusTop, radiusBot, rings = 12, segs = 14, colorHex = '#38BDF8', material }) {
  const pos = [];
  const col = [];
  const size = [];
  const seed = [];
  const baseCol = new THREE.Color(colorHex);
  const amberCol = new THREE.Color('#F59E0B');

  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const rad = THREE.MathUtils.lerp(radiusTop, radiusBot, t);
    const y = -t * length;
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      for (let shell = 0; shell < 2; shell++) {
        const sr = shell === 0 ? rad : rad * 0.5;
        const jx = Math.sin(r * 17 + s * 5 + shell) * 0.006;
        const jz = Math.cos(r * 11 + s * 9 + shell) * 0.006;
        pos.push(Math.cos(a) * sr + jx, y, Math.sin(a) * sr * 0.85 + jz);
        const c = baseCol.clone().lerp(amberCol, t > 0.78 ? 0.42 : 0.1);
        if (shell === 1) c.multiplyScalar(0.6);
        col.push(c.r, c.g, c.b);
        size.push(shell === 0 ? 1.55 : 1.15);
        seed.push(((r * 13 + s * 7 + shell * 19) % 73) / 73);
      }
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
 * High-density volumetric 3D Dotted Character projected from Vinod's Google Flow frame (`host_act3.jpg`):
 * - Dense 90x108 point-cloud face/jacket relief + rear volumetric depth hull
 * - Cyan & amber studio rim accents on silhouette contour edges
 * - Articulated dotted forearm gesture clusters & speaking pulse aura
 */
export function createDottedCharacterBot(
  imageUrl = './assets/flow-host/host_act3.jpg',
  { gridW = 90, gridH = 108, scale = 1.2 } = {}
) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const torsoClusterPivot = new THREE.Group();
  bodyPivot.add(torsoClusterPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.37 * scale, -0.14 * scale, 0.04 * scale);
  bodyPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.37 * scale, -0.14 * scale, 0.04 * scale);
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
    const amberRim = new THREE.Color('#F59E0B');

    for (let y = 0; y < gridH; y++) {
      const v = y / (gridH - 1);
      for (let x = 0; x < gridW; x++) {
        const u = x / (gridW - 1);
        if (u < 0.06 || u > 0.94 || v < 0.04 || v > 0.98) continue;

        const idx = (y * gridW + x) * 4;
        const r = pixels[idx] / 255;
        const g = pixels[idx + 1] / 255;
        const b = pixels[idx + 2] / 255;
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);

        const isDarkBg = luma < 0.08 && sat < 0.06;
        const isPaleBg = v < 0.65 && luma > 0.72 && sat < 0.14;
        if (isDarkBg || isPaleBg) continue;

        const nx = (u - 0.5) * 2;
        const ny = (0.5 - v) * 2;

        // Cylindrical torso + spherical cranial 3D relief projection
        let zFront = 0;
        if (ny > 0.12) {
          const rSq = (nx * nx) / 0.14 + ((ny - 0.44) * (ny - 0.44)) / 0.18;
          zFront = 0.29 * Math.sqrt(Math.max(0.02, 1.0 - Math.min(0.98, rSq)));
        } else if (ny > -0.04) {
          zFront = 0.21 * Math.sqrt(Math.max(0.04, 1.0 - Math.min(0.96, (nx * nx) / 0.22)));
        } else {
          const shoulderW = 0.8;
          zFront = 0.36 * Math.sqrt(Math.max(0.03, 1.0 - Math.min(0.97, (nx * nx) / (shoulderW * shoulderW))));
        }
        zFront += (0.55 - luma) * 0.05;

        const px = nx * scale * 0.52;
        const py = ny * scale * 0.56;

        // Rim light tinting along outer silhouette edges for luminous 3D sculpting
        const rimFactor = Math.min(1, Math.max(0, (Math.abs(nx) - 0.28) * 1.4));
        const baseCol = new THREE.Color(r, g, b)
          .lerp(cyanTint, 0.18 + rimFactor * 0.24)
          .lerp(amberRim, ny < 0.05 && nx < -0.35 ? 0.18 : 0.0);

        const jx = Math.sin(x * 11 + y * 3) * 0.004;
        const jy = Math.cos(x * 7 + y * 13) * 0.004;
        positions.push(px + jx, py + jy, zFront * scale);
        colors.push(baseCol.r, baseCol.g, baseCol.b);
        sizes.push(1.45 + luma * 0.85);
        seeds.push(((x * 17 + y * 29) % 97) / 97);

        // Volumetric depth shell (rear hemisphere + mid interior cluster points)
        if ((x + y) % 2 === 0 && zFront > 0.07) {
          const zBack = -zFront * 0.56 * scale;
          const backCol = cyanTint.clone().multiplyScalar(0.5);
          positions.push(px * 0.94 - jx, py, zBack);
          colors.push(backCol.r, backCol.g, backCol.b);
          sizes.push(1.25);
          seeds.push(((x * 31 + y * 19) % 89) / 89);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
    torsoClusterPivot.add(new THREE.Points(geo, material));
  };

  const leftArmDots = makeArticulatedLimbCluster({
    length: 0.4 * scale,
    radiusTop: 0.078 * scale,
    radiusBot: 0.052 * scale,
    rings: 11,
    segs: 12,
    colorHex: '#38BDF8',
    material
  });
  leftArmPivot.add(leftArmDots);

  const rightArmDots = makeArticulatedLimbCluster({
    length: 0.4 * scale,
    radiusTop: 0.078 * scale,
    radiusBot: 0.052 * scale,
    rings: 11,
    segs: 12,
    colorHex: '#38BDF8',
    material
  });
  rightArmPivot.add(rightArmDots);

  // Dual holographic projection rings under body pedestal
  const hoverRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.48 * scale, 0.011, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.58 })
  );
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.set(0, -0.58 * scale, 0);
  bodyPivot.add(hoverRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32 * scale, 0.008, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.45 })
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.set(0, -0.55 * scale, 0);
  bodyPivot.add(innerRing);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52 * scale, 0.52 * scale, 1.32 * scale, 16),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitProxy.position.set(0, 0.02 * scale, 0);
  root.add(hitProxy);

  let currentGesture = 'welcome';
  let speakEnergy = 0;

  const setGesture = (gesture = 'welcome', pulse = 0.85) => {
    currentGesture = gesture;
    speakEnergy = Math.max(speakEnergy, pulse);
  };

  const update = (t, dt = 0.016) => {
    material.uniforms.uTime.value = t;
    speakEnergy = Math.max(0, speakEnergy - dt * 0.42);
    material.uniforms.uSpeakPulse.value = speakEnergy;

    if (material.uniforms.uReducedMotion.value > 0.5) return;

    bodyPivot.position.y = Math.sin(t * 2.0) * 0.04;
    hoverRing.rotation.z = t * 0.75;
    innerRing.rotation.z = -t * 1.1;

    let targetLArmZ = 0.14;
    let targetLArmX = 0.08;
    let targetRArmZ = -0.14;
    let targetRArmX = 0.08;
    let targetBodyTurn = Math.sin(t * 0.7) * 0.18;

    if (currentGesture === 'welcome') {
      targetRArmZ = -1.75 + Math.sin(t * 5.0) * 0.24;
      targetRArmX = 0.42;
      targetLArmZ = 0.22;
    } else if (currentGesture === 'pointLeft') {
      targetLArmZ = 1.28;
      targetLArmX = 0.36;
      targetBodyTurn = 0.32;
    } else if (currentGesture === 'pointRight') {
      targetRArmZ = -1.28;
      targetRArmX = 0.36;
      targetBodyTurn = -0.32;
    } else if (currentGesture === 'walk') {
      targetLArmX = Math.sin(t * 4.5) * 0.34;
      targetRArmX = -Math.sin(t * 4.5) * 0.34;
      bodyPivot.rotation.x = 0.07;
    } else if (currentGesture === 'celebrate') {
      targetLArmZ = 2.0 + Math.sin(t * 3.5) * 0.15;
      targetRArmZ = -2.0 - Math.sin(t * 3.5) * 0.15;
    }

    if (currentGesture !== 'walk') {
      bodyPivot.rotation.x += (0 - bodyPivot.rotation.x) * 0.08;
    }

    leftArmPivot.rotation.z += (targetLArmZ - leftArmPivot.rotation.z) * 0.1;
    leftArmPivot.rotation.x += (targetLArmX - leftArmPivot.rotation.x) * 0.1;
    rightArmPivot.rotation.z += (targetRArmZ - rightArmPivot.rotation.z) * 0.1;
    rightArmPivot.rotation.x += (targetRArmX - rightArmPivot.rotation.x) * 0.1;
    torsoClusterPivot.rotation.y += (targetBodyTurn - torsoClusterPivot.rotation.y) * 0.06;
  };

  return { group: root, material, hitProxy, setGesture, update };
}

/**
 * Interactive standalone 3D Dotted Body Projection Viewer for inner studio layer.
 */
export class DottedPortraitViewer {
  constructor(canvas, imageUrl = './assets/flow-host/host_act3.jpg') {
    this.canvas = canvas;
    this.disposed = false;
    if (!this.canvas) return;

    const w = canvas.clientWidth || 340;
    const h = canvas.clientHeight || 340;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0B0D10');

    this.camera = new THREE.PerspectiveCamera(40, w / Math.max(1, h), 0.1, 20);
    this.camera.position.set(0, 0.02, 2.5);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);

    this.bot = createDottedCharacterBot(imageUrl, { gridW: 94, gridH: 112, scale: 1.32 });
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
      this.bot.group.rotation.y += (this.pointer.x * 0.52 - this.bot.group.rotation.y) * 0.05;
      this.bot.group.rotation.x += (-this.pointer.y * 0.16 - this.bot.group.rotation.x) * 0.05;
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
