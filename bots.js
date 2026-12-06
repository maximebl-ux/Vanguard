'use strict';
/* ==================== Fair, Intelligent Bot AI System ==================== */
const BotSys = {
  bots: [],
  group: null,
  ray: null,

  init(scene) {
    this.ray = new THREE.Raycaster();
    if (this.group) scene.remove(this.group);
    this.group = new THREE.Group();
    scene.add(this.group);
    this.bots = [];
  },

  populate(modeId, diffKey, count = 8) {
    this.bots.forEach(b => this.group.remove(b.mesh));
    this.bots = [];
    const diff = BOT_DIFFS[diffKey] || BOT_DIFFS.normal;
    const mode = MODES.find(m => m.id === modeId) || MODES[0];
    const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
    const total = modeId === 'range' ? 6 : count;

    for (let i = 0; i < total; i++) {
      // In team modes: Player is Team 1, so split bots evenly (one extra on Team 2 to match player)
      const team = mode.teams ? (i % 2 === 1 ? 1 : 2) : (i + 2);
      const wepIds = ['vx47', 'm4c', 'mp9', 'mk14', 'sg12'];
      const bot = {
        id: 'bot_' + i, name: names[i % names.length], team, isPlayer: false,
        diff, weaponId: wepIds[i % wepIds.length],
        pos: new THREE.Vector3(), yaw: 0, hp: 100, maxHp: 100, alive: true, respawnT: 0,
        kills: 0, deaths: 0, ammo: 30, reloadT: 0, fireCd: 0, reactT: 0,
        wp: null, stuckT: 0, lastPos: new THREE.Vector3(), strafeDir: Math.random() < 0.5 ? 1 : -1, strafeT: 1.2, hitFlash: 0,
        mesh: null, headMesh: null, bodyMesh: null
      };
      bot.mesh = this.buildBotMesh(bot, team === 1);
      this.group.add(bot.mesh);
      this.spawnBot(bot);
      this.bots.push(bot);
    }
  },

  buildBotMesh(bot, isAlly) {
    const g = new THREE.Group();
    const col = isAlly ? 0x0ea5e9 : 0xef4444;
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.6, metalness: 0.35 });
    const trimMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.4, emissive: col, emissiveIntensity: 0.25 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 });
    const visorMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8 });

    // Legs & Torso
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.26, 0.38), armorMat);
    body.position.y = 0.66; body.castShadow = true; body.userData = { bot, head: false }; g.add(body);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.42), trimMat);
    chest.position.y = 1.02; chest.userData = { bot, head: false }; g.add(chest);
    // Head hitbox
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), headMat);
    head.position.y = 1.54; head.castShadow = true; head.userData = { bot, head: true }; g.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.06), visorMat);
    visor.position.set(0, 1.56, -0.18); g.add(visor);
    // Rifle visual
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.62), new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7 }));
    gun.position.set(0.34, 1.05, -0.32); g.add(gun);

    bot.bodyMesh = body; bot.headMesh = head; bot.armorMat = armorMat;
    return g;
  },

  spawnBot(b) {
    const pool = Game.modeId === 'ffa' ? MapSys.spawns.ffa : (b.team === 1 ? MapSys.spawns.t1 : MapSys.spawns.t2);
    const sp = pool[Math.floor(Math.random() * pool.length)] || new THREE.Vector3(0, 0, 0);
    b.pos.set(sp.x + (Math.random() - 0.5) * 3, 0, sp.z + (Math.random() - 0.5) * 3);
    b.hp = b.maxHp; b.alive = true; b.respawnT = 0; b.ammo = WEAPONS[b.weaponId].mag; b.reloadT = 0; b.reactT = b.diff.react;
    b.mesh.visible = true; b.mesh.position.copy(b.pos);
    b.wp = this.pickWaypoint(b);
  },

  pickWaypoint(b) {
    if (Game.modeId === 'dom' && MapSys.domZones.length && Math.random() < 0.7) {
      const z = MapSys.domZones.find(p => p.owner !== b.team) || MapSys.domZones[Math.floor(Math.random() * MapSys.domZones.length)];
      return new THREE.Vector3(z.x + (Math.random() - 0.5) * 4, 0, z.z + (Math.random() - 0.5) * 4);
    }
    return MapSys.waypoints[Math.floor(Math.random() * MapSys.waypoints.length)] || new THREE.Vector3(0, 0, 0);
  },

  hasLineOfSight(from, to) {
    const a = new THREE.Vector3(from.x, 1.5, from.z), b = new THREE.Vector3(to.x, 1.4, to.z);
    const dir = b.clone().sub(a), d = dir.length();
    if (d < 0.1) return true;
    this.ray.set(a, dir.divideScalar(d)); this.ray.far = d;
    return this.ray.intersectObjects(MapSys.wallMeshes, false).length === 0;
  },

  raycastHit(ray, maxDist, shooterTeam) {
    const targets = [];
    for (const b of this.bots) {
      if (!b.alive) continue;
      if (Game.mode.teams && b.team === shooterTeam) continue;
      targets.push(b.headMesh, b.bodyMesh);
    }
    const hits = ray.intersectObjects(targets, false);
    if (!hits.length || hits[0].distance > maxDist) return null;
    const h = hits[0];
    return { bot: h.object.userData.bot, head: !!h.object.userData.head, point: h.point, dist: h.distance };
  },

  damageBot(bot, dmg, info) {
    if (!bot.alive) return;
    bot.hp -= dmg; bot.hitFlash = 0.1;
    if (bot.hp <= 0) {
      bot.alive = false; bot.mesh.visible = false; bot.deaths++;
      bot.respawnT = Game.modeId === 'elim' ? 999 : 3.5;
      UI.addKillFeed(info.name, bot.name, info.head);
      if (info.isPlayer) {
        Player.matchStats.kills++; SaveSys.data.stats.kills++;
        if (info.head) { Player.matchStats.headshots++; SaveSys.data.stats.headshots++; }
        const ws = SaveSys.data.weaponStats[info.weaponId] || { kills: 0, headshots: 0 };
        ws.kills++; if (info.head) ws.headshots++;
        SaveSys.data.weaponStats[info.weaponId] = ws;
        AudioSys.kill();
        UI.showBanner(info.head ? `HEADSHOT +${bot.name}` : `ELIMINATED ${bot.name}`, 1.2);
        Game.onPlayerKill(info.head);
      } else if (info.bot) {
        info.bot.kills++;
      }
      if (Game.modeId === 'tdm') {
        if (info.team === 1) Game.scores.t1++; else Game.scores.t2++;
      }
    }
  },

  update(dt) {
    for (const b of this.bots) {
      if (!b.alive) {
        b.respawnT -= dt;
        if (b.respawnT <= 0 && Game.modeId !== 'elim') this.spawnBot(b);
        continue;
      }
      if (b.hitFlash > 0) { b.hitFlash -= dt; b.armorMat.emissive.setHex(b.hitFlash > 0 ? 0xffffff : 0x000000); }
      if (b.reloadT > 0) { b.reloadT -= dt; if (b.reloadT <= 0) b.ammo = WEAPONS[b.weaponId].mag; }
      b.fireCd = Math.max(0, b.fireCd - dt);

      // Find nearest VISIBLE opponent (strictly line-of-sight — no wallhacks!)
      let target = null, bestD = 54;
      const consider = (cand, pos, team) => {
        if (Game.mode.teams && team === b.team) return;
        const d = b.pos.distanceTo(pos);
        if (d < bestD && this.hasLineOfSight(b.pos, pos)) { bestD = d; target = { obj: cand, pos, isPlayer: cand === Player }; }
      };
      if (Player.alive && Game.modeId !== 'range') consider(Player, Player.pos, 1);
      if (Game.modeId !== 'range') for (const o of this.bots) if (o !== b && o.alive) consider(o, o.pos, o.team);

      if (target) {
        // Gradual realistic turn towards target (no instant 180 snaps!)
        const wantYaw = Math.atan2(-(target.pos.x - b.pos.x), -(target.pos.z - b.pos.z));
        let diff = wantYaw - b.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
        b.yaw += Math.sign(diff) * Math.min(Math.abs(diff), b.diff.turnRate * dt);

        // Strafe during gunfight
        b.strafeT -= dt; if (b.strafeT <= 0) { b.strafeDir *= -1; b.strafeT = 0.8 + Math.random() * 1.1; }
        const sx = Math.cos(b.yaw) * b.strafeDir * 3.2 * b.diff.strafe * dt;
        const sz = -Math.sin(b.yaw) * b.strafeDir * 3.2 * b.diff.strafe * dt;
        if (!MapSys.pointBlocked(b.pos.x + sx, b.pos.z + sz, 0.5)) { b.pos.x += sx; b.pos.z += sz; }

        // Reaction delay before shooting + fair inaccuracy
        b.reactT -= dt;
        if (b.reactT <= 0 && b.fireCd <= 0 && b.reloadT <= 0 && Math.abs(diff) < 0.25) {
          this.botShoot(b, target);
        }
      } else {
        b.reactT = b.diff.react; // reset reaction delay when out of sight
        if (!b.wp || b.pos.distanceTo(b.wp) < 2.2) b.wp = this.pickWaypoint(b);
        const dir = b.wp.clone().sub(b.pos); dir.y = 0; const d = dir.length();
        if (d > 0.1) {
          dir.divideScalar(d);
          const spd = (Game.modeId === 'range' ? 2.6 : 4.8) * dt;
          const nx = b.pos.x + dir.x * spd, nz = b.pos.z + dir.z * spd;
          if (!MapSys.pointBlocked(nx, b.pos.z, 0.5)) b.pos.x = nx;
          if (!MapSys.pointBlocked(b.pos.x, nz, 0.5)) b.pos.z = nz;
          b.yaw = Math.atan2(-dir.x, -dir.z);
        }
        // Stuck recovery
        b.stuckT += dt;
        if (b.stuckT > 1.2) {
          if (b.pos.distanceTo(b.lastPos) < 0.8) b.wp = this.pickWaypoint(b);
          b.lastPos.copy(b.pos); b.stuckT = 0;
        }
      }
      b.mesh.position.copy(b.pos);
      b.mesh.rotation.y = b.yaw;
    }
  },

  botShoot(b, target) {
    const w = WEAPONS[b.weaponId];
    b.fireCd = (60 / w.rpm) * 1.45;
    b.ammo--; if (b.ammo <= 0) b.reloadT = w.reload;
    const distToPl = b.pos.distanceTo(Player.pos);
    AudioSys.shoot(w.cat, Math.max(0.15, 1 - distToPl / 55));

    const from = new THREE.Vector3(b.pos.x, 1.4, b.pos.z);
    const to = new THREE.Vector3(target.pos.x, 1.25, target.pos.z);
    const err = 0.08 * b.diff.spreadMul;
    to.x += (Math.random() - 0.5) * err * from.distanceTo(to);
    to.y += (Math.random() - 0.5) * err * from.distanceTo(to);
    to.z += (Math.random() - 0.5) * err * from.distanceTo(to);
    Game.spawnTracer(from, to, b.team === 1 ? 0x38bdf8 : 0xf97316);

    // Fair hit probability scaled by difficulty & range (bots occasionally miss!)
    const dist = from.distanceTo(target.pos);
    const hitChance = Math.max(0.12, (0.62 - dist * 0.008) * b.diff.fireChance / b.diff.spreadMul);
    if (Math.random() < hitChance) {
      const dmg = Math.round(w.dmg * 0.65);
      if (target.isPlayer) Player.takeDamage(dmg, b.name);
      else this.damageBot(target.obj, dmg, { name: b.name, team: b.team, isPlayer: false, bot: b, head: false });
    }
  }
};
