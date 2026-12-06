'use strict';
/* ==================== PBR Skin Texture Generator & Modular 3D Weapon Builder ==================== */
const SkinEngine = {
  texCache: new Map(),
  matCache: new Map(),
  animMats: [],

  /* Swappable external GLB/GLTF model registry (drop in realistic models without rewriting gameplay) */
  externalModels: {},

  makeCanvas(st) {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = st.c1; x.fillRect(0, 0, S, S);

    if (st.pat === 'camo') {
      for (let i = 0; i < 42; i++) {
        x.fillStyle = i % 2 ? st.c2 : st.c3;
        const px = ((i * 67) % S), py = ((i * 97) % S), w = 24 + (i * 19) % 44, h = 16 + (i * 13) % 34;
        x.fillRect(px - 10, py - 10, w, h);
      }
    } else if (st.pat === 'stripe') {
      x.fillStyle = st.c2;
      for (let i = -S; i < S * 2; i += 36) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 18, 0); x.lineTo(i - 90, S); x.lineTo(i - 108, S); x.fill();
      }
      x.fillStyle = st.c3;
      for (let i = -S; i < S * 2; i += 72) x.fillRect(0, (i + S) % S, S, 4);
    } else if (st.pat === 'carbon') {
      x.fillStyle = st.c2;
      for (let y = 0; y < S; y += 8) for (let px = 0; px < S; px += 8) {
        if (((px + y) / 8) % 2 === 0) x.fillRect(px, y, 4, 4);
        else x.fillRect(px + 4, y + 4, 4, 4);
      }
      x.fillStyle = st.c3; x.fillRect(0, S * 0.44, S, 8); x.fillRect(0, S * 0.50, S, 3);
    } else if (st.pat === 'tiger') {
      x.strokeStyle = st.c2; x.lineWidth = 14;
      for (let i = -20; i < S + 40; i += 28) {
        x.beginPath(); x.moveTo(i, 0);
        for (let y = 0; y <= S; y += 32) x.lineTo(i + Math.sin(y * 0.06 + i) * 16, y);
        x.stroke();
      }
      x.strokeStyle = st.c3; x.lineWidth = 2;
      for (let i = 0; i < S; i += 56) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 30, S); x.stroke(); }
    } else if (st.pat === 'hex') {
      x.strokeStyle = st.c3; x.lineWidth = 2;
      const r = 16;
      for (let y = 0; y < S + r; y += r * 1.5) for (let px = 0; px < S + r; px += r * 1.73) {
        const ox = (Math.round(y / (r * 1.5)) % 2) * (r * 0.86);
        x.fillStyle = ((px + y) % 3 < 1) ? st.c2 : st.c1;
        x.beginPath();
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.lineTo(px + ox + Math.cos(a) * r, y + Math.sin(a) * r); }
        x.closePath(); x.fill(); x.stroke();
      }
    } else if (st.pat === 'circuit') {
      x.strokeStyle = st.c2; x.lineWidth = 3;
      for (let i = 16; i < S; i += 28) {
        x.beginPath(); x.moveTo(0, i); x.lineTo(i, i); x.lineTo(i + 24, i + 24); x.lineTo(S, i + 24); x.stroke();
        x.fillStyle = st.c3; x.beginPath(); x.arc(i, i, 4, 0, Math.PI * 2); x.fill();
      }
    } else if (st.pat === 'damascus') {
      for (let y = 0; y < S; y += 4) {
        x.strokeStyle = y % 8 === 0 ? st.c2 : st.c3; x.lineWidth = 2.5;
        x.beginPath();
        for (let px = 0; px <= S; px += 12) x.lineTo(px, y + Math.sin(px * 0.05 + y * 0.04) * 10);
        x.stroke();
      }
    } else if (st.pat === 'nebula') {
      const g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, st.c2); g.addColorStop(0.5, st.c1); g.addColorStop(1, st.c3);
      x.fillStyle = g; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 65; i++) {
        x.fillStyle = i % 3 === 0 ? '#ffffff' : st.c3;
        x.globalAlpha = 0.35 + (i % 5) * 0.13;
        x.beginPath(); x.arc((i * 53) % S, (i * 89) % S, (i % 4) + 1, 0, Math.PI * 2); x.fill();
      }
      x.globalAlpha = 1;
    } else if (st.pat === 'flame') {
      const g = x.createLinearGradient(0, S, 0, 0); g.addColorStop(0, st.c2); g.addColorStop(0.55, st.c1); g.addColorStop(1, st.c3);
      x.fillStyle = g; x.fillRect(0, 0, S, S);
      x.fillStyle = st.c3;
      for (let i = 0; i < 16; i++) {
        const fx = i * 18;
        x.beginPath(); x.moveTo(fx, S); x.quadraticCurveTo(fx + 10, S * 0.4, fx + 4, 24 + (i % 3) * 30); x.quadraticCurveTo(fx + 18, S * 0.5, fx + 22, S); x.fill();
      }
    }
    return c;
  },

  swatchUrl(skinId) {
    const st = SKINS[skinId] || SKIN_TEMPLATES[0];
    if (!this.texCache.has('url_' + st.key)) this.texCache.set('url_' + st.key, this.makeCanvas(st).toDataURL());
    return this.texCache.get('url_' + st.key);
  },

  getMaterial(skinId) {
    const st = SKINS[skinId] || SKIN_TEMPLATES[0];
    if (this.matCache.has(st.key)) return this.matCache.get(st.key);
    const tex = new THREE.CanvasTexture(this.makeCanvas(st));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
      map: tex, metalness: st.metal, roughness: st.rough,
      emissive: st.glow ? new THREE.Color(st.glow) : new THREE.Color(0x000000),
      emissiveIntensity: st.anim ? 0.55 : st.glow ? 0.22 : 0
    });
    if (st.anim) this.animMats.push({ mat, tex, baseCol: new THREE.Color(st.glow) });
    this.matCache.set(st.key, mat);
    return mat;
  },

  updateAnimated(t) {
    for (const a of this.animMats) {
      a.tex.offset.x = (t * 0.14) % 1;
      a.tex.offset.y = Math.sin(t * 0.7) * 0.15;
      a.mat.emissiveIntensity = 0.42 + 0.32 * Math.sin(t * 3.5);
    }
  },

  /* Modular 3D Weapon Mesh Builder (AR, SMG, Shotgun, Sniper, DMR, Pistol) */
  buildWeaponMesh(weaponId, skinId) {
    const w = WEAPONS[weaponId] || WEAPONS.vx47;
    if (this.externalModels[weaponId]) return this.externalModels[weaponId].clone();

    const grp = new THREE.Group();
    const skinMat = this.getMaterial(skinId || (weaponId + '_slate'));
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, metalness: 0.72, roughness: 0.38 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x13161b, metalness: 0.2, roughness: 0.85 });
    const opticMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.1 });

    const box = (bw, bh, bd, mat, px, py, pz, rx = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      m.position.set(px, py, pz); if (rx) m.rotation.x = rx; grp.add(m); return m;
    };
    const cyl = (r, l, mat, px, py, pz) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 10), mat);
      m.rotation.x = Math.PI / 2; m.position.set(px, py, pz); grp.add(m); return m;
    };

    if (w.shape === 'pistol') {
      box(0.055, 0.075, 0.30, skinMat, 0, 0.02, -0.05);     // Slide
      box(0.048, 0.045, 0.26, darkMat, 0, -0.03, -0.04);    // Frame
      box(0.046, 0.14, 0.065, gripMat, 0, -0.10, 0.05, 0.22);// Grip
      cyl(0.015, 0.12, darkMat, 0, 0.02, -0.22);            // Barrel/Suppressor
      box(0.014, 0.016, 0.016, opticMat, 0, 0.065, -0.18);  // Front sight
    } else if (w.shape === 'sniper') {
      box(0.075, 0.095, 0.55, skinMat, 0, 0.01, -0.05);     // Receiver
      cyl(0.020, 0.72, darkMat, 0, 0.03, -0.58);            // Long heavy barrel
      box(0.045, 0.04, 0.09, darkMat, 0, 0.03, -0.95);      // Muzzle brake
      box(0.058, 0.12, 0.28, skinMat, 0, -0.02, 0.34);      // Stock
      box(0.045, 0.13, 0.065, gripMat, 0, -0.10, 0.12, 0.25);// Grip
      box(0.048, 0.12, 0.09, darkMat, 0, -0.10, -0.08);     // Mag
      cyl(0.034, 0.32, darkMat, 0, 0.115, -0.08);           // Scope tube
      cyl(0.038, 0.03, opticMat, 0, 0.115, -0.24);          // Scope lens
    } else if (w.shape === 'shotgun') {
      box(0.082, 0.10, 0.44, skinMat, 0, 0.01, -0.04);      // Receiver
      cyl(0.024, 0.52, darkMat, 0, 0.035, -0.45);           // Barrel
      cyl(0.020, 0.44, darkMat, 0, -0.01, -0.42);           // Under-tube
      box(0.074, 0.065, 0.22, skinMat, 0, -0.02, -0.40);    // Pump forend
      box(0.062, 0.12, 0.26, gripMat, 0, -0.03, 0.28, 0.1); // Stock
    } else if (w.shape === 'smg') {
      box(0.072, 0.105, 0.36, skinMat, 0, 0.01, -0.05);     // Compact receiver
      cyl(0.018, 0.24, darkMat, 0, 0.025, -0.32);           // Barrel
      box(0.040, 0.20, 0.055, darkMat, 0, -0.12, -0.12, -0.12); // Stick mag
      box(0.045, 0.12, 0.06, gripMat, 0, -0.09, 0.08, 0.2); // Grip
      box(0.050, 0.04, 0.14, darkMat, 0, 0.085, -0.06);     // Reflex sight
      box(0.034, 0.025, 0.01, opticMat, 0, 0.09, -0.08);
    } else { // AR & DMR
      const isDmr = w.shape === 'dmr';
      box(0.076, 0.105, 0.48, skinMat, 0, 0.01, -0.06);     // Upper/lower receiver
      box(0.066, 0.08, 0.30, skinMat, 0, 0.02, -0.38);      // Handguard
      cyl(0.019, isDmr ? 0.56 : 0.36, darkMat, 0, 0.03, isDmr ? -0.62 : -0.54); // Barrel
      box(0.046, isDmr ? 0.14 : 0.19, 0.075, darkMat, 0, -0.13, -0.12, -0.18);  // Curved mag
      box(0.046, 0.13, 0.065, gripMat, 0, -0.10, 0.10, 0.25);// Grip
      box(0.056, 0.11, 0.24, skinMat, 0, -0.01, 0.28);      // Tactical stock
      box(0.046, 0.045, isDmr ? 0.22 : 0.13, darkMat, 0, 0.095, -0.06); // Optic
      box(0.032, 0.028, 0.01, opticMat, 0, 0.095, -0.12);
    }
    // Muzzle flash sprite anchor
    const flash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0 })
    );
    flash.position.set(0, 0.03, w.shape === 'sniper' ? -1.0 : w.shape === 'pistol' ? -0.3 : -0.74);
    flash.name = 'muzzleFlash';
    grp.add(flash);
    return grp;
  }
};
