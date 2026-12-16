/* ==========================================================================
   Q-SHIELD X | 3D Quantum Intelligence Scene & Module Card 3D Previews
   Visualizes Qubits, Quantum Circuits, Rotating Rings & Feature Encoding.
   ========================================================================== */

(function (global) {
  'use strict';

  class QXQuantumScene {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      if (!this.container) return;

      if (!global.THREE || !global.QX?.isWebGLAvailable()) {
        global.QX?.renderWebGLFallback(this.container, '3D Quantum Circuit & Qubit Matrix');
        return;
      }

      this.mode = options.mode || 'full'; // 'full' | 'hub' | 'card'
      this.accent = options.accent || 0x00f0ff;
      this.clock = new THREE.Clock();
      this.isDisposed = false;

      const w = this.container.clientWidth || 400;
      const h = this.container.clientHeight || 320;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 50);
      this.camera.position.set(0, this.mode === 'full' ? 1.4 : 0.7, this.mode === 'full' ? 4.8 : 3.2);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      if (this.mode === 'full' && THREE.OrbitControls) {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.autoRotate = true;
        this.controls.autoRotateSpeed = 0.7;
      }

      this.scene.add(new THREE.AmbientLight(0x60a5fa, 0.7));
      const pLight = new THREE.PointLight(this.accent, 1.8, 14);
      pLight.position.set(2, 3, 3);
      this.scene.add(pLight);

      this.coreGroup = new THREE.Group();
      this.scene.add(this.coreGroup);
      this.qubits = [];
      this.rings = [];

      this._buildQuantumCore();
      if (this.mode === 'full') this._buildCircuitRails();

      this._onResize = () => {
        if (!this.container || this.isDisposed) return;
        const nw = this.container.clientWidth || 400;
        const nh = this.container.clientHeight || 320;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', this._onResize);
      this._animate();
    }

    _buildQuantumCore() {
      // Central Quantum Processing Lattice (Bloch-inspired core)
      const icosaGeo = new THREE.IcosahedronGeometry(this.mode === 'card' ? 0.55 : 0.72, 1);
      const wireMat = new THREE.MeshBasicMaterial({
        color: this.accent,
        wireframe: true,
        transparent: true,
        opacity: 0.55
      });
      this.innerCore = new THREE.Mesh(icosaGeo, wireMat);
      this.coreGroup.add(this.innerCore);

      const nucleus = new THREE.Mesh(
        new THREE.SphereGeometry(this.mode === 'card' ? 0.24 : 0.34, 24, 20),
        new THREE.MeshPhysicalMaterial({
          color: 0x8b5cf6,
          emissive: 0x6d28d9,
          emissiveIntensity: 0.75,
          roughness: 0.15,
          transparent: true,
          opacity: 0.9
        })
      );
      this.coreGroup.add(nucleus);

      // 3 Rotating Quantum Gyroscope Rings
      const ringRadii = this.mode === 'card' ? [0.78, 0.95, 1.1] : [1.05, 1.32, 1.58];
      ringRadii.forEach((r, idx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.016, 12, 64),
          new THREE.MeshBasicMaterial({
            color: idx === 1 ? 0x8b5cf6 : this.accent,
            transparent: true,
            opacity: 0.72
          })
        );
        ring.rotation.set(idx * 0.65, idx * 0.45, 0);
        this.coreGroup.add(ring);
        this.rings.push(ring);
      });

      // Orbiting Qubit Nodes
      const qubitCount = this.mode === 'card' ? 4 : 8;
      for (let i = 0; i < qubitCount; i++) {
        const qMesh = new THREE.Mesh(
          new THREE.SphereGeometry(this.mode === 'card' ? 0.065 : 0.085, 14, 14),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00f0ff : 0xc084fc })
        );
        this.coreGroup.add(qMesh);
        this.qubits.push({
          mesh: qMesh,
          radius: (this.mode === 'card' ? 0.85 : 1.35) + (i % 3) * 0.18,
          speed: 0.7 + (i % 4) * 0.22,
          phase: (i / qubitCount) * Math.PI * 2,
          tilt: (i % 2 === 0 ? 1 : -1) * 0.45
        });
      }
    }

    _buildCircuitRails() {
      // 4 Quantum Wire Rails with Gate Cubes (Simulated VQC / Feature Map visual)
      const railGroup = new THREE.Group();
      railGroup.position.set(0, -1.35, 0);
      this.scene.add(railGroup);

      const gateMat = new THREE.MeshPhysicalMaterial({
        color: 0x00f0ff,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.85
      });

      for (let q = 0; q < 4; q++) {
        const y = q * 0.28;
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 4.4, 8),
          new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.55 })
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.y = y;
        railGroup.add(rail);

        for (let g = 0; g < 3; g++) {
          const gate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), gateMat);
          gate.position.set(-1.3 + g * 1.3, y, 0);
          railGroup.add(gate);
        }
      }

      // Feature encoding particle stream
      const pCount = 120;
      const pos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 6;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 4;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 4;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.particleField = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({ color: 0x00f0ff, size: 0.035, transparent: true, opacity: 0.65 })
      );
      this.scene.add(this.particleField);
    }

    setCircuitDepth(depth) {
      if (!this.innerCore) return;
      const scale = 0.88 + depth * 0.06;
      this.innerCore.scale.setScalar(scale);
    }

    _animate() {
      if (this.isDisposed) return;
      requestAnimationFrame(() => this._animate());

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;
      const reduced = global.QX?.isReducedMotion();

      if (this.controls) this.controls.update();

      if (!reduced) {
        if (this.innerCore) {
          this.innerCore.rotation.y += dt * 0.45;
          this.innerCore.rotation.x += dt * 0.2;
        }
        this.rings.forEach((r, idx) => {
          r.rotation.x += dt * (0.35 + idx * 0.14);
          r.rotation.y -= dt * (0.28 + idx * 0.1);
        });
        this.qubits.forEach((q) => {
          const ang = t * q.speed + q.phase;
          q.mesh.position.set(
            Math.cos(ang) * q.radius,
            Math.sin(ang * 1.3) * 0.42 * q.tilt,
            Math.sin(ang) * q.radius
          );
        });
        if (this.particleField) {
          this.particleField.rotation.y += dt * 0.06;
        }
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.QXQuantumScene = QXQuantumScene;
})(window);
