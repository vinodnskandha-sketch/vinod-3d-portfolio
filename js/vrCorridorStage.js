import * as THREE from 'three';
import { createDottedCharacterBot } from './dottedPortrait.js?v=20261227e';
import { createCosmicBackdrop } from './cosmicBackdrop.js?v=20261227e';

const HOLO_VIDEO_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HOLO_VIDEO_FRAG = `
  uniform sampler2D uMap;
  uniform sampler2D uPrevMap;
  uniform float uBlend;
  uniform float uTime;
  uniform float uSpeech;
  uniform float uFlipX;
  uniform float uPrevFlipX;
  uniform float uFade;
  uniform float uReveal;
  varying vec2 vUv;

  vec4 sampleClip(sampler2D mapTex, vec2 rawUv, float flipVal) {
    vec2 uv = vec2(flipVal < 0.0 ? (1.0 - rawUv.x) : rawUv.x, rawUv.y);
    // Real-time audio-driven photographic mouth articulation on full-body Vinod (mouth at x=0.50, y=0.818)
    vec2 mDelta = uv - vec2(0.50, 0.818);
    vec2 mNorm = vec2(mDelta.x / 0.018, mDelta.y / 0.014);
    float mMask = exp(-dot(mNorm, mNorm) * 1.8);
    float lowerJaw = smoothstep(0.004, -0.006, mDelta.y) * mMask;
    vec2 sampleUv = uv;
    sampleUv.y += lowerJaw * clamp(uSpeech, 0.0, 1.0) * 0.0065;

    vec4 tex = texture2D(mapTex, clamp(sampleUv, 0.001, 0.999));
    vec3 col = tex.rgb;
    float cavity = exp(-(mNorm.x * mNorm.x * 2.5 + mNorm.y * mNorm.y * 4.5)) * smoothstep(0.1, 0.65, uSpeech);
    col *= (1.0 - cavity * 0.45);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    float keyAlpha = smoothstep(0.032, 0.135, luma);
    float edgeX = smoothstep(0.20, 0.30, uv.x) * smoothstep(0.84, 0.74, uv.x);
    float edgeY = smoothstep(0.01, 0.08, uv.y) * smoothstep(0.99, 0.92, uv.y);
    return vec4(col, keyAlpha * edgeX * edgeY);
  }

  void main() {
    vec4 cur = sampleClip(uMap, vUv, uFlipX);
    vec4 blended = cur;
    if (uBlend < 0.999) {
      vec4 prev = sampleClip(uPrevMap, vUv, uPrevFlipX);
      blended = mix(prev, cur, uBlend);
    }

    // Volumetric top-to-down holographic portal load sweep (uReveal 0 -> 1, reveals head -> feet!)
    float revealEdge = 1.0 - uReveal;
    float revealMask = smoothstep(revealEdge - 0.04, revealEdge + 0.06, vUv.y);
    float scanBeam = smoothstep(0.08, 0.0, abs(vUv.y - revealEdge)) * (1.0 - smoothstep(0.96, 1.0, uReveal));

    float alpha = blended.a * uFade * revealMask;
    if (alpha < 0.02) discard;

    // Subtle cinematic holographic scanline, crossfade shimmer, materialization beam & speech-reactive cyan rim
    float scan = 0.97 + 0.03 * sin(vUv.y * 210.0 - uTime * 3.4);
    float edgeX = smoothstep(0.20, 0.30, vUv.x) * smoothstep(0.84, 0.74, vUv.x);
    float rim = (1.0 - edgeX) * 0.35 + smoothstep(0.12, 0.0, vUv.y) * 0.3;
    float crossGlow = sin(clamp(uBlend, 0.0, 1.0) * 3.14159) * 0.16;
    vec3 holoTint = vec3(0.22, 0.74, 0.97) * (rim * (0.24 + uSpeech * 0.4) + scanBeam * 1.45 + crossGlow);
    gl_FragColor = vec4(blended.rgb * scan + holoTint, alpha * 0.98);
  }
`;

function createHologramVideoPresenter({ welcomeSrc, presentSrc, aiPresentSrc, walkSrc, creativeSrc, cadSrc, celebrateSrc }) {
  const group = new THREE.Group();

  const makeVid = (src) => {
    const v = document.createElement('video');
    v.src = src;
    v.crossOrigin = 'anonymous';
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'metadata';
    const tex = new THREE.VideoTexture(v);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return { video: v, tex };
  };

  const clips = {
    welcome: makeVid(welcomeSrc),
    present: makeVid(presentSrc),
    aiPresent: makeVid(aiPresentSrc || presentSrc),
    walk: makeVid(walkSrc || welcomeSrc),
    creative: makeVid(creativeSrc || presentSrc),
    cad: makeVid(cadSrc || presentSrc),
    celebrate: makeVid(celebrateSrc || welcomeSrc)
  };
  let activeKey = 'welcome';
  let prevKey = 'welcome';
  let blendProgress = 1.0;
  clips.welcome.video.play().catch(() => {});

  const material = new THREE.ShaderMaterial({
    vertexShader: HOLO_VIDEO_VERT,
    fragmentShader: HOLO_VIDEO_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: clips.welcome.tex },
      uPrevMap: { value: clips.welcome.tex },
      uBlend: { value: 1.0 },
      uTime: { value: 0 },
      uSpeech: { value: 0 },
      uFlipX: { value: 1.0 },
      uPrevFlipX: { value: 1.0 },
      uFade: { value: 1.0 },
      uReveal: { value: 1.0 },
      uPointerLocal: { value: new THREE.Vector3() },
      uPointerActive: { value: 0 }
    }
  });

  // Full-body 16:9 locked-camera hologram plane planted cleanly on the floor emitter disc
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 1.94), material);
  screenMesh.position.y = 0.04;
  group.add(screenMesh);

  // Realistic soft floor contact shadow + Glowing Holographic Emitter Ring
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 32),
    new THREE.MeshBasicMaterial({ color: '#020408', transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -0.92;
  group.add(contactShadow);

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide
  });
  const emitterRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.72, 48), ringMat);
  emitterRing.rotation.x = -Math.PI / 2;
  emitterRing.position.y = -0.91;
  group.add(emitterRing);

  const coneMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, 0.85, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  coneMesh.position.y = -0.48;
  coneMesh.rotation.x = Math.PI;
  group.add(coneMesh);

  const hitProxy = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.9),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
  );
  hitProxy.position.y = 0.04;
  group.add(hitProxy);

  const setGesture = (mood = 'welcome') => {
    const nextKey =
      mood === 'walk'
        ? 'walk'
        : mood === 'celebrate'
        ? 'celebrate'
        : mood === 'creative'
        ? 'creative'
        : mood === 'cad'
        ? 'cad'
        : mood === 'aiPresent'
        ? 'aiPresent'
        : mood === 'present' || mood === 'pointLeft' || mood === 'pointRight'
        ? 'present'
        : 'welcome';
    if (nextKey !== activeKey) {
      prevKey = activeKey;
      material.uniforms.uPrevMap.value = clips[prevKey].tex;
      material.uniforms.uPrevFlipX.value = material.uniforms.uFlipX.value;
      activeKey = nextKey;
      material.uniforms.uMap.value = clips[activeKey].tex;
      blendProgress = 0.0;
      material.uniforms.uBlend.value = 0.0;
    }
    if (nextKey !== 'walk') {
      material.uniforms.uFlipX.value = 1.0;
      material.uniforms.uFade.value = 1.0;
    }
    clips[activeKey].video.play().catch(() => {});
  };

  const setWalkRate = (rate = 1.0) => {
    if (clips.walk?.video) {
      clips.walk.video.playbackRate = Math.min(1.35, Math.max(0.55, rate));
    }
  };

  const setWalkVisual = (flipX = 1.0, fade = 1.0, reveal = 1.0) => {
    material.uniforms.uFlipX.value = flipX;
    material.uniforms.uFade.value = fade;
    material.uniforms.uReveal.value = reveal;
  };

  let speechSmooth = 0;
  const setMouthLevel = (lvl = 0) => {
    speechSmooth += (lvl - speechSmooth) * 0.25;
    material.uniforms.uSpeech.value = speechSmooth;
    const s = 1 + speechSmooth * 0.16;
    emitterRing.scale.set(s, s, 1);
    ringMat.opacity = 0.58 + speechSmooth * 0.4;
  };

  const update = (t, dt = 0.016) => {
    material.uniforms.uTime.value = t;
    if (blendProgress < 1.0) {
      blendProgress = Math.min(1.0, blendProgress + dt / 0.42);
      const smooth = blendProgress * blendProgress * (3 - 2 * blendProgress);
      material.uniforms.uBlend.value = smooth;
      if (blendProgress >= 1.0 && prevKey !== activeKey) {
        clips[prevKey]?.video.pause();
      }
    }
  };

  const dispose = () => {
    Object.values(clips).forEach(({ video, tex }) => {
      video.pause();
      video.src = '';
      tex.dispose();
    });
    material.dispose();
  };

  return { group, hitProxy, material, setGesture, setWalkVisual, setWalkRate, setMouthLevel, update, dispose };
}

const DODECAGON_CORNERS = 12;
const CORNER_ANGLE = (Math.PI * 2) / DODECAGON_CORNERS;

function sectorCoords(idx, radius) {
  const theta = idx * CORNER_ANGLE;
  return {
    theta,
    x: Math.sin(theta) * radius,
    z: -Math.cos(theta) * radius,
    outwardYaw: -theta
  };
}

function shortestAngleDelta(target, current) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

export const TOUR_STOPS = [
  {
    id: 'tour-atrium',
    roomId: 'atrium',
    sectorIdx: 0,
    pct: 0,
    camPos: [0, 1.76, 5.2],
    yaw: 0,
    gesture: 'welcome',
    tone: 'warm',
    chime: 528,
    title: '0% · Corner 00 · AI Orchestrator Center Stage',
    speech: 'Hi, I’m Vinod, an AI Orchestrator and Senior UX Designer. I began in mechanical engineering and ergonomics, scaled across enterprise UX and creative media, and today direct multi-agent AI workflows, automation pipelines, and spatial 3D systems inside this 12-corner 360° studio.'
  },
  {
    id: 'tour-ai-learning',
    roomId: 'atrium',
    sectorIdx: 1,
    pct: 9,
    camPos: [sectorCoords(1, 7.2).x, 1.76, sectorCoords(1, 7.2).z],
    yaw: sectorCoords(1, 7.2).outwardYaw,
    gesture: 'pointRight',
    tone: 'curious',
    chime: 554,
    title: '9% · Corner 01 · Multi-Agent AI Orchestration',
    speech: 'Here at Road One is my AI orchestration hub—where I coordinate frontier models, multi-agent coding workflows, Python automation pipelines, and human-in-the-loop verification to ship local-first tools faster.'
  },
  {
    id: 'tour-creator',
    roomId: 'spatial',
    sectorIdx: 2,
    pct: 18,
    camPos: [sectorCoords(2, 7.2).x, 1.76, sectorCoords(2, 7.2).z],
    yaw: sectorCoords(2, 7.2).outwardYaw,
    gesture: 'pointRight',
    tone: 'proud',
    chime: 587,
    title: '18% · Corner 02 · Video Creator, Editor & YouTuber',
    speech: 'Road Two shows my creative side as a video creator, editor, and YouTuber. I run Chemistry Simplified and Global Shift Daily, edit stories in Premiere and After Effects, and score bilingual Suno AI tracks.'
  },
  {
    id: 'tour-stgi-a11y',
    roomId: 'enterprise',
    sectorIdx: 3,
    pct: 27,
    camPos: [sectorCoords(3, 7.2).x, 1.76, sectorCoords(3, 7.2).z],
    yaw: sectorCoords(3, 7.2).outwardYaw,
    gesture: 'pointRight',
    tone: 'proud',
    chime: 622,
    title: '27% · Corner 03 · Senior UX & Accessibility (STGI)',
    speech: 'At Road Three is my end-to-end design scope at STGI—leading UX design and WCAG 2.1 AA accessibility across federal programs, plus complex design automation, executive visual storytelling decks, Clueso guides, event print media, and marketing collateral.'
  },
  {
    id: 'tour-enablement',
    roomId: 'enterprise',
    sectorIdx: 4,
    pct: 36,
    camPos: [sectorCoords(4, 7.2).x, 1.76, sectorCoords(4, 7.2).z],
    yaw: sectorCoords(4, 7.2).outwardYaw,
    gesture: 'pointRight',
    tone: 'calm',
    chime: 659,
    title: '36% · Corner 04 · AI-Integrated Coded Fixes & Peak DS',
    speech: 'Moving forward from recent accessibility playbooks at Road Four, my work expands into live AI-integrated coded fixes, Figma Make design-to-code workflows, and Peak Design System automation.'
  },
  {
    id: 'tour-adp-temenos',
    roomId: 'enterprise',
    sectorIdx: 5,
    pct: 45,
    camPos: [sectorCoords(5, 7.2).x, 1.76, sectorCoords(5, 7.2).z],
    yaw: sectorCoords(5, 7.2).outwardYaw,
    gesture: 'walk',
    tone: 'calm',
    chime: 698,
    title: '45% · Corner 05 · ADP Tax & Temenos Customer 360',
    speech: 'Road Five covers my enterprise FinTech background. At ADP, I streamlined complex payroll tax and wage garnishment workflows via live product testing—after architecting Customer 360 Admin Console banking modules at Temenos.'
  },
  {
    id: 'tour-extensions',
    roomId: 'pipeline',
    sectorIdx: 6,
    pct: 54,
    camPos: [sectorCoords(6, 7.2).x, 1.76, sectorCoords(6, 7.2).z],
    yaw: sectorCoords(6, 7.2).outwardYaw,
    gesture: 'walk',
    tone: 'curious',
    chime: 740,
    title: '54% · Corner 06 · Local-First Chrome Extensions',
    speech: 'At Corner Six, I built zero-telemetry Manifest V3 Chrome extensions to solve real daily needs: PQC Alert for live quantum security checks, and LeanPrompt to trim LLM tokens privately in your browser.'
  },
  {
    id: 'tour-apps',
    roomId: 'pipeline',
    sectorIdx: 7,
    pct: 63,
    camPos: [sectorCoords(7, 7.2).x, 1.76, sectorCoords(7, 7.2).z],
    yaw: sectorCoords(7, 7.2).outwardYaw,
    gesture: 'celebrate',
    tone: 'curious',
    chime: 784,
    title: '63% · Corner 07 · Five Pipeline Applications',
    speech: 'Corner Seven holds five applications I am actively shipping: Unplug Me on Android 16, iPad Class Studio for clean video teaching, Zerodha AI Lab with Gaussian HMM and LightGBM, VeilGuard, and Zip Daily Puzzle.'
  },
  {
    id: 'tour-kpit-cad',
    roomId: 'spatial',
    sectorIdx: 8,
    pct: 72,
    camPos: [sectorCoords(8, 7.2).x, 1.76, sectorCoords(8, 7.2).z],
    yaw: sectorCoords(8, 7.2).outwardYaw,
    gesture: 'pointLeft',
    tone: 'proud',
    chime: 830,
    title: '72% · Corner 08 · Mechanical Engineer & 41 GrabCAD CAD',
    speech: 'My hands-on engineering roots sit at Corner Eight. With my team, I ranked Top 5 out of 157 teams in KPIT’s Electric Bus challenge, and shared 41 CAD models on GrabCAD with nearly 6,000 downloads.'
  },
  {
    id: 'tour-ergonomics',
    roomId: 'aboutme',
    sectorIdx: 9,
    pct: 81,
    camPos: [sectorCoords(9, 7.2).x, 1.76, sectorCoords(9, 7.2).z],
    yaw: sectorCoords(9, 7.2).outwardYaw,
    gesture: 'pointLeft',
    tone: 'warm',
    chime: 880,
    title: '81% · Corner 09 · Ergonomist & IIITDMJ M.Des',
    speech: 'At Road Nine is my foundation as an ergonomist and Master of Design from IIITDM Jabalpur, which taught me to look at every digital and physical product from human-factors and comfort angles!'
  },
  {
    id: 'tour-vr-media',
    roomId: 'spatial',
    sectorIdx: 10,
    pct: 90,
    camPos: [sectorCoords(10, 7.2).x, 1.76, sectorCoords(10, 7.2).z],
    yaw: sectorCoords(10, 7.2).outwardYaw,
    gesture: 'pointLeft',
    tone: 'warm',
    chime: 932,
    title: '90% · Corner 10 · Spatial XR & Unity VR Lab',
    speech: 'Road Ten blends that spatial awareness with Unity VR environments, AR HUD interfaces, and the real-time orbital shaders surrounding us right here.'
  },
  {
    id: 'tour-finish',
    roomId: 'aboutme',
    sectorIdx: 11,
    pct: 100,
    camPos: [sectorCoords(11, 7.2).x, 1.76, sectorCoords(11, 7.2).z],
    yaw: sectorCoords(11, 7.2).outwardYaw,
    gesture: 'celebrate',
    tone: 'warm',
    chime: 988,
    title: '100% · Corner 11 · AI Orchestrator Synthesis',
    speech: 'That wraps up all 12 corners of my work as an AI Orchestrator—directing UX, engineering, ergonomics, video pipelines, and agentic tools with grounded clarity from managing a farm. Walk around freely, inspect any project, or ask me anything!'
  }
];

export const VR_ROOMS = [
  {
    id: 'atrium',
    num: '00',
    shortNav: 'Center & AI',
    title: 'Center Stage · 12-Corner Hall',
    subtitle: 'Corners 00–01 · AI Orchestrator & Agent Fleet',
    camPos: [0, 1.76, 5.2],
    lookYaw: 0,
    angRange: [-0.26, 0.78],
    accent: '#38BDF8',
    hostCaption: 'Follow the glowing Navigator Arrow across all 12 corners under the Milky Way dome—or click any sculpture!'
  },
  {
    id: 'enterprise',
    num: '01',
    shortNav: 'UX & AI Fixes',
    title: 'East Wing · UX, Coded Fixes & FinTech',
    subtitle: 'Corners 03–05 · STGI · AI Fixes · ADP/Temenos',
    camPos: [sectorCoords(4, 7.2).x, 1.76, sectorCoords(4, 7.2).z],
    lookYaw: sectorCoords(4, 7.2).outwardYaw,
    angRange: [1.3, 2.88],
    accent: '#38BDF8',
    hostCaption: 'Corners 03–05 connect accessibility leadership into AI-integrated coded fixes and enterprise banking.'
  },
  {
    id: 'pipeline',
    num: '02',
    shortNav: 'Extensions & Apps',
    title: 'South Wing · Local-First Builds',
    subtitle: 'Corners 06–07 · 2 Extensions · 5 Apps',
    camPos: [sectorCoords(7, 7.2).x, 1.76, sectorCoords(7, 7.2).z],
    lookYaw: sectorCoords(7, 7.2).outwardYaw,
    angRange: [2.88, -2.35],
    accent: '#7DD3FC',
    hostCaption: 'Corners 06–07 house privacy Chrome extensions and five active AI/Android/trading applications.'
  },
  {
    id: 'spatial',
    num: '03',
    shortNav: 'Video, CAD & VR',
    title: 'Creator & Spatial Wing',
    subtitle: 'Corners 02, 08 & 10 · YouTube · CAD · VR',
    camPos: [sectorCoords(8, 7.2).x, 1.76, sectorCoords(8, 7.2).z],
    lookYaw: sectorCoords(8, 7.2).outwardYaw,
    angRange: [-2.35, -1.3],
    accent: '#F59E0B',
    hostCaption: 'Video creation, YouTube editing, KPIT EV Top 5, 41 GrabCAD models, and Unity VR prototyping.'
  },
  {
    id: 'aboutme',
    num: '04',
    shortNav: 'Orchestrator & Roots',
    title: 'NW Wing · Ergonomics & Orchestration',
    subtitle: 'Corners 09 & 11 · IIITDMJ · Roots · Farm',
    camPos: [sectorCoords(11, 7.2).x, 1.76, sectorCoords(11, 7.2).z],
    lookYaw: sectorCoords(11, 7.2).outwardYaw,
    angRange: [-1.3, -0.26],
    accent: '#D97757',
    hostCaption: 'Industrial ergonomics, M.Des foundations, and grounded perspective from managing a farm.'
  }
];

const AMBIENT_DUST_VERT = `
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uReducedMotion;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec3 p = position;
    if (uReducedMotion < 0.5) {
      p.y += sin(uTime * 0.65 + aSeed * 18.0) * 0.45;
      p.x += cos(uTime * 0.4 + aSeed * 12.0) * 0.35;
      p.z += sin(uTime * 0.35 + aSeed * 15.0) * 0.35;
    }
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vAlpha = 0.38 + 0.32 * sin(uTime * 1.4 + aSeed * 25.0);
    gl_PointSize = clamp(2.4 * (14.0 / max(2.5, -mvPos.z)), 1.4, 7.5);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const AMBIENT_DUST_FRAG = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = pow(smoothstep(0.5, 0.05, d), 1.8);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

function makePlaqueTexture({ eyebrow, title, body, badge = 'CLICK TO INSPECT', accent = '#38BDF8' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1024, 640);
  grad.addColorStop(0, '#121a28');
  grad.addColorStop(1, '#080b10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 996, 612);

  ctx.fillStyle = accent;
  ctx.font = '700 25px "JetBrains Mono", monospace';
  ctx.fillText(eyebrow.toUpperCase(), 56, 84);

  ctx.fillStyle = '#F3F5F7';
  ctx.font = '700 46px "Space Grotesk", sans-serif';
  const words = title.split(' ');
  let line = '';
  let y = 158;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 900) {
      ctx.fillText(line, 56, y);
      line = w;
      y += 56;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 56, y);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
  let bodyY = y + 66;
  const bWords = body.split(' ');
  let bLine = '';
  let linesDrawn = 0;
  for (const bw of bWords) {
    const test = bLine ? `${bLine} ${bw}` : bw;
    if (ctx.measureText(test).width > 900) {
      if (linesDrawn < 4) {
        ctx.fillText(bLine, 56, bodyY);
        bodyY += 42;
        linesDrawn++;
      }
      bLine = bw;
    } else {
      bLine = test;
    }
  }
  if (bLine && linesDrawn < 4) ctx.fillText(bLine, 56, bodyY);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(56, 514, 430, 68);
  ctx.fillStyle = accent;
  ctx.font = '700 23px "JetBrains Mono", monospace';
  ctx.fillText(badge, 80, 556);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCaptionStripTexture({ eyebrow, title, body, accent = '#38BDF8' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c111b';
  ctx.fillRect(0, 0, 1024, 320);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 1008, 304);

  ctx.fillStyle = accent;
  ctx.font = '700 23px "JetBrains Mono", monospace';
  ctx.fillText(eyebrow.toUpperCase().slice(0, 48), 38, 56);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 38px "Space Grotesk", sans-serif';
  ctx.fillText(title.slice(0, 38), 38, 114);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 25px "Plus Jakarta Sans", sans-serif';
  const words = String(body || '').split(' ');
  let l = '';
  let py = 166;
  let rows = 0;
  for (const w of words) {
    const t = l ? `${l} ${w}` : w;
    if (ctx.measureText(t).width > 940) {
      if (rows < 2) {
        ctx.fillText(l, 38, py);
        py += 36;
        rows++;
      }
      l = w;
    } else {
      l = t;
    }
  }
  if (l && rows < 2) ctx.fillText(l, 38, py);

  ctx.fillStyle = accent;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('CLICK TO INSPECT →', 38, 282);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class VRCorridorStage {
  constructor(canvas, { projects, pipeline, profile }, callbacks = {}) {
    this.canvas = canvas;
    this.projects = projects || [];
    this.pipeline = pipeline || { extensions: [], apps: [], videoLab: [] };
    this.profile = profile || {};
    this.callbacks = callbacks;
    this.disposed = false;
    this.reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    this.camPos = new THREE.Vector3(0, 22.5, 22.0);
    this.targetCamPos = new THREE.Vector3(0, 1.76, 5.2);
    this.prevCamPos = new THREE.Vector3(0, 22.5, 22.0);
    this.yaw = 0.52;
    this.targetYaw = 0;
    this.pitch = -0.84;
    this.targetPitch = -0.02;
    this.entryAnimElapsed = 0;
    this.entryAnimDuration = this.reducedMotion ? 0.01 : 3.0;
    this.entryAnimActive = !this.reducedMotion;
    this.entryStartCam = new THREE.Vector3(0, 22.5, 22.0);
    this.entryEndCam = new THREE.Vector3(0, 1.76, 5.2);
    this.entryBeamGroup = null;
    this.entryRipple1Done = false;
    this.entryRipple2Done = false;
    this.walkPhase = 0;
    this.isAutoGliding = false;
    this.camGlideElapsed = 1.0;
    this.camGlideDuration = 1.25;
    this.camGlideStartPos = new THREE.Vector3(0, 1.76, 5.2);
    this.camGlideStartYaw = 0;
    this.camGlideStartPitch = -0.02;
    this.camGlideUsePolar = false;
    this.camGlideStartR = 5.2;
    this.camGlideEndR = 5.2;
    this.camGlideStartTheta = Math.PI;
    this.camGlideEndTheta = Math.PI;

    this.tourActive = false;
    this.tourIndex = 0;
    this.tourTimer = 0;
    this.tourSafetyTimer = 0;
    this.activeSectorIdx = 0;

    this.keys = new Set();
    this.isDragging = false;
    this.dragDist = 0;
    this.lastPointer = { x: 0, y: 0 };
    this.pointerNDC = new THREE.Vector2(99, 99);
    this.raycaster = new THREE.Raycaster();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.02);

    this.interactiveMeshes = [];
    this.exhibitEntries = [];
    this.animatedObjects = [];
    this.parallaxRings = [];
    this.roadStrips = [];
    this.roadPulses = [];
    this.drones = [];
    this.floorRipples = [];
    this.uxMatrixSlabs = [];
    this.uxMatrixExploded = false;
    this.hoveredEntry = null;
    this.activeRoomId = 'atrium';
    this.assistantBot = null;
    this.botStartPos = new THREE.Vector3(0, 1.06, 0);
    this.botTargetPos = new THREE.Vector3(0, 1.06, 0);
    this.botWalkElapsed = 1.0;
    this.botWalkDuration = 1.15;
    this.botArriveGesture = 'welcome';
    this.botIsWalking = false;
    this.exhibitVideos = [];
    this.pointerReticle = null;
    this.navArrow = null;
    this.cosmic = null;
    this.dustMat = null;
    this.centerLight = null;
    this.targetLightColor = new THREE.Color('#38BDF8');

    this.initScene();
    this.buildDodecagonHall();
    this.buildCenterStageAndNavigator();
    this.buildAll12CornerSculptures();
    this.buildSculptureLegendsAndPipelines();
    this.buildAll12Exhibits();
    this.buildSimple3DIcons();
    this.bindEvents();
    this.emitRoomChange('atrium', true);
    this.animate();
  }

  initScene() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#06080d');
    this.scene.fog = new THREE.FogExp2('#06080d', 0.013);

    this.baseFov = aspect < 1.0 ? 76 : 62;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.1, 180);
    this.camera.position.copy(this.camPos);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);

    this.scene.add(new THREE.AmbientLight('#9ec5e8', 1.0));

    this.centerLight = new THREE.PointLight('#38BDF8', 3.0, 32);
    this.centerLight.position.set(0, 5.2, 0);
    this.scene.add(this.centerLight);

    [0, 3, 6, 9].forEach((idx, i) => {
      const p = sectorCoords(idx, 12.2);
      const colors = ['#38BDF8', '#7DD3FC', '#F59E0B', '#D97757'];
      const light = new THREE.PointLight(colors[i], 1.8, 22);
      light.position.set(p.x, 4.2, p.z);
      this.scene.add(light);
    });

    this.textureLoader = new THREE.TextureLoader();

    // Interactive Mouse Cursor 3D Floor Reticle
    this.pointerReticle = new THREE.Group();
    const outerRet = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.32, 32),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    outerRet.rotation.x = -Math.PI / 2;
    const innerRet = new THREE.Mesh(
      new THREE.CircleGeometry(0.085, 20),
      new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.88, side: THREE.DoubleSide })
    );
    innerRet.rotation.x = -Math.PI / 2;
    this.pointerReticle.add(outerRet, innerRet);
    this.pointerReticle.position.set(0, 0.035, 0);
    this.pointerReticle.visible = false;
    this.scene.add(this.pointerReticle);
  }

  createObservatoryFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');
    const cx = 512;
    const cy = 512;

    const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
    grad.addColorStop(0, '#0f1b2e');
    grad.addColorStop(0.35, '#0b1220');
    grad.addColorStop(0.75, '#070b14');
    grad.addColorStop(1, '#04060a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Concentric compass telemetry rings
    [95, 165, 255, 345, 430, 485].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(129, 140, 248, 0.14)';
      ctx.lineWidth = idx === 0 ? 2.5 : 1.2;
      ctx.stroke();
    });

    // 72 fine compass degree tick marks + 12 bold corner spokes
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      const r0 = major ? 95 : 420;
      const r1 = 485;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.strokeStyle = major ? 'rgba(56, 189, 248, 0.26)' : 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = major ? 1.8 : 0.8;
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  spawnFloorRipple(x, z, color = '#38BDF8') {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.26, 36),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.04, z);
    this.scene.add(mesh);
    this.floorRipples.push({ mesh, age: 0, maxAge: 0.95 });
  }

  buildDodecagonHall() {
    // 12-Corner Monumental 360° Hall Floor (R = 23m) with Procedural Observatory Compass Texture
    const floorTex = this.createObservatoryFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(23.5, 64),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.24, metalness: 0.72 })
    );
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    const grid = new THREE.PolarGridHelper(21.0, 12, 9, 72, '#285382', '#101827');
    grid.position.y = 0.012;
    this.scene.add(grid);

    // 12-Sided Concentric Floor Glow Rings
    [3.0, 6.8, 12.6, 17.8].forEach((rad, i) => {
      const dodecRing = new THREE.Mesh(
        new THREE.RingGeometry(rad - 0.035, rad + 0.035, 12),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? '#38BDF8' : i === 2 ? '#818CF8' : '#2563eb',
          transparent: true,
          opacity: i === 0 ? 0.72 : 0.3,
          side: THREE.DoubleSide
        })
      );
      dodecRing.rotation.x = -Math.PI / 2;
      dodecRing.rotation.z = CORNER_ANGLE * 0.5;
      dodecRing.position.y = 0.018;
      this.scene.add(dodecRing);
    });

    const sectorPalette = [
      '#38BDF8', '#7DD3FC', '#F59E0B', '#38BDF8', '#818CF8', '#60A5FA',
      '#7DD3FC', '#38BDF8', '#F59E0B', '#E6B17A', '#38BDF8', '#D97757'
    ];

    const colMat = new THREE.MeshStandardMaterial({ color: '#141c2b', roughness: 0.35, metalness: 0.78 });
    const colGeo = new THREE.BoxGeometry(0.32, 6.4, 0.32);
    const stripGeo = new THREE.BoxGeometry(0.06, 6.1, 0.06);

    // 12 Radiating Spoke Roads + Perimeter Dodecagon Columns + Volumetric Uplight Cones + Cornice Beams
    for (let i = 0; i < DODECAGON_CORNERS; i++) {
      const color = sectorPalette[i];
      const roadLen = 12.6;
      const roadCenterR = 2.8 + roadLen * 0.5;
      const roadPos = sectorCoords(i, roadCenterR);

      const roadMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.34 });
      const roadStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, roadLen), roadMat);
      roadStrip.position.set(roadPos.x, 0.022, roadPos.z);
      roadStrip.rotation.y = roadPos.outwardYaw;
      this.scene.add(roadStrip);
      this.roadStrips.push({ mesh: roadStrip, baseColor: color });

      // Streaming Energy Data Pulse gliding continuously outward along each spoke road
      const pulseMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.03, 0.95),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
      );
      pulseMesh.rotation.y = roadPos.outwardYaw;
      this.scene.add(pulseMesh);
      this.roadPulses.push({ mesh: pulseMesh, sectorIdx: i, phase: i * 0.37, color });

      const pillarP = sectorCoords(i + 0.5, 18.4);
      const nextPillarP = sectorCoords(i + 1.5, 18.4);

      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(pillarP.x, 3.2, pillarP.z);
      this.scene.add(col);

      const neonStrip = new THREE.Mesh(
        stripGeo,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })
      );
      neonStrip.position.set(pillarP.x * 0.985, 3.15, pillarP.z * 0.985);
      this.scene.add(neonStrip);

      // Soft Volumetric Atmospheric Uplight Beam washing each pillar
      const beamCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 5.2, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.055,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      beamCone.position.set(pillarP.x * 0.96, 2.6, pillarP.z * 0.96);
      beamCone.rotation.x = Math.PI;
      this.scene.add(beamCone);

      // Overhead 12-corner cornice beam linking corner pillars
      const dx = nextPillarP.x - pillarP.x;
      const dz = nextPillarP.z - pillarP.z;
      const span = Math.hypot(dx, dz);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(span, 0.2, 0.28), colMat);
      topBeam.position.set((pillarP.x + nextPillarP.x) * 0.5, 6.35, (pillarP.z + nextPillarP.z) * 0.5);
      topBeam.rotation.y = -Math.atan2(dz, dx);
      this.scene.add(topBeam);

      const topGlow = new THREE.Mesh(
        new THREE.BoxGeometry(span * 0.9, 0.04, 0.06),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
      );
      topGlow.position.set(topBeam.position.x, 6.2, topBeam.position.z);
      topGlow.rotation.y = topBeam.rotation.y;
      this.scene.add(topGlow);

      // Architectural Micro-Detailing: Pillar Pedestal Collars, Capitals & Geodesic Dome Vault Ribs
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.16, 0.46),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.28, metalness: 0.85 })
      );
      collar.position.set(pillarP.x, 0.08, pillarP.z);
      this.scene.add(collar);

      const capital = collar.clone();
      capital.position.set(pillarP.x, 6.24, pillarP.z);
      this.scene.add(capital);

      // Radial Floor Distance Tick Nodes along each spoke road
      [5.4, 8.8, 12.2].forEach((tickR) => {
        const tp = sectorCoords(i, tickR);
        const tick = new THREE.Mesh(
          new THREE.RingGeometry(0.11, 0.16, 6),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
        );
        tick.rotation.x = -Math.PI / 2;
        tick.position.set(tp.x, 0.028, tp.z);
        this.scene.add(tick);
      });

      // Overhead 12-Spoke Observatory Geodesic Dome Rib toward Upper Cosmic Oculus
      const oculusP = sectorCoords(i + 0.5, 6.8);
      const ribGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(pillarP.x, 6.4, pillarP.z),
        new THREE.Vector3(oculusP.x, 11.4, oculusP.z)
      ]);
      this.scene.add(
        new THREE.Line(ribGeo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.22 }))
      );
    }

    // Overhead Architectural Halo Dome Rings
    [
      { y: 6.8, radius: 13.5, color: '#38BDF8', tilt: 0.05 },
      { y: 8.6, radius: 17.5, color: '#F59E0B', tilt: -0.07 },
      { y: 10.6, radius: 21.5, color: '#818CF8', tilt: 0.04 }
    ].forEach((rz, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rz.radius, 0.045, 12, 128),
        new THREE.MeshBasicMaterial({ color: rz.color, transparent: true, opacity: 0.24 })
      );
      ring.position.set(0, rz.y, 0);
      ring.rotation.x = Math.PI / 2 + rz.tilt;
      this.scene.add(ring);
      this.parallaxRings.push({ mesh: ring, dir: idx % 2 === 0 ? 1 : -1 });
    });

    // Floating Atmospheric Ambient Dust Fireflies inside the 360° Hall
    const dustCount = 420;
    const dPos = new Float32Array(dustCount * 3);
    const dCol = new Float32Array(dustCount * 3);
    const dSeed = new Float32Array(dustCount);
    const cCyan = new THREE.Color('#38BDF8');
    const cAmber = new THREE.Color('#F59E0B');
    const cIce = new THREE.Color('#F3F5F7');
    for (let i = 0; i < dustCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.6 + Math.random() * 14.8;
      dPos[i * 3] = Math.cos(a) * r;
      dPos[i * 3 + 1] = 0.4 + Math.random() * 5.2;
      dPos[i * 3 + 2] = Math.sin(a) * r;
      const c = i % 3 === 0 ? cAmber : i % 2 === 0 ? cIce : cCyan;
      dCol[i * 3] = c.r;
      dCol[i * 3 + 1] = c.g;
      dCol[i * 3 + 2] = c.b;
      dSeed[i] = Math.random();
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dCol, 3));
    dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dSeed, 1));
    this.dustMat = new THREE.ShaderMaterial({
      vertexShader: AMBIENT_DUST_VERT,
      fragmentShader: AMBIENT_DUST_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 }
      }
    });
    this.scene.add(new THREE.Points(dustGeo, this.dustMat));

    // Shared Overhead Spiraling Milky Way Galaxy + 3 Orbiting Space Shuttles + Shooting Meteors
    this.cosmic = createCosmicBackdrop(this.scene, {
      starCount: 3600,
      galaxyRadius: 42,
      galaxyCenter: [0, 15.5, -4],
      galaxyTilt: [0.42, 0.18, -0.32],
      shuttleConfigs: [
        { rx: 20, rz: 16, yBase: 9.2, yAmp: 2.0, speed: 0.22, phase: 0.0, scale: 1.25, accent: '#38BDF8', label: 'Orbital Shuttle Voyager · Milky Way Loop' },
        { rx: 26, rz: 22, yBase: 12.2, yAmp: 2.6, speed: -0.17, phase: 2.1, scale: 1.45, accent: '#F59E0B', label: 'Deep-Space Relay Shuttle · Galactic Arm' },
        { rx: 17, rz: 25, yBase: 14.5, yAmp: 1.8, speed: 0.2, phase: 4.3, scale: 1.1, accent: '#818CF8', label: 'AI Orchestrator Horizon Shuttle' }
      ],
      reducedMotion: this.reducedMotion
    });

    // Make ISS, Space Center Command Ring, Rockets & Space Shuttles hover/click interactive
    const cosmicList = this.cosmic.interactiveTargets || [];
    cosmicList.forEach((target) => {
      const hitSphere = new THREE.Mesh(
        new THREE.SphereGeometry(target.radius || 0.9, 10, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitSphere.userData = {
        label: target.label,
        onToggleSculpture: () => {
          this.assistantBot?.setGesture('celebrate', 1.0);
          this.callbacks.onSculpturePulse?.(target.label);
        }
      };
      target.group.add(hitSphere);
      this.interactiveMeshes.push(hitSphere);
    });

    // 2 Interactive Patrolling Observatory Holo-Drones
    [
      { r: 9.8, y: 3.7, speed: 0.28, phase: 0.5, color: '#38BDF8', label: 'Telemetry Drone Alpha · Scanning 12-Corner Hall' },
      { r: 12.4, y: 4.5, speed: -0.22, phase: 3.6, color: '#F59E0B', label: 'Accessibility Scanner Drone Beta · WCAG Contrast Live' }
    ].forEach((cfg) => {
      const dGroup = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 1),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', emissive: cfg.color, emissiveIntensity: 0.55, metalness: 0.8, roughness: 0.2 })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.025, 10, 28),
        new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2;
      const scanCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 1.35, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      scanCone.position.y = -0.75;
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 10, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.userData = {
        label: cfg.label,
        onToggleSculpture: () => {
          this.spawnFloorRipple(dGroup.position.x, dGroup.position.z, cfg.color);
          this.assistantBot?.setGesture('pointRight', 1.0);
          this.callbacks.onSculpturePulse?.(cfg.label);
        }
      };
      dGroup.add(core, ring, scanCone, hit);
      this.scene.add(dGroup);
      this.interactiveMeshes.push(hit);
      this.drones.push({ group: dGroup, ring, cfg });
    });
  }

  makePedestal(x, z, color = '#38BDF8', radius = 0.72) {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.88, radius, 0.14, 36),
      new THREE.MeshStandardMaterial({ color: '#141c28', roughness: 0.35, metalness: 0.82 })
    );
    base.position.set(x, 0.07, z);
    this.scene.add(base);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.94, radius * 1.04, 48),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.15, z);
    this.scene.add(ring);
    return ring;
  }

  buildCenterStageAndNavigator() {
    // 00 CENTER STAGE PLINTH (0, 0, 0)
    this.makePedestal(0, 0, '#38BDF8', 2.25);
    const stageDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.68, 1.86, 0.24, 48),
      new THREE.MeshStandardMaterial({ color: '#101826', roughness: 0.24, metalness: 0.85 })
    );
    stageDeck.position.set(0, 0.22, 0);
    this.scene.add(stageDeck);

    this.assistantBot = createHologramVideoPresenter({
      welcomeSrc: './assets/cinematic/vinod_fb_welcome.mp4',
      presentSrc: './assets/cinematic/vinod_fb_present_steady.mp4',
      aiPresentSrc: './assets/cinematic/vinod_fb_ai_present.mp4',
      walkSrc: './assets/cinematic/vinod_fb_walk_steady.mp4',
      creativeSrc: './assets/cinematic/vinod_fb_creative.mp4',
      cadSrc: './assets/cinematic/vinod_fb_cad.mp4',
      celebrateSrc: './assets/cinematic/vinod_fb_closing.mp4'
    });
    this.assistantBot.group.position.set(0, this.entryAnimActive ? 3.8 : 1.06, 0);
    this.botTargetPos.set(0, 1.06, 0);
    if (this.entryAnimActive) {
      this.assistantBot.setWalkVisual?.(1.0, 0.0, 0.0);

      // Dramatic Top-Down Volumetric Portal Shaft + 3 Descending Halo Rings
      this.entryBeamGroup = new THREE.Group();
      const shaftMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.75, 14.5, 32, 1, true), shaftMat);
      shaft.position.y = 7.25;
      this.entryBeamGroup.add(shaft);
      this.entryBeamGroup.userData = { shaftMat, rings: [] };
      [0, 1, 2].forEach((idx) => {
        const rMat = new THREE.MeshBasicMaterial({
          color: idx === 1 ? '#F59E0B' : '#7DD3FC',
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.9 + idx * 0.22, 1.04 + idx * 0.22, 48), rMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 11.0 - idx * 2.4;
        this.entryBeamGroup.add(ring);
        this.entryBeamGroup.userData.rings.push({ mesh: ring, mat: rMat, offset: idx });
      });
      this.scene.add(this.entryBeamGroup);
    }
    this.assistantBot.hitProxy.userData = {
      label: 'Vinod · Live Google Flow Hologram Guide (Click to switch gesture & ask questions)',
      onToggleSculpture: () => {
        const moods = ['welcome', 'pointRight', 'celebrate', 'pointLeft'];
        const pick = moods[Math.floor(Math.random() * moods.length)];
        this.assistantBot.setGesture(pick, 1.0);
        this.callbacks.onAssistantClick?.();
      }
    };
    this.interactiveMeshes.push(this.assistantBot.hitProxy);
    this.scene.add(this.assistantBot.group);

    // Razor-sharp Dual-Chevron Crystal 3D Navigator Arrow with EdgesGeometry Rim
    this.navArrow = new THREE.Group();
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, 0.6);
    arrowShape.lineTo(0.42, -0.22);
    arrowShape.lineTo(0.15, -0.09);
    arrowShape.lineTo(0.15, -0.58);
    arrowShape.lineTo(-0.15, -0.58);
    arrowShape.lineTo(-0.15, -0.09);
    arrowShape.lineTo(-0.42, -0.22);
    arrowShape.closePath();

    const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2
    });
    arrowGeo.rotateX(-Math.PI / 2); // -PI/2 maps +Y shape tip straight toward -Z (OUTWARD along active road!)
    const arrowMesh = new THREE.Mesh(
      arrowGeo,
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.65,
        roughness: 0.18,
        metalness: 0.72,
        transparent: true,
        opacity: 0.92
      })
    );
    arrowMesh.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(arrowGeo),
        new THREE.LineBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.92 })
      )
    );

    const leadShape = new THREE.Shape();
    leadShape.moveTo(0, 0.88);
    leadShape.lineTo(0.24, 0.56);
    leadShape.lineTo(0.08, 0.62);
    leadShape.lineTo(0, 0.72);
    leadShape.lineTo(-0.08, 0.62);
    leadShape.lineTo(-0.24, 0.56);
    leadShape.closePath();
    const leadGeo = new THREE.ExtrudeGeometry(leadShape, { depth: 0.03, bevelEnabled: false });
    leadGeo.rotateX(-Math.PI / 2); // Point forward outward along -Z with the main arrow tip
    const leadChevron = new THREE.Mesh(
      leadGeo,
      new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.9 })
    );

    const arrowHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.57, 36),
      new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    arrowHalo.rotation.x = -Math.PI / 2;
    arrowHalo.position.y = -0.05;
    this.navArrow.add(arrowMesh, leadChevron, arrowHalo);
    this.navArrow.position.set(0, 0.34, -4.4);
    this.scene.add(this.navArrow);
  }

  buildAll12CornerSculptures() {
    const bindSculpt = (mesh, label, onClick) => {
      mesh.userData = { label, onToggleSculpture: onClick };
      this.interactiveMeshes.push(mesh);
    };

    // Road 00: Generalist 3-Ring Holographic Gyroscope
    {
      const p = sectorCoords(0.24, 11.4);
      this.makePedestal(p.x, p.z, '#38BDF8', 0.66);
      const grp = new THREE.Group();
      grp.position.set(p.x, 1.15, p.z);
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0369a1' })
      );
      grp.add(core);
      [0.38, 0.5].forEach((r, idx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.025, 10, 48),
          new THREE.MeshBasicMaterial({ color: idx === 0 ? '#F59E0B' : '#38BDF8' })
        );
        ring.rotation.x = idx === 0 ? 0.6 : -0.6;
        grp.add(ring);
      });
      bindSculpt(core, '00 AI Orchestrator Gyroscope · Click to spin', () => {
        grp.rotation.y += 1.2;
        this.callbacks.onSculpturePulse?.('AI Orchestrator core: directing UX, AI Agents, Video, Mechanical CAD & Ergonomics.');
      });
      this.scene.add(grp);
      this.animatedObjects.push({ mesh: grp, baseY: 1.15, phase: 0.2, spin: 0.45 });
    }

    // Road 01: AI Learning Neural Node Polyhedron
    {
      const p = sectorCoords(1.24, 11.4);
      this.makePedestal(p.x, p.z, '#7DD3FC', 0.66);
      const mesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: '#7DD3FC', emissive: '#0284c7', wireframe: true })
      );
      mesh.position.set(p.x, 1.15, p.z);
      const inner = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 14, 14),
        new THREE.MeshBasicMaterial({ color: '#38BDF8' })
      );
      mesh.add(inner);
      bindSculpt(mesh, '01 Multi-Agent AI Node · Click to pulse', () => {
        mesh.rotation.x += 0.8;
        this.callbacks.onSculpturePulse?.('Pulsed multi-agent AI orchestration & automated workflow lattice.');
      });
      this.scene.add(mesh);
      this.animatedObjects.push({ mesh, baseY: 1.15, phase: 0.8, spin: 0.5 });
    }

    // Road 02: Video Creator & YouTuber Cinema Wave Sculpture
    {
      const p = sectorCoords(2.24, 11.4);
      this.makePedestal(p.x, p.z, '#F59E0B', 0.66);
      const grp = new THREE.Group();
      grp.position.set(p.x, 1.0, p.z);
      grp.rotation.y = p.outwardYaw;
      for (let i = -2; i <= 2; i++) {
        const h = 0.26 + (3 - Math.abs(i)) * 0.14;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, h, 0.1),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#F59E0B' : '#38BDF8', emissive: '#451a03' })
        );
        bar.position.set(i * 0.16, h * 0.5, 0);
        bindSculpt(bar, '02 YouTube, Premiere & Suno Lab · Inspect Video Pipeline', () => {
          this.callbacks.onExhibitSelect?.({ type: 'pipeline', id: 'python-youtube-api' });
        });
        grp.add(bar);
      }
      this.scene.add(grp);
      this.animatedObjects.push({ mesh: grp, baseY: 1.0, phase: 1.3, spin: 0.25 });
    }

    // Road 03: STGI Accessibility & VoiceOver Shield Prism
    {
      const p = sectorCoords(3.24, 11.4);
      this.makePedestal(p.x, p.z, '#38BDF8', 0.66);
      const prism = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.54, 6),
        new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0c4a6e', metalness: 0.6, roughness: 0.2 })
      );
      prism.position.set(p.x, 1.15, p.z);
      bindSculpt(prism, '03 STGI Accessibility Shield · Open Deep Dive', () => {
        this.callbacks.onExhibitSelect?.({ type: 'project', id: 'stgi-lending-accessibility' });
      });
      this.scene.add(prism);
      this.animatedObjects.push({ mesh: prism, baseY: 1.15, phase: 1.9, spin: 0.4 });
    }

    // Road 04: Explodable AI Coded Fixes & Peak DS Matrix Cube
    {
      const p = sectorCoords(4.24, 11.4);
      this.makePedestal(p.x, p.z, '#818CF8', 0.66);
      const matrixGroup = new THREE.Group();
      matrixGroup.position.set(p.x, 1.12, p.z);
      matrixGroup.rotation.y = p.outwardYaw;
      for (let i = 0; i < 4; i++) {
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(0.74, 0.5, 0.032),
          new THREE.MeshStandardMaterial({
            color: i % 2 === 0 ? '#38BDF8' : '#818CF8',
            emissive: i % 2 === 0 ? '#0c4a6e' : '#312e81',
            transparent: true,
            opacity: 0.82
          })
        );
        slab.position.z = (i - 1.5) * 0.1;
        slab.userData = {
          label: '04 AI Coded Fixes & Peak DS Matrix · Click to explode layers',
          baseZ: slab.position.z,
          idx: i,
          onToggleSculpture: () => {
            this.uxMatrixExploded = !this.uxMatrixExploded;
            this.callbacks.onSculpturePulse?.(
              this.uxMatrixExploded
                ? 'Expanded AI-integrated coded fixes & Peak Design System layers.'
                : 'Collapsed AI coded fixes matrix stack.'
            );
          }
        };
        this.uxMatrixSlabs.push(slab);
        this.interactiveMeshes.push(slab);
        matrixGroup.add(slab);
      }
      this.scene.add(matrixGroup);
      this.animatedObjects.push({ mesh: matrixGroup, baseY: 1.12, phase: 2.3, spin: 0.3 });
    }

    // Road 05: FinTech ADP / Temenos Interlocked Vault Rings
    {
      const p = sectorCoords(5.24, 11.4);
      this.makePedestal(p.x, p.z, '#60A5FA', 0.66);
      const grp = new THREE.Group();
      grp.position.set(p.x, 1.15, p.z);
      [0, 1].forEach((idx) => {
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.055, 12, 32),
          new THREE.MeshStandardMaterial({ color: idx === 0 ? '#818CF8' : '#60A5FA', metalness: 0.78, roughness: 0.2 })
        );
        r.rotation.x = idx === 0 ? 0.5 : -0.5;
        r.rotation.y = idx * 0.8;
        bindSculpt(r, '05 ADP & Temenos FinTech Rings · Open Temenos Case', () => {
          this.callbacks.onExhibitSelect?.({ type: 'project', id: 'temenos-customer360' });
        });
        grp.add(r);
      });
      this.scene.add(grp);
      this.animatedObjects.push({ mesh: grp, baseY: 1.15, phase: 2.8, spin: 0.5 });
    }

    // Road 06: Chrome Extensions Quantum Lattice Cube (PQC & LeanPrompt)
    {
      const p = sectorCoords(6.24, 11.4);
      this.makePedestal(p.x, p.z, '#7DD3FC', 0.66);
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 0.42),
        new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0284c7', wireframe: true })
      );
      box.position.set(p.x, 1.15, p.z);
      bindSculpt(box, '06 PQC Alert & LeanPrompt Extensions · Inspect Spec', () => {
        this.callbacks.onExhibitSelect?.({ type: 'pipeline', id: 'pqc-alert' });
      });
      this.scene.add(box);
      this.animatedObjects.push({ mesh: box, baseY: 1.15, phase: 3.1, spin: 0.55 });
    }

    // Road 07: 7-Satellite Pipeline Constellation Mobile
    {
      const p = sectorCoords(7.24, 11.4);
      this.makePedestal(p.x, p.z, '#38BDF8', 0.66);
      const mobGroup = new THREE.Group();
      mobGroup.position.set(p.x, 1.18, p.z);
      const coreOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshStandardMaterial({ color: '#7DD3FC', emissive: '#0284c7' })
      );
      bindSculpt(coreOrb, '07 5 Pipeline Applications · Click to spin orbit', () => {
        mobGroup.rotation.y += Math.PI * 0.45;
        this.callbacks.onSculpturePulse?.('Rotated 5 active pipeline apps + 2 extensions cluster.');
      });
      mobGroup.add(coreOrb);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const sat = new THREE.Mesh(
          new THREE.SphereGeometry(0.068, 12, 12),
          new THREE.MeshStandardMaterial({ color: i < 2 ? '#38BDF8' : '#7DD3FC', emissive: '#0369a1' })
        );
        sat.position.set(Math.cos(a) * 0.52, Math.sin(a * 2) * 0.16, Math.sin(a) * 0.52);
        sat.userData = coreOrb.userData;
        this.interactiveMeshes.push(sat);
        mobGroup.add(sat);
      }
      this.scene.add(mobGroup);
      this.animatedObjects.push({ mesh: mobGroup, baseY: 1.18, phase: 3.6, spin: 0.5 });
    }

    // Road 08: Mechanical Engineering & GrabCAD Metallic Rotor
    {
      const p = sectorCoords(8.24, 11.4);
      this.makePedestal(p.x, p.z, '#F59E0B', 0.66);
      const cadWheel = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.27, 0.072, 84, 14, 2, 3),
        new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#78350f', metalness: 0.78, roughness: 0.22 })
      );
      cadWheel.position.set(p.x, 1.15, p.z);
      bindSculpt(cadWheel, '08 KPIT EV Top 5 & 41 GrabCAD CAD · Open CAD Breakdown', () => {
        cadWheel.rotation.x += 0.9;
        this.callbacks.onExhibitSelect?.({ type: 'project', id: 'kpit-electric-bus' });
      });
      this.scene.add(cadWheel);
      this.animatedObjects.push({ mesh: cadWheel, baseY: 1.15, phase: 4.1, spin: 0.65 });
    }

    // Road 09: Ergonomist Dual-Helix Human-Factors Sculpture
    {
      const p = sectorCoords(9.24, 11.4);
      this.makePedestal(p.x, p.z, '#E6B17A', 0.66);
      const grp = new THREE.Group();
      grp.position.set(p.x, 0.95, p.z);
      for (let i = 0; i < 8; i++) {
        const node = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 10, 10),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#E6B17A' : '#38BDF8', emissive: '#451a03' })
        );
        const a = i * 0.85;
        node.position.set(Math.cos(a) * 0.22, i * 0.09, Math.sin(a) * 0.22);
        bindSculpt(node, '09 Ergonomist & IIITDMJ M.Des · View Timeline', () => {
          this.callbacks.onExhibitSelect?.({ type: 'layer', layer: 'journey' });
        });
        grp.add(node);
      }
      this.scene.add(grp);
      this.animatedObjects.push({ mesh: grp, baseY: 0.95, phase: 4.5, spin: 0.4 });
    }

    // Road 10: Unity VR & Spatial XR Wireframe Portal Cube
    {
      const p = sectorCoords(10.24, 11.4);
      this.makePedestal(p.x, p.z, '#38BDF8', 0.66);
      const grp = new THREE.Group();
      grp.position.set(p.x, 1.15, p.z);
      const outer = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: '#38BDF8', wireframe: true })
      );
      const inner = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshBasicMaterial({ color: '#F59E0B' })
      );
      grp.add(outer, inner);
      bindSculpt(outer, '10 Unity VR & Spatial HUD · Open VR Architecture', () => {
        this.callbacks.onExhibitSelect?.({ type: 'project', id: 'unity-vr-environment' });
      });
      this.scene.add(grp);
      this.animatedObjects.push({ mesh: grp, baseY: 1.15, phase: 5.0, spin: 0.45 });
    }

    // Road 11: Multidisciplinary Generalist & Botanical Calm Crown
    {
      const p = sectorCoords(11.24, 11.4);
      this.makePedestal(p.x, p.z, '#D97757', 0.66);
      const grp = new THREE.Group();
      grp.position.set(p.x, 1.1, p.z);
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 16, 16),
        new THREE.MeshStandardMaterial({ color: '#D97757', emissive: '#7c2d12' })
      );
      grp.add(core);
      for (let i = 0; i < 6; i++) {
        const petal = new THREE.Mesh(
          new THREE.ConeGeometry(0.09, 0.34, 8),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#E6B17A' : '#38BDF8', emissive: '#451a03' })
        );
        const a = (i / 6) * Math.PI * 2;
        petal.position.set(Math.cos(a) * 0.24, 0.08, Math.sin(a) * 0.24);
        petal.rotation.z = -Math.cos(a) * 0.7;
        petal.rotation.x = Math.sin(a) * 0.7;
        bindSculpt(petal, '11 AI Orchestrator · Exit to Main Portfolio', () => {
          this.callbacks.onSculpturePulse?.('AI Orchestrator synthesis: UX, AI Agents, Video, Mechanical, Ergonomics & Farm clarity.');
        });
        grp.add(petal);
      }
      this.scene.add(grp);
      this.animatedObjects.push({ mesh: grp, baseY: 1.1, phase: 5.5, spin: 0.35 });
    }
  }

  buildSculptureLegendsAndPipelines() {
    const legends = [
      { idx: 0, text: '00 · AI ORCHESTRATOR', color: '#38BDF8' },
      { idx: 1, text: '01 · AGENT PIPELINES', color: '#7DD3FC' },
      { idx: 2, text: '02 · MEDIA WAVEFORM', color: '#F59E0B' },
      { idx: 3, text: '03 · WCAG A11Y MATRIX', color: '#38BDF8' },
      { idx: 4, text: '04 · AI CODED FIXES', color: '#818CF8' },
      { idx: 5, text: '05 · FINTECH VAULT', color: '#60A5FA' },
      { idx: 6, text: '06 · PQC SECURITY', color: '#7DD3FC' },
      { idx: 7, text: '07 · 5-APP PIPELINE', color: '#38BDF8' },
      { idx: 8, text: '08 · EV CAD TURBINE', color: '#F59E0B' },
      { idx: 9, text: '09 · ERGONOMICS', color: '#E6B17A' },
      { idx: 10, text: '10 · XR SHADER LAB', color: '#38BDF8' },
      { idx: 11, text: '11 · FARM & ROOTS', color: '#D97757' }
    ];

    legends.forEach(({ idx, text, color }) => {
      const sp = sectorCoords(idx + 0.24, 11.4);
      const ep = sectorCoords(idx, 15.1);

      // Sleek floating spatial legend badge above each interactive 3D sculpture
      const c = document.createElement('canvas');
      c.width = 384;
      c.height = 72;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'rgba(8, 12, 20, 0.86)';
      ctx.beginPath();
      ctx.roundRect(6, 8, 372, 56, 28);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#F3F5F7';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 192, 37);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.92, depthWrite: false }));
      badge.position.set(sp.x, 1.98, sp.z);
      badge.scale.set(1.55, 0.29, 1);
      this.scene.add(badge);

      // Glowing floor-to-exhibit pipeline conduit linking the 3D sculpture directly to its exhibit screen
      const conduitGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(sp.x, 0.14, sp.z),
        new THREE.Vector3((sp.x + ep.x) * 0.5, 0.08, (sp.z + ep.z) * 0.5),
        new THREE.Vector3(ep.x, 1.15, ep.z)
      ]);
      const conduit = new THREE.Line(
        conduitGeo,
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.42 })
      );
      this.scene.add(conduit);
    });
  }

  buildSimple3DIcons() {
    const iconColors = [
      '#38BDF8', '#7DD3FC', '#F59E0B', '#38BDF8', '#818CF8', '#60A5FA',
      '#7DD3FC', '#38BDF8', '#F59E0B', '#E6B17A', '#38BDF8', '#D97757'
    ];
    for (let i = 0; i < DODECAGON_CORNERS; i++) {
      const p = sectorCoords(i, 15.4);
      const col = iconColors[i];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.65
      });
      const icon = new THREE.Group();
      icon.position.set(p.x, 4.02, p.z);
      icon.rotation.y = p.outwardYaw;

      if (i === 0) {
        // 00 Generalist: Simple Orbit Star
        icon.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mat));
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 8, 32), mat);
        r.rotation.x = 0.8;
        icon.add(r);
      } else if (i === 1) {
        // 01 AI Chip: Simple Cube + Frame
        icon.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.14), mat));
      } else if (i === 2) {
        // 02 Video Creator: Simple Play Button Triangle
        const play = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 3), mat);
        play.rotation.z = -Math.PI / 2;
        icon.add(play);
      } else if (i === 3) {
        // 03 Accessibility Eye / Target Ring
        icon.add(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 28), mat));
        icon.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), mat));
      } else if (i === 4) {
        // 04 Coded Fixes: Simple Code Brackets < >
        [-0.18, 0.18].forEach((ox) => {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), mat);
          b.position.x = ox;
          b.rotation.z = ox < 0 ? 0.38 : -0.38;
          icon.add(b);
        });
      } else if (i === 5) {
        // 05 FinTech Dual Coin Disks
        [-0.1, 0.1].forEach((oy) => {
          const d = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 20), mat);
          d.rotation.x = Math.PI / 2;
          d.position.y = oy;
          icon.add(d);
        });
      } else if (i === 6) {
        // 06 Security Shield Diamond
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.08, 0.44, 4), mat);
        icon.add(sh);
      } else if (i === 7) {
        // 07 App Grid 2x2 Mini Tiles
        [[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.14], [0.14, -0.14]].forEach(([x, y]) => {
          const sq = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), mat);
          sq.position.set(x, y, 0);
          icon.add(sq);
        });
      } else if (i === 8) {
        // 08 Mechanical Hex Gear Nut
        icon.add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 6, 6), mat));
      } else if (i === 9) {
        // 09 Ergonomics Human Head + Arch
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), mat);
        head.position.y = 0.2;
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20, Math.PI), mat);
        arch.position.y = -0.08;
        icon.add(head, arch);
      } else if (i === 10) {
        // 10 VR Dual Visor
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.18), mat);
        icon.add(visor);
      } else {
        // 11 Sprout / Leaf Emblem
        const leafL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), mat);
        leafL.position.x = -0.12;
        leafL.rotation.z = 0.55;
        const leafR = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), mat);
        leafR.position.x = 0.12;
        leafR.rotation.z = -0.55;
        icon.add(leafL, leafR);
      }

      // Crisp wireframe contour edges + interactive corner click-jump proxy
      const edgeMat = new THREE.LineBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.65 });
      icon.children.slice().forEach((child) => {
        if (child.isMesh && child.geometry) {
          child.add(new THREE.LineSegments(new THREE.EdgesGeometry(child.geometry, 24), edgeMat));
        }
      });

      const stopLabel = TOUR_STOPS[i]?.title?.split('·')?.pop()?.trim() || `Corner ${String(i).padStart(2, '0')}`;
      const iconHit = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 10, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      iconHit.userData = {
        label: `Corner ${String(i).padStart(2, '0')} · ${stopLabel} (Click to fly here)`,
        mat,
        baseEmissive: 0.35,
        onToggleSculpture: () => {
          this.pauseTour();
          this.jumpToTourStop(i);
        }
      };
      icon.add(iconHit);
      this.interactiveMeshes.push(iconHit);

      this.scene.add(icon);
      this.animatedObjects.push({ mesh: icon, baseY: 4.02, phase: i * 0.55, spin: 0.35 });
    }
  }

  addExhibitFrame({ roomId, sectorIdx, radius = 15.6, y = 2.25, width = 3.1, height = 1.9, texPath, videoSrc, plaque, action, accent = '#38BDF8', label }) {
    const pos = sectorCoords(sectorIdx, radius);
    const rotY = pos.outwardYaw;

    const group = new THREE.Group();
    group.position.set(pos.x, y, pos.z);
    group.rotation.y = rotY;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.16, height + 0.16, 0.08),
      new THREE.MeshStandardMaterial({ color: '#141c28', roughness: 0.32, metalness: 0.68 })
    );
    group.add(frame);

    const rimMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45 });
    const rimMesh = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, height + 0.24, 0.04), rimMat);
    rimMesh.position.z = -0.02;
    group.add(rimMesh);

    let mat;
    if (videoSrc) {
      const vid = document.createElement('video');
      vid.src = videoSrc;
      vid.crossOrigin = 'anonymous';
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      vid.play().catch(() => {});
      const vTex = new THREE.VideoTexture(vid);
      vTex.colorSpace = THREE.SRGBColorSpace;
      vTex.minFilter = THREE.LinearFilter;
      vTex.magFilter = THREE.LinearFilter;
      mat = new THREE.MeshBasicMaterial({ map: vTex });
      this.exhibitVideos.push({ video: vid, tex: vTex });
    } else if (texPath) {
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
      roomId,
      sectorIdx,
      group,
      rimMesh,
      baseY: y,
      basePos: new THREE.Vector3(pos.x, y, pos.z),
      rotY,
      hoverProgress: 0,
      isHovered: false,
      title: plaque?.title || label || 'Exhibit',
      label: label || plaque?.title || 'Inspect Exhibit',
      action
    };

    screenMesh.userData = { entry, action, label: entry.label };
    this.interactiveMeshes.push(screenMesh);
    group.add(screenMesh);

    if ((texPath || videoSrc) && plaque?.title) {
      const stripW = width * 0.98;
      const stripH = stripW / 3.2;
      const labelTex = makeCaptionStripTexture({
        eyebrow: plaque.eyebrow || 'EXHIBIT',
        title: plaque.title,
        body: plaque.body || '',
        accent
      });
      const captionBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(stripW, stripH),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      captionBoard.position.set(0, -(height / 2 + stripH / 2 + 0.14), 0.045);
      captionBoard.userData = { entry, action, label: entry.label };
      this.interactiveMeshes.push(captionBoard);
      group.add(captionBoard);
    }

    this.exhibitEntries.push(entry);
    this.scene.add(group);
    return group;
  }

  buildAll12Exhibits() {
    this.addExhibitFrame({
      roomId: 'atrium',
      sectorIdx: 0,
      plaque: {
        eyebrow: 'ROAD 00 · AI ORCHESTRATOR',
        title: 'Vinod N — 12-Corner Orchestration Hub',
        body: 'Directing multi-agent AI workflows, enterprise UX, WCAG automation, media pipelines, mechanical CAD & ergonomics in one 360° system.',
        badge: 'LAUNCH GUIDED TOUR →'
      },
      action: { type: 'room', roomId: 'aboutme' },
      accent: '#38BDF8',
      label: '00 AI Orchestrator Hub'
    });

    this.addExhibitFrame({
      roomId: 'atrium',
      sectorIdx: 1,
      videoSrc: './assets/cinematic/vr_ai_pipeline_screen.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 01 · MULTI-AGENT ORCHESTRATION',
        title: 'AI Orchestration & Agentic Workflows',
        body: 'Coordinating frontier models, Python media pipelines, HMM + LightGBM labs, and local-first privacy tools with human-in-the-loop QA.',
        badge: 'INSPECT ZERODHA LAB →'
      },
      action: { type: 'pipeline', id: 'zerodha-ai-lab' },
      accent: '#7DD3FC',
      label: '01 Multi-Agent AI'
    });

    this.addExhibitFrame({
      roomId: 'spatial',
      sectorIdx: 2,
      videoSrc: './assets/cinematic/media_sound_lab.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 02 · VIDEO CREATOR & YOUTUBER',
        title: 'Premiere · YouTube · Suno AI',
        body: 'Chemistry Simplified, Global Shift Daily, After Effects, Clueso & EN/KN audio.',
        badge: 'INSPECT VIDEO PIPELINE →'
      },
      action: { type: 'pipeline', id: 'python-youtube-api' },
      accent: '#F59E0B',
      label: '02 Video Creator & YouTuber'
    });

    this.addExhibitFrame({
      roomId: 'enterprise',
      sectorIdx: 3,
      videoSrc: './assets/cinematic/vinod_ux_studio.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 03 · STGI SENIOR UX',
        title: 'Accessibility & Inclusive UX',
        body: 'End-to-end STGI design scope across federal programs: UX, WCAG 2.1 AA, automation, executive PPTs, Clueso, print & event media.',
        badge: 'OPEN CASE DEEP DIVE →'
      },
      action: { type: 'project', id: 'stgi-lending-accessibility' },
      accent: '#38BDF8',
      label: '03 Senior UX & A11y'
    });

    this.addExhibitFrame({
      roomId: 'enterprise',
      sectorIdx: 4,
      videoSrc: './assets/cinematic/ai_systems_core.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 04 · BEYOND PLAYBOOKS',
        title: 'AI-Integrated Coded Fixes & Peak DS',
        body: 'Moving past recent playbooks into AI-integrated coded fixes, Figma Make workflows & 100+ enablement guides.',
        badge: 'INSPECT FIGMA MAKE →'
      },
      action: { type: 'pipeline', id: 'figma-make' },
      accent: '#818CF8',
      label: '04 AI Coded Fixes'
    });

    this.addExhibitFrame({
      roomId: 'enterprise',
      sectorIdx: 5,
      videoSrc: './assets/cinematic/vr_fintech_analytics_screen.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 05 · ADP & TEMENOS',
        title: 'Payroll Compliance & Banking 360',
        body: 'Payroll tax (W2/W2C) & wage garnishments at ADP paired with Temenos Customer 360 Admin Console.',
        badge: 'OPEN TEMENOS CASE →'
      },
      action: { type: 'project', id: 'temenos-customer360' },
      accent: '#60A5FA',
      label: '05 ADP & Temenos'
    });

    this.addExhibitFrame({
      roomId: 'pipeline',
      sectorIdx: 6,
      videoSrc: './assets/cinematic/hero_studio_loop.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 06 · CHROME EXTENSIONS',
        title: 'PQC Alert & LeanPrompt',
        body: 'Zero-telemetry MV3 quantum security alerts & local prompt token trimming.',
        badge: 'INSPECT PQC ALERT →'
      },
      action: { type: 'pipeline', id: 'pqc-alert' },
      accent: '#7DD3FC',
      label: '06 Chrome Extensions'
    });

    this.addExhibitFrame({
      roomId: 'pipeline',
      sectorIdx: 7,
      videoSrc: './assets/cinematic/vr_apps_xr_screen.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 07 · 5 ACTIVE APPS',
        title: 'Unplug Me · iPad Studio · VeilGuard',
        body: 'Android 16 focus timer, USB iPad recorder, Zerodha HMM & Zip Puzzle.',
        badge: 'INSPECT APP PIPELINE →'
      },
      action: { type: 'pipeline', id: 'unplug-me' },
      accent: '#38BDF8',
      label: '07 Five Pipeline Apps'
    });

    this.addExhibitFrame({
      roomId: 'spatial',
      sectorIdx: 8,
      videoSrc: './assets/cinematic/grabcad_bus_cad.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 08 · MECHANICAL ENGINEER',
        title: 'KPIT EV Top 5 & 41 CAD Models',
        body: 'VTU Mechanical roots · SolidWorks, CATIA, Rhino & 5,976+ GrabCAD downloads.',
        badge: 'OPEN 3D CASE STUDY →'
      },
      action: { type: 'project', id: 'kpit-electric-bus' },
      accent: '#F59E0B',
      label: '08 Mechanical & CAD'
    });

    this.addExhibitFrame({
      roomId: 'aboutme',
      sectorIdx: 9,
      texPath: './assets/flow-host/vinod_real_studio.jpg',
      width: 2.35,
      height: 2.35,
      plaque: {
        eyebrow: 'ROAD 09 · ERGONOMIST & M.DES',
        title: 'IIITDMJ M.Des · Ergonomics & UX',
        body: 'Multi-angle human-factors craft, usability clarity & guest faculty mentoring.',
        badge: 'VIEW TIMELINE →'
      },
      action: { type: 'layer', layer: 'journey' },
      accent: '#E6B17A',
      label: '09 Ergonomist & Bio'
    });

    this.addExhibitFrame({
      roomId: 'spatial',
      sectorIdx: 10,
      videoSrc: './assets/cinematic/vr_apps_xr_screen.mp4',
      width: 2.95,
      height: 1.66,
      plaque: {
        eyebrow: 'ROAD 10 · SPATIAL XR & UNITY VR',
        title: 'Unity VR & Interactive Shaders',
        body: 'Gaze-driven spatial navigation, holographic point clouds & AR HUDs.',
        badge: 'OPEN VR ARCHITECTURE →'
      },
      action: { type: 'project', id: 'unity-vr-environment' },
      accent: '#38BDF8',
      label: '10 Unity VR Lab'
    });

    this.addExhibitFrame({
      roomId: 'aboutme',
      sectorIdx: 11,
      plaque: {
        eyebrow: 'ROAD 11 · AI ORCHESTRATOR SYNTHESIS',
        title: 'AI Orchestrator & Managing a Farm',
        body: 'Directing UX, AI agents, video pipelines, mechanical CAD & ergonomics grounded by managing a farm.',
        badge: 'EXIT TO PORTFOLIO VIEW →'
      },
      action: { type: 'exit' },
      accent: '#D97757',
      label: '11 Orchestrator & Farm'
    });
  }

  getRoomExhibits(roomId) {
    return this.exhibitEntries
      .filter((e) => e.roomId === roomId)
      .map((e, idx) => ({ index: idx, label: e.label, entry: e }));
  }

  beginSmoothCameraGlide(targetPos, targetYaw, targetPitch = -0.02, duration = 1.25) {
    this.targetCamPos.copy(targetPos);
    this.targetYaw = targetYaw;
    this.targetPitch = targetPitch;

    if (this.reducedMotion) {
      this.camPos.copy(targetPos);
      this.yaw = targetYaw;
      this.pitch = targetPitch;
      this.isAutoGliding = false;
      return;
    }

    this.camGlideStartPos.copy(this.camPos);
    this.camGlideStartYaw = this.yaw;
    this.camGlideStartPitch = this.pitch;
    this.camGlideElapsed = 0;
    this.camGlideDuration = duration;

    const r0 = Math.hypot(this.camPos.x, this.camPos.z);
    const r1 = Math.hypot(targetPos.x, targetPos.z);
    // Use smooth orbital polar arc when gliding between ring positions so camera never cuts across center stage
    this.camGlideUsePolar = r0 > 3.5 && r1 > 3.5;
    if (this.camGlideUsePolar) {
      this.camGlideStartR = r0;
      this.camGlideEndR = r1;
      this.camGlideStartTheta = Math.atan2(this.camPos.x, -this.camPos.z);
      this.camGlideEndTheta = Math.atan2(targetPos.x, -targetPos.z);
    }
    this.isAutoGliding = true;
  }

  jumpToRoom(roomId) {
    const room = VR_ROOMS.find((r) => r.id === roomId);
    if (!room) return;
    const stopMatch = TOUR_STOPS.find((s) => s.roomId === roomId);
    this.activeSectorIdx = stopMatch?.sectorIdx ?? 0;
    this.beginSmoothCameraGlide(new THREE.Vector3(...room.camPos), room.lookYaw || 0, -0.02, 1.3);
    this.emitRoomChange(room.id, true);
  }

  focusExhibitEntry(entry) {
    if (!entry) return;
    this.activeSectorIdx = entry.sectorIdx ?? 0;
    const standPoint = sectorCoords(entry.sectorIdx, 10.6);
    const dest = new THREE.Vector3(standPoint.x, 1.76, standPoint.z);
    this.clampPosition(dest);
    this.beginSmoothCameraGlide(dest, entry.rotY, -0.02, 1.15);
  }

  focusExhibitByIndex(roomId, index) {
    const matches = this.exhibitEntries.filter((e) => e.roomId === roomId);
    const entry = matches[index];
    if (!entry) return;
    this.pauseTour();
    this.focusExhibitEntry(entry);
    if (entry.action && entry.action.type !== 'room' && entry.action.type !== 'exit') {
      this.callbacks.onExhibitSelect?.(entry.action);
    }
  }

  startTour(startIdx = 0) {
    this.tourActive = true;
    this.jumpToTourStop(startIdx);
  }

  pauseTour() {
    if (!this.tourActive) return;
    this.tourActive = false;
    this.callbacks.onTourStateChange?.({ active: false, index: this.tourIndex });
  }

  nextTourStop() {
    if (this.tourIndex >= TOUR_STOPS.length - 1) {
      this.tourActive = false;
      this.callbacks.onTourStateChange?.({ active: false, index: this.tourIndex, completed: true });
      return;
    }
    this.jumpToTourStop(this.tourIndex + 1);
  }

  advanceTourFromAudio() {
    if (!this.tourActive) return;
    if (this.tourIndex >= TOUR_STOPS.length - 1) {
      this.tourActive = false;
      this.callbacks.onTourStateChange?.({ active: false, index: this.tourIndex, completed: true });
      return;
    }
    this.jumpToTourStop(this.tourIndex + 1);
  }

  jumpToTourStop(index) {
    const stop = TOUR_STOPS[index];
    if (!stop) return;
    this.tourIndex = index;
    this.tourTimer = 0;
    this.tourSafetyTimer = 0;
    this.activeSectorIdx = stop.sectorIdx ?? index;
    this.entryAnimActive = false;
    this.beginSmoothCameraGlide(new THREE.Vector3(...stop.camPos), stop.yaw, -0.02, 1.45);

    // Walk full-body Vinod to the LEFT side of every corner board (-0.28 rad),
    // keeping ALL 3D corner sculptures cleanly on the RIGHT side (+0.24 rad) — ZERO overlap!
    if (index === 0) {
      this.botTargetPos.set(0, 1.06, 0);
    } else {
      const sidePos = sectorCoords((stop.sectorIdx ?? index) - 0.28, 11.7);
      this.botTargetPos.set(sidePos.x, 0.98, sidePos.z);
    }
    const stopGestureMap = [
      'welcome', 'present', 'creative', 'aiPresent',
      'present', 'cad', 'present', 'aiPresent',
      'cad', 'present', 'creative', 'celebrate'
    ];
    this.botArriveGesture = stopGestureMap[index] || stop.gesture || 'present';
    if (this.assistantBot && this.assistantBot.group.position.distanceTo(this.botTargetPos) > 0.65) {
      this.botStartPos.copy(this.assistantBot.group.position);
      this.botWalkElapsed = 0;
      this.botWalkDuration = this.reducedMotion ? 0.01 : 1.45;
      this.botIsWalking = true;
      this.botArriveBlended = false;
      this.assistantBot.setGesture('walk', 1.0);
    } else {
      this.botIsWalking = false;
      this.botWalkElapsed = this.botWalkDuration;
      this.assistantBot?.setGesture(this.botArriveGesture, 1.0);
    }
    this.emitRoomChange(stop.roomId, true);
    this.callbacks.onTourStateChange?.({ active: this.tourActive, index, stop });
  }

  pulseAssistant(gesture = 'welcome') {
    this.assistantBot?.setGesture(gesture, 1.0);
  }

  nudgeStep(deltaZ = -3.0) {
    this.pauseTour();
    this.isAutoGliding = false;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.targetCamPos.addScaledVector(forward, -deltaZ);
    this.clampPosition(this.targetCamPos);
  }

  nudgeTurn(deltaYaw = 0.28) {
    this.pauseTour();
    this.isAutoGliding = false;
    this.targetYaw += deltaYaw;
  }

  emitRoomChange(roomId, announce = true) {
    this.activeRoomId = roomId;
    const room = VR_ROOMS.find((r) => r.id === roomId);
    if (room && announce) {
      this.callbacks.onRoomChange?.(room, this.getRoomExhibits(roomId));
    }
  }

  bindEvents() {
    this.onResize = () => {
      if (!this.renderer || !this.camera) return;
      const w = this.canvas.clientWidth || window.innerWidth;
      const h = this.canvas.clientHeight || window.innerHeight;
      const aspect = w / Math.max(1, h);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.baseFov = aspect < 1.0 ? 76 : 62;
      this.camera.fov = this.baseFov;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', this.onResize);

    this.onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.pauseTour();
        this.isAutoGliding = false;
        this.keys.add(k);
      }
    };
    this.onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.onPointerDown = (e) => {
      this.pauseTour();
      this.isAutoGliding = false;
      this.isDragging = true;
      this.dragDist = 0;
      this.lastPointer = { x: e.clientX, y: e.clientY };
    };
    this.onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

      if (this.camera) {
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        const floorHit = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(this.floorPlane, floorHit) && Math.hypot(floorHit.x, floorHit.z) < 20.5) {
          this.pointerReticle.visible = true;
          this.pointerReticle.position.set(floorHit.x, 0.035, floorHit.z);
        } else {
          this.pointerReticle.visible = false;
        }

        if (this.assistantBot) {
          const botPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(
            this.camera.getWorldDirection(new THREE.Vector3()).negate(),
            this.assistantBot.group.position
          );
          const pHit = new THREE.Vector3();
          if (this.raycaster.ray.intersectPlane(botPlane, pHit)) {
            this.assistantBot.group.worldToLocal(pHit);
            this.assistantBot.material.uniforms.uPointerLocal.value.copy(pHit);
            this.assistantBot.material.uniforms.uPointerActive.value = 1.0;
          }
        }
      }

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
    this.onPointerLeave = () => {
      if (this.pointerReticle) this.pointerReticle.visible = false;
    };
    this.onPointerUp = () => {
      if (this.isDragging && this.dragDist < 6) {
        this.triggerClick();
      }
      this.isDragging = false;
    };
    this.onWheel = (e) => {
      this.pauseTour();
      this.isAutoGliding = false;
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this.targetCamPos.addScaledVector(forward, -e.deltaY * 0.016);
      this.clampPosition(this.targetCamPos);
    };

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
  }

  clampPosition(vec) {
    vec.y = 1.76;
    const dist = Math.hypot(vec.x, vec.z);
    if (dist > 14.5) {
      const s = 14.5 / dist;
      vec.x *= s;
      vec.z *= s;
    } else if (dist < 3.1 && dist > 0.001) {
      const s = 3.1 / dist;
      vec.x *= s;
      vec.z *= s;
    }
  }

  updateHover(clientX = 0, clientY = 0) {
    if (!this.camera) return;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    const topObj = hits[0]?.object || null;
    const entry = topObj?.userData?.entry || null;

    if (this.hoveredMat && this.hoveredMat !== topObj?.userData?.mat) {
      this.hoveredMat.emissiveIntensity = this.hoveredBaseEmissive ?? 0.35;
      this.hoveredMat = null;
    }
    if (topObj?.userData?.mat) {
      this.hoveredMat = topObj.userData.mat;
      this.hoveredBaseEmissive = topObj.userData.baseEmissive ?? 0.35;
      this.hoveredMat.emissiveIntensity = 1.25;
    }

    if (this.hoveredEntry && this.hoveredEntry !== entry) {
      this.hoveredEntry.isHovered = false;
    }
    this.hoveredEntry = entry;
    if (entry) entry.isHovered = true;

    if (this.pointerReticle) {
      this.pointerReticle.scale.setScalar(topObj ? 1.5 : 1.0);
    }

    const label = topObj?.userData?.label || entry?.label || '';
    this.callbacks.onHoverChange?.(label ? { label, x: clientX, y: clientY } : null);
    this.canvas.style.cursor = topObj ? 'pointer' : this.isDragging ? 'grabbing' : 'grab';
  }

  triggerClick() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    const topObj = hits[0]?.object;
    if (!topObj) {
      const floorHit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.floorPlane, floorHit) && Math.hypot(floorHit.x, floorHit.z) < 20.5) {
        this.spawnFloorRipple(floorHit.x, floorHit.z, '#38BDF8');
      }
      return;
    }

    if (hits[0]?.point) {
      this.spawnFloorRipple(hits[0].point.x, hits[0].point.z, '#F59E0B');
    }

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

  detectRoomByGaze() {
    const dirAngle = Math.atan2(-Math.sin(this.yaw), Math.cos(this.yaw));
    if (dirAngle > -0.26 && dirAngle <= 0.78) return 'atrium';
    if (dirAngle > 0.78 && dirAngle <= 2.75) return 'enterprise';
    if (dirAngle > 2.75 || dirAngle <= -2.35) return 'pipeline';
    if (dirAngle > -2.35 && dirAngle <= -1.3) return 'spatial';
    return 'aboutme';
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

    if (this.entryAnimActive) {
      this.entryAnimElapsed = Math.min(this.entryAnimDuration, this.entryAnimElapsed + 0.016);
      const u = this.entryAnimElapsed / Math.max(0.01, this.entryAnimDuration);
      // Dramatic bird's-eye top-down aerial swoop from dome into Center Stage
      const ease = 1 - Math.pow(1 - u, 3.4);
      const orbitalArc = Math.sin(u * Math.PI) * 3.2;
      this.camPos.lerpVectors(this.entryStartCam, this.entryEndCam, ease);
      this.camPos.x += orbitalArc;
      this.pitch = THREE.MathUtils.lerp(-0.84, -0.02, ease);
      this.yaw = THREE.MathUtils.lerp(0.52, 0, ease);

      // Animate Top-Down Volumetric Portal Shaft + Descending Rings
      if (this.entryBeamGroup) {
        const { shaftMat, rings } = this.entryBeamGroup.userData;
        const beamFade = u < 0.75 ? Math.min(1, u * 3.0) : Math.max(0, 1 - (u - 0.75) / 0.25);
        shaftMat.opacity = 0.28 * beamFade;
        rings.forEach(({ mesh, mat, offset }) => {
          const drop = (u * 1.45 + offset * 0.22) % 1.0;
          mesh.position.y = THREE.MathUtils.lerp(11.5, 0.12, drop);
          mesh.scale.setScalar(1.35 - drop * 0.45);
          mat.opacity = 0.8 * beamFade * Math.sin(drop * Math.PI);
        });
      }

      // Top-down vertical character descent & holographic load onto Center Stage plinth
      if (this.assistantBot) {
        const charU = THREE.MathUtils.clamp((u - 0.18) / 0.78, 0, 1);
        const charEase = 1 - Math.pow(1 - charU, 3);
        this.assistantBot.group.position.set(0, THREE.MathUtils.lerp(3.8, 1.06, charEase), 0);
        this.assistantBot.setWalkVisual?.(1.0, Math.min(1, charEase * 1.35), charEase);
        if (!this.entryRipple1Done && u >= 0.35) {
          this.entryRipple1Done = true;
          this.spawnFloorRipple(0, 0, '#38BDF8');
        }
        if (!this.entryRipple2Done && u >= 0.72) {
          this.entryRipple2Done = true;
          this.spawnFloorRipple(0, 0, '#F59E0B');
        }
      }

      if (u >= 1.0) {
        this.entryAnimActive = false;
        this.camPos.copy(this.entryEndCam);
        this.pitch = -0.02;
        this.yaw = 0;
        this.assistantBot?.group.position.set(0, 1.06, 0);
        this.assistantBot?.setWalkVisual?.(1.0, 1.0, 1.0);
        this.spawnFloorRipple(0, 0, '#38BDF8');
        if (this.entryBeamGroup) {
          this.scene.remove(this.entryBeamGroup);
          this.entryBeamGroup = null;
        }
      }
    } else if (this.isAutoGliding) {
      this.camGlideElapsed = Math.min(this.camGlideDuration, this.camGlideElapsed + 0.016);
      const u = this.camGlideElapsed / Math.max(0.01, this.camGlideDuration);
      // Synchronized easeInOutCubic + Cinematic Drone Pull-Back, Rise & Dolly-Zoom In!
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const droneArc = Math.sin(u * Math.PI); // 0 -> 1 at midpoint -> 0 on arrival

      if (this.camGlideUsePolar) {
        // Pure prime-lens physical pull-back & gentle drone lift (zero FOV stretching or flattening!)
        const r = Math.max(3.8, THREE.MathUtils.lerp(this.camGlideStartR, this.camGlideEndR, ease) - droneArc * 2.1);
        const dTheta = shortestAngleDelta(this.camGlideEndTheta, this.camGlideStartTheta);
        const theta = this.camGlideStartTheta + dTheta * ease;
        const baseY = THREE.MathUtils.lerp(this.camGlideStartPos.y, this.targetCamPos.y, ease);
        this.camPos.set(Math.sin(theta) * r, baseY + droneArc * 0.95, -Math.cos(theta) * r);
      } else {
        this.camPos.lerpVectors(this.camGlideStartPos, this.targetCamPos, ease);
        this.camPos.y += droneArc * 0.85;
      }

      const dYaw = shortestAngleDelta(this.targetYaw, this.camGlideStartYaw);
      this.yaw = this.camGlideStartYaw + dYaw * ease;
      // Subtle cinema-drone horizon tilt so vertical exhibits & Vinod stay 100% unflattened
      this.pitch = THREE.MathUtils.lerp(this.camGlideStartPitch, this.targetPitch, ease) - droneArc * 0.05;

      if (u >= 1.0) {
        this.camPos.copy(this.targetCamPos);
        this.yaw = this.targetYaw;
        this.pitch = this.targetPitch;
        this.isAutoGliding = false;
      }
    } else {
      this.camPos.lerp(this.targetCamPos, this.reducedMotion ? 1 : 0.18);
      this.yaw += shortestAngleDelta(this.targetYaw, this.yaw) * (this.reducedMotion ? 1 : 0.14);
      this.pitch += (this.targetPitch - this.pitch) * (this.reducedMotion ? 1 : 0.14);
    }
    this.prevCamPos.copy(this.camPos);

    if (moving && !this.reducedMotion) {
      this.walkPhase += 0.18;
    }
    const bobOffset = moving && !this.reducedMotion ? Math.sin(this.walkPhase) * 0.026 : 0;

    this.camera.position.set(this.camPos.x, this.camPos.y + bobOffset, this.camPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    const gazeAngle = Math.atan2(-Math.sin(this.yaw), Math.cos(this.yaw));
    this.callbacks.onPositionUpdate?.({ x: this.camPos.x, z: this.camPos.z, yaw: this.yaw, gazeAngle });

    if (!this.isAutoGliding && !this.tourActive) {
      const detected = this.detectRoomByGaze();
      if (detected !== this.activeRoomId) {
        this.emitRoomChange(detected, true);
      }
    }

    const t = performance.now() * 0.001;

    if (this.dustMat) {
      this.dustMat.uniforms.uTime.value = t;
    }
    if (this.cosmic) {
      this.cosmic.update(t, this.reducedMotion);
    }

    for (const r of this.parallaxRings) {
      r.mesh.rotation.z = (t * 0.04 + this.yaw * 0.35) * r.dir;
    }

    // Highlight active radiating spoke road & glide glowing 3D Navigator Arrow along active spoke
    this.roadStrips.forEach((road, idx) => {
      road.mesh.material.opacity = idx === this.activeSectorIdx ? 0.92 : 0.28;
      if (idx === this.activeSectorIdx) {
        this.targetLightColor.set(road.baseColor);
      }
    });
    if (this.centerLight) {
      this.centerLight.color.lerp(this.targetLightColor, 0.05);
    }

    // Stream glowing data pulses along all 12 radiating spoke roads
    if (!this.reducedMotion) {
      for (const p of this.roadPulses) {
        const prog = (t * 0.45 + p.phase) % 1.0;
        const distR = 3.2 + prog * 12.0;
        const pos = sectorCoords(p.sectorIdx, distR);
        p.mesh.position.set(pos.x, 0.036, pos.z);
        p.mesh.material.opacity = Math.sin(prog * Math.PI) * (p.sectorIdx === this.activeSectorIdx ? 0.95 : 0.42);
      }
      for (const d of this.drones) {
        const a = t * d.cfg.speed + d.cfg.phase;
        d.group.position.set(Math.cos(a) * d.cfg.r, d.cfg.y + Math.sin(t * 2.1 + d.cfg.phase) * 0.28, Math.sin(a) * d.cfg.r);
        d.ring.rotation.z = t * 2.4;
      }
    }

    // Animate tactile expanding floor shockwave ripples
    for (let i = this.floorRipples.length - 1; i >= 0; i--) {
      const rip = this.floorRipples[i];
      rip.age += 0.016;
      const p = rip.age / rip.maxAge;
      if (p >= 1) {
        this.scene.remove(rip.mesh);
        rip.mesh.geometry.dispose();
        rip.mesh.material.dispose();
        this.floorRipples.splice(i, 1);
      } else {
        rip.mesh.scale.setScalar(1 + p * 6.5);
        rip.mesh.material.opacity = (1 - p) * 0.8;
      }
    }
    if (this.navArrow) {
      const glidePulse = this.reducedMotion ? 8.8 : 7.6 + ((t * 1.4) % 1.0) * 3.8;
      const arrowPos = sectorCoords(this.activeSectorIdx, glidePulse);
      this.navArrow.position.set(arrowPos.x, 0.32 + Math.sin(t * 3.2) * 0.05, arrowPos.z);
      this.navArrow.rotation.y = arrowPos.outwardYaw;
    }

    for (const entry of this.exhibitEntries) {
      const dist = this.camPos.distanceTo(entry.basePos);
      const near = dist < 11.5 ? 1 - dist / 11.5 : 0;
      const targetH = entry.isHovered ? 1 : 0;
      entry.hoverProgress += (targetH - entry.hoverProgress) * (this.reducedMotion ? 1 : 0.16);

      const scale = 1 + entry.hoverProgress * 0.048;
      entry.group.scale.setScalar(scale);
      entry.group.position.y = entry.baseY + entry.hoverProgress * 0.09;
      if (entry.rimMesh) {
        entry.rimMesh.material.opacity = 0.28 + near * 0.34 + entry.hoverProgress * 0.48;
      }
    }

    for (const slab of this.uxMatrixSlabs) {
      const targetZ = this.uxMatrixExploded ? (slab.userData.idx - 1.5) * 0.34 : slab.userData.baseZ;
      slab.position.z += (targetZ - slab.position.z) * (this.reducedMotion ? 1 : 0.12);
    }

    if (!this.reducedMotion) {
      for (const obj of this.animatedObjects) {
        obj.mesh.position.y = obj.baseY + Math.sin(t * 1.4 + obj.phase) * 0.055;
        if (obj.spin) obj.mesh.rotation.y += obj.spin * 0.01;
      }
    }

    if (this.assistantBot) {
      if (this.botIsWalking && this.botTargetPos) {
        this.botWalkElapsed = Math.min(this.botWalkDuration, this.botWalkElapsed + 0.016);
        const u = this.botWalkElapsed / Math.max(0.01, this.botWalkDuration);
        // Synchronized easeInOutCubic orbital walk along the 12-corner ring matching camera glide
        const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        const br0 = Math.hypot(this.botStartPos.x, this.botStartPos.z);
        const br1 = Math.hypot(this.botTargetPos.x, this.botTargetPos.z);
        if (br0 > 3.0 && br1 > 3.0) {
          const r = THREE.MathUtils.lerp(br0, br1, ease);
          const t0 = Math.atan2(this.botStartPos.x, -this.botStartPos.z);
          const t1 = Math.atan2(this.botTargetPos.x, -this.botTargetPos.z);
          const th = t0 + shortestAngleDelta(t1, t0) * ease;
          this.assistantBot.group.position.set(
            Math.sin(th) * r,
            THREE.MathUtils.lerp(this.botStartPos.y, this.botTargetPos.y, ease),
            -Math.cos(th) * r
          );
        } else {
          this.assistantBot.group.position.lerpVectors(this.botStartPos, this.botTargetPos, ease);
        }

        // Mirror walking stride horizontally to match true left/right travel direction relative to camera!
        const moveX = this.botTargetPos.x - this.botStartPos.x;
        const moveZ = this.botTargetPos.z - this.botStartPos.z;
        const camRightX = Math.cos(this.yaw);
        const camRightZ = -Math.sin(this.yaw);
        const lateral = moveX * camRightX + moveZ * camRightZ;
        const flipX = lateral >= -0.05 ? 1.0 : -1.0;

        // Match walk video speed to instantaneous velocity so feet never slide while decelerating
        const velProfile = Math.sin(u * Math.PI);
        this.assistantBot.setWalkRate?.(0.62 + velProfile * 0.62);

        // Begin smooth 0.42s holographic crossfade into stand-by pose at u=0.76 as Vinod settles in
        if (u >= 0.76 && !this.botArriveBlended) {
          this.botArriveBlended = true;
          this.assistantBot.setGesture(this.botArriveGesture || 'present', 1.0);
        } else if (!this.botArriveBlended) {
          this.assistantBot.setWalkVisual?.(flipX, 0.96, 1.0);
        }

        if (u >= 1.0) {
          this.botIsWalking = false;
          this.botArriveBlended = false;
          this.assistantBot.group.position.copy(this.botTargetPos);
          this.assistantBot.setWalkVisual?.(1.0, 1.0, 1.0);
          this.assistantBot.setGesture(this.botArriveGesture || 'present', 1.0);
          this.spawnFloorRipple(this.botTargetPos.x, this.botTargetPos.z, '#38BDF8');
        }
      }
      const lookAtAngle = Math.atan2(
        this.camPos.x - this.assistantBot.group.position.x,
        this.camPos.z - this.assistantBot.group.position.z
      );
      this.assistantBot.group.rotation.y +=
        shortestAngleDelta(lookAtAngle, this.assistantBot.group.rotation.y) * 0.1;
      this.assistantBot.setMouthLevel(this.callbacks.getSpeechLevel?.() || 0);
      this.assistantBot.update(t, 0.016);
    }

    // Freeze muted fallback timer while voice audio is active so Stop 0 NEVER skips prematurely
    if (this.tourActive && !this.isAutoGliding) {
      this.tourSafetyTimer += 0.016;
      if (!this.callbacks.isVoiceBlocking?.()) {
        this.tourTimer += 0.016;
      }
      if (this.tourTimer > 6.5 || this.tourSafetyTimer > 28.0) {
        this.nextTourStop();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.assistantBot?.dispose?.();
    this.exhibitVideos?.forEach(({ video, tex }) => {
      video.pause();
      video.src = '';
      tex.dispose();
    });
    this.cosmic?.dispose();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas?.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas?.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas?.removeEventListener('wheel', this.onWheel);
    this.renderer?.dispose();
  }
}
