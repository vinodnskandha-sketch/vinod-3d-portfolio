import * as THREE from 'three';

const MILKY_WAY_VERT = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;

  uniform float uTime;
  uniform float uReducedMotion;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec3 pos = position;

    if (uReducedMotion < 0.5) {
      float twinkle = 0.72 + 0.28 * sin(uTime * 1.4 + pos.x * 0.7 + pos.z * 0.5);
      vAlpha *= twinkle;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (28.0 / max(8.0, -mvPos.z)), 1.2, 11.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MILKY_WAY_FRAG = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float pin = smoothstep(0.42, 0.08, d);
    float core = pow(pin, 2.1);
    gl_FragColor = vec4(vColor, core * vAlpha);
  }
`;

function createSpaceShuttleMesh(scale = 1.0, accentHex = '#38BDF8') {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.3,
    metalness: 0.45,
    emissive: '#1e293b',
    emissiveIntensity: 0.35
  });
  const darkTileMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.65,
    metalness: 0.55
  });
  const canopyMat = new THREE.MeshBasicMaterial({ color: accentHex });
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#F59E0B',
    transparent: true,
    opacity: 0.88
  });

  // Main streamlined fuselage (+Z is forward nose)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.82, 12), hullMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  // Nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 12), darkTileMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.57;
  group.add(nose);

  // Glowing cockpit canopy visor
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.18), canopyMat);
  canopy.position.set(0, 0.095, 0.31);
  canopy.rotation.x = 0.22;
  group.add(canopy);

  // Swept Delta Wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.28);
  wingShape.lineTo(0.56, -0.26);
  wingShape.lineTo(0.56, -0.38);
  wingShape.lineTo(0, -0.36);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.025, bevelEnabled: false });
  wingGeo.rotateX(-Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, hullMat);
  rightWing.position.set(0.06, -0.04, 0.02);
  rightWing.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(wingGeo),
      new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.9 })
    )
  );
  group.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, hullMat);
  leftWing.scale.x = -1;
  leftWing.position.set(-0.06, -0.04, 0.02);
  leftWing.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(wingGeo),
      new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.9 })
    )
  );
  group.add(leftWing);

  // Vertical Tail Stabilizer with sharp wireframe contour
  const finGeo = new THREE.BoxGeometry(0.028, 0.28, 0.28);
  const fin = new THREE.Mesh(finGeo, darkTileMat);
  fin.position.set(0, 0.16, -0.3);
  fin.rotation.x = -0.32;
  fin.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(finGeo),
      new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.85 })
    )
  );
  group.add(fin);

  // Twin Glowing Thruster Nozzles & Plasma Plumes (-Z rear)
  const plumes = [];
  [-0.065, 0.065].forEach((tx) => {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.1, 10), darkTileMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(tx, -0.01, -0.45);
    group.add(nozzle);

    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.48, 10), flameMat.clone());
    plume.rotation.x = -Math.PI / 2;
    plume.position.set(tx, -0.01, -0.72);
    group.add(plume);
    plumes.push(plume);
  });

  // Soft cyan plasma trail particles trailing behind shuttle
  const trailCount = 24;
  const trailPos = new Float32Array(trailCount * 3);
  for (let i = 0; i < trailCount; i++) {
    trailPos[i * 3] = (Math.random() - 0.5) * 0.08;
    trailPos[i * 3 + 1] = (Math.random() - 0.5) * 0.08;
    trailPos[i * 3 + 2] = -0.6 - i * 0.12;
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trail = new THREE.Points(
    trailGeo,
    new THREE.PointsMaterial({ color: accentHex, size: 0.09, transparent: true, opacity: 0.65 })
  );
  group.add(trail);

  group.scale.setScalar(scale);
  return { group, plumes };
}

function createISSMesh(scale = 1.0, accentHex = '#38BDF8') {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.28,
    metalness: 0.72,
    emissive: '#1e293b',
    emissiveIntensity: 0.35
  });
  const trussMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.4,
    metalness: 0.8
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: '#1e3a8a',
    emissive: '#0284c7',
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.65
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#92400e',
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.85
  });
  const edgeMat = new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.82 });
  const goldEdgeMat = new THREE.LineBasicMaterial({ color: '#FDE68A', transparent: true, opacity: 0.75 });

  // Main Integrated Truss Spine (X-axis)
  const trussGeo = new THREE.BoxGeometry(5.8, 0.14, 0.14);
  const truss = new THREE.Mesh(trussGeo, trussMat);
  truss.add(new THREE.LineSegments(new THREE.EdgesGeometry(trussGeo), edgeMat));
  group.add(truss);

  // Pressurized Lab Core + Cross Docking Modules (Z-axis)
  const coreGeo = new THREE.CylinderGeometry(0.16, 0.16, 2.5, 14);
  const core = new THREE.Mesh(coreGeo, metalMat);
  core.rotation.x = Math.PI / 2;
  group.add(core);

  const labCrossGeo = new THREE.CylinderGeometry(0.13, 0.13, 1.5, 12);
  const labCross = new THREE.Mesh(labCrossGeo, metalMat);
  labCross.rotation.z = Math.PI / 2;
  labCross.position.z = 0.55;
  group.add(labCross);

  // Gold Node & Cupola Observation Dome
  const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), goldFoilMat);
  cupola.position.set(0, -0.14, 0.55);
  group.add(cupola);

  // Docked Soyuz / Crew Dragon Capsule with cyan ring beacon
  const capsule = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 12), metalMat);
  capsule.rotation.x = Math.PI / 2;
  capsule.position.z = 1.42;
  group.add(capsule);

  // 8 Articulated Solar Array Wings (4 outer + 4 inner)
  const solarPanels = [];
  const wingGeo = new THREE.BoxGeometry(0.56, 0.018, 2.1);
  [-2.5, -1.75, 1.75, 2.5].forEach((wx) => {
    [-1.22, 1.22].forEach((wz) => {
      const wing = new THREE.Mesh(wingGeo, solarMat);
      wing.position.set(wx, 0, wz);
      wing.add(new THREE.LineSegments(new THREE.EdgesGeometry(wingGeo), goldEdgeMat));
      group.add(wing);
      solarPanels.push(wing);
    });
  });

  // White/Silver Thermal Radiator Fin Pair
  const radGeo = new THREE.BoxGeometry(0.32, 0.015, 1.15);
  [-0.78, 0.78].forEach((rx) => {
    const rad = new THREE.Mesh(radGeo, metalMat);
    rad.position.set(rx, 0.12, -0.65);
    rad.rotation.x = 0.35;
    group.add(rad);
  });

  group.scale.setScalar(scale);
  return { group, solarPanels };
}

function createSpaceCenterMesh(scale = 1.0, accentHex = '#F59E0B') {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.32,
    metalness: 0.78,
    emissive: '#0f172a',
    emissiveIntensity: 0.35
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.9 });

  const ringGroup = new THREE.Group();
  const torusGeo = new THREE.TorusGeometry(1.45, 0.16, 12, 36);
  const torus = new THREE.Mesh(torusGeo, bodyMat);
  torus.rotation.x = Math.PI / 2;
  torus.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(torusGeo, 22),
      new THREE.LineBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.75 })
    )
  );
  ringGroup.add(torus);

  // 4 Docking Spokes
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.85, 8), bodyMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = (i * Math.PI) / 4;
    ringGroup.add(spoke);
  }
  group.add(ringGroup);

  // Central Zero-G Command Tower + Parabolic Telemetry Dish
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.9, 14), bodyMat);
  group.add(spire);

  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.24, 16, 1, true), glowMat);
  dish.rotation.x = Math.PI;
  dish.position.y = 1.05;
  group.add(dish);

  const coreBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), glowMat);
  coreBeacon.position.y = -0.95;
  group.add(coreBeacon);

  group.scale.setScalar(scale);
  return { group, ringGroup };
}

function createRocketMesh(scale = 1.0, accentHex = '#38BDF8') {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.28,
    metalness: 0.45,
    emissive: '#1e293b',
    emissiveIntensity: 0.25
  });
  const blackBandMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.55,
    metalness: 0.65
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#F59E0B',
    transparent: true,
    opacity: 0.9
  });
  const rimMat = new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.85 });

  // Core Booster + Interstage + Fairing (+Y is up nose direction, rotated with lookAt)
  const stage1Geo = new THREE.CylinderGeometry(0.12, 0.14, 0.95, 14);
  const stage1 = new THREE.Mesh(stage1Geo, whiteMat);
  stage1.rotation.x = Math.PI / 2;
  stage1.add(new THREE.LineSegments(new THREE.EdgesGeometry(stage1Geo, 25), rimMat));
  group.add(stage1);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.124, 0.124, 0.18, 14), blackBandMat);
  band.rotation.x = Math.PI / 2;
  band.position.z = 0.25;
  group.add(band);

  const fairing = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.46, 14), whiteMat);
  fairing.rotation.x = Math.PI / 2;
  fairing.position.z = 0.68;
  group.add(fairing);

  // 4 Stabilizer Grid Fins at Rear
  const finGeo = new THREE.BoxGeometry(0.025, 0.22, 0.22);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(finGeo, blackBandMat);
    const a = (i * Math.PI) / 2;
    fin.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, -0.36);
    fin.rotation.z = a;
    group.add(fin);
  }

  // Supersonic Plasma Exhaust Plume
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 12), flameMat);
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -0.9;
  group.add(plume);

  group.scale.setScalar(scale);
  return { group, plume };
}

/**
 * Shared Cosmic Backdrop: Spiraling 3D Milky Way Galaxy Band, Glowing Nebula Core,
 * Shooting Meteors, and Animated Orbital Space Shuttles.
 */
export function createCosmicBackdrop(
  scene,
  {
    starCount = 3200,
    galaxyRadius = 36,
    galaxyCenter = [0, 13, -10],
    galaxyTilt = [0.46, 0.2, -0.34],
    shuttleConfigs = [],
    orbitScale = 1.0,
    reducedMotion = false
  } = {}
) {
  const root = new THREE.Group();
  scene.add(root);

  // 1. Milky Way Spiral Galaxy Disk
  const galaxyGroup = new THREE.Group();
  galaxyGroup.position.set(...galaxyCenter);
  galaxyGroup.rotation.set(...galaxyTilt);
  root.add(galaxyGroup);

  const pos = new Float32Array(starCount * 3);
  const col = new Float32Array(starCount * 3);
  const size = new Float32Array(starCount);
  const alpha = new Float32Array(starCount);

  const cCore = new THREE.Color('#FDE68A');
  const cWarm = new THREE.Color('#F59E0B');
  const cCyan = new THREE.Color('#38BDF8');
  const cIndigo = new THREE.Color('#818CF8');
  const cIce = new THREE.Color('#F8FAFC');

  const arms = 4;
  for (let i = 0; i < starCount; i++) {
    const r = Math.pow(Math.random(), 0.72) * galaxyRadius;
    const spin = r * 0.26;
    const armAngle = ((i % arms) / arms) * Math.PI * 2;
    const spread = (Math.random() - 0.5) * (0.45 + r * 0.045);
    const angle = armAngle + spin + spread;

    const bandThickness = Math.max(0.4, 2.2 * Math.exp(-r / (galaxyRadius * 0.45)));
    pos[i * 3] = Math.cos(angle) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * bandThickness;
    pos[i * 3 + 2] = Math.sin(angle) * r;

    const coreRatio = Math.max(0, 1 - r / (galaxyRadius * 0.55));
    const mixCol = new THREE.Color().copy(cIndigo);
    if (coreRatio > 0.55) {
      mixCol.copy(cCore).lerp(cWarm, (1 - coreRatio) * 1.4);
    } else if (i % 4 === 0) {
      mixCol.copy(cIce);
    } else {
      mixCol.copy(cCyan).lerp(cIndigo, r / galaxyRadius);
    }

    col[i * 3] = mixCol.r;
    col[i * 3 + 1] = mixCol.g;
    col[i * 3 + 2] = mixCol.b;
    size[i] = 1.4 + Math.random() * 2.6 + coreRatio * 1.6;
    alpha[i] = Math.min(0.95, 0.35 + coreRatio * 0.5 + Math.random() * 0.25);
  }

  const galaxyGeo = new THREE.BufferGeometry();
  galaxyGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  galaxyGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  galaxyGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  galaxyGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

  const galaxyMat = new THREE.ShaderMaterial({
    vertexShader: MILKY_WAY_VERT,
    fragmentShader: MILKY_WAY_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uReducedMotion: { value: reducedMotion ? 1.0 : 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    }
  });

  galaxyGroup.add(new THREE.Points(galaxyGeo, galaxyMat));

  // 2. Animated 3D Space Shuttles gliding smoothly along elliptical orbital loops
  const defaultShuttles = shuttleConfigs.length
    ? shuttleConfigs
    : [
        { rx: 19, rz: 14, yBase: 8.5, yAmp: 2.2, speed: 0.22, phase: 0.0, scale: 1.15, accent: '#38BDF8', label: 'Orbital Shuttle Voyager · Surveying 360° Hall' },
        { rx: 24, rz: 20, yBase: 11.2, yAmp: 2.8, speed: -0.16, phase: 2.2, scale: 1.35, accent: '#F59E0B', label: 'Milky Way Relay Shuttle · Deep Space Transit' },
        { rx: 15, rz: 23, yBase: 13.8, yAmp: 1.9, speed: 0.19, phase: 4.1, scale: 1.0, accent: '#818CF8', label: 'Explorer Craft · AI Research Horizon' }
      ];

  const shuttles = defaultShuttles.map((cfg) => {
    const built = createSpaceShuttleMesh(cfg.scale || 1.1, cfg.accent || '#38BDF8');
    root.add(built.group);
    return { ...built, cfg, prevPos: new THREE.Vector3(), curPos: new THREE.Vector3() };
  });

  // 2b. Luminous Atmospheric Earth Horizon Crescent + Orbiting ISS, Space Center & Rockets
  const earthGroup = new THREE.Group();
  const earthMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uLightDir: { value: new THREE.Vector3(0.55, 0.45, 0.7).normalize() }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uLightDir;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float ndl = max(0.0, dot(vNormal, uLightDir));
        float fresnel = pow(1.0 - max(0.0, dot(vNormal, vViewDir)), 3.2);
        vec3 ocean = vec3(0.03, 0.08, 0.16) * (0.25 + ndl * 0.65);
        vec3 limb = mix(vec3(0.22, 0.74, 0.97), vec3(0.96, 0.62, 0.04), 0.18) * fresnel * (0.55 + ndl * 0.9);
        float alpha = clamp(0.18 + fresnel * 0.85 + ndl * 0.25, 0.0, 0.92);
        gl_FragColor = vec4(ocean + limb, alpha);
      }
    `
  });
  const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(16.5 * orbitScale, 42, 32), earthMat);
  earthGroup.add(earthMesh);
  earthGroup.position.set(22 * orbitScale, 20 * orbitScale, -48 * orbitScale);
  root.add(earthGroup);

  const iss = createISSMesh(0.95 * orbitScale, '#38BDF8');
  iss.group.position.set(14.5 * orbitScale, 9.6 * orbitScale, -20.5 * orbitScale);
  iss.group.rotation.set(0.28, -0.5, 0.14);
  root.add(iss.group);

  const spaceCenter = createSpaceCenterMesh(1.3 * orbitScale, '#F59E0B');
  spaceCenter.group.position.set(-16.0 * orbitScale, 10.4 * orbitScale, -19.5 * orbitScale);
  spaceCenter.group.rotation.set(0.32, 0.2, -0.16);
  root.add(spaceCenter.group);

  const rocketConfigs = [
    { rx: 22 * orbitScale, rz: 19 * orbitScale, yBase: 6.5 * orbitScale, yAmp: 5.5 * orbitScale, speed: 0.26, phase: 1.1, scale: 1.35 * orbitScale, accent: '#38BDF8', label: 'Launch Vehicle Alpha · Multi-Stage Orbital Rocket' },
    { rx: 27 * orbitScale, rz: 24 * orbitScale, yBase: 8.5 * orbitScale, yAmp: 4.5 * orbitScale, speed: -0.21, phase: 3.9, scale: 1.15 * orbitScale, accent: '#F59E0B', label: 'Deep-Space Booster Beta · Trajectory Climb' }
  ];
  const rockets = rocketConfigs.map((cfg) => {
    const built = createRocketMesh(cfg.scale, cfg.accent);
    root.add(built.group);
    return { ...built, cfg, curPos: new THREE.Vector3(), nextPos: new THREE.Vector3() };
  });

  const interactiveTargets = [
    { group: iss.group, radius: 2.2 * orbitScale, label: 'International Space Station (ISS) · Modular Orbital Lab' },
    { group: spaceCenter.group, radius: 2.1 * orbitScale, label: 'Space Center Command Ring · Telemetry Relay Hub' },
    ...shuttles.map((s, idx) => ({
      group: s.group,
      radius: 0.9 * orbitScale,
      label: s.cfg.label || `Orbital Shuttle 0${idx + 1} · Milky Way Loop`
    })),
    ...rockets.map((r) => ({ group: r.group, radius: 1.05 * orbitScale, label: r.cfg.label }))
  ];

  // 3. Shooting Stars / Meteors
  const meteors = [0, 1].map((idx) => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-2.4, -0.7, 0)]);
    const mat = new THREE.LineBasicMaterial({ color: idx === 0 ? '#38BDF8' : '#FDE68A', transparent: true, opacity: 0.75 });
    const line = new THREE.Line(geo, mat);
    root.add(line);
    return { line, phase: idx * 3.7 };
  });

  const update = (t, isReduced = false) => {
    galaxyMat.uniforms.uTime.value = t;
    galaxyMat.uniforms.uReducedMotion.value = isReduced ? 1.0 : 0.0;

    if (isReduced) return;

    galaxyGroup.rotation.y = t * 0.014;

    shuttles.forEach((sh) => {
      const { rx, rz, yBase, yAmp, speed, phase } = sh.cfg;
      const a0 = t * speed + phase;
      const a1 = a0 + (speed >= 0 ? 0.04 : -0.04);

      sh.curPos.set(Math.cos(a0) * rx, yBase + Math.sin(a0 * 2.0) * yAmp, Math.sin(a0) * rz);
      sh.prevPos.set(Math.cos(a1) * rx, yBase + Math.sin(a1 * 2.0) * yAmp, Math.sin(a1) * rz);

      sh.group.position.copy(sh.curPos);
      sh.group.lookAt(sh.prevPos);
      sh.group.rotateZ((speed >= 0 ? -0.22 : 0.22) + Math.sin(t * 1.3 + phase) * 0.08);

      sh.plumes.forEach((p, idx) => {
        const pulse = 0.85 + 0.3 * Math.sin(t * 24.0 + idx * 1.7 + phase);
        p.scale.set(1, pulse, 1);
      });
    });

    // Orbit ISS slowly across the panoramic upper dome vista
    const issA = t * 0.08 + 0.4;
    iss.group.position.set(
      Math.cos(issA) * 21.5 * orbitScale,
      (9.6 + Math.sin(t * 0.4) * 0.7) * orbitScale,
      (Math.sin(issA) * 19.5 - 3.0) * orbitScale
    );
    iss.group.rotation.y = -issA + 0.4;
    iss.solarPanels.forEach((panel, idx) => {
      panel.rotation.x = Math.sin(t * 0.3 + idx * 0.2) * 0.14;
    });

    // Spin Space Center Command Ring & Earth Horizon slowly
    spaceCenter.ringGroup.rotation.y = t * 0.24;
    earthGroup.rotation.y = t * 0.015;

    // Ascend & arc Multi-Stage Rockets along deep orbital loops
    rockets.forEach((rk) => {
      const { rx, rz, yBase, yAmp, speed, phase } = rk.cfg;
      const a0 = t * speed + phase;
      const a1 = a0 + (speed >= 0 ? 0.05 : -0.05);
      rk.curPos.set(Math.cos(a0) * rx, yBase + Math.sin(a0) * yAmp, Math.sin(a0) * rz);
      rk.nextPos.set(Math.cos(a1) * rx, yBase + Math.sin(a1) * yAmp, Math.sin(a1) * rz);
      rk.group.position.copy(rk.curPos);
      rk.group.lookAt(rk.nextPos);
      rk.plume.scale.set(1, 0.9 + 0.35 * Math.sin(t * 28.0 + phase), 1);
    });

    meteors.forEach((m, idx) => {
      const cycle = ((t * 0.35 + m.phase) % 5.5) / 5.5;
      const visible = cycle < 0.24;
      m.line.visible = visible;
      if (visible) {
        const p = cycle / 0.24;
        const startX = (idx === 0 ? -24 : 26) * orbitScale;
        const dir = idx === 0 ? 1 : -1;
        m.line.position.set(startX + dir * p * 46 * orbitScale, (20 - p * 9) * orbitScale, (-22 + idx * 6) * orbitScale);
        m.line.scale.x = dir;
        m.line.material.opacity = Math.sin(p * Math.PI) * 0.85;
      }
    });
  };

  const dispose = () => {
    galaxyGeo.dispose();
    galaxyMat.dispose();
    earthMat.dispose();
  };

  return { root, shuttles, stations: [iss, spaceCenter], rockets, interactiveTargets, update, dispose };
}
