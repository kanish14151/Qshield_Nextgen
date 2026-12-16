/* ==========================================================================
   Q-SHIELD X | Three.js 3D Holographic Human Body & Internal Organ Engine
   Procedural anatomical prototype with optional GLB asset override support.
   ========================================================================== */

(function (global) {
  'use strict';

  /**
   * Builds a sculpted, anatomically proportioned 3D holographic human body
   * with separate selectable internal organs, skeletal system, nervous system,
   * scanning beams, energy particles, and glowing organ interconnections.
   */
  class QXHumanHologram {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      if (!this.container) return;

      this.options = {
        interactive: options.interactive !== false,
        autoRotate: options.autoRotate !== false,
        cinematicIntro: !!options.cinematicIntro,
        compact: !!options.compact,
        showParticles: options.showParticles !== false,
        showScanBeam: options.showScanBeam !== false,
        initialOrgan: options.initialOrgan || null,
        onOrganSelect: options.onOrganSelect || null,
        onReady: options.onReady || null
      };

      if (!global.THREE || !global.QX?.isWebGLAvailable()) {
        global.QX?.renderWebGLFallback(this.container, '3D Holographic Human Anatomy');
        return;
      }

      this.clock = new THREE.Clock();
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      this.organGroups = {};
      this.organMaterials = {};
      this.pickables = [];
      this.hotspotAnchors = {};
      this.neuralSignals = [];
      this.shellMeshes = [];
      this.selectedOrgan = null;
      this.hoveredOrgan = null;
      this.isDisposed = false;

      // Camera target interpolation state
      this.defaultCamPos = new THREE.Vector3(0, 1.38, this.options.compact ? 4.2 : 4.65);
      this.defaultTarget = new THREE.Vector3(0, 1.12, 0);
      this.targetCamPos = this.defaultCamPos.clone();
      this.targetLookAt = this.defaultTarget.clone();
      this.isFocusing = false;
      this.introElapsed = 0;

      this._initScene();
      this._buildEnvironment();
      this._buildHumanShell();
      this._buildSkeletalSystem();
      this._buildNervousSystem();
      this._buildInternalOrgans();
      this._buildVascularAndConnections();
      this._buildParticlesAndScanner();
      this._bindEvents();

      if (this.options.initialOrgan) {
        this.focusOrgan(this.options.initialOrgan);
      }

      if (typeof this.options.onReady === 'function') {
        this.options.onReady(this);
      }

      this._animate();
    }

    _initScene() {
      const width = this.container.clientWidth || 600;
      const height = this.container.clientHeight || 560;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x020611, 0.045);

      this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
      this.camera.position.copy(this.defaultCamPos);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      // OrbitControls if available
      if (THREE.OrbitControls) {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.target.copy(this.defaultTarget);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.065;
        this.controls.minDistance = 0.85;
        this.controls.maxDistance = 8.2;
        this.controls.maxPolarAngle = Math.PI * 0.92;
        this.controls.minPolarAngle = Math.PI * 0.12;
        this.controls.enablePan = true;
        this.controls.autoRotate = this.options.autoRotate;
        this.controls.autoRotateSpeed = 0.55;
      }

      // Cinematic Lighting Rig
      const ambient = new THREE.AmbientLight(0x38bdf8, 0.55);
      this.scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0x00f0ff, 1.35);
      keyLight.position.set(3.2, 4.5, 4.0);
      this.scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x8b5cf6, 1.15);
      rimLight.position.set(-3.5, 2.8, -3.5);
      this.scene.add(rimLight);

      const fillLight = new THREE.PointLight(0x2563eb, 1.1, 10);
      fillLight.position.set(0, 1.4, 2.6);
      this.scene.add(fillLight);

      // Root group for the entire human assembly (centered at feet y=0 to head y=2.12)
      this.rootGroup = new THREE.Group();
      this.scene.add(this.rootGroup);
    }

    _buildEnvironment() {
      // Holographic Floor Rings & Polar Grid
      const gridHelper = new THREE.PolarGridHelper(2.2, 16, 6, 64, 0x00f0ff, 0x1d4ed8);
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = 0.22;
      gridHelper.position.y = 0.01;
      this.scene.add(gridHelper);

      const ringGeo1 = new THREE.RingGeometry(0.92, 0.955, 72);
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55
      });
      this.baseRingOuter = new THREE.Mesh(ringGeo1, ringMat1);
      this.baseRingOuter.rotation.x = -Math.PI / 2;
      this.baseRingOuter.position.y = 0.015;
      this.scene.add(this.baseRingOuter);

      const ringGeo2 = new THREE.RingGeometry(0.64, 0.665, 64);
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45
      });
      this.baseRingInner = new THREE.Mesh(ringGeo2, ringMat2);
      this.baseRingInner.rotation.x = -Math.PI / 2;
      this.baseRingInner.position.y = 0.02;
      this.scene.add(this.baseRingInner);
    }

    _createHoloshellMaterial(opacity = 0.14, wireframe = false) {
      return new THREE.MeshPhysicalMaterial({
        color: wireframe ? 0x00f0ff : 0x0ea5e9,
        emissive: wireframe ? 0x00a8cc : 0x0369a1,
        emissiveIntensity: wireframe ? 0.5 : 0.32,
        transparent: true,
        opacity,
        roughness: 0.25,
        metalness: 0.15,
        transmission: 0.35,
        wireframe,
        depthWrite: false,
        side: THREE.DoubleSide
      });
    }

    _addShellPart(geometry, pos, rot, scale, regionId = null) {
      const solidMat = this._createHoloshellMaterial(0.14, false);
      const wireMat = this._createHoloshellMaterial(0.08, true);

      const mesh = new THREE.Mesh(geometry, solidMat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
      if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);

      const wire = new THREE.Mesh(geometry, wireMat);
      mesh.add(wire);

      this.shellGroup.add(mesh);
      this.shellMeshes.push({ mesh, solidMat, wireMat, baseOpacity: 0.14, baseWireOpacity: 0.08 });

      if (regionId) {
        mesh.userData.organId = regionId;
        this.pickables.push(mesh);
      }
      return mesh;
    }

    _buildHumanShell() {
      this.shellGroup = new THREE.Group();
      this.rootGroup.add(this.shellGroup);

      // Cranium & Face contour (head center y ~ 1.94)
      this._addShellPart(new THREE.SphereGeometry(0.145, 28, 24), [0, 1.96, 0.01], null, [0.88, 1.08, 0.96], 'head');
      // Jaw / lower face
      this._addShellPart(new THREE.CylinderGeometry(0.105, 0.068, 0.11, 20), [0, 1.84, 0.02], [0.1, 0, 0], [0.9, 1, 0.92], 'head');
      // Neck
      this._addShellPart(new THREE.CylinderGeometry(0.062, 0.075, 0.14, 20), [0, 1.72, 0], null, [1, 1, 0.95], 'neck');

      // Upper Thorax / Chest Sculpted Profile
      const torsoProfile = [
        new THREE.Vector2(0.135, 0.0),   // waist
        new THREE.Vector2(0.155, 0.14),  // lower ribs
        new THREE.Vector2(0.195, 0.30),  // mid ribcage
        new THREE.Vector2(0.22, 0.44),   // pectorals / upper chest
        new THREE.Vector2(0.175, 0.54),  // trapezius / collar
        new THREE.Vector2(0.078, 0.58)   // neck base
      ];
      const torsoGeo = new THREE.LatheGeometry(torsoProfile, 30);
      this._addShellPart(torsoGeo, [0, 1.1, 0], null, [1.08, 1.0, 0.72], 'chest');

      // Abdomen & Pelvis
      const abdProfile = [
        new THREE.Vector2(0.165, 0.0),   // hip base
        new THREE.Vector2(0.178, 0.10),  // iliac crest
        new THREE.Vector2(0.142, 0.22),  // waist
        new THREE.Vector2(0.136, 0.27)
      ];
      const abdGeo = new THREE.LatheGeometry(abdProfile, 26);
      this._addShellPart(abdGeo, [0, 0.86, 0], null, [1.06, 1.0, 0.75], 'abdomen');

      // Left & Right Shoulders + Arms + Forearms + Hands
      [-1, 1].forEach((side) => {
        // Deltoid cap
        this._addShellPart(new THREE.SphereGeometry(0.072, 18, 16), [side * 0.245, 1.56, 0], null, [1, 1.05, 0.9], 'arms');
        // Upper arm
        this._addShellPart(new THREE.CylinderGeometry(0.056, 0.045, 0.31, 16), [side * 0.28, 1.38, 0.01], [0, 0, side * 0.14], null, 'arms');
        // Forearm
        this._addShellPart(new THREE.CylinderGeometry(0.044, 0.032, 0.29, 16), [side * 0.325, 1.11, 0.04], [-0.15, 0, side * 0.08], null, 'arms');
        // Hand silhouette
        this._addShellPart(new THREE.SphereGeometry(0.038, 14, 12), [side * 0.345, 0.93, 0.07], null, [0.75, 1.55, 0.52], 'arms');

        // Thigh
        this._addShellPart(new THREE.CylinderGeometry(0.082, 0.058, 0.43, 18), [side * 0.105, 0.68, 0], [0, 0, -side * 0.04], null, 'legs');
        // Knee
        this._addShellPart(new THREE.SphereGeometry(0.056, 14, 12), [side * 0.095, 0.46, 0.01], null, [1, 1, 1], 'legs');
        // Calf / Shin
        this._addShellPart(new THREE.CylinderGeometry(0.056, 0.038, 0.42, 18), [side * 0.095, 0.24, -0.01], [0.03, 0, 0], null, 'legs');
        // Foot
        this._addShellPart(new THREE.BoxGeometry(0.075, 0.045, 0.175), [side * 0.095, 0.028, 0.045], null, null, 'legs');
      });

      // Region hotspots
      this.hotspotAnchors.head = new THREE.Vector3(0, 1.98, 0.12);
      this.hotspotAnchors.neck = new THREE.Vector3(0, 1.72, 0.08);
      this.hotspotAnchors.chest = new THREE.Vector3(-0.14, 1.48, 0.13);
      this.hotspotAnchors.abdomen = new THREE.Vector3(0.11, 1.07, 0.12);
      this.hotspotAnchors.arms = new THREE.Vector3(0.30, 1.32, 0.06);
      this.hotspotAnchors.legs = new THREE.Vector3(-0.10, 0.52, 0.08);
    }

    _buildSkeletalSystem() {
      const skelGroup = new THREE.Group();
      this.rootGroup.add(skelGroup);
      this.organGroups.skeleton = skelGroup;

      const boneMat = new THREE.MeshStandardMaterial({
        color: 0xbfe9ff,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.42,
        roughness: 0.4,
        metalness: 0.25
      });
      this.organMaterials.skeleton = [boneMat];

      // Skull vault
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.118, 22, 18), boneMat);
      skull.position.set(0, 1.96, 0.005);
      skull.scale.set(0.86, 1.02, 0.94);
      skelGroup.add(skull);

      // Spine (20 vertebrae segments from neck to sacrum)
      for (let i = 0; i < 19; i++) {
        const t = i / 18;
        const y = 1.74 - t * 0.78;
        const zCurve = Math.sin(t * Math.PI * 1.4) * 0.022 - 0.035;
        const radius = 0.017 + t * 0.009;
        const vert = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.05, 0.028, 12), boneMat);
        vert.position.set(0, y, zCurve);
        skelGroup.add(vert);
      }

      // Clavicles
      [-1, 1].forEach((side) => {
        const clavCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.02, 1.62, 0.05),
          new THREE.Vector3(side * 0.11, 1.63, 0.06),
          new THREE.Vector3(side * 0.21, 1.60, 0.01)
        ]);
        const clav = new THREE.Mesh(new THREE.TubeGeometry(clavCurve, 12, 0.0085, 8, false), boneMat);
        skelGroup.add(clav);
      });

      // Sternum
      const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.21, 0.014), boneMat);
      sternum.position.set(0, 1.48, 0.115);
      skelGroup.add(sternum);

      // 8 Pairs of Curved Anatomical Ribs
      for (let r = 0; r < 8; r++) {
        const y = 1.57 - r * 0.036;
        const width = 0.125 + Math.sin((r / 7) * Math.PI) * 0.055;
        const depth = 0.095 + Math.sin((r / 7) * Math.PI) * 0.025;
        [-1, 1].forEach((side) => {
          const ribCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, y, -0.04),
            new THREE.Vector3(side * width * 0.85, y - 0.01, -0.02),
            new THREE.Vector3(side * width, y - 0.022, 0.045),
            new THREE.Vector3(side * 0.022, y - 0.03, depth + 0.01)
          ]);
          const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 16, 0.0062, 6, false), boneMat);
          skelGroup.add(rib);
        });
      }

      // Pelvis Ring
      const pelvis = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 10, 26), boneMat);
      pelvis.position.set(0, 0.94, 0.0);
      pelvis.rotation.x = Math.PI / 2.3;
      pelvis.scale.set(1.15, 0.72, 1);
      skelGroup.add(pelvis);

      // Arm & Leg Long Bones
      [-1, 1].forEach((side) => {
        const humerus = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.011, 0.29, 10), boneMat);
        humerus.position.set(side * 0.275, 1.39, 0.01);
        humerus.rotation.z = side * 0.14;
        skelGroup.add(humerus);

        const radiusBone = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.26, 10), boneMat);
        radiusBone.position.set(side * 0.32, 1.12, 0.035);
        radiusBone.rotation.set(-0.15, 0, side * 0.08);
        skelGroup.add(radiusBone);

        const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.015, 0.41, 12), boneMat);
        femur.position.set(side * 0.105, 0.69, 0);
        femur.rotation.z = -side * 0.04;
        skelGroup.add(femur);

        const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.39, 12), boneMat);
        tibia.position.set(side * 0.095, 0.25, -0.008);
        skelGroup.add(tibia);
      });

      skelGroup.traverse((obj) => {
        if (obj.isMesh) {
          obj.userData.organId = 'skeleton';
          this.pickables.push(obj);
        }
      });
      this.hotspotAnchors.skeleton = new THREE.Vector3(0, 1.34, -0.04);
    }

    _buildNervousSystem() {
      const nerveGroup = new THREE.Group();
      this.rootGroup.add(nerveGroup);
      this.organGroups.nervous = nerveGroup;

      const nerveMat = new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.72
      });
      this.organMaterials.nervous = [nerveMat];

      const paths = [
        // Central spinal cord
        [
          new THREE.Vector3(0, 1.88, -0.01),
          new THREE.Vector3(0, 1.62, -0.03),
          new THREE.Vector3(0, 1.32, -0.04),
          new THREE.Vector3(0, 1.02, -0.03)
        ],
        // Left & right brachial plexuses
        [
          new THREE.Vector3(0, 1.63, -0.02),
          new THREE.Vector3(0.18, 1.56, 0),
          new THREE.Vector3(0.28, 1.35, 0.01),
          new THREE.Vector3(0.33, 1.05, 0.05)
        ],
        [
          new THREE.Vector3(0, 1.63, -0.02),
          new THREE.Vector3(-0.18, 1.56, 0),
          new THREE.Vector3(-0.28, 1.35, 0.01),
          new THREE.Vector3(-0.33, 1.05, 0.05)
        ],
        // Left & right sciatic nerves
        [
          new THREE.Vector3(0, 1.02, -0.03),
          new THREE.Vector3(0.09, 0.88, -0.01),
          new THREE.Vector3(0.10, 0.56, 0),
          new THREE.Vector3(0.095, 0.16, 0)
        ],
        [
          new THREE.Vector3(0, 1.02, -0.03),
          new THREE.Vector3(-0.09, 0.88, -0.01),
          new THREE.Vector3(-0.10, 0.56, 0),
          new THREE.Vector3(-0.095, 0.16, 0)
        ]
      ];

      paths.forEach((pts, idx) => {
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, idx === 0 ? 0.0065 : 0.0038, 8, false), nerveMat);
        nerveGroup.add(tube);

        // Animated electrical signal particle along each nerve tract
        const pulse = new THREE.Mesh(
          new THREE.SphereGeometry(0.011, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0x00f0ff })
        );
        nerveGroup.add(pulse);
        this.neuralSignals.push({ mesh: pulse, curve, offset: idx * 0.21, speed: 0.38 + idx * 0.05 });
      });

      this.hotspotAnchors.nervous = new THREE.Vector3(0, 1.62, -0.02);
    }

    _makeOrganMaterial(color, emissive, opacity = 0.88) {
      return new THREE.MeshPhysicalMaterial({
        color,
        emissive,
        emissiveIntensity: 0.42,
        roughness: 0.24,
        metalness: 0.12,
        transparent: true,
        opacity,
        clearcoat: 0.6
      });
    }

    _registerOrgan(id, group, anchorVec) {
      this.rootGroup.add(group);
      this.organGroups[id] = group;
      this.hotspotAnchors[id] = anchorVec;
      const mats = [];
      group.traverse((obj) => {
        if (obj.isMesh) {
          obj.userData.organId = id;
          this.pickables.push(obj);
          if (obj.material && !mats.includes(obj.material)) mats.push(obj.material);
        }
      });
      this.organMaterials[id] = mats;
    }

    _buildInternalOrgans() {
      // A. BRAIN (Q-NEURO)
      const brainGroup = new THREE.Group();
      const brainMat = this._makeOrganMaterial(0x38bdf8, 0x00f0ff, 0.9);
      [-1, 1].forEach((side) => {
        const hemiGeo = new THREE.SphereGeometry(0.064, 24, 20);
        // Subtle cortical gyri fold displacement
        const pos = hemiGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          const ripple = 1 + 0.065 * Math.sin(x * 75) * Math.cos(y * 75) * Math.sin(z * 65);
          pos.setXYZ(i, x * ripple, y * ripple, z * ripple);
        }
        hemiGeo.computeVertexNormals();
        const hemi = new THREE.Mesh(hemiGeo, brainMat);
        hemi.position.set(side * 0.032, 1.985, 0.005);
        hemi.scale.set(0.78, 0.88, 1.15);
        brainGroup.add(hemi);
      });
      // Cerebellum & Brainstem
      const cerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 14), brainMat);
      cerebellum.position.set(0, 1.915, -0.045);
      cerebellum.scale.set(1.2, 0.72, 0.8);
      brainGroup.add(cerebellum);

      // Synapse glow nodes
      const synMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
      for (let s = 0; s < 14; s++) {
        const theta = (s / 14) * Math.PI * 2;
        const phi = ((s % 5) / 5) * Math.PI * 0.65;
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), synMat);
        node.position.set(
          Math.sin(theta) * Math.sin(phi) * 0.068,
          1.985 + Math.cos(phi) * 0.045,
          Math.cos(theta) * Math.sin(phi) * 0.075
        );
        brainGroup.add(node);
      }
      this._registerOrgan('brain', brainGroup, new THREE.Vector3(0, 1.99, 0.08));

      // B. HEART (Q-HEART) - Asymmetric ventricles + aortic arch
      const heartGroup = new THREE.Group();
      heartGroup.position.set(0.032, 1.44, 0.045); // anatomical left-center
      const heartMat = this._makeOrganMaterial(0xf43f5e, 0xe11d48, 0.94);

      const heartCore = new THREE.Mesh(new THREE.SphereGeometry(0.052, 22, 20), heartMat);
      heartCore.scale.set(0.88, 1.18, 0.82);
      heartCore.rotation.z = -0.32;
      heartGroup.add(heartCore);

      const rightAtrium = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 14), heartMat);
      rightAtrium.position.set(-0.025, 0.028, 0.008);
      heartGroup.add(rightAtrium);

      // Aortic arch
      const aortaCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.03, 0),
        new THREE.Vector3(-0.01, 0.078, 0),
        new THREE.Vector3(0.015, 0.082, -0.025),
        new THREE.Vector3(0.015, -0.02, -0.04)
      ]);
      const aorta = new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 18, 0.011, 10, false), heartMat);
      heartGroup.add(aorta);

      // Vena cava
      const cava = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.08, 10), this._makeOrganMaterial(0x3b82f6, 0x1d4ed8, 0.85));
      cava.position.set(-0.032, 0.045, -0.006);
      heartGroup.add(cava);

      this.heartCoreGroup = heartGroup;
      this._registerOrgan('heart', heartGroup, new THREE.Vector3(0.045, 1.44, 0.11));

      // C. LUNGS (Q-RESPIRA)
      const lungsGroup = new THREE.Group();
      const lungMat = this._makeOrganMaterial(0x0ea5e9, 0x00f0ff, 0.62);

      // Trachea & Bronchi
      const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.16, 12), lungMat);
      trachea.position.set(0, 1.62, 0.015);
      lungsGroup.add(trachea);

      this.lungLobes = [];
      [-1, 1].forEach((side) => {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 22, 20), lungMat);
        lobe.position.set(side * 0.092, 1.46, 0.012);
        lobe.scale.set(side === 1 ? 0.84 : 0.92, 1.55, 0.88); // left lung slightly narrower for cardiac notch
        lobe.rotation.z = -side * 0.12;
        lungsGroup.add(lobe);
        this.lungLobes.push(lobe);

        const bronchusCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 1.55, 0.015),
          new THREE.Vector3(side * 0.06, 1.50, 0.015)
        ]);
        lungsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bronchusCurve, 10, 0.0085, 8, false), lungMat));
      });
      this._registerOrgan('lungs', lungsGroup, new THREE.Vector3(-0.095, 1.48, 0.11));

      // D. LIVER (Q-LIVER) - Right upper quadrant
      const liverGroup = new THREE.Group();
      const liverMat = this._makeOrganMaterial(0xa855f7, 0x7c3aed, 0.82);
      const rightLobe = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 16), liverMat);
      rightLobe.position.set(-0.062, 1.25, 0.042);
      rightLobe.scale.set(1.28, 0.72, 0.85);
      rightLobe.rotation.z = 0.24;
      liverGroup.add(rightLobe);

      const leftLobe = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 14), liverMat);
      leftLobe.position.set(0.005, 1.26, 0.052);
      leftLobe.scale.set(1.2, 0.55, 0.72);
      liverGroup.add(leftLobe);
      this._registerOrgan('liver', liverGroup, new THREE.Vector3(-0.07, 1.25, 0.1));

      // E. STOMACH (Q-DIGEST) - J-shaped organ left upper quadrant
      const stomachGroup = new THREE.Group();
      const stomachMat = this._makeOrganMaterial(0xf59e0b, 0xd97706, 0.84);
      const stomachCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.01, 1.32, 0.03),
        new THREE.Vector3(0.065, 1.26, 0.048),
        new THREE.Vector3(0.072, 1.19, 0.05),
        new THREE.Vector3(0.025, 1.16, 0.048),
        new THREE.Vector3(-0.01, 1.18, 0.04)
      ]);
      const stomachTube = new THREE.Mesh(new THREE.TubeGeometry(stomachCurve, 22, 0.029, 14, false), stomachMat);
      stomachGroup.add(stomachTube);
      this._registerOrgan('stomach', stomachGroup, new THREE.Vector3(0.065, 1.21, 0.1));

      // F. KIDNEYS & URINARY TRACT (Q-RENAL)
      const kidneysGroup = new THREE.Group();
      const kidneyMat = this._makeOrganMaterial(0x10b981, 0x059669, 0.88);
      [-1, 1].forEach((side) => {
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 14), kidneyMat);
        k.position.set(side * 0.068, side === -1 ? 1.16 : 1.18, -0.022);
        k.scale.set(0.75, 1.32, 0.65);
        k.rotation.z = side * 0.22;
        kidneysGroup.add(k);

        // Ureter down to bladder
        const uCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.056, 1.15, -0.02),
          new THREE.Vector3(side * 0.04, 1.03, 0.005),
          new THREE.Vector3(side * 0.016, 0.94, 0.042)
        ]);
        kidneysGroup.add(new THREE.Mesh(new THREE.TubeGeometry(uCurve, 14, 0.004, 6, false), kidneyMat));
      });
      const bladder = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), kidneyMat);
      bladder.position.set(0, 0.935, 0.045);
      bladder.scale.set(1.1, 0.85, 0.9);
      kidneysGroup.add(bladder);
      this._registerOrgan('kidneys', kidneysGroup, new THREE.Vector3(-0.075, 1.16, 0.05));
    }

    _buildVascularAndConnections() {
      // Subtle glowing pathways linking Brain -> Heart -> Lungs -> Kidneys
      const connGroup = new THREE.Group();
      this.rootGroup.add(connGroup);
      const linkMat = new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.34 });

      const links = [
        [new THREE.Vector3(0, 1.94, 0.01), new THREE.Vector3(0.03, 1.47, 0.045)],
        [new THREE.Vector3(0.03, 1.44, 0.045), new THREE.Vector3(-0.09, 1.46, 0.015)],
        [new THREE.Vector3(0.03, 1.44, 0.045), new THREE.Vector3(0.09, 1.46, 0.015)],
        [new THREE.Vector3(0.03, 1.42, 0.04), new THREE.Vector3(-0.06, 1.25, 0.04)],
        [new THREE.Vector3(0.03, 1.42, 0.04), new THREE.Vector3(0.05, 1.21, 0.045)],
        [new THREE.Vector3(0.02, 1.38, 0.01), new THREE.Vector3(-0.065, 1.16, -0.02)],
        [new THREE.Vector3(0.02, 1.38, 0.01), new THREE.Vector3(0.065, 1.18, -0.02)]
      ];
      links.forEach((pts) => {
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        connGroup.add(new THREE.Line(geo, linkMat));
      });
    }

    _buildParticlesAndScanner() {
      if (this.options.showParticles) {
        const count = this.options.compact ? 110 : 220;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const c1 = new THREE.Color(0x00f0ff);
        const c2 = new THREE.Color(0x8b5cf6);

        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const r = 0.35 + Math.random() * 0.95;
          positions[i * 3] = Math.cos(angle) * r;
          positions[i * 3 + 1] = Math.random() * 2.25;
          positions[i * 3 + 2] = Math.sin(angle) * r;
          const col = i % 3 === 0 ? c2 : c1;
          colors[i * 3] = col.r;
          colors[i * 3 + 1] = col.g;
          colors[i * 3 + 2] = col.b;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const pMat = new THREE.PointsMaterial({
          size: 0.018,
          vertexColors: true,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        this.particles = new THREE.Points(pGeo, pMat);
        this.scene.add(this.particles);
      }

      if (this.options.showScanBeam) {
        const beamGeo = new THREE.RingGeometry(0.38, 0.43, 64);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0x00f0ff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending
        });
        this.scanRing = new THREE.Mesh(beamGeo, beamMat);
        this.scanRing.rotation.x = Math.PI / 2;
        this.scanRing.position.y = 0.1;
        this.rootGroup.add(this.scanRing);
      }
    }

    _bindEvents() {
      const dom = this.renderer.domElement;

      this._onResize = () => {
        if (!this.container || this.isDisposed) return;
        const w = this.container.clientWidth || 600;
        const h = this.container.clientHeight || 560;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      };
      window.addEventListener('resize', this._onResize);

      if (!this.options.interactive) return;

      let pointerDownPos = { x: 0, y: 0 };
      dom.addEventListener('pointerdown', (e) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
      });

      dom.addEventListener('pointermove', (e) => {
        const rect = dom.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.pickables, false);
        const nextHover = hits.length ? hits[0].object.userData.organId : null;
        if (nextHover !== this.hoveredOrgan) {
          this.hoveredOrgan = nextHover;
          dom.style.cursor = nextHover ? 'pointer' : 'grab';
        }
      });

      dom.addEventListener('pointerup', (e) => {
        const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
        if (dist > 6) return; // drag orbit, not click
        const rect = dom.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.pickables, false);
        if (hits.length && hits[0].object.userData.organId) {
          const organId = hits[0].object.userData.organId;
          this.focusOrgan(organId);
          if (typeof this.options.onOrganSelect === 'function') {
            this.options.onOrganSelect(organId);
          }
        }
      });
    }

    /**
     * Smoothly focus camera on a selected organ or body region, highlight it,
     * and dim the surrounding body shell.
     */
    focusOrgan(organId) {
      if (!organId) return;
      this.selectedOrgan = organId;

      const presets = {
        brain: { target: [0, 1.96, 0], cam: [0.35, 2.02, 0.95] },
        head: { target: [0, 1.92, 0], cam: [0.25, 1.98, 1.05] },
        neck: { target: [0, 1.72, 0], cam: [0.25, 1.76, 1.05] },
        heart: { target: [0.03, 1.44, 0.04], cam: [0.24, 1.48, 0.92] },
        lungs: { target: [0, 1.47, 0.02], cam: [-0.28, 1.54, 1.18] },
        chest: { target: [0, 1.45, 0], cam: [0.22, 1.5, 1.35] },
        liver: { target: [-0.05, 1.25, 0.04], cam: [-0.36, 1.3, 0.98] },
        stomach: { target: [0.04, 1.21, 0.04], cam: [0.36, 1.26, 0.98] },
        kidneys: { target: [0, 1.15, -0.01], cam: [-0.35, 1.22, -1.05] },
        abdomen: { target: [0, 1.08, 0], cam: [0.2, 1.15, 1.35] },
        arms: { target: [0.28, 1.32, 0.02], cam: [0.95, 1.42, 1.15] },
        legs: { target: [0, 0.48, 0], cam: [0.35, 0.65, 1.65] },
        skeleton: { target: [0, 1.15, 0], cam: [0.4, 1.25, 2.95] },
        nervous: { target: [0, 1.4, 0], cam: [-0.45, 1.48, 2.65] }
      };

      const preset = presets[organId] || presets.chest;
      this.targetLookAt.set(...preset.target);
      this.targetCamPos.set(...preset.cam);
      this.isFocusing = true;

      if (this.controls) {
        this.controls.autoRotate = false;
      }

      // Dim body shell slightly for anatomical focus
      this.shellMeshes.forEach((item) => {
        item.solidMat.opacity = organId === 'skeleton' ? 0.06 : 0.085;
        item.wireMat.opacity = 0.045;
      });

      // Highlight selected organ & dim non-selected organs
      Object.entries(this.organMaterials).forEach(([id, mats]) => {
        const active = id === organId;
        mats.forEach((m) => {
          if ('emissiveIntensity' in m) {
            m.emissiveIntensity = active ? 1.05 : 0.22;
          }
          m.opacity = active ? 0.98 : id === 'skeleton' ? 0.2 : 0.45;
        });
      });
    }

    resetView() {
      this.selectedOrgan = null;
      this.targetCamPos.copy(this.defaultCamPos);
      this.targetLookAt.copy(this.defaultTarget);
      this.isFocusing = true;

      if (this.controls) {
        this.controls.autoRotate = this.options.autoRotate;
      }

      this.shellMeshes.forEach((item) => {
        item.solidMat.opacity = item.baseOpacity;
        item.wireMat.opacity = item.baseWireOpacity;
      });

      Object.entries(this.organMaterials).forEach(([id, mats]) => {
        mats.forEach((m) => {
          if ('emissiveIntensity' in m) m.emissiveIntensity = id === 'skeleton' ? 0.28 : 0.42;
          m.opacity = id === 'skeleton' ? 0.42 : id === 'lungs' ? 0.62 : 0.88;
        });
      });
    }

    setLayerVisible(layer, visible) {
      if (layer === 'shell' && this.shellGroup) {
        this.shellGroup.visible = visible;
      } else if (this.organGroups[layer]) {
        this.organGroups[layer].visible = visible;
      }
    }

    setViewPreset(preset) {
      this.isFocusing = true;
      if (this.controls) this.controls.autoRotate = false;
      if (preset === 'front') {
        this.targetLookAt.copy(this.defaultTarget);
        this.targetCamPos.set(0, 1.32, 4.4);
      } else if (preset === 'back') {
        this.targetLookAt.copy(this.defaultTarget);
        this.targetCamPos.set(0, 1.32, -4.4);
      }
    }

    rotateBy(deltaAngle) {
      if (!this.camera || !this.controls) return;
      const offset = this.camera.position.clone().sub(this.controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), deltaAngle);
      this.camera.position.copy(this.controls.target).add(offset);
      this.controls.update();
    }

    zoomBy(factor) {
      if (!this.camera || !this.controls) return;
      const offset = this.camera.position.clone().sub(this.controls.target);
      const newLen = THREE.MathUtils.clamp(offset.length() * factor, 0.9, 7.8);
      offset.setLength(newLen);
      this.camera.position.copy(this.controls.target).add(offset);
      this.controls.update();
    }

    /**
     * Project 3D anchor coordinates into 2D viewport coordinates for hotspots.
     */
    getProjectedHotspots() {
      if (!this.camera || !this.renderer) return [];
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      const result = [];
      for (const [id, vec] of Object.entries(this.hotspotAnchors)) {
        const p = vec.clone();
        this.rootGroup.localToWorld(p);
        p.project(this.camera);
        if (p.z > 1) continue;
        result.push({
          id,
          x: (p.x * 0.5 + 0.5) * w,
          y: (-p.y * 0.5 + 0.5) * h
        });
      }
      return result;
    }

    _animate() {
      if (this.isDisposed) return;
      requestAnimationFrame(() => this._animate());

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;
      const reduced = global.QX?.isReducedMotion();

      // Cinematic Hero Reveal Progression
      if (this.options.cinematicIntro && this.introElapsed < 3.2 && !reduced) {
        this.introElapsed += dt;
        const p = Math.min(1, this.introElapsed / 2.2);
        this.rootGroup.scale.setScalar(0.92 + 0.08 * p);
      }

      // Smooth camera interpolation toward target
      if (this.isFocusing && this.controls) {
        this.camera.position.lerp(this.targetCamPos, 0.08);
        this.controls.target.lerp(this.targetLookAt, 0.08);
        if (this.camera.position.distanceTo(this.targetCamPos) < 0.025) {
          this.isFocusing = false;
        }
      }

      if (this.controls) this.controls.update();

      if (!reduced) {
        // Lub-dub realistic cardiac pulse (~72 BPM => 1.2 Hz)
        if (this.heartCoreGroup) {
          const phase = (t * 1.2) % 1;
          const lub = Math.exp(-Math.pow((phase - 0.14) / 0.06, 2));
          const dub = 0.72 * Math.exp(-Math.pow((phase - 0.31) / 0.055, 2));
          const beat = 1 + 0.095 * (lub + dub);
          this.heartCoreGroup.scale.setScalar(beat);
        }

        // Respiratory lung expansion/contraction (~15 breaths/min => 0.25 Hz)
        if (this.lungLobes && this.lungLobes.length) {
          const breath = 1 + Math.sin(t * Math.PI * 0.5) * 0.055;
          this.lungLobes.forEach((lobe, idx) => {
            const baseX = idx === 1 ? 0.84 : 0.92;
            lobe.scale.set(baseX * breath, 1.55 * (1 + (breath - 1) * 0.5), 0.88 * breath);
          });
        }

        // Neural signal impulses
        this.neuralSignals.forEach((sig) => {
          const u = (t * sig.speed + sig.offset) % 1;
          sig.curve.getPointAt(u, sig.mesh.position);
        });

        // Scanning beam sweep head-to-toe
        if (this.scanRing) {
          const scanY = 0.15 + ((Math.sin(t * 0.85) + 1) * 0.5) * 1.92;
          this.scanRing.position.y = scanY;
          const radiusScale = 0.72 + Math.sin((scanY / 2.1) * Math.PI) * 0.42;
          this.scanRing.scale.setScalar(radiusScale);
        }

        // Particles drift & floor rings rotation
        if (this.particles) {
          this.particles.rotation.y += dt * 0.08;
        }
        if (this.baseRingOuter) this.baseRingOuter.rotation.z += dt * 0.25;
        if (this.baseRingInner) this.baseRingInner.rotation.z -= dt * 0.38;
      }

      this.renderer.render(this.scene, this.camera);
    }

    dispose() {
      this.isDisposed = true;
      window.removeEventListener('resize', this._onResize);
      if (this.renderer) this.renderer.dispose();
    }
  }

  global.QXHumanHologram = QXHumanHologram;
})(window);
