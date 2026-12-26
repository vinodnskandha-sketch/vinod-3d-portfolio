import * as THREE from 'three';

const DOTTED_VERT = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aSeed;
  attribute vec4 aWeights;     // x: headWeight, y: leftShoulder, z: rightShoulder, w: torsoWeight
  attribute float aMouthWeight; // lip & jaw articulation weight (0..1)

  uniform float uTime;
  uniform float uSpeakPulse;
  uniform float uMouthOpen;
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

      // 1. Audio-synchronized lip/jaw articulation while speaking
      if (aMouthWeight > 0.005 && uMouthOpen > 0.005) {
        float jawDrop = aMouthWeight * uMouthOpen * 0.028 * uScale;
        pos.y -= jawDrop;
        pos.z -= aMouthWeight * uMouthOpen * 0.007 * uScale;
        // Slight subtle cheek & chin shadow modulation during open vowels
        vColor *= (1.0 - aMouthWeight * uMouthOpen * 0.24);
      }

      // 2. Natural breathing & gentle chest expansion
      float breathCycle = sin(uTime * 1.55);
      float shoulderLift = (sL + sR) * (0.006 * uScale * breathCycle);
      pos.y += shoulderLift + torsoW * 0.003 * uScale * breathCycle;
      pos.z += torsoW * (0.009 * uScale * breathCycle + uSpeakPulse * 0.004 * uScale * sin(uTime * 3.6 + aSeed * 3.14));

      // Subtle conversational asymmetry on shoulders
      pos.y += sL * (uTorsoRot.x * 0.036 * uScale);
      pos.y -= sR * (uTorsoRot.x * 0.036 * uScale);
      pos.z += (sL - sR) * (uTorsoRot.x * 0.065 * uScale);

      // 3. Smooth torso turn & inviting slight lean around base
      float torsoFactor = clamp(torsoW + headW * 0.65, 0.0, 1.0);
      vec3 hipPivot = vec3(0.0, -0.45 * uScale, 0.0);
      vec3 relTorso = pos - hipPivot;
      relTorso = rotY(relTorso, uTorsoRot.x * 0.5 * torsoFactor);
      relTorso = rotX(relTorso, uTorsoRot.y * 0.4 * torsoFactor);
      pos = hipPivot + relTorso;

      // 4. Fluid neck-pivoted cranial look, nod & tilt
      if (headW > 0.001) {
        vec3 relHead = pos - uNeckPivot;
        vec3 rotatedHead = rotZ(rotX(rotY(relHead, uHeadRot.y * headW), uHeadRot.x * headW), uHeadRot.z * headW);
        pos = uNeckPivot + rotatedHead;
      }
    }

    float hoverBoost = 0.0;
    if (uPointerActive > 0.5 && uReducedMotion < 0.5) {
      float d = distance(pos, uPointerLocal);
      if (d < 0.42 && d > 0.001) {
        float f = pow(1.0 - d / 0.42, 2.0);
        vec3 dir = normalize(pos - uPointerLocal);
        pos += dir * f * 0.09;
        pos.z += f * 0.12;
        hoverBoost = f;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vAlpha = clamp(0.95 + uSpeakPulse * 0.05 + hoverBoost * 0.08, 0.0, 1.0);
    gl_PointSize = clamp((aSize + hoverBoost * 0.8 + uSpeakPulse * 0.12) * uPixelRatio * (5.2 / max(1.6, -mvPos.z)), 1.25, 4.4);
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
    float disc = smoothstep(0.48, 0.16, d);
    if (disc < 0.06) discard;
    gl_FragColor = vec4(vColor, disc * vAlpha);
  }
`;

/**
 * High-definition photorealistic 3D Dotted Character projected from Vinod's unified studio portrait
 * (`vinod_real_studio.jpg`):
 * - Clean volumetric point-cloud preserving authentic skin tones, eyes, beard & hair
 * - Zero stray ear/halo dots or jitter artifacts on the portrait silhouette
 * - Real-time lip/jaw articulation synced to audio amplitude (`setMouthLevel`)
 * - Smooth anatomical vertex-weighted head-look, conversational nods, and breathing posture
 */
export function createDottedCharacterBot(
  imageUrl = './assets/flow-host/vinod_real_studio.jpg',
  { gridW = 148, gridH = 176, scale = 1.24, showPedestal = true } = {}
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
      uMouthOpen: { value: 0 },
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
    const mouthWeights = [];
    const subtleJacketRim = new THREE.Color('#38BDF8');

    for (let y = 0; y < gridH; y++) {
      const v = y / (gridH - 1);
      for (let x = 0; x < gridW; x++) {
        const u = x / (gridW - 1);
        if (u < 0.02 || u > 0.98 || v < 0.03 || v > 0.99) continue;

        const idx = (y * gridW + x) * 4;
        const r = pixels[idx] / 255;
        const g = pixels[idx + 1] / 255;
        const b = pixels[idx + 2] / 255;
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);

        // Clean background cull for pure matte dark #0B0D10 studio backdrop
        const isDarkBg = luma < 0.09 && sat < 0.07;
        const inOuterEarSky = v < 0.56 && (u < 0.22 || u > 0.78) && luma < 0.14;
        if (isDarkBg || inOuterEarSky) continue;

        const nx = (u - 0.5) * 2;
        const ny = (0.5 - v) * 2;

        // Smooth continuous 3D depth relief across cranium, jaw, neck, and jacket shoulders
        const rHeadSq = (nx * nx) / 0.16 + ((ny - 0.34) * (ny - 0.34)) / 0.24;
        const zHead =
          0.29 * Math.sqrt(Math.max(0.02, 1.0 - Math.min(0.98, rHeadSq))) +
          Math.exp(-(nx * nx) * 42.0 - (ny - 0.34) * (ny - 0.34) * 18.0) * 0.05;
        const zNeck = 0.23 * Math.sqrt(Math.max(0.04, 1.0 - Math.min(0.96, (nx * nx) / 0.25)));
        const zTorso = 0.35 * Math.sqrt(Math.max(0.03, 1.0 - Math.min(0.97, (nx * nx) / 0.78)));

        const wNeck = smoothstep(0.16, -0.04, ny);
        const wTorso = smoothstep(-0.02, -0.28, ny);
        let zFront = zHead * (1 - wNeck) + zNeck * wNeck;
        zFront = zFront * (1 - wTorso) + zTorso * wTorso;
        zFront += (0.50 - luma) * 0.03;

        const px = nx * scale * 0.54;
        const py = ny * scale * 0.57;

        const headWeight = 1.0 - smoothstep(0.43, 0.58, v);
        const shoulderBand = smoothstep(0.50, 0.64, v);
        const shoulderLWeight = shoulderBand * smoothstep(-0.12, -0.58, nx);
        const shoulderRWeight = shoulderBand * smoothstep(0.12, 0.58, nx);
        const torsoWeight = smoothstep(0.48, 0.68, v);

        // Lower-lip & jaw weight centered precisely around v = 0.50..0.59 in vinod_real_studio.jpg
        const mx = nx / 0.16;
        const my = (v - 0.538) / 0.058;
        const mDist = mx * mx + my * my;
        const mouthWeight = v > 0.492 && mDist < 1.0 ? Math.pow(1.0 - mDist, 1.45) : 0.0;

        const baseCol = new THREE.Color(r, g, b);
        if (v > 0.60) {
          const jacketRim = Math.min(0.18, Math.max(0, (Math.abs(nx) - 0.48) * 0.35));
          if (jacketRim > 0.005) baseCol.lerp(subtleJacketRim, jacketRim);
        }

        positions.push(px, py, zFront * scale);
        colors.push(baseCol.r, baseCol.g, baseCol.b);
        sizes.push(1.22 + luma * 0.55);
        seeds.push(((x * 17 + y * 29) % 97) / 97);
        weights.push(headWeight, shoulderLWeight, shoulderRWeight, torsoWeight);
        mouthWeights.push(mouthWeight);

        if ((x + y) % 3 === 0 && Math.abs(nx) < 0.36 && zFront > 0.14) {
          const zBack = -zFront * 0.45 * scale;
          const backCol = new THREE.Color(r * 0.22, g * 0.24, b * 0.28);
          positions.push(px * 0.85, py * 0.96, zBack);
          colors.push(backCol.r, backCol.g, backCol.b);
          sizes.push(1.1);
          seeds.push(((x * 31 + y * 19) % 89) / 89);
          weights.push(headWeight, shoulderLWeight, shoulderRWeight, torsoWeight);
          mouthWeights.push(0);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
    geo.setAttribute('aWeights', new THREE.Float32BufferAttribute(weights, 4));
    geo.setAttribute('aMouthWeight', new THREE.Float32BufferAttribute(mouthWeights, 1));
    torsoClusterPivot.add(new THREE.Points(geo, material));
  };

  let hoverRing = null;
  let innerRing = null;
  if (showPedestal) {
    hoverRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.48 * scale, 0.009, 10, 56),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.45 })
    );
    hoverRing.rotation.x = Math.PI / 2;
    hoverRing.position.set(0, -0.58 * scale, 0);
    bodyPivot.add(hoverRing);

    innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32 * scale, 0.0065, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.34 })
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.set(0, -0.55 * scale, 0);
    bodyPivot.add(innerRing);
  }

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52 * scale, 0.52 * scale, 1.32 * scale, 16),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitProxy.position.set(0, 0.02 * scale, 0);
  root.add(hitProxy);

  let currentGesture = 'welcome';
  let speakEnergy = 0;
  let targetMouthLevel = 0;
  let curMouthLevel = 0;

  let curHeadPitch = 0;
  let curHeadYaw = 0;
  let curHeadRoll = 0;
  let curTorsoYaw = 0;
  let curTorsoLean = 0;

  const setGesture = (gesture = 'welcome', pulse = 0.85) => {
    currentGesture = gesture;
    speakEnergy = Math.max(speakEnergy, pulse);
  };

  const setMouthLevel = (level = 0) => {
    targetMouthLevel = THREE.MathUtils.clamp(level, 0, 1);
    if (targetMouthLevel > 0.04) {
      speakEnergy = Math.max(speakEnergy, targetMouthLevel * 0.9);
    }
  };

  const update = (t, dt = 0.016) => {
    material.uniforms.uTime.value = t;

    speakEnergy = Math.max(0, speakEnergy - dt * 0.45);
    material.uniforms.uSpeakPulse.value = speakEnergy;

    // Fast mouth open, smooth natural close so lip movement tracks speech syllables crisply
    const mLerp = targetMouthLevel > curMouthLevel ? 0.38 : 0.22;
    curMouthLevel += (targetMouthLevel - curMouthLevel) * mLerp;
    material.uniforms.uMouthOpen.value = curMouthLevel;

    if (material.uniforms.uReducedMotion.value > 0.5) return;

    bodyPivot.position.y = Math.sin(t * 1.45) * 0.022;
    if (hoverRing && innerRing) {
      hoverRing.rotation.z = t * 0.5;
      innerRing.rotation.z = -t * 0.8;
      hoverRing.material.opacity = 0.4 + speakEnergy * 0.22;
    }

    const activeSpeech = Math.max(speakEnergy, curMouthLevel);
    const speakNod = activeSpeech * (Math.sin(t * 3.8) * 0.055 + 0.018);
    const speakTilt = activeSpeech * Math.sin(t * 2.1 + 0.7) * 0.045;
    let targetHeadYaw = Math.sin(t * 0.55) * 0.075;
    let targetHeadPitch = Math.sin(t * 0.9) * 0.022 + speakNod;
    let targetHeadRoll = Math.sin(t * 0.45) * 0.03 + speakTilt;
    let targetTorsoYaw = Math.sin(t * 0.4) * 0.065;
    let targetTorsoLean = 0.02;

    if (currentGesture === 'welcome') {
      targetHeadPitch += 0.04 * Math.sin(t * 2.0);
      targetTorsoLean = 0.04;
    } else if (currentGesture === 'pointLeft') {
      targetHeadYaw = 0.28 + Math.sin(t * 0.9) * 0.04;
      targetHeadRoll = -0.04;
      targetTorsoYaw = 0.2;
    } else if (currentGesture === 'pointRight') {
      targetHeadYaw = -0.28 + Math.sin(t * 0.9) * 0.04;
      targetHeadRoll = 0.04;
      targetTorsoYaw = -0.2;
    } else if (currentGesture === 'walk') {
      targetTorsoLean = 0.07;
      targetTorsoYaw = Math.sin(t * 2.2) * 0.1;
      targetHeadYaw = Math.sin(t * 1.1) * 0.09;
      targetHeadPitch += Math.sin(t * 3.8) * 0.02;
    } else if (currentGesture === 'celebrate') {
      targetHeadPitch -= 0.035;
      targetHeadRoll = Math.sin(t * 1.8) * 0.06;
      targetTorsoLean = -0.02;
    }

    const ease = Math.min(1, dt * 4.5);
    curHeadPitch += (targetHeadPitch - curHeadPitch) * ease;
    curHeadYaw += (targetHeadYaw - curHeadYaw) * ease;
    curHeadRoll += (targetHeadRoll - curHeadRoll) * ease;
    curTorsoYaw += (targetTorsoYaw - curTorsoYaw) * ease;
    curTorsoLean += (targetTorsoLean - curTorsoLean) * ease;

    material.uniforms.uHeadRot.value.set(curHeadPitch, curHeadYaw, curHeadRoll);
    material.uniforms.uTorsoRot.value.set(curTorsoYaw, curTorsoLean);
  };

  return { group: root, material, hitProxy, setGesture, setMouthLevel, update };
}

/**
 * Interactive standalone 3D Dotted Body Projection Viewer for inner studio layer.
 */
export class DottedPortraitViewer {
  constructor(canvas, imageUrl = './assets/flow-host/vinod_real_studio.jpg') {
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

    this.bot = createDottedCharacterBot(imageUrl, { gridW: 156, gridH: 184, scale: 1.32 });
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
      this.bot.group.rotation.y += (this.pointer.x * 0.42 - this.bot.group.rotation.y) * 0.05;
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
