/* ============================================================================
   VOLUMETRIC 3D GAME STUDIO DIORAMA ENGINE (studio-3d.js)
   Built per volumetric-3d-web-game-dev skill:
   - Multi-strata 3D Akihabara urban exhibition pedestal + street trees & shops
   - Expanding 3D Studio Floorplan (Lv.1 4-seat -> Lv.2 6-seat -> Lv.3 8-seat)
   - Extruded 3D auto-cutaway walls with recessed glowing windows & timber posts
   - 3D Kenney workstation pods, break lounge props, central 3D Hologram Dev Core,
     arcing 3D stat/bug orbs, and skeletal-animated 3D developers!
   ============================================================================ */
(function () {
  'use strict';

  const THREE = window.THREE;
  const { GLTFLoader, SkeletonUtils } = window.THREE_ADDONS;
  const ISO_ELEV = Math.atan(1 / Math.sqrt(2));

  function b64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function makeWoodFloorTexture(isLounge = false) {
    const cvs = document.createElement('canvas');
    cvs.width = 256;
    cvs.height = 256;
    const ctx = cvs.getContext('2d');
    if (isLounge) {
      ctx.fillStyle = '#fff9ee';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#f3d7ba';
      for (let y = 0; y < 256; y += 64) {
        for (let x = 0; x < 256; x += 64) {
          if (((x + y) / 64) % 2 === 0) ctx.fillRect(x, y, 64, 64);
        }
      }
    } else {
      ctx.fillStyle = '#e4ad6d';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#b87e3f';
      for (let x = 0; x < 256; x += 32) {
        ctx.fillRect(x, 0, 3, 256);
        ctx.fillRect(x + 3, (x * 3) % 256, 29, 3);
      }
      ctx.fillStyle = 'rgba(255, 248, 225, 0.16)';
      ctx.fillRect(10, 0, 14, 256);
      ctx.fillRect(138, 0, 14, 256);
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  /* Workstation seat coordinates for up to 8 seats + Break Lounge waypoints */
  const SEAT_SLOTS = [
    { x: -1.65, z: -1.35, rot: 0 },
    { x: 0.0, z: -1.35, rot: 0 },
    { x: -1.65, z: 0.35, rot: 0 },
    { x: 0.0, z: 0.35, rot: 0 },
    { x: -1.65, z: 2.0, rot: 0 },
    { x: 0.0, z: 2.0, rot: 0 },
    { x: -3.05, z: -0.5, rot: Math.PI / 2 },
    { x: -3.05, z: 1.25, rot: Math.PI / 2 }
  ];

  const LOUNGE_SPOTS = [
    { x: 2.05, z: -1.55, rot: Math.PI },
    { x: 2.15, z: 0.1, rot: -Math.PI / 2 },
    { x: 2.05, z: 1.65, rot: 0 }
  ];

  class StudioDiorama3D {
    constructor() {
      this.templates = {};
      this.ready = false;
      this.pixelMode = false;

      this.canvas = document.getElementById('studio-webgl');
      this.overlay = document.getElementById('studio-overlay');
      this.octx = this.overlay ? this.overlay.getContext('2d') : null;

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#9cd7ff');
      this.scene.fog = new THREE.FogExp2('#b5e2ff', 0.013);

      this.frustumSize = 11.2;
      this.camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.5, 90);
      this.yawStep = 0;
      this.currentYaw = Math.PI / 4;
      this.targetYaw = Math.PI / 4;
      this.currentZoom = 1.0;
      this.targetZoom = 1.0;
      this.camDist = 25;

      this._setupLights();

      this.worldGroup = new THREE.Group();
      this.propsGroup = new THREE.Group();
      this.actorGroup = new THREE.Group();
      this.orbGroup = new THREE.Group();
      this.scene.add(this.worldGroup, this.propsGroup, this.actorGroup, this.orbGroup);

      this.cutawayWalls = [];
      this.holoCore = null;
      this.seatCoords = SEAT_SLOTS;
      this.loungeCoords = LOUNGE_SPOTS;

      window.addEventListener('resize', () => this.resize());
      this.resize();
    }

    _setupLights() {
      const hemi = new THREE.HemisphereLight('#fff9eb', '#75915d', 1.12);
      this.scene.add(hemi);

      const sun = new THREE.DirectionalLight('#fff1d6', 2.65);
      sun.position.set(11, 18, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 48;
      const d = 11.5;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.022;
      this.scene.add(sun);

      const rim = new THREE.DirectionalLight('#9ed8ff', 0.65);
      rim.position.set(-10, 9, -11);
      this.scene.add(rim);
    }

    async initModels() {
      if (this.ready) return;
      const pack = window.STUDIO_GLB_B64 || {};
      const loader = new GLTFLoader();
      const keys = Object.keys(pack);

      await Promise.all(
        keys.map(
          (k) =>
            new Promise((resolve) => {
              try {
                loader.parse(
                  b64ToArrayBuffer(pack[k]),
                  '',
                  (gltf) => {
                    gltf.scene.traverse((n) => {
                      if (n.isMesh) {
                        n.castShadow = true;
                        n.receiveShadow = true;
                        const mats = Array.isArray(n.material) ? n.material : [n.material];
                        mats.forEach((m) => {
                          if (!m) return;
                          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
                          if (typeof m.roughness === 'number') m.roughness = Math.max(0.5, m.roughness);
                          if (typeof m.metalness === 'number') m.metalness = Math.min(0.3, m.metalness);
                        });
                      }
                    });
                    const box = new THREE.Box3().setFromObject(gltf.scene);
                    const size = new THREE.Vector3();
                    const center = new THREE.Vector3();
                    box.getSize(size);
                    box.getCenter(center);
                    this.templates[k] = {
                      scene: gltf.scene,
                      animations: gltf.animations || [],
                      size,
                      center,
                      minY: box.min.y
                    };
                    resolve();
                  },
                  () => resolve()
                );
              } catch (_e) {
                resolve();
              }
            })
        )
      );
      this.ready = true;
    }

    spawnProp(key, targetSpan = 0.85, opts = {}) {
      const tpl = this.templates[key];
      if (!tpl) return new THREE.Group();

      const clone = tpl.scene.clone(true);
      if (opts.goldCoat) {
        const goldMat = new THREE.MeshStandardMaterial({
          color: '#ffd242',
          roughness: 0.24,
          metalness: 0.74
        });
        clone.traverse((n) => { if (n.isMesh) n.material = goldMat; });
      }

      const maxHoriz = Math.max(0.01, tpl.size.x, tpl.size.z);
      const maxHeight = opts.maxHeight || targetSpan * 1.45;
      const scale = opts.fitHeight
        ? targetSpan / Math.max(0.01, tpl.size.y)
        : Math.min(targetSpan / maxHoriz, maxHeight / Math.max(0.01, tpl.size.y));

      clone.scale.setScalar(scale);
      clone.position.set(-tpl.center.x * scale, -tpl.minY * scale, -tpl.center.z * scale);

      const wrap = new THREE.Group();
      wrap.add(clone);
      if (opts.rotY) wrap.rotation.y = opts.rotY;
      if (opts.x || opts.y || opts.z) wrap.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
      return wrap;
    }

    spawnDeveloperActor(modelKey, badgeColor = '#2f96e8', isGoldMascot = false) {
      const tpl = this.templates[modelKey] || this.templates.char_male;
      const root = new THREE.Group();
      if (!tpl) return { root, mixer: null, play: () => {} };

      const skinned = SkeletonUtils.clone(tpl.scene);
      if (isGoldMascot) {
        const gMat = new THREE.MeshStandardMaterial({ color: '#ffd242', roughness: 0.26, metalness: 0.7 });
        skinned.traverse((n) => { if (n.isMesh) n.material = gMat; });
      }
      skinned.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });

      const scale = 0.72 / Math.max(0.1, tpl.size.y);
      skinned.scale.setScalar(scale);
      skinned.position.set(-tpl.center.x * scale, -tpl.minY * scale, -tpl.center.z * scale);
      root.add(skinned);

      const ringGeo = new THREE.RingGeometry(0.17, 0.25, 20);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: badgeColor, transparent: true, opacity: 0.85 })
      );
      ring.position.y = 0.02;
      root.add(ring);

      const mixer = new THREE.AnimationMixer(skinned);
      const actions = {};
      tpl.animations.forEach((clip) => {
        actions[clip.name] = mixer.clipAction(clip);
      });
      let cur = '';
      const play = (name) => {
        if (cur === name || !actions[name]) return;
        if (cur && actions[cur]) actions[cur].fadeOut(0.15);
        actions[name].reset().fadeIn(0.15).play();
        cur = name;
      };
      if (actions.idle) play('idle');
      return { root, mixer, play };
    }

    setPixelMode(on) {
      this.pixelMode = Boolean(on);
      const frame = document.getElementById('viewport-frame');
      if (frame) frame.classList.toggle('is-pixel-mode', this.pixelMode);
      this.resize();
    }

    rotateCamera(stepDelta = 1) {
      this.yawStep = (this.yawStep + stepDelta + 4) % 4;
      this.targetYaw = Math.PI / 4 + this.yawStep * (Math.PI / 2);
    }

    toggleZoom() {
      this.targetZoom = this.targetZoom > 1.05 ? 1.0 : 1.26;
      return this.targetZoom;
    }

    resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(190, Math.floor(rect.height));

      const dpr = this.pixelMode ? 0.42 : Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h, false);

      const aspect = w / h;
      this.camera.left = (-this.frustumSize * aspect) / 2;
      this.camera.right = (this.frustumSize * aspect) / 2;
      this.camera.top = this.frustumSize / 2;
      this.camera.bottom = -this.frustumSize / 2;
      this.camera.updateProjectionMatrix();

      if (this.overlay) {
        const odpr = Math.min(window.devicePixelRatio || 1, 2);
        this.overlay.width = Math.floor(w * odpr);
        this.overlay.height = Math.floor(h * odpr);
      }
    }

    projectToOverlay(wx, wy, wz) {
      if (!this.overlay) return { x: 0, y: 0 };
      const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
      return {
        x: (v.x * 0.5 + 0.5) * this.overlay.width,
        y: (-v.y * 0.5 + 0.5) * this.overlay.height
      };
    }

    /* ========================================================================
       BUILD 3D VOLUMETRIC GAME STUDIO OFFICE DIORAMA
       ======================================================================== */
    buildStudioOffice(officeTier, unlockedPropIds, trophyCount) {
      this._clearGroup(this.worldGroup);
      this._clearGroup(this.propsGroup);
      this.cutawayWalls = [];

      const maxSeats = officeTier === 1 ? 4 : (officeTier === 2 ? 6 : 8);
      const roomW = officeTier >= 3 ? 8.1 : (officeTier === 2 ? 7.1 : 6.5);
      const roomD = officeTier >= 2 ? 6.8 : 5.6;

      // 1. Thick Multi-Strata 3D Urban Exhibition Pedestal
      const baseW = 11.4;
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(baseW, 0.34, baseW),
        new THREE.MeshStandardMaterial({ color: '#382010', roughness: 0.76 })
      );
      frame.position.y = -0.78;
      frame.receiveShadow = true;
      this.worldGroup.add(frame);

      const earth = new THREE.Mesh(
        new THREE.BoxGeometry(baseW - 0.32, 0.42, baseW - 0.32),
        new THREE.MeshStandardMaterial({ color: '#785235', roughness: 0.88 })
      );
      earth.position.y = -0.42;
      earth.receiveShadow = true;
      this.worldGroup.add(earth);

      const grass = new THREE.Mesh(
        new THREE.BoxGeometry(baseW - 0.46, 0.18, baseW - 0.46),
        new THREE.MeshStandardMaterial({ color: '#68bd4d', roughness: 0.85 })
      );
      grass.position.y = -0.15;
      grass.receiveShadow = true;
      this.worldGroup.add(grass);

      // Akihabara Front Asphalt & Sidewalk Promenade
      const street = new THREE.Mesh(
        new THREE.BoxGeometry(baseW - 0.5, 0.06, 1.35),
        new THREE.MeshStandardMaterial({ color: '#606b78', roughness: 0.82 })
      );
      street.position.set(0, -0.04, 4.45);
      street.receiveShadow = true;
      this.worldGroup.add(street);

      // 2. Raised 3D Office Architectural Slab + Main Oak Floor + Break Lounge Floor
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(roomW + 0.46, 0.18, roomD + 0.46),
        new THREE.MeshStandardMaterial({ color: officeTier === 3 ? '#6d7a88' : '#855831', roughness: 0.76 })
      );
      plinth.position.y = -0.06;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      this.worldGroup.add(plinth);

      const oakFloor = new THREE.Mesh(
        new THREE.BoxGeometry(roomW, 0.06, roomD),
        new THREE.MeshStandardMaterial({ map: makeWoodFloorTexture(false), roughness: 0.7 })
      );
      oakFloor.position.y = 0.02;
      oakFloor.receiveShadow = true;
      this.worldGroup.add(oakFloor);

      // Dedicated Break & R&D Lounge Checkerboard Zone on East Side (+X)
      const loungeFloor = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.068, roomD - 0.25),
        new THREE.MeshStandardMaterial({ map: makeWoodFloorTexture(true), roughness: 0.68 })
      );
      loungeFloor.position.set(roomW / 2 - 1.15, 0.025, 0);
      loungeFloor.receiveShadow = true;
      this.worldGroup.add(loungeFloor);

      // 3. Extruded 3D Auto-Cutaway Walls with Recessed Glowing Windows
      this._buildOfficeWalls(roomW + 0.26, roomD + 0.26, officeTier);

      // 4. Backdrop Exterior Trees & Neighboring Akihabara Game Shop (Zero Foreground Obstruction!)
      [[-4.5, -4.5], [-1.7, -4.65], [1.9, -4.65], [4.5, -4.5]].forEach(([tx, tz], i) => {
        const key = i % 2 === 0 ? 'tree_round' : 'tree_oak';
        this.worldGroup.add(this.spawnProp(key, 1.12, { maxHeight: 1.48, x: tx, y: -0.05, z: tz, rotY: i }));
      });
      this.worldGroup.add(this.spawnProp('building_shop', 1.45, { maxHeight: 1.65, x: -4.85, y: -0.04, z: -2.2, rotY: Math.PI / 2 }));
      this.worldGroup.add(this.spawnProp('lantern', 0.34, { maxHeight: 0.54, x: -1.2, y: -0.03, z: roomD / 2 + 0.55 }));
      this.worldGroup.add(this.spawnProp('lantern', 0.34, { maxHeight: 0.54, x: 1.2, y: -0.03, z: roomD / 2 + 0.55 }));

      // 5. 3D Developer Workstation Pods (4, 6, or 8 Seats!)
      const rugMat = new THREE.MeshStandardMaterial({ color: '#7cc6f2', roughness: 0.8 });
      for (let i = 0; i < maxSeats; i++) {
        const sl = SEAT_SLOTS[i];
        const pod = new THREE.Group();
        pod.position.set(sl.x, 0.055, sl.z);
        pod.rotation.y = sl.rot;

        const rug = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.03, 1.12), rugMat);
        rug.receiveShadow = true;
        pod.add(rug);

        pod.add(this.spawnProp('desk', 0.88, { maxHeight: 0.58, z: -0.14 }));
        pod.add(this.spawnProp('pc_screen', 0.42, { maxHeight: 0.38, x: -0.08, y: 0.42, z: -0.18 }));
        pod.add(this.spawnProp('lamp_table', 0.26, { maxHeight: 0.32, x: 0.25, y: 0.42, z: -0.18 }));
        pod.add(this.spawnProp('chair_desk', 0.46, { maxHeight: 0.55, z: 0.28, rotY: Math.PI }));
        this.propsGroup.add(pod);
      }

      // 6. Central Glowing 3D Hologram Project Core (placed cleanly in open R&D plaza!)
      const coreRoot = new THREE.Group();
      coreRoot.position.set(1.38, 0.06, 0.85);
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.42, 0.16, 16),
        new THREE.MeshStandardMaterial({ color: '#3b4856', roughness: 0.4, metalness: 0.4 })
      );
      ped.position.y = 0.08;
      ped.castShadow = true;
      coreRoot.add(ped);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshStandardMaterial({
          color: '#38b6ff',
          emissive: '#1c7ed6',
          emissiveIntensity: 0.75,
          roughness: 0.18,
          metalness: 0.3
        })
      );
      crystal.position.y = 0.52;
      coreRoot.add(crystal);
      this.holoCore = crystal;
      this.propsGroup.add(coreRoot);

      // 7. Break Lounge & Unlocked Studio Facility Props along East Zone (+X)
      const eastX = roomW / 2 - 0.75;
      if (unlockedPropIds.includes('up_vending')) {
        this.propsGroup.add(this.spawnProp('vending', 0.68, { maxHeight: 0.96, x: eastX - 0.15, y: 0.06, z: -1.45, rotY: -Math.PI * 0.25 }));
      }
      if (unlockedPropIds.includes('up_books')) {
        this.propsGroup.add(this.spawnProp('bookcase', 0.92, { maxHeight: 0.92, x: eastX - 0.85, y: 0.06, z: -roomD / 2 + 0.38 }));
      }
      if (unlockedPropIds.includes('up_sofa')) {
        this.propsGroup.add(this.spawnProp('sofa', 0.86, { maxHeight: 0.62, x: eastX, y: 0.06, z: -0.65, rotY: -Math.PI / 2 }));
      }
      if (unlockedPropIds.includes('up_arcade')) {
        this.propsGroup.add(this.spawnProp('arcade', 0.64, { maxHeight: 0.92, x: eastX, y: 0.06, z: 0.55, rotY: -Math.PI / 2 }));
      }
      if (unlockedPropIds.includes('up_claw')) {
        this.propsGroup.add(this.spawnProp('claw_machine', 0.64, { maxHeight: 0.92, x: eastX, y: 0.06, z: 1.55, rotY: -Math.PI / 2 }));
      }
      if (unlockedPropIds.includes('up_trophy') || trophyCount > 0) {
        const trGroup = new THREE.Group();
        trGroup.position.set(0.95, 0.06, -roomD / 2 + 0.55);
        trGroup.add(this.spawnProp('display_bakery', 0.85, { maxHeight: 0.72 }));
        const goldBot = this.spawnProp('char_vip', 0.52, { y: 0.48, fitHeight: true, goldCoat: true });
        trGroup.add(goldBot);
        this.propsGroup.add(trGroup);
      }

      this.propsGroup.add(this.spawnProp('potted_plant', 0.42, { maxHeight: 0.55, x: roomW / 2 - 0.45, y: 0.06, z: roomD / 2 - 0.45 }));
      this.propsGroup.add(this.spawnProp('potted_plant', 0.42, { maxHeight: 0.55, x: -roomW / 2 + 0.45, y: 0.06, z: -roomD / 2 + 0.45 }));
    }

    _buildOfficeWalls(spanW, spanD, officeTier) {
      const halfW = spanW / 2 - 0.1;
      const halfD = spanD / 2 - 0.1;
      const wallH = 1.48;
      const thick = 0.24;
      const wallMat = new THREE.MeshStandardMaterial({
        color: officeTier === 3 ? '#f2f6fc' : '#fbf2df',
        roughness: 0.76
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: officeTier === 3 ? '#3b5bdb' : '#5c361a',
        roughness: 0.65
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#bdeaff',
        emissive: '#fff2cc',
        emissiveIntensity: 0.35,
        roughness: 0.18
      });

      const sides = [
        { nx: 0, nz: -1, x: 0, z: -halfD, len: spanW, rotY: 0, frontDoor: false },
        { nx: 0, nz: 1, x: 0, z: halfD, len: spanW, rotY: 0, frontDoor: true },
        { nx: -1, nz: 0, x: -halfW, z: 0, len: spanD, rotY: Math.PI / 2, frontDoor: false },
        { nx: 1, nz: 0, x: halfW, z: 0, len: spanD, rotY: Math.PI / 2, frontDoor: false }
      ];

      sides.forEach((sd) => {
        const pivot = new THREE.Group();
        pivot.position.set(sd.x, 0.02, sd.z);
        pivot.rotation.y = sd.rotY;

        if (sd.frontDoor) {
          const seg = (sd.len - 1.6) / 2;
          [-1, 1].forEach((dir) => {
            const cx = dir * (seg / 2 + 0.8);
            const body = new THREE.Mesh(new THREE.BoxGeometry(seg, wallH, thick), wallMat);
            body.position.set(cx, wallH / 2, 0);
            body.castShadow = true;
            body.receiveShadow = true;
            pivot.add(body);

            const cap = new THREE.Mesh(new THREE.BoxGeometry(seg + 0.04, 0.12, thick + 0.08), trimMat);
            cap.position.set(cx, wallH + 0.05, 0);
            pivot.add(cap);
          });
        } else {
          const body = new THREE.Mesh(new THREE.BoxGeometry(sd.len, wallH, thick), wallMat);
          body.position.set(0, wallH / 2, 0);
          body.castShadow = true;
          body.receiveShadow = true;
          pivot.add(body);

          const cap = new THREE.Mesh(new THREE.BoxGeometry(sd.len + 0.08, 0.13, thick + 0.08), trimMat);
          cap.position.set(0, wallH + 0.05, 0);
          pivot.add(cap);

          [-2.0, 0, 2.0].forEach((wx) => {
            if (Math.abs(wx) > sd.len / 2 - 0.7) return;
            const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.64, thick + 0.06), trimMat);
            frame.position.set(wx, 0.88, 0);
            pivot.add(frame);
            const pane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, thick + 0.08), glassMat);
            pane.position.set(wx, 0.88, 0);
            pivot.add(pane);
          });
        }

        this.worldGroup.add(pivot);
        this.cutawayWalls.push({ pivot, normal: new THREE.Vector3(sd.nx, 0, sd.nz), curScale: 1 });
      });
    }

    spawnDevOrb(fromX, fromZ, colorHex = '#2f96e8', isBug = false) {
      const geo = isBug
        ? new THREE.DodecahedronGeometry(0.14, 0)
        : new THREE.SphereGeometry(0.12, 10, 10);
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.65
      });
      const orb = new THREE.Mesh(geo, mat);
      orb.position.set(fromX, 0.65, fromZ);
      orb.userData = {
        sx: fromX,
        sz: fromZ,
        tx: 1.38,
        tz: 0.85,
        t: 0
      };
      this.orbGroup.add(orb);
    }

    renderFrame(dt, nowSec, hudData) {
      const damp = 1 - Math.exp(-9 * dt);
      let diff = this.targetYaw - this.currentYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.currentYaw += diff * damp;
      this.currentZoom += (this.targetZoom - this.currentZoom) * damp;

      const horiz = Math.cos(ISO_ELEV) * this.camDist;
      this.camera.position.set(
        Math.sin(this.currentYaw) * horiz,
        Math.sin(ISO_ELEV) * this.camDist,
        Math.cos(this.currentYaw) * horiz
      );
      this.camera.lookAt(0, 0.05, 0);
      this.camera.zoom = this.currentZoom;
      this.camera.updateProjectionMatrix();

      const camHoriz = new THREE.Vector3(Math.sin(this.currentYaw), 0, Math.cos(this.currentYaw));
      this.cutawayWalls.forEach((cw) => {
        const goal = cw.normal.dot(camHoriz) > 0.12 ? 0.14 : 1.0;
        cw.curScale += (goal - cw.curScale) * damp;
        cw.pivot.scale.y = cw.curScale;
      });

      if (this.holoCore) {
        this.holoCore.visible = Boolean(hudData.hasActiveJob);
        if (this.holoCore.visible) {
          this.holoCore.rotation.y = nowSec * 2.2;
          this.holoCore.position.y = 0.54 + Math.sin(nowSec * 3.5) * 0.08;
        }
      }

      // Arcing 3D Stat Orbs flying from developer monitors into the Hologram Dev Core!
      for (let i = this.orbGroup.children.length - 1; i >= 0; i--) {
        const o = this.orbGroup.children[i];
        o.userData.t += dt * 1.9;
        const p = Math.min(1, o.userData.t);
        o.position.x = o.userData.sx + (o.userData.tx - o.userData.sx) * p;
        o.position.z = o.userData.sz + (o.userData.tz - o.userData.sz) * p;
        o.position.y = 0.6 + Math.sin(p * Math.PI) * 1.15;
        o.scale.setScalar(1 - p * 0.35);
        if (p >= 1) this.orbGroup.remove(o);
      }

      this.renderer.render(this.scene, this.camera);
      this._drawOverlay(hudData);
    }

    _drawOverlay(hudData) {
      if (!this.octx || !this.overlay) return;
      const ctx = this.octx;
      const w = this.overlay.width;
      const h = this.overlay.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, w, h);

      const drawPill = (sx, sy, text, bg, fg) => {
        ctx.save();
        ctx.font = `800 ${Math.round(11.5 * dpr)}px "Inter", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif`;
        const tw = Math.ceil(ctx.measureText(text).width);
        const pw = tw + Math.round(11 * dpr);
        const ph = Math.round(19 * dpr);
        const x = Math.round(sx - pw / 2);
        const y = Math.round(sy - ph / 2);
        ctx.fillStyle = '#361c04';
        ctx.fillRect(x - 2, y - 2, pw + 4, ph + 4);
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, pw, ph);
        ctx.fillStyle = fg;
        ctx.fillText(text, x + Math.round(5.5 * dpr), y + Math.round(14 * dpr));
        ctx.restore();
      };

      // Developer Nameplates + Mini Stamina Bars
      if (hudData.staffTags) {
        hudData.staffTags.forEach((st) => {
          const sp = this.projectToOverlay(st.x, 1.02, st.z);
          const bw = Math.round(44 * dpr);
          const bh = Math.round(5 * dpr);
          ctx.fillStyle = '#26170b';
          ctx.fillRect(sp.x - bw / 2 - 1, sp.y + 8 * dpr, bw + 2, bh + 2);
          ctx.fillStyle = st.stamPct < 0.28 ? '#ef5744' : '#45bf43';
          ctx.fillRect(sp.x - bw / 2, sp.y + 8 * dpr + 1, Math.max(2, Math.round(bw * st.stamPct)), bh);

          if (st.emote) {
            drawPill(sp.x, sp.y - 6 * dpr, st.emote, '#fff9e6', '#26170b');
          }
        });
      }

      if (hudData.floaters) {
        hudData.floaters.forEach((fl) => {
          const fp = this.projectToOverlay(fl.x, fl.y, fl.z);
          drawPill(fp.x, fp.y, fl.text, fl.bg, fl.fg);
        });
      }
    }

    _clearGroup(grp) {
      while (grp.children.length > 0) grp.remove(grp.children[0]);
    }
  }

  window.StudioDiorama3D = StudioDiorama3D;
})();
