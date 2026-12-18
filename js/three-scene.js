/* ==========================================================================
   Q-SHIELD X | Three.js 3D Holographic Human Body & Internal Organ Engine
   Procedural anatomical prototype with optional GLB asset override support.
   ========================================================================== */

(function (global) {
  'use strict';

  // Shared vertical adjustment: approximately three procedural rib spacings.
  const THORAX_DROP = 0.12;

  /**
   * Builds a sculpted, anatomically proportioned 3D holographic human body
   * with separate selectable internal organs and skeletal system,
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
        focusOnly: !!options.focusOnly,
        heartScale: Number.isFinite(options.heartScale) ? options.heartScale : 1,
        heartModelUrl: options.heartModelUrl || null,
        bodyModelUrls: options.bodyModelUrls || null,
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
      this.assetGroups = {};
      this.pickables = [];
      this.hotspotAnchors = {};
      this.shellMeshes = [];
      this.selectedOrgan = null;
      this.hoveredOrgan = null;
      this.isDisposed = false;

      // Camera target interpolation state
      this.defaultCamPos = new THREE.Vector3(
        0,
        1.63,
        this.options.compact ? 4.2 : this.options.bodyModelUrls ? 4.0 : 4.65
      );
      this.defaultTarget = new THREE.Vector3(0, 1.37, 0);
      this.targetCamPos = this.defaultCamPos.clone();
      this.targetLookAt = this.defaultTarget.clone();
      this.isFocusing = false;
      this.introElapsed = 0;

      this._initScene();
      this._buildEnvironment();
      this._buildHumanShell();
      this._buildSkeletalSystem();
      this._buildMuscleSystem();
      this._buildInternalOrgans();
      this._buildVascularAndConnections();
      this._buildParticlesAndScanner();
      this._bindEvents();

      if (this.options.initialOrgan) {
        this.focusOrgan(this.options.initialOrgan);
      }

      if (this.options.heartModelUrl) {
        this._loadHeartModel(this.options.heartModelUrl);
      }
      if (this.options.bodyModelUrls) {
        this._loadBodyModels(this.options.bodyModelUrls);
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
      const ambient = new THREE.AmbientLight(0xb8d8e8, 0.6);
      this.scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0x54e6d2, 1.35);
      keyLight.position.set(3.2, 4.5, 4.0);
      this.scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xa78bfa, 0.85);
      rimLight.position.set(-3.5, 2.8, -3.5);
      this.scene.add(rimLight);

      const fillLight = new THREE.PointLight(0x5b8cff, 0.75, 10);
      fillLight.position.set(0, 1.4, 2.6);
      this.scene.add(fillLight);

      // Root group for the entire human assembly (centered at feet y=0 to head y=2.12)
      this.rootGroup = new THREE.Group();
      this.scene.add(this.rootGroup);
      this.organDepthGroup = new THREE.Group();
      this.organDepthGroup.position.z = -0.15;
      this.rootGroup.add(this.organDepthGroup);
    }

    _buildEnvironment() {
      // Holographic Floor Rings & Polar Grid
      const gridHelper = new THREE.PolarGridHelper(2.2, 16, 6, 64, 0x54e6d2, 0x263957);
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = 0.22;
      gridHelper.position.y = 0.01;
      this.scene.add(gridHelper);

      const ringGeo1 = new THREE.RingGeometry(0.92, 0.955, 72);
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: 0x54e6d2,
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
        color: 0x54e6d2,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28
      });
      this.baseRingInner = new THREE.Mesh(ringGeo2, ringMat2);
      this.baseRingInner.rotation.x = -Math.PI / 2;
      this.baseRingInner.position.y = 0.02;
      this.scene.add(this.baseRingInner);
    }

    _createHoloshellMaterial(opacity = 0.14, wireframe = false) {
      return new THREE.MeshPhysicalMaterial({
        color: wireframe ? 0x54e6d2 : 0x335d76,
        emissive: wireframe ? 0x54e6d2 : 0x153b68,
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
        emissive: 0x245d70,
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

    _buildMuscleSystem() {
      const muscleGroup = new THREE.Group();
      const muscleMat = new THREE.MeshPhysicalMaterial({
        color: 0xb95763,
        emissive: 0x26090e,
        emissiveIntensity: 0.18,
        roughness: 0.62,
        metalness: 0,
        transparent: true,
        opacity: 0.92,
        depthWrite: false
      });
      this.rootGroup.add(muscleGroup);
      this.organGroups.muscles = muscleGroup;
      this.organMaterials.muscles = [muscleMat];

      const addMuscle = (position, scale, rotationZ = 0) => {
        const muscle = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), muscleMat);
        muscle.position.set(position[0], position[1], position[2]);
        muscle.scale.set(scale[0], scale[1], scale[2]);
        muscle.rotation.z = rotationZ;
        muscleGroup.add(muscle);
      };

      [-1, 1].forEach((side) => {
        addMuscle([side * 0.245, 1.56, 0.045], [0.075, 0.09, 0.055], -side * 0.18);
        addMuscle([side * 0.105, 1.48, 0.083], [0.115, 0.078, 0.046], side * 0.12);
        addMuscle([side * 0.275, 1.39, 0.042], [0.047, 0.125, 0.04], -side * 0.12);
        addMuscle([side * 0.322, 1.11, 0.055], [0.038, 0.13, 0.034], -side * 0.1);
        addMuscle([side * 0.105, 1.27, 0.071], [0.048, 0.11, 0.03], -side * 0.12);
        addMuscle([side * 0.035, 1.28, 0.092], [0.034, 0.03, 0.018]);
        addMuscle([side * 0.035, 1.22, 0.092], [0.034, 0.03, 0.018]);
        addMuscle([side * 0.035, 1.16, 0.092], [0.034, 0.03, 0.018]);
        addMuscle([side * 0.035, 1.10, 0.092], [0.034, 0.03, 0.018]);
        addMuscle([side * 0.105, 0.69, 0.038], [0.065, 0.18, 0.046], -side * 0.04);
        addMuscle([side * 0.095, 0.25, 0.035], [0.043, 0.15, 0.035], side * 0.02);
      });

      this.hotspotAnchors.muscles = new THREE.Vector3(0.12, 1.35, 0.1);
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
      const isBodyLayer = id === 'skeleton' || id === 'muscles';
      (isBodyLayer ? this.rootGroup : this.organDepthGroup).add(group);
      this.organGroups[id] = group;
      this.hotspotAnchors[id] = isBodyLayer
        ? anchorVec
        : anchorVec.clone().add(this.organDepthGroup.position);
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

    _isObjectVisible(object) {
      let current = object;
      while (current) {
        if (!current.visible) return false;
        current = current.parent;
      }
      return true;
    }

    _isHitVisible(hit) {
      return this._isObjectVisible(hit.object);
    }

    _organIdFromHit(hit) {
      if (hit.object.userData.organId) return hit.object.userData.organId;
      const localPoint = this.rootGroup.worldToLocal(hit.point.clone());
      const { x, y, z } = localPoint;
      if (y >= 1.82) return 'head';
      if (y >= 1.64) return 'neck';
      if (Math.abs(x) > 0.22 && y >= 0.88 && y < 1.64) return 'arms';
      if (y >= 1.32) {
        if (y < 1.55 && Math.abs(x) < 0.075 && z > 0.025) return 'heart';
        return 'lungs';
      }
      if (y >= 0.88) return 'abdomen';
      return 'legs';
    }

    _loadHeartModel(url) {
      if (!THREE.GLTFLoader) return;
      this.heartLoadGeneration = (this.heartLoadGeneration || 0) + 1;
      const generation = this.heartLoadGeneration;
      new THREE.GLTFLoader().load(url, (gltf) => {
        if (this.isDisposed || generation !== this.heartLoadGeneration) return;

        const model = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z);
        if (!maxDimension) return;

        const wrapper = new THREE.Group();
        wrapper.position.set(0, 1.74 - THORAX_DROP, 0.06);
        const modelScale = 0.28 / maxDimension;
        model.scale.setScalar(modelScale);
        model.position.copy(center).multiplyScalar(-modelScale);
        wrapper.add(model);
        wrapper.scale.set(0.75, 0.78, 0.72).multiplyScalar(this.options.heartScale);
        wrapper.userData.baseScale = wrapper.scale.clone();
        wrapper.userData.basePosition = wrapper.position.clone();
        wrapper.userData.baseRotation = wrapper.rotation.clone();

        const fallback = this.organGroups.heart;
        if (fallback) {
          if (fallback.parent) fallback.parent.remove(fallback);
          this._disposeObject(fallback);
        }
        this._registerOrgan('heart', wrapper, new THREE.Vector3(0, 1.74 - THORAX_DROP, 0.06));
        this.heartCoreGroup = wrapper;
        this.assetGroups.heart = wrapper;
        if (this.selectedOrgan === 'heart') this.focusOrgan('heart');
      }, undefined, (error) => {
        console.error('Unable to load the CC0 heart model.', error);
      });
    }

    _loadBodyModels(urls) {
      if (!THREE.GLTFLoader) return;
      const generation = (this.bodyLoadGeneration || 0) + 1;
      this.bodyLoadGeneration = generation;
      const models = [
        { id: 'muscles', url: urls.muscles },
        { id: 'skeleton', url: urls.skeleton }
      ].filter((item) => item.url);
      if (!models.length) return;

      const loaded = {};
      let settled = 0;
      const fail = (id, error) => {
        if (this.isDisposed || generation !== this.bodyLoadGeneration) return;
        console.error(`Unable to load the CC0 ${id} model.`, error);
        settled += 1;
        if (settled === models.length) this._installBodyModels(loaded, generation);
      };

      models.forEach(({ id, url }) => {
        new THREE.GLTFLoader().load(url, (gltf) => {
          if (this.isDisposed || generation !== this.bodyLoadGeneration) return;
          const model = gltf.scene;
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const maxDimension = Math.max(size.x, size.y, size.z);
          if (!maxDimension) {
            fail(id, new Error('The model has no measurable geometry.'));
            return;
          }

          // Fit both imported layers to the same anatomical height, not each
          // model's widest axis; this keeps muscle, skeleton and shell aligned.
          const modelScale = 2.12 / size.y;
          model.scale.setScalar(modelScale);
          model.position.copy(center).multiplyScalar(-modelScale);
          model.position.y += 1.06;
          loaded[id] = model;
          settled += 1;
          if (settled === models.length) this._installBodyModels(loaded, generation);
        }, undefined, (error) => fail(id, error));
      });
    }

    _installBodyModels(models, generation) {
      if (this.isDisposed || generation !== this.bodyLoadGeneration) return;
      if (!Object.keys(models).length) return;
      this.shellGroup.visible = true;
      // Keep the translucent full-body shell behind imported anatomy layers.
      // Hiding the torso and limbs here makes the loaded muscles/organs appear
      // as detached pieces on compact stages such as the homepage hero.
      this.shellMeshes.forEach(({ mesh }) => {
        mesh.visible = true;
      });

      Object.entries(models).forEach(([id, model]) => {
        const fallback = this.organGroups[id];
        const layerVisible = fallback ? fallback.visible : true;
        model.traverse((object) => {
          if (!object.isMesh) return;
          object.renderOrder = id === 'skeleton' ? 3 : 1;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            material.transparent = true;
            if (material.userData.anatomyLayerBaseOpacity === undefined) {
              material.userData.anatomyLayerBaseOpacity = id === 'skeleton' ? 0.68 : 0.34;
              material.userData.anatomyLayerBaseDepthWrite = id === 'skeleton';
            }
            material.opacity = material.userData.anatomyLayerBaseOpacity;
            material.depthWrite = material.userData.anatomyLayerBaseDepthWrite;
            material.needsUpdate = true;
          });
        });
        const wrapper = new THREE.Group();
        wrapper.add(model);
        wrapper.visible = layerVisible;
        this.rootGroup.add(wrapper);
        if (fallback) {
          const fallbackMeshes = [];
          fallback.traverse((object) => {
            if (object.isMesh) fallbackMeshes.push(object);
          });
          this.pickables = this.pickables.filter((object) => !fallbackMeshes.includes(object));
          this.rootGroup.remove(fallback);
          this._disposeObject(fallback);
        }
        model.traverse((object) => {
          if (object.isMesh) {
            object.userData.anatomyLayer = id;
            this.pickables.push(object);
          }
        });
        this.assetGroups[id] = wrapper;
        this.organGroups[id] = wrapper;
      });
      this._applyHeartFocusLayerOpacity();
      this.organMaterials.skeleton = [];
      this.organMaterials.muscles = [];
    }

    _disposeObject(object) {
      object.traverse((child) => {
        if (!child.isMesh) return;
        if (child.geometry) child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => {
          if (!material) return;
          Object.values(material).forEach((value) => {
            if (value && value.isTexture) value.dispose();
          });
          material.dispose();
        });
      });
    }

    _buildInternalOrgans() {
      // A. BRAIN (Q-NEURO)
      const brainGroup = new THREE.Group();
      // Child anatomy uses skull-space coordinates, so only offset it in depth.
      brainGroup.position.set(0, 0, 0.08);
      const brainMat = this._makeOrganMaterial(0xc56b79, 0x391018, 0.86);
      brainMat.roughness = 0.72;
      brainMat.metalness = 0.02;
      brainMat.clearcoat = 0.12;
      [-1, 1].forEach((side) => {
        const hemiGeo = new THREE.SphereGeometry(0.056, 24, 20);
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
        hemi.position.set(side * 0.029, 1.985, 0.005);
        hemi.scale.set(0.78, 0.88, 1.15);
        brainGroup.add(hemi);
      });
      // Cerebellum & Brainstem
      const cerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 14), brainMat);
      cerebellum.position.set(0, 1.915, -0.045);
      cerebellum.scale.set(1.2, 0.72, 0.8);
      brainGroup.add(cerebellum);

      // Synapse glow nodes
      const synMat = new THREE.MeshBasicMaterial({ color: 0x54e6d2 });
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
      this._registerOrgan('brain', brainGroup, new THREE.Vector3(0, 1.985, -0.07));

      // B. HEART (Q-HEART) - Original procedural cutaway with chambers and vessels
      const heartGroup = new THREE.Group();
      heartGroup.position.set(0, 1.74 - THORAX_DROP, 0.06);
      heartGroup.scale.set(0.75, 0.78, 0.72).multiplyScalar(this.options.heartScale);
      heartGroup.userData.baseScale = heartGroup.scale.clone();
      const heartMat = new THREE.MeshPhysicalMaterial({
        color: 0x84283b,
        emissive: 0x100208,
        emissiveIntensity: 0.08,
        roughness: 0.68,
        metalness: 0.02,
        clearcoat: 0.14
      });
      const chamberMat = new THREE.MeshPhysicalMaterial({
        color: 0x3c101d,
        emissive: 0x070105,
        emissiveIntensity: 0.03,
        roughness: 0.82,
        metalness: 0.01
      });
      const arteryMat = this._makeOrganMaterial(0xd76160, 0x4d1117, 0.98);
      const veinMat = this._makeOrganMaterial(0x427eaa, 0x102e4c, 0.98);
      const muscleDetailMat = new THREE.MeshBasicMaterial({ color: 0xe47a79 });
      [heartMat, chamberMat, arteryMat, veinMat].forEach((material) => {
        material.emissiveIntensity = Math.min(material.emissiveIntensity, 0.1);
        material.userData.preserveFocusEmissive = true;
      });

      const heartShape = new THREE.Shape();
      heartShape.moveTo(0, -0.096);
      heartShape.bezierCurveTo(-0.018, -0.074, -0.104, -0.02, -0.098, 0.044);
      heartShape.bezierCurveTo(-0.092, 0.105, -0.027, 0.112, 0, 0.063);
      heartShape.bezierCurveTo(0.025, 0.11, 0.088, 0.1, 0.098, 0.043);
      heartShape.bezierCurveTo(0.11, -0.02, 0.025, -0.075, 0, -0.096);
      const heartGeometry = new THREE.ExtrudeGeometry(heartShape, {
        depth: 0.065,
        bevelEnabled: true,
        bevelSegments: 5,
        steps: 1,
        bevelSize: 0.006,
        bevelThickness: 0.008,
        curveSegments: 24
      });
      heartGeometry.computeVertexNormals();
      const heartCore = new THREE.Mesh(heartGeometry, heartMat);
      heartCore.position.z = -0.035;
      heartCore.rotation.z = -0.08;
      heartGroup.add(heartCore);

      const addHeartTube = (points, radius, material, segments = 20) => {
        const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
        const vessel = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 10, false), material);
        heartGroup.add(vessel);
        return vessel;
      };

      const rightAtrium = new THREE.Mesh(new THREE.SphereGeometry(0.034, 24, 18), heartMat);
      rightAtrium.position.set(-0.04, 0.039, 0.014);
      rightAtrium.scale.set(0.88, 0.78, 0.82);
      heartGroup.add(rightAtrium);
      const leftAtrium = new THREE.Mesh(new THREE.SphereGeometry(0.034, 24, 18), heartMat);
      leftAtrium.position.set(0.04, 0.039, 0.014);
      leftAtrium.scale.set(0.86, 0.8, 0.82);
      heartGroup.add(leftAtrium);

      const rightVentricle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 28, 22), chamberMat);
      rightVentricle.position.set(-0.035, -0.025, 0.038);
      rightVentricle.scale.set(0.68, 0.9, 0.24);
      heartGroup.add(rightVentricle);
      const leftVentricle = new THREE.Mesh(new THREE.SphereGeometry(0.05, 28, 22), chamberMat);
      leftVentricle.position.set(0.032, -0.026, 0.04);
      leftVentricle.scale.set(0.7, 0.94, 0.24);
      heartGroup.add(leftVentricle);

      addHeartTube([[0, 0.035, 0.052], [0, -0.005, 0.057], [0.004, -0.045, 0.05], [0.014, -0.082, 0.027]], 0.0026, muscleDetailMat, 16);
      addHeartTube([[-0.067, -0.004, 0.054], [-0.047, 0.012, 0.06], [-0.025, 0.009, 0.062], [-0.008, -0.01, 0.061]], 0.0021, muscleDetailMat, 16);
      addHeartTube([[0.068, -0.002, 0.054], [0.047, 0.013, 0.06], [0.025, 0.01, 0.062], [0.008, -0.01, 0.061]], 0.0021, muscleDetailMat, 16);

      // Major vessels: aortic arch, pulmonary artery, vena cava, and pulmonary veins.
      addHeartTube([[0.018, 0.035, -0.005], [0.018, 0.086, -0.009], [0.045, 0.105, -0.013], [0.07, 0.083, -0.01], [0.071, 0.022, -0.002]], 0.014, arteryMat, 30);
      addHeartTube([[-0.018, 0.035, 0.002], [-0.033, 0.083, 0.006], [-0.064, 0.096, 0.006], [-0.081, 0.067, 0.004]], 0.011, veinMat, 24);
      addHeartTube([[-0.04, 0.041, -0.012], [-0.047, 0.09, -0.014], [-0.052, 0.12, -0.014]], 0.009, veinMat, 18);
      addHeartTube([[-0.04, -0.015, -0.013], [-0.043, -0.067, -0.014], [-0.045, -0.105, -0.012]], 0.008, veinMat, 18);
      addHeartTube([[0.055, 0.027, 0.005], [0.073, 0.048, 0.006], [0.091, 0.052, 0.006]], 0.007, arteryMat, 18);
      addHeartTube([[0.055, 0.009, 0.005], [0.078, 0.018, 0.006], [0.096, 0.014, 0.006]], 0.006, arteryMat, 18);
      addHeartTube([[0.025, 0.085, -0.012], [0.025, 0.129, -0.012], [0.024, 0.151, -0.012]], 0.005, arteryMat, 16);
      addHeartTube([[0.045, 0.094, -0.012], [0.05, 0.135, -0.012], [0.05, 0.153, -0.012]], 0.005, arteryMat, 16);
      addHeartTube([[0.065, 0.083, -0.012], [0.074, 0.12, -0.012], [0.078, 0.14, -0.012]], 0.005, arteryMat, 16);

      this.heartCoreGroup = heartGroup;
      heartGroup.userData.basePosition = heartGroup.position.clone();
      heartGroup.userData.baseRotation = heartGroup.rotation.clone();
      this._registerOrgan('heart', heartGroup, new THREE.Vector3(0, 1.74 - THORAX_DROP, 0.06));

      // C. LUNGS (Q-RESPIRA)
      const lungsGroup = new THREE.Group();
      const lungMat = new THREE.MeshBasicMaterial({
        color: 0xc25c6d,
        transparent: true,
        opacity: 0.98,
        depthTest: true,
        side: THREE.DoubleSide,
        toneMapped: false
      });
      const airwayMat = new THREE.MeshBasicMaterial({
        color: 0x8d4148,
        transparent: true,
        opacity: 0.96,
        depthTest: true,
        toneMapped: false
      });

      // Trachea and bronchi
      const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.19, 16), airwayMat);
      trachea.position.set(0, 1.655, 0.025);
      lungsGroup.add(trachea);
      for (let ring = 0; ring < 8; ring++) {
        const cartilageRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.0125, 0.0017, 6, 16),
          airwayMat
        );
        cartilageRing.rotation.x = Math.PI / 2;
        cartilageRing.position.set(0, 1.735 - ring * 0.021, 0.025);
        lungsGroup.add(cartilageRing);
      }

      this.lungLobes = [];
      [-1, 1].forEach((side) => {
        const lobeShape = new THREE.Shape();
        lobeShape.moveTo(0, 0.15);
        lobeShape.bezierCurveTo(-0.022, 0.15, -0.052, 0.13, -0.06, 0.095);
        lobeShape.bezierCurveTo(-0.075, 0.05, -0.071, 0.015, -0.078, -0.015);
        lobeShape.bezierCurveTo(-0.08, -0.055, -0.072, -0.095, -0.06, -0.122);
        lobeShape.bezierCurveTo(-0.045, -0.15, -0.02, -0.148, -0.01, -0.13);
        lobeShape.bezierCurveTo(-0.005, -0.118, -0.003, -0.095, 0.003, -0.07);
        lobeShape.bezierCurveTo(0.007, -0.103, 0.02, -0.145, 0.04, -0.143);
        lobeShape.bezierCurveTo(0.064, -0.139, 0.074, -0.105, 0.075, -0.07);
        lobeShape.bezierCurveTo(0.079, -0.02, 0.07, 0.025, 0.06, 0.065);
        lobeShape.bezierCurveTo(0.052, 0.105, 0.032, 0.14, 0.012, 0.15);
        lobeShape.bezierCurveTo(0.007, 0.153, 0.003, 0.152, 0, 0.15);
        const lobeGeometry = new THREE.ExtrudeGeometry(lobeShape, {
          depth: 0.035,
          bevelEnabled: true,
          bevelSegments: 3,
          steps: 1,
          bevelSize: 0.007,
          bevelThickness: 0.006,
          curveSegments: 12
        });
        if (side === 1) lobeGeometry.scale(-1, 1, 1);
        lobeGeometry.computeVertexNormals();
        const lobe = new THREE.Mesh(lobeGeometry, lungMat);
        lobe.position.set(side * 0.082, 1.54, 0.012);
        lobe.scale.set(side === 1 ? 0.76 : 0.8, 0.78, 1);
        lobe.userData.baseScale = lobe.scale.clone();
        lungsGroup.add(lobe);
        this.lungLobes.push(lobe);

        const bronchusCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 1.64, 0.035),
          new THREE.Vector3(side * 0.04, 1.62, 0.045),
          new THREE.Vector3(side * 0.07, 1.57, 0.05)
        ]);
        lungsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bronchusCurve, 16, 0.0065, 8, false), airwayMat));
      });
      lungsGroup.position.set(0, 0.17 - THORAX_DROP, 0.04);
      this._registerOrgan('lungs', lungsGroup, new THREE.Vector3(-0.095, 1.71 - THORAX_DROP, 0.05));

      // D. LIVER (Q-LIVER) - Right upper quadrant
      const liverGroup = new THREE.Group();
      const liverMat = new THREE.MeshPhysicalMaterial({
        color: 0x633435,
        emissive: 0x100606,
        emissiveIntensity: 0.04,
        roughness: 0.76,
        clearcoat: 0.08,
        transparent: true,
        opacity: 0.92
      });
      const rightLobe = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 16), liverMat);
      rightLobe.position.set(-0.062, 1.25, 0.042);
      rightLobe.scale.set(1.55, 0.8, 0.82);
      rightLobe.rotation.z = 0.24;
      liverGroup.add(rightLobe);

      const leftLobe = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 14), liverMat);
      leftLobe.position.set(0.005, 1.26, 0.052);
      leftLobe.scale.set(1.35, 0.65, 0.72);
      liverGroup.add(leftLobe);
      this._registerOrgan('liver', liverGroup, new THREE.Vector3(-0.07, 1.25, 0.05));

      // E. STOMACH (Q-DIGEST) - J-shaped organ left upper quadrant
      const stomachGroup = new THREE.Group();
      const stomachMat = new THREE.MeshBasicMaterial({
        color: 0xb75c69,
        transparent: true,
        opacity: 0.96,
        depthTest: true
      });
      const stomachShape = new THREE.Shape();
      stomachShape.moveTo(-0.045, 0.055);
      stomachShape.bezierCurveTo(-0.06, 0.02, -0.055, -0.02, -0.035, -0.05);
      stomachShape.bezierCurveTo(-0.015, -0.075, 0.025, -0.07, 0.05, -0.04);
      stomachShape.bezierCurveTo(0.07, -0.015, 0.062, 0.015, 0.045, 0.04);
      stomachShape.bezierCurveTo(0.028, 0.065, -0.002, 0.075, -0.03, 0.068);
      stomachShape.bezierCurveTo(-0.04, 0.065, -0.045, 0.06, -0.045, 0.055);
      const stomachGeometry = new THREE.ExtrudeGeometry(stomachShape, {
        depth: 0.035,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.008,
        bevelThickness: 0.007,
        curveSegments: 12
      });
      stomachGeometry.computeVertexNormals();
      const stomachBody = new THREE.Mesh(stomachGeometry, stomachMat);
      stomachBody.position.set(0.035, 1.235, 0.065);
      stomachGroup.add(stomachBody);
      const pylorusCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.078, 1.19, 0.07),
        new THREE.Vector3(0.092, 1.17, 0.075),
        new THREE.Vector3(0.075, 1.145, 0.08)
      ]);
      stomachGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(pylorusCurve, 16, 0.009, 8, false),
        stomachMat
      ));
      stomachGroup.position.set(0, 0.02, 0);
      this._registerOrgan('stomach', stomachGroup, new THREE.Vector3(0.065, 1.23, 0.065));

      const pancreasGroup = new THREE.Group();
      const pancreasMat = new THREE.MeshStandardMaterial({ color: 0xb7784d, roughness: 0.76 });
      const pancreasCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.06, 1.18, 0.04),
        new THREE.Vector3(-0.035, 1.185, 0.047),
        new THREE.Vector3(0, 1.175, 0.045),
        new THREE.Vector3(0.035, 1.165, 0.038),
        new THREE.Vector3(0.06, 1.16, 0.03)
      ]);
      pancreasGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(pancreasCurve, 28, 0.012, 10, false),
        pancreasMat
      ));
      const pancreasHead = new THREE.Mesh(new THREE.SphereGeometry(0.018, 18, 14), pancreasMat);
      pancreasHead.position.set(-0.058, 1.18, 0.04);
      pancreasHead.scale.set(0.9, 1.2, 0.82);
      pancreasGroup.add(pancreasHead);
      this._registerOrgan('pancreas', pancreasGroup, new THREE.Vector3(0.005, 1.175, 0.04));

      const gallbladderGroup = new THREE.Group();
      const gallbladderMat = this._makeOrganMaterial(0x788b4d, 0x202815, 0.9);
      const gallbladder = new THREE.Mesh(new THREE.SphereGeometry(0.018, 18, 14), gallbladderMat);
      gallbladder.position.set(-0.071, 1.195, 0.062);
      gallbladder.scale.set(0.72, 1.42, 0.68);
      gallbladderGroup.add(gallbladder);
      const bileDuctCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.071, 1.18, 0.062),
        new THREE.Vector3(-0.055, 1.15, 0.06),
        new THREE.Vector3(-0.025, 1.13, 0.055)
      ]);
      gallbladderGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(bileDuctCurve, 14, 0.0035, 6, false),
        gallbladderMat
      ));
      this._registerOrgan('gallbladder', gallbladderGroup, new THREE.Vector3(-0.071, 1.195, 0.06));

      const spleenGroup = new THREE.Group();
      const spleenMat = this._makeOrganMaterial(0x713b48, 0x251018, 0.9);
      const spleen = new THREE.Mesh(new THREE.SphereGeometry(0.039, 20, 16), spleenMat);
      spleen.position.set(0.088, 1.225, 0.02);
      spleen.scale.set(0.72, 1.18, 0.62);
      spleen.rotation.z = -0.22;
      spleenGroup.add(spleen);
      this._registerOrgan('spleen', spleenGroup, new THREE.Vector3(0.088, 1.225, 0.04));

      // Small and large intestines sit below the stomach within the lower abdomen.
      const intestinesGroup = new THREE.Group();
      const colonMat = new THREE.MeshBasicMaterial({ color: 0x9f4e58, toneMapped: false });
      const smallIntestineMat = new THREE.MeshBasicMaterial({ color: 0xb96c76, toneMapped: false });
      const colonPoints = [
        [0.06, 1.04], [0.063, 1.085], [0.06, 1.135], [0.042, 1.16],
        [0.012, 1.165], [-0.022, 1.162], [-0.05, 1.145], [-0.062, 1.11],
        [-0.061, 1.07], [-0.055, 1.035], [-0.04, 1.015], [-0.018, 1.005],
        [0, 0.995]
      ].map(([x, y]) => new THREE.Vector3(x + 0.025, y, 0.07));
      const colonCurve = new THREE.CatmullRomCurve3(colonPoints);
      intestinesGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(colonCurve, 72, 0.01, 10, false),
        colonMat
      ));
      colonPoints.slice(1, -1).forEach((point, index) => {
        if (index % 2 !== 0) return;
        const haustrum = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 10), colonMat);
        haustrum.position.copy(point);
        haustrum.scale.set(1, 1.15, 0.9);
        intestinesGroup.add(haustrum);
      });

      const bowelPoints = [];
      const rows = 8;
      const left = -0.033;
      const right = 0.033;
      for (let row = 0; row < rows; row++) {
        const centerY = 1.145 - row * 0.014;
        const forward = row % 2 === 0;
        for (let step = 0; step <= 16; step++) {
          const t = step / 16;
          const x = forward ? left + (right - left) * t : right - (right - left) * t;
          const y = centerY + Math.sin(t * Math.PI) * 0.004;
          const z = 0.08 + Math.cos(t * Math.PI * 2 + row) * 0.003;
          bowelPoints.push(new THREE.Vector3(x + 0.025, y, z));
        }
      }
      const bowelCurve = new THREE.CatmullRomCurve3(bowelPoints);
      intestinesGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(bowelCurve, 320, 0.005, 8, false),
        smallIntestineMat
      ));
      this._registerOrgan('intestines', intestinesGroup, new THREE.Vector3(0.025, 1.08, 0.08));

      // F. KIDNEYS & URINARY TRACT (Q-RENAL)
      const kidneysGroup = new THREE.Group();
      const kidneyMat = this._makeOrganMaterial(0x8c3d48, 0x2a1017, 0.9);
      [-1, 1].forEach((side) => {
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 14), kidneyMat);
        k.position.set(side * 0.08, side === -1 ? 1.28 : 1.3, 0.04);
        k.scale.set(0.75, 1.32, 0.65);
        k.rotation.z = side * 0.22;
        kidneysGroup.add(k);
      });
      this._registerOrgan('kidneys', kidneysGroup, new THREE.Vector3(-0.08, 1.28, 0.04));
    }

    _buildVascularAndConnections() {
      const vesselGroup = new THREE.Group();
      this.organDepthGroup.add(vesselGroup);
      const arteryMat = new THREE.MeshStandardMaterial({ color: 0xb9474b, roughness: 0.62 });
      const veinMat = new THREE.MeshStandardMaterial({ color: 0x376b9c, roughness: 0.62 });
      const addVessel = (points, radius, material, segments = 20) => {
        const curve = new THREE.CatmullRomCurve3(
          points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
        );
        vesselGroup.add(new THREE.Mesh(
          new THREE.TubeGeometry(curve, segments, radius, 8, false),
          material
        ));
      };

      addVessel([[0.02, 1.52, 0.015], [0.025, 1.61, 0.005], [0.005, 1.66, 0], [-0.025, 1.62, 0.005], [-0.025, 1.54, 0.02]], 0.012, arteryMat, 32);
      addVessel([[-0.025, 1.55, 0.02], [-0.025, 1.37, 0.025], [-0.02, 1.18, 0.03], [-0.018, 1.01, 0.035]], 0.009, arteryMat, 32);
      addVessel([[0.024, 1.52, 0.005], [0.024, 1.34, 0.005], [0.022, 1.16, 0.01], [0.02, 1.01, 0.025]], 0.01, veinMat, 32);

      [-1, 1].forEach((side) => {
        addVessel([[side * 0.018, 1.61, 0.012], [side * 0.026, 1.69, 0.015], [side * 0.024, 1.79, 0.015]], 0.0045, arteryMat, 18);
        addVessel([[side * 0.034, 1.61, -0.005], [side * 0.038, 1.7, 0], [side * 0.035, 1.79, 0]], 0.004, veinMat, 18);
        addVessel([[-0.02, 1.17, 0.03], [side * 0.04, 1.17, 0.015], [side * 0.065, 1.17, -0.005]], 0.004, arteryMat, 14);
        addVessel([[0.02, 1.18, 0.01], [side * 0.045, 1.18, 0], [side * 0.066, 1.18, -0.01]], 0.0035, veinMat, 14);
        addVessel([[-0.018, 1.01, 0.035], [side * 0.045, 0.97, 0.035], [side * 0.075, 0.91, 0.025]], 0.006, arteryMat, 18);
        addVessel([[0.02, 1.01, 0.025], [side * 0.045, 0.97, 0.02], [side * 0.07, 0.91, 0.01]], 0.005, veinMat, 18);
      });
    }

    _buildParticlesAndScanner() {
      if (this.options.showParticles) {
        const count = this.options.compact ? 110 : 220;
        const positions = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const r = 0.35 + Math.random() * 0.95;
          positions[i * 3] = Math.cos(angle) * r;
          positions[i * 3 + 1] = Math.random() * 2.25;
          positions[i * 3 + 2] = Math.sin(angle) * r;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const pMat = new THREE.PointsMaterial({
          color: 0x54e6d2,
          size: 0.013,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        this.particles = new THREE.Points(pGeo, pMat);
        this.scene.add(this.particles);
      }

      if (this.options.showScanBeam) {
        const beamGeo = new THREE.RingGeometry(0.38, 0.43, 64);
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0x54e6d2,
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
        const hits = this.raycaster.intersectObjects(this.pickables, false).filter((hit) => this._isHitVisible(hit));
        const nextHover = hits.length ? this._organIdFromHit(hits[0]) : null;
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
        const hits = this.raycaster.intersectObjects(this.pickables, false).filter((hit) => this._isHitVisible(hit));
        if (hits.length) {
          const organId = this._organIdFromHit(hits[0]);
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
        brain: { target: [0, 1.985, -0.07], cam: [0, 2.045, 0.68] },
        head: { target: [0, 1.92, 0], cam: [0.25, 1.98, 1.05] },
        neck: { target: [0, 1.72, 0], cam: [0.25, 1.76, 1.05] },
        heart: { target: [0, 1.62, -0.1], cam: [0.2, 1.66, 0.57] },
        lungs: { target: [0, 1.59, -0.1], cam: [-0.28, 1.66, 1.05] },
        chest: { target: [0, 1.45, -0.04], cam: [0.22, 1.5, 1.31] },
        liver: { target: [-0.05, 1.25, -0.1], cam: [-0.36, 1.3, 0.84] },
        stomach: { target: [0.04, 1.23, -0.085], cam: [0.36, 1.28, 0.75] },
        pancreas: { target: [0, 1.17, -0.11], cam: [0.24, 1.2, 0.6] },
        gallbladder: { target: [-0.07, 1.19, -0.09], cam: [-0.28, 1.22, 0.69] },
        spleen: { target: [0.09, 1.22, -0.15], cam: [0.36, 1.25, 0.67] },
        intestines: { target: [0.025, 1.08, -0.07], cam: [0.22, 1.1, 0.58] },
        kidneys: { target: [0, 1.15, -0.11], cam: [0, 1.22, -1.25] },
        abdomen: { target: [0, 1.08, -0.05], cam: [0.2, 1.15, 1.3] },
        arms: { target: [0.28, 1.32, 0.02], cam: [0.95, 1.42, 1.15] },
        legs: { target: [0, 0.48, 0], cam: [0.35, 0.65, 1.65] },
        skeleton: { target: [0, 1.15, 0], cam: [0.4, 1.25, 2.95] }
      };

      const preset = presets[organId] || presets.chest;
      this.targetLookAt.set(...preset.target);
      this.targetCamPos.set(...preset.cam);
      this.isFocusing = true;

      if (this.controls) {
        this.controls.autoRotate = this.options.focusOnly && this.options.autoRotate;
      }

      // Dim body shell slightly for anatomical focus
      this.shellMeshes.forEach((item) => {
        item.solidMat.opacity = this.options.focusOnly ? 0 : organId === 'skeleton' ? 0.06 : 0.085;
        item.wireMat.opacity = this.options.focusOnly ? 0 : 0.045;
      });

      // Highlight selected organ & dim non-selected organs
      Object.entries(this.organMaterials).forEach(([id, mats]) => {
        const active = id === organId;
        mats.forEach((m) => {
          if ('emissiveIntensity' in m && !m.userData.preserveFocusEmissive) {
            m.emissiveIntensity = active ? 1.05 : 0.22;
          }
          m.opacity = active ? 0.98 : this.options.focusOnly ? 0 : id === 'skeleton' ? 0.2 : 0.45;
        });
      });
      this._applyHeartFocusLayerOpacity();
    }

    _applyHeartFocusLayerOpacity() {
      const skeleton = this.assetGroups.skeleton;
      if (!skeleton) return;
      const heartFocused = this.selectedOrgan === 'heart';
      skeleton.traverse((object) => {
        if (!object.isMesh) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          if (material.userData.anatomyLayerBaseOpacity === undefined) return;
          material.opacity = heartFocused ? 0.12 : material.userData.anatomyLayerBaseOpacity;
          material.depthWrite = heartFocused ? false : material.userData.anatomyLayerBaseDepthWrite;
          material.needsUpdate = true;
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
          const lub = Math.exp(-Math.pow((phase - 0.14) / 0.055, 2));
          const dub = 0.72 * Math.exp(-Math.pow((phase - 0.31) / 0.05, 2));
          const beat = 1 + 0.2 * lub + 0.14 * dub;
          const baseScale = this.heartCoreGroup.userData.baseScale;
          const basePosition = this.heartCoreGroup.userData.basePosition;
          const baseRotation = this.heartCoreGroup.userData.baseRotation;
          this.heartCoreGroup.scale.set(
            baseScale.x * beat,
            baseScale.y * beat,
            baseScale.z * beat
          );
          this.heartCoreGroup.position.set(
            basePosition.x,
            basePosition.y,
            basePosition.z + 0.018 * (lub + dub)
          );
          this.heartCoreGroup.rotation.set(
            baseRotation.x,
            baseRotation.y,
            baseRotation.z + 0.025 * (lub + dub)
          );
        }

        // Respiratory lung expansion/contraction (~15 breaths/min => 0.25 Hz)
        if (this.lungLobes && this.lungLobes.length) {
          const breath = 1 + Math.sin(t * Math.PI * 0.5) * 0.055;
          this.lungLobes.forEach((lobe) => {
            const baseScale = lobe.userData.baseScale;
            lobe.scale.set(
              baseScale.x * breath,
              baseScale.y * (1 + (breath - 1) * 0.5),
              baseScale.z * breath
            );
          });
        }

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
      } else if (this.heartCoreGroup) {
        this.heartCoreGroup.scale.copy(this.heartCoreGroup.userData.baseScale);
        this.heartCoreGroup.position.copy(this.heartCoreGroup.userData.basePosition);
        this.heartCoreGroup.rotation.copy(this.heartCoreGroup.userData.baseRotation);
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
