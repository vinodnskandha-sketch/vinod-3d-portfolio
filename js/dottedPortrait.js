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
      float breath = sin(uTime * 2.0 + aSeed * 6.283) * (0.008 + uSpeakPulse * 0.018);
      pos.z += breath;
      pos.x += cos(uTime * 1.3 + pos.y * 3.2) * 0.005;
    }

    float hoverBoost = 0.0;
    if (uPointerActive > 0.5 && uReducedMotion < 0.5) {
      float d = distance(pos, uPointerLocal);
      if (d < 0.48 && d > 0.001) {
        float f = pow(1.0 - d / 0.48, 2.0);
        vec3 dir = normalize(pos - uPointerLocal);
        pos += dir * f * 0.16;
        pos.z += f * 0.2;
        hoverBoost = f;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vAlpha = clamp(0.9 + uSpeakPulse * 0.1 + hoverBoost * 0.15, 0.0, 1.0);
    gl_PointSize = clamp((aSize + hoverBoost * 1.5 + uSpeakPulse * 0.35) * uPixelRatio * (6.8 / max(1.6, -mvPos.z)), 1.5, 8.2);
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
    float disc = smoothstep(0.48, 0.2, d);
    if (disc < 0.08) discard;
    gl_FragColor = vec4(vColor, disc * vAlpha);
  }
`;

function makeArticulatedLimbCluster({ length, radiusTop, radiusBot, rings = 10, segs = 12, colorHex = '#38BDF8', material }) {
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
      // Outer + slight inner cluster dot so limb reads as dense 3D cluster
      for (let shell = 0; shell < 2; shell++) {
        const sr = shell === 0 ? rad : rad * 0.52;
        const jx = (Math.sin(r * 17 + s * 5 + shell) * 0.008);
        const jz = (Math.cos(r * 11 + s * 9 + shell) * 0.008);
        pos.push(Math.cos(a) * sr + jx, y, Math.sin(a) * sr * 0.85 + jz);
        const c = baseCol.clone().lerp(amberCol, t > 0.78 ? 0.35 : 0.08);
        if (shell === 1) c.multiplyScalar(0.65);
        col.push(c.r, c.g, c.b);
        size.push(shell === 0 ? 1.85 : 1.35);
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
 * Projects a Google Flow portrait/body photo into a multi-shell volumetric 3D Dotted Body:
 * - True anatomical cranial & shoulder-torso Z-projection + rear depth-cluster shell
 *   so inspecting from 30–90° side angles shows a solid 3D clustered body silhouette.
 * - Defaults to Vinod's Google Flow dark-jacket chest-up frame (`host_act3.jpg`),
 *   and cleanly accepts any replacement photo URL.
 */
export function createDottedCharacterBot(
  imageUrl = './assets/flow-host/host_act3.jpg',
  { gridW = 66, gridH = 78, scale = 1.18 } = {}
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

        // Clean background cut: works cleanly for BOTH dark studio obsidian (Google Flow) and pale backdrops
        const isDarkBg = luma < 0.085 && sat < 0.06;
        const isPaleBg = v < 0.65 && luma > 0.72 && sat < 0.14;
        if (isDarkBg || isPaleBg) continue;

        const nx = (u - 0.5) * 2;
        const ny = (0.5 - v) * 2;

        // Realistic 3D cylindrical torso + cranial curvature Z-projection
        let zFront = 0;
        if (ny > 0.12) {
          // Cranial / facial spherical relief
          const rSq = (nx * nx) / 0.14 + ((ny - 0.44) * (ny - 0.44)) / 0.18;
          zFront = 0.28 * Math.sqrt(Math.max(0.02, 1.0 - Math.min(0.98, rSq)));
        } else if (ny > -0.04) {
          // Neck / collar taper
          zFront = 0.2 * Math.sqrt(Math.max(0.04, 1.0 - Math.min(0.96, (nx * nx) / 0.22)));
        } else {
          // Broad architectural torso/shoulders cylinder projection
          const shoulderW = 0.78;
          zFront = 0.34 * Math.sqrt(Math.max(0.03, 1.0 - Math.min(0.97, (nx * nx) / (shoulderW * shoulderW))));
        }
        zFront += (0.5 - luma) * 0.04;

        const px = nx * scale * 0.52;
        const py = ny * scale * 0.56;
        const baseCol = new THREE.Color(r, g, b).lerp(cyanTint, 0.22);

        // Front cluster point
        const jx = Math.sin(x * 11 + y * 3) * 0.006;
        const jy = Math.cos(x * 7 + y * 13) * 0.006;
        positions.push(px + jx, py + jy, zFront * scale);
        colors.push(baseCol.r, baseCol.g, baseCol.b);
        sizes.push(1.75 + luma * 0.85);
        seeds.push(((x * 17 + y * 29) % 97) / 97);

        // Volumetric body cluster projection: secondary mid + back hemisphere dots for clear 3D volume from all angles
        if ((x + y) % 2 === 0 && zFront > 0.07) {
          const zBack = -zFront * 0.58 * scale;
          const backCol = cyanTint.clone().multiplyScalar(0.52);
          positions.push(px * 0.94 - jx, py, zBack);
          colors.push(backCol.r, backCol.g, backCol.b);
          sizes.push(1.45);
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

  // Sculpted dotted forearm/gesture clusters extending naturally from jacket shoulders
  const leftArmDots = makeArticulatedLimbCluster({
    length: 0.4 * scale,
    radiusTop: 0.078 * scale,
    radiusBot: 0.052 * scale,
    rings: 9,
    segs: 10,
    colorHex: '#38BDF8',
    material
  });
  leftArmPivot.add(leftArmDots);

  const rightArmDots = makeArticulatedLimbCluster({
    length: 0.4 * scale,
    radiusTop: 0.078 * scale,
    radiusBot: 0.052 * scale,
    rings: 9,
    segs: 10,
    colorHex: '#38BDF8',
    material
  });
  rightArmPivot.add(rightArmDots);

  // Sleek holographic projection disc beneath body cluster
  const hoverRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.48 * scale, 0.011, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.56 })
  );
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.set(0, -0.58 * scale, 0);
  bodyPivot.add(hoverRing);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52 * scale, 0.52 * scale, 1.3 * scale, 16),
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

    this.bot = createDottedCharacterBot(imageUrl, { gridW: 72, gridH: 84, scale: 1.32 });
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
