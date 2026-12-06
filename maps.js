'use strict';
/* ==================== 5 Detailed 3D Tactical Maps with Collision & Waypoints ==================== */
const MapSys = {
  group: null,
  colliders: [],   // { minX, maxX, minY, maxY, minZ, maxZ }
  wallMeshes: [],  // For raycasting bullet impacts & bot LOS
  spawns: { t1: [], t2: [], ffa: [] },
  waypoints: [],
  domZones: [],    // { id, label, x, z, owner: 0|1|2, prog: 0, ring }
  texCache: {},

  makeArchTex(kind, c1, c2) {
    const k = kind + c1 + c2;
    if (this.texCache[k]) return this.texCache[k];
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = c1; x.fillRect(0, 0, S, S);
    if (kind === 'grid') {
      x.strokeStyle = c2; x.lineWidth = 3;
      for (let i = 0; i <= S; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, S); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(S, i); x.stroke(); }
    } else if (kind === 'brick') {
      x.fillStyle = c2;
      for (let y = 0; y < S; y += 32) {
        x.fillRect(0, y, S, 3);
        const off = (y / 32) % 2 ? 32 : 0;
        for (let px = off; px < S; px += 64) x.fillRect(px, y, 3, 32);
      }
    } else if (kind === 'rib') {
      x.fillStyle = c2;
      for (let px = 0; px < S; px += 20) x.fillRect(px, 0, 8, S);
    } else if (kind === 'panel') {
      x.strokeStyle = c2; x.lineWidth = 4; x.strokeRect(8, 8, S - 16, S - 16);
      x.fillStyle = c2; x.fillRect(16, S / 2 - 4, S - 32, 8);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    this.texCache[k] = t; return t;
  },

  load(scene, mapId, modeId) {
    if (this.group) { scene.remove(this.group); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    this.group = new THREE.Group();
    this.colliders = []; this.wallMeshes = []; this.waypoints = []; this.domZones = [];

    const themes = {
      urban:      { sky: 0x8fb5d9, fog: 0x9bbbd8, sun: 0xfff3d6, sunI: 1.35, hemi: 0xbcd4ec, flr: ['#525866', '#414754', 'grid'], wall: ['#b8a898', '#8f7f6f', 'brick'], crate: ['#9e6b3b', '#6e4520', 'panel'], acc: 0xe07a5f },
      industrial: { sky: 0x4b5c6b, fog: 0x4f6170, sun: 0xffd7a8, sunI: 1.2,  hemi: 0x8ea4b8, flr: ['#3b4048', '#2a2e35', 'grid'], wall: ['#5c6670', '#3f4750', 'rib'],   crate: ['#c2410c', '#7c2d12', 'rib'],   acc: 0x0284c7 },
      desert:     { sky: 0xe6c38c, fog: 0xe3c28f, sun: 0xfff0c2, sunI: 1.55, hemi: 0xf5deb3, flr: ['#c9ab78', '#b0915e', 'grid'], wall: ['#d4b88c', '#a88a5e', 'brick'], crate: ['#7c5a38', '#523a22', 'panel'], acc: 0xb45309 },
      facility:   { sky: 0x0c1322, fog: 0x0e172a, sun: 0x7dd3fc, sunI: 0.95, hemi: 0x334155, flr: ['#1e293b', '#0f172a', 'grid'], wall: ['#334155', '#1e293b', 'panel'], crate: ['#0e7490', '#164e63', 'panel'], acc: 0x38bdf8 },
      arena:      { sky: 0x161d2e, fog: 0x182034, sun: 0xffffff, sunI: 1.3,  hemi: 0x94a3b8, flr: ['#273244', '#38bdf8', 'grid'], wall: ['#e2e8f0', '#94a3b8', 'panel'], crate: ['#f59e0b', '#b45309', 'panel'], acc: 0xf59e0b }
    };
    const th = themes[mapId] || themes.urban;
    scene.background = new THREE.Color(th.sky);
    scene.fog = new THREE.FogExp2(th.fog, mapId === 'facility' ? 0.018 : 0.0085);

    // Lighting
    const hemi = new THREE.HemisphereLight(th.hemi, 0x222630, 0.85); this.group.add(hemi);
    const sun = new THREE.DirectionalLight(th.sun, th.sunI);
    sun.position.set(28, 48, 22);
    if (SaveSys.data.settings.shadows && SaveSys.data.settings.graphics !== 'low') {
      sun.castShadow = true;
      sun.shadow.mapSize.set(SaveSys.data.settings.graphics === 'ultra' ? 2048 : 1024, SaveSys.data.settings.graphics === 'ultra' ? 2048 : 1024);
      const d = 52; sun.shadow.camera.left = -d; sun.shadow.camera.right = d; sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
    }
    this.group.add(sun);

    const flrTex = this.makeArchTex(th.flr[2], th.flr[0], th.flr[1]); flrTex.repeat.set(22, 22);
    const wallTex = this.makeArchTex(th.wall[2], th.wall[0], th.wall[1]);
    const crateTex = this.makeArchTex(th.crate[2], th.crate[0], th.crate[1]);
    const matFloor = new THREE.MeshStandardMaterial({ map: flrTex, roughness: 0.82, metalness: 0.1 });
    const matWall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.15 });
    const matCrate = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.6, metalness: 0.25 });
    const matAcc = new THREE.MeshStandardMaterial({ color: th.acc, roughness: 0.4, metalness: 0.4, emissive: mapId === 'facility' || mapId === 'arena' ? th.acc : 0x000000, emissiveIntensity: 0.35 });

    // Ground floor (92 x 72m tactical arena)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(96, 76), matFloor);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.group.add(floor);
    this.wallMeshes.push(floor);

    const addBox = (x, y, z, w, h, d, mat = matWall, shadow = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y + h / 2, z); m.receiveShadow = true; if (shadow) m.castShadow = true;
      this.group.add(m); this.wallMeshes.push(m);
      this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2 });
      return m;
    };

    // Perimeter boundary walls
    addBox(0, 0, -37, 94, 8, 2, matWall, false);
    addBox(0, 0,  37, 94, 8, 2, matWall, false);
    addBox(-47, 0, 0, 2, 8, 76, matWall, false);
    addBox( 47, 0, 0, 2, 8, 76, matWall, false);

    // Map-specific architectural layouts (3-lane tactical FPS design!)
    if (mapId === 'urban') {
      // Mid fountain/monument + 2 side café buildings + flank alleys
      addBox(0, 0, 0, 6, 1.4, 6, matAcc); addBox(0, 1.4, 0, 2.2, 3.8, 2.2, matWall);
      addBox(-18, 0, -14, 14, 6.5, 10, matWall); addBox(18, 0, 14, 14, 6.5, 10, matWall);
      addBox(-18, 0, 15, 10, 5.5, 8, matWall);   addBox(18, 0, -15, 10, 5.5, 8, matWall);
      addBox(-34, 0, 0, 3, 2.4, 12, matCrate);   addBox(34, 0, 0, 3, 2.4, 12, matCrate);
      addBox(-8, 0, -24, 8, 2.2, 2.5, matCrate); addBox(8, 0, 24, 8, 2.2, 2.5, matCrate);
      addBox(-10, 0, 6, 3.5, 1.8, 3.5, matCrate); addBox(10, 0, -6, 3.5, 1.8, 3.5, matCrate);
    } else if (mapId === 'industrial') {
      // Shipping containers angled across lanes
      addBox(0, 0, -8, 12, 3.6, 4, matCrate); addBox(0, 0, 8, 12, 3.6, 4, matAcc);
      addBox(-20, 0, 0, 4.2, 3.6, 14, matAcc); addBox(20, 0, 0, 4.2, 3.6, 14, matCrate);
      addBox(-28, 0, -20, 12, 5, 5, matWall); addBox(28, 0, 20, 12, 5, 5, matWall);
      addBox(-28, 0, 20, 10, 3.6, 4, matCrate); addBox(28, 0, -20, 10, 3.6, 4, matCrate);
      addBox(0, 0, -25, 16, 4.5, 3, matWall); addBox(0, 0, 25, 16, 4.5, 3, matWall);
    } else if (mapId === 'desert') {
      // Sandstone bunkers & long sniper sightlines
      addBox(0, 0, 0, 10, 3.2, 10, matWall); addBox(0, 3.2, 0, 6, 1.6, 6, matAcc);
      addBox(-22, 0, -16, 12, 5.5, 4, matWall); addBox(22, 0, 16, 12, 5.5, 4, matWall);
      addBox(-22, 0, 16, 4, 4.5, 12, matWall); addBox(22, 0, -16, 4, 4.5, 12, matWall);
      addBox(-12, 0, 0, 3, 2, 7, matCrate); addBox(12, 0, 0, 3, 2, 7, matCrate);
      addBox(-34, 0, -8, 6, 3, 3, matCrate); addBox(34, 0, 8, 6, 3, 3, matCrate);
    } else if (mapId === 'facility') {
      // Dark lab corridors + glowing reactor core in mid
      addBox(0, 0, 0, 5, 6, 5, matAcc);
      addBox(-16, 0, -12, 16, 6, 2.5, matWall); addBox(16, 0, 12, 16, 6, 2.5, matWall);
      addBox(-16, 0, 12, 16, 6, 2.5, matWall);  addBox(16, 0, -12, 16, 6, 2.5, matWall);
      addBox(-30, 0, 0, 3, 2.2, 10, matCrate);  addBox(30, 0, 0, 3, 2.2, 10, matCrate);
      addBox(0, 0, -24, 14, 2.4, 3, matCrate);  addBox(0, 0, 24, 14, 2.4, 3, matCrate);
      const pLight = new THREE.PointLight(0x38bdf8, 3.5, 42); pLight.position.set(0, 5, 0); this.group.add(pLight);
    } else { // Modern Arena (symmetrical esports layout)
      addBox(0, 0, 0, 4, 3.2, 12, matAcc);
      addBox(-14, 0, -14, 8, 3.5, 8, matWall); addBox(14, 0, 14, 8, 3.5, 8, matWall);
      addBox(-14, 0, 14, 8, 3.5, 8, matWall);  addBox(14, 0, -14, 8, 3.5, 8, matWall);
      addBox(-28, 0, 0, 3, 2.2, 12, matCrate); addBox(28, 0, 0, 3, 2.2, 12, matCrate);
      addBox(0, 0, -24, 14, 2.2, 3, matCrate); addBox(0, 0, 24, 14, 2.2, 3, matCrate);
    }

    // Spawns (guaranteed clear of all cover!)
    this.spawns.t1 = [[-40, -18], [-40, 0], [-40, 18], [-38, -28], [-38, 28]].map(([x, z]) => new THREE.Vector3(x, 0, z));
    this.spawns.t2 = [[ 40, -18], [ 40, 0], [ 40, 18], [ 38, -28], [ 38, 28]].map(([x, z]) => new THREE.Vector3(x, 0, z));
    this.spawns.ffa = [...this.spawns.t1, ...this.spawns.t2, new THREE.Vector3(0, 0, -31), new THREE.Vector3(0, 0, 31)];

    // Tactical Waypoints for Fair Bot Navigation
    const rawWps = [
      [-36, -24], [-36, 0], [-36, 24], [-22, -28], [-22, 0], [-22, 28],
      [-8, -18], [-8, 18], [0, -30], [0, -14], [0, 14], [0, 30],
      [8, -18], [8, 18], [22, -28], [22, 0], [22, 28], [36, -24], [36, 0], [36, 24]
    ];
    for (const [wx, wz] of rawWps) {
      if (!this.pointBlocked(wx, wz, 1.0)) this.waypoints.push(new THREE.Vector3(wx, 0, wz));
    }

    // Domination Zones A, B, C
    if (modeId === 'dom') {
      const pts = [{ id: 'A', x: -24, z: -26 }, { id: 'B', x: 0, z: 16 }, { id: 'C', x: 24, z: 26 }];
      for (const p of pts) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(3.2, 3.7, 32),
          new THREE.MeshBasicMaterial({ color: 0x94a3b8, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
        );
        ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.08, p.z);
        this.group.add(ring);
        this.domZones.push({ id: p.id, x: p.x, z: p.z, owner: 0, prog: 0, ring });
      }
    }

    scene.add(this.group);
  },

  pointBlocked(x, z, r = 0.55, yMin = 0, yMax = 1.7) {
    for (const b of this.colliders) {
      if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ && yMax > b.minY && yMin < b.maxY) return true;
    }
    return false;
  }
};
