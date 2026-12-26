import * as THREE from 'three';

const DOTTED_VERT = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aSeed;
  attribute vec4 aWeights; // x: headWeight, y: leftShoulder, z: rightShoulder, w: torsoWeight

  uniform float uTime;
  uniform float uSpeakPulse;
  uniform float uReducedMotion;
  uniform float uPixelRatio;
  uniform vec3 uPointerLocal;
  uniform float uPointerActive;
  uniform vec3 uHeadRot;     // x: pitch, y: yaw, z: roll
  uniform vec2 uTorsoRot;    // x: yaw, y: forward lean
  uniform vec3 uNeckPivot;
  uniform float uScale;

  varying vec3 vColor;
  varying float vAlpha;

  vec3 rotX(vec3 v, float a) {
    float c = cos(a), s = sin(a);
    return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);
  }
  vec3 rotY(vec3 v, float a) {
    float c = cos(a), s = sin(a);
    return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
  }
  vec3 rotZ(vec3 v, float a) {
    float c = cos(a), s = sin(a);
    return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z);
  }

  void main() {
    vColor = aColor;
    vec3 pos = position;

    if (uReducedMotion < 0.5) {
      float headW = aWeights.x;
      float sL = aWeights.y;
      float sR = aWeights.z;
      float torsoW = aWeights.w;

      // 1. Natural breathing & chest expansion (4-second respiratory cycle)
      float breathCycle = sin(uTime * 1.55);
      float shoulderLift = (sL + sR) * (0.008 * uScale * breathCycle);
      pos.y += shoulderLift + torsoW * 0.004 * uScale * breathCycle;
      pos.z += torsoW * (0.011 * uScale * breathCycle + uSpeakPulse * 0.006 * uScale * sin(uTime * 3.8 + aSeed * 3.14));

      // Subtle conversational asymmetry on shoulders (fluid human weight shift)
      pos.y += sL * (uTorsoRot.x * 0.045 * uScale);
      pos.y -= sR * (uTorsoRot.x * 0.045 * uScale);
      pos.z += (sL - sR) * (uTorsoRot.x * 0.08 * uScale);

      // 2. Smooth spine / torso turn & slight welcoming lean around waist
      float torsoFactor = clamp(torsoW + headW * 0.65, 0.0, 1.0);
      vec3 hipPivot = vec3(0.0, -0.45 * uScale, 0.0);
      vec3 relTorso = pos - hipPivot;
      relTorso = rotY(relTorso, uTorsoRot.x * 0.55 * torsoFactor);
      relTorso = rotX(relTorso, uTorsoRot.y * 0.45 * torsoFactor);
      pos = hipPivot + relTorso;

      // 3. Fluid neck-pivoted cranial look, nod & tilt (blended smoothly across neck gradient)
      if (headW > 0.001) {
        vec3 relHead = pos - uNeckPivot;
        vec3 rotatedHead = rotZ(rotX(rotY(relHead, uHeadRot.y * headW), uHeadRot.x * headW), uHeadRot.z * headW);
        pos = uNeckPivot + rotatedHead;
      }

      // 4. Micro sci-fi holographic shimmer (subtle, non-mechanical)
      float shimmer = sin(uTime * 2.2 + aSeed * 6.283 + pos.y * 4.0) * 0.0022 * uScale;
      pos.z += shimmer;
    }

    float hoverBoost = 0.0;
    if (uPointerActive > 0.5 && uReducedMotion < 0.5) {
      float d = distance(pos, uPointerLocal);
      if (d < 0.48 && d > 0.001) {
        float f = pow(1.0 - d / 0.48, 2.0);
        vec3 dir = normalize(pos - uPointerLocal);
        pos += dir * f * 0.13;
        pos.z += f * 0.16;
        hoverBoost = f;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vAlpha = clamp(0.93 + uSpeakPulse * 0.07 + hoverBoost * 0.12, 0.0, 1.0);
    gl_PointSize = clamp((aSize + hoverBoost * 1.15 + uSpeakPulse * 0.22) * uPixelRatio * (5.2 / max(1.6, -mvPos.z)), 1.3, 5.2);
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

const WAVE_VERT = `
  attribute float aPhase;
  attribute float aStrand;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uSpeakPulse;
  uniform float uGestureDir;   // -1 left sweep, 0 calm chest orbit, +1 right sweep
  uniform float uCelebrate;    // 0..1 rising celebration field
  uniform float uReducedMotion;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 p = position;

    if (uReducedMotion < 0.5) {
      float flow = uTime * (1.45 + uSpeakPulse * 1.15) + aPhase * 6.28318;
      float amp = 0.042 + uSpeakPulse * 0.048 + uCelebrate * 0.035;
      p.y += sin(flow + aStrand * 1.7) * amp;

      // Subtle directional light-stream sweep instead of robotic arm sticks
      float angle = atan(p.z, p.x);
      float targetAngle = uGestureDir < -0.1 ? 3.14159 : (uGestureDir > 0.1 ? 0.0 : angle);
      float focusStrength = abs(uGestureDir) * max(0.0, cos(angle - targetAngle));
      p.x += uGestureDir * focusStrength * 0.19;
      p.y += focusStrength * 0.08 + uCelebrate * (0.14 + sin(aPhase * 9.0 + uTime * 3.0) * 0.06);
      p.z += cos(flow * 0.8) * 0.02;
    }

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vAlpha = clamp(0.55 + uSpeakPulse * 0.35 + uCelebrate * 0.18, 0.25, 0.96);
    gl_PointSize = clamp((1.35 + uSpeakPulse * 0.65) * uPixelRatio * (4.8 / max(1.6, -mvPos.z)), 1.2, 4.2);
    gl_Position = projectionMatrix * mvPos;
  }
`;

function createHoloWaveRibbon(scale, reduced) {
  const pos = [];
  const col = [];
  const phase = [];
  const strand = [];

  const cyan = new THREE.Color('#38BDF8');
  const amber = new THREE.Color('#F59E0B');

  const strands = 3;
  const countPerStrand = 92;
  for (let s = 0; s < strands; s++) {
    const baseRadius = (0.45 + s * 0.036) * scale;
    const baseY = (-0.21 + (s - 1) * 0.028) * scale;
    for (let i = 0; i < countPerStrand; i++) {
      const t = i / countPerStrand;
      const theta = t * Math.PI * 2;
      // Leave clean breathing gap directly in front of lower face / upper lapel
      const frontFade = Math.abs(Math.sin(theta * 0.5)) * 0.08;
      const r = baseRadius + frontFade * scale;
      pos.push(Math.cos(theta) * r, baseY, Math.sin(theta) * r * 0.72);
      const mix = 0.5 + 0.5 * Math.sin(theta * 2.0 + s * 1.1);
      const c = cyan.clone().lerp(amber, mix);
      col.push(c.r, c.g, c.b);
      phase.push(t);
      strand.push(s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
  geo.setAttribute('aStrand', new THREE.Float32BufferAttribute(strand, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: WAVE_VERT,
    fragmentShader: DOTTED_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpeakPulse: { value: 0 },
      uGestureDir: { value: 0 },
      uCelebrate: { value: 0 },
      uReducedMotion: { value: reduced ? 1.0 : 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    }
  });

  const points = new THREE.Points(geo, mat);
  points.rotation.x = 0.14;
  return { points, material: mat };
}

/**
 * High-density volumetric 3D Dotted Holographic Character projected from Vinod's Google Flow portrait (`host_act3.jpg`):
 * - Dense 96x116 volumetric point-cloud with sculpted cranial + jacket Z-relief & rear hull
 * - Smooth bone-weighted vertex shader kinematics (natural neck look/nods, chest breathing, shoulder sway)
 * - Sleek cyan & amber orbital wave aura (replacing artificial robotic cylinder arms completely)
 */
export function createDottedCharacterBot(
  imageUrl = './assets/flow-host/host_act3.jpg',
  { gridW = 96, gridH = 116, scale = 1.24 } = {}
) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const torsoClusterPivot = new THREE.Group();
  bodyPivot.add(torsoClusterPivot);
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
      uPointerActive: { value: 0.0 },
      uHeadRot: { value: new THREE.Vector3(0, 0, 0) },
      uTorsoRot: { value: new THREE.Vector2(0, 0) },
      uNeckPivot: { value: new THREE.Vector3(0, 0.08 * scale, 0.03 * scale) },
      uScale: { value: scale }
    }
  });

  const holoWave = createHoloWaveRibbon(scale, reduced);
  torsoClusterPivot.add(holoWave.points);

  const smoothstep = (edge0, edge1, x) => {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };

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
    const weights = [];
    const cyanTint = new THREE.Color('#38BDF8');
    const amberRim = new THREE.Color('#F59E0B');

    for (let y = 0; y < gridH; y++) {
      const v = y / (gridH - 1);
      for (let x = 0; x < gridW; x++) {
        const u = x / (gridW - 1);
        if (u < 0.05 || u > 0.95 || v < 0.04 || v > 0.98) continue;

        const idx = (y * gridW + x) * 4;
        const r = pixels[idx] / 255;
        const g = pixels[idx + 1] / 255;
        const b = pixels[idx + 2] / 255;
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);

        const isDarkBg = luma < 0.085 && sat < 0.06;
        const isPaleBg = v < 0.65 && luma > 0.74 && sat < 0.14;
        if (isDarkBg || isPaleBg) continue;

        const nx = (u - 0.5) * 2;
        const ny = (0.5 - v) * 2;

        // Anatomically grounded facial & tailored-jacket 3D depth relief
        let zFront = 0;
        if (ny > 0.12) {
          const rSq = (nx * nx) / 0.145 + ((ny - 0.44) * (ny - 0.44)) / 0.19;
          zFront = 0.30 * Math.sqrt(Math.max(0.02, 1.0 - Math.min(0.98, rSq)));
          // Nose bridge & brow slight sculpted prominence
          const noseProm = Math.exp(-(nx * nx) * 42.0 - ((ny - 0.41) * (ny - 0.41)) * 18.0) * 0.055;
          zFront += noseProm;
        } else if (ny > -0.04) {
          zFront = 0.22 * Math.sqrt(Math.max(0.04, 1.0 - Math.min(0.96, (nx * nx) / 0.23)));
        } else {
          const shoulderW = 0.82;
          zFront = 0.37 * Math.sqrt(Math.max(0.03, 1.0 - Math.min(0.97, (nx * nx) / (shoulderW * shoulderW))));
        }
        zFront += (0.52 - luma) * 0.045;

        const px = nx * scale * 0.53;
        const py = ny * scale * 0.57;

        // Anatomical kinematic weights for smooth natural bending
        const headWeight = 1.0 - smoothstep(0.41, 0.57, v);
        const shoulderBand = smoothstep(0.48, 0.62, v);
        const shoulderLWeight = shoulderBand * smoothstep(-0.12, -0.58, nx);
        const shoulderRWeight = shoulderBand * smoothstep(0.12, 0.58, nx);
        const torsoWeight = smoothstep(0.46, 0.68, v);

        const rimFactor = Math.min(1, Math.max(0, (Math.abs(nx) - 0.28) * 1.4));
        const baseCol = new THREE.Color(r, g, b)
          .lerp(cyanTint, 0.16 + rimFactor * 0.25)
          .lerp(amberRim, ny < 0.05 && nx < -0.35 ? 0.16 : 0.0);

        const jx = Math.sin(x * 11 + y * 3) * 0.0038;
        const jy = Math.cos(x * 7 + y * 13) * 0.0038;
        positions.push(px + jx, py + jy, zFront * scale);
        colors.push(baseCol.r, baseCol.g, baseCol.b);
        sizes.push(1.42 + luma * 0.82);
        seeds.push(((x * 17 + y * 29) % 97) / 97);
        weights.push(headWeight, shoulderLWeight, shoulderRWeight, torsoWeight);

        // Volumetric depth shell (rear hemisphere + mid interior cluster points)
        if ((x + y) % 2 === 0 && zFront > 0.065) {
          const zBack = -zFront * 0.58 * scale;
          const backCol = cyanTint.clone().multiplyScalar(0.48);
          positions.push(px * 0.94 - jx, py, zBack);
          colors.push(backCol.r, backCol.g, backCol.b);
          sizes.push(1.22);
          seeds.push(((x * 31 + y * 19) % 89) / 89);
          weights.push(headWeight, shoulderLWeight, shoulderRWeight, torsoWeight);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
    geo.setAttribute('aWeights', new THREE.Float32BufferAttribute(weights, 4));
    torsoClusterPivot.add(new THREE.Points(geo, material));
  };

  // Dual holographic projection rings under body pedestal
  const hoverRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.48 * scale, 0.01, 10, 56),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.55 })
  );
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.set(0, -0.58 * scale, 0);
  bodyPivot.add(hoverRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32 * scale, 0.0075, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.44 })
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

  let curHeadPitch = 0;
  let curHeadYaw = 0;
  let curHeadRoll = 0;
  let curTorsoYaw = 0;
  let curTorsoLean = 0;
  let curGestureDir = 0;
  let curCelebrate = 0;

  const setGesture = (gesture = 'welcome', pulse = 0.85) => {
    currentGesture = gesture;
    speakEnergy = Math.max(speakEnergy, pulse);
  };

  const update = (t, dt = 0.016) => {
    material.uniforms.uTime.value = t;
    holoWave.material.uniforms.uTime.value = t;

    speakEnergy = Math.max(0, speakEnergy - dt * 0.36);
    material.uniforms.uSpeakPulse.value = speakEnergy;
    holoWave.material.uniforms.uSpeakPulse.value = speakEnergy;

    if (material.uniforms.uReducedMotion.value > 0.5) return;

    // Gentle weightless levitation & pedestal aura
    bodyPivot.position.y = Math.sin(t * 1.45) * 0.028;
    hoverRing.rotation.z = t * 0.58;
    innerRing.rotation.z = -t * 0.86;
    hoverRing.material.opacity = 0.48 + speakEnergy * 0.25;

    // Organic baseline human idle micro-motion (conversational head sway + breathing cadence)
    const speakNod = speakEnergy * (Math.sin(t * 3.4) * 0.065 + 0.025);
    const speakTilt = speakEnergy * Math.sin(t * 1.9 + 0.7) * 0.055;
    let targetHeadYaw = Math.sin(t * 0.55) * 0.09;
    let targetHeadPitch = Math.sin(t * 0.9) * 0.03 + speakNod;
    let targetHeadRoll = Math.sin(t * 0.45) * 0.04 + speakTilt;
    let targetTorsoYaw = Math.sin(t * 0.4) * 0.08;
    let targetTorsoLean = 0.02;
    let targetGestureDir = 0;
    let targetCelebrate = 0;

    if (currentGesture === 'welcome') {
      targetHeadPitch += 0.06 * Math.sin(t * 2.1);
      targetTorsoLean = 0.06;
      targetCelebrate = 0.35;
    } else if (currentGesture === 'pointLeft') {
      targetHeadYaw = 0.34 + Math.sin(t * 0.9) * 0.05;
      targetHeadRoll = -0.06;
      targetTorsoYaw = 0.26;
      targetGestureDir = -1.0;
    } else if (currentGesture === 'pointRight') {
      targetHeadYaw = -0.34 + Math.sin(t * 0.9) * 0.05;
      targetHeadRoll = 0.06;
      targetTorsoYaw = -0.26;
      targetGestureDir = 1.0;
    } else if (currentGesture === 'walk') {
      targetTorsoLean = 0.09;
      targetTorsoYaw = Math.sin(t * 2.4) * 0.14;
      targetHeadYaw = Math.sin(t * 1.2) * 0.12;
      targetHeadPitch += Math.sin(t * 4.2) * 0.025;
    } else if (currentGesture === 'celebrate') {
      targetHeadPitch -= 0.05;
      targetHeadRoll = Math.sin(t * 1.8) * 0.08;
      targetTorsoLean = -0.03;
      targetCelebrate = 1.0;
    }

    const ease = Math.min(1, dt * 4.5);
    curHeadPitch += (targetHeadPitch - curHeadPitch) * ease;
    curHeadYaw += (targetHeadYaw - curHeadYaw) * ease;
    curHeadRoll += (targetHeadRoll - curHeadRoll) * ease;
    curTorsoYaw += (targetTorsoYaw - curTorsoYaw) * ease;
    curTorsoLean += (targetTorsoLean - curTorsoLean) * ease;
    curGestureDir += (targetGestureDir - curGestureDir) * ease;
    curCelebrate += (targetCelebrate - curCelebrate) * ease;

    material.uniforms.uHeadRot.value.set(curHeadPitch, curHeadYaw, curHeadRoll);
    material.uniforms.uTorsoRot.value.set(curTorsoYaw, curTorsoLean);
    holoWave.material.uniforms.uGestureDir.value = curGestureDir;
    holoWave.material.uniforms.uCelebrate.value = curCelebrate;
    holoWave.points.rotation.y = curTorsoYaw * 0.4;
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

    this.bot = createDottedCharacterBot(imageUrl, { gridW: 96, gridH: 116, scale: 1.32 });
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
      this.bot.group.rotation.y += (this.pointer.x * 0.45 - this.bot.group.rotation.y) * 0.05;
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
