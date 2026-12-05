import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

export class CADLabViewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.wireframe = false;
    this.autoSpin = true;
    this.clock = new THREE.Clock();
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    this.scene = new THREE.Scene();
    const w = this.canvas.clientWidth || 640;
    const h = this.canvas.clientHeight || 480;
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    this.camera.position.set(2.5, 1.9, 4.3);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.enableZoom = false;
    this.controls.enablePan = false;

    this.initLights();
    this.initGrid();
    this.modelRoot = new THREE.Group();
    this.scene.add(this.modelRoot);

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.animate();
  }

  initLights() {
    this.scene.add(new THREE.AmbientLight(0xe2e8f0, 0.7));
    const key = new THREE.DirectionalLight(0x7dd3fc, 2.3);
    key.position.set(4, 6, 4);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xfbbf24, 1.4);
    rim.position.set(-4, 2, -4);
    this.scene.add(rim);
  }

  initGrid() {
    const grid = new THREE.GridHelper(6, 16, 0x38bdf8, 0x1e293b);
    grid.position.y = -1.15;
    grid.material.transparent = true;
    grid.material.opacity = 0.35;
    this.grid = grid;
    this.scene.add(grid);
  }

  setTheme(theme) {
    const isLight = theme === 'light';
    if (this.grid) {
      this.grid.material.opacity = isLight ? 0.25 : 0.35;
    }
  }

  setModel(type, accentHex = '#38bdf8') {
    while (this.modelRoot.children.length) {
      const child = this.modelRoot.children[0];
      this.modelRoot.remove(child);
    }

    const accent = new THREE.Color(accentHex);
    const matPrimary = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.78,
      roughness: 0.22,
      wireframe: this.wireframe
    });
    const matAccent = new THREE.MeshStandardMaterial({
      color: accent,
      metalness: 0.6,
      roughness: 0.25,
      emissive: accent,
      emissiveIntensity: 0.18,
      wireframe: this.wireframe
    });
    const matGlass = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      metalness: 0.1,
      roughness: 0.08,
      transparent: true,
      opacity: 0.38,
      wireframe: this.wireframe
    });

    const grp = new THREE.Group();

    if (type === 'cad-vehicle') {
      // Sculpted electric bus aerodynamic front fascia silhouette
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 2.3), matPrimary);
      chassis.position.y = 0.1;
      grp.add(chassis);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 0.12), matGlass);
      windshield.position.set(0, 0.36, 1.14);
      windshield.rotation.x = -0.16;
      grp.add(windshield);

      [-0.48, 0.48].forEach((x) => {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), matAccent);
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(x, -0.25, 1.15);
        grp.add(lamp);

        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 24), matPrimary);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x * 1.55, -0.62, 0.65);
        grp.add(wheel);

        const wheelBack = wheel.clone();
        wheelBack.position.z = -0.65;
        grp.add(wheelBack);
      });
    } else if (type === 'cad-watch') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.12, 16, 64), matPrimary);
      band.scale.set(1, 0.88, 1.4);
      grp.add(band);
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.24), matAccent);
      bezel.position.set(0, 0, 0.88);
      grp.add(bezel);
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.26), matGlass);
      face.position.set(0, 0, 0.89);
      grp.add(face);
    } else if (type === 'cad-machine') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 1.5), matAccent);
      base.position.y = -0.85;
      grp.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.6, 20), matPrimary);
      col.position.set(0, -0.05, -0.35);
      grp.add(col);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.4, 1.1), matAccent);
      head.position.set(0, 0.65, 0.05);
      grp.add(head);
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.45, 20), matPrimary);
      motor.position.set(0, 1.05, -0.2);
      grp.add(motor);
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 0.55), matPrimary);
      table.position.set(0, -0.28, 0.22);
      grp.add(table);
    } else if (type === 'cad-turbine') {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.3, 24), matAccent);
      grp.add(hub);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.04, 0.26), matPrimary);
        blade.position.set(Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78);
        blade.rotation.y = -a;
        blade.rotation.x = 0.25;
        grp.add(blade);
      }
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 12), matPrimary);
      rod.position.y = 0.4;
      grp.add(rod);
    } else if (type === 'cad-luggage') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 0.65), matAccent);
      body.rotation.z = -0.22;
      grp.add(body);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 12, 32), matPrimary);
      handle.position.set(0.32, 0.92, 0);
      handle.rotation.z = -0.22;
      grp.add(handle);
      [-0.36, 0.36].forEach((z) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 20), matPrimary);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(-0.25, -0.78, z);
        grp.add(wheel);
      });
    } else if (type === 'ux-ar') {
      // Sleek AR smart glasses + floating spatial HUD cards
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.12), matPrimary);
      frame.position.set(0, 0.22, 0.45);
      grp.add(frame);

      [-0.42, 0.42].forEach((x) => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.05), matGlass);
        lens.position.set(x, 0.1, 0.45);
        grp.add(lens);

        const temple = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 1.3), matPrimary);
        temple.position.set(x < 0 ? -0.74 : 0.74, 0.2, -0.18);
        grp.add(temple);
      });

      const hudPane = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 0.03), matAccent);
      hudPane.position.set(0, 0.22, 1.05);
      grp.add(hudPane);
    } else {
      // Architectural / spatial city diorama blocks
      const ground = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 2.2), matPrimary);
      ground.position.y = -0.8;
      grp.add(ground);
      [
        { x: -0.55, z: -0.4, w: 0.6, h: 1.2, d: 0.6 },
        { x: 0.35, z: -0.45, w: 0.7, h: 1.5, d: 0.55 },
        { x: 0.5, z: 0.45, w: 0.8, h: 0.65, d: 0.55 },
        { x: -0.4, z: 0.45, w: 0.85, h: 0.32, d: 0.32 }
      ].forEach((b, i) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), i === 3 ? matAccent : matPrimary);
        m.position.set(b.x, -0.76 + b.h / 2, b.z);
        grp.add(m);
      });
    }

    this.modelRoot.add(grp);
  }

  setWireframe(enabled) {
    this.wireframe = Boolean(enabled);
    this.modelRoot.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        obj.material.wireframe = this.wireframe;
      }
    });
  }

  setAutoSpin(enabled) {
    this.autoSpin = Boolean(enabled);
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 600;
    const h = parent.clientHeight || 480;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    if (this.autoSpin && !this.reducedMotion) {
      this.modelRoot.rotation.y += 0.008;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
