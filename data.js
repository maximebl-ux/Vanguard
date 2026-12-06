'use strict';
/* ==================== VANGUARD // STRIKE — Weapons, Skins, Cases, Maps & Progression ==================== */

const RARITIES = {
  common:    { name: 'Common',    col: '#94a3b8', weight: 46, dupCr: 60 },
  uncommon:  { name: 'Uncommon',  col: '#38bdf8', weight: 27, dupCr: 120 },
  rare:      { name: 'Rare',      col: '#3b82f6', weight: 14, dupCr: 240 },
  epic:      { name: 'Epic',      col: '#a855f7', weight: 8,  dupCr: 450 },
  legendary: { name: 'Legendary', col: '#f59e0b', weight: 3.8, dupCr: 900 },
  mythic:    { name: 'Mythic',    col: '#ec4899', weight: 1.2, dupCr: 1800 }
};

/* ---------- 10 Distinct Weapons Across 6 Categories ---------- */
const WEAPONS = {
  vx47: {
    id: 'vx47', name: 'VX-47 Sovereign', cat: 'Assault Rifle', slot: 'primary', cost: 0,
    dmg: 32, hsMul: 2.2, rpm: 600, mag: 30, reserve: 120, reload: 2.1, spread: 0.016, adsSpread: 0.004,
    recoilY: 0.026, recoilX: 0.010, range: 110, pellets: 1, auto: true, adsFov: 56, shape: 'ar',
    desc: 'Hard-hitting tactical assault rifle with punchy vertical recoil.'
  },
  m4c: {
    id: 'm4c', name: 'M4-C Specter', cat: 'Assault Rifle', slot: 'primary', cost: 650,
    dmg: 26, hsMul: 2.0, rpm: 730, mag: 30, reserve: 150, reload: 1.85, spread: 0.012, adsSpread: 0.003,
    recoilY: 0.018, recoilX: 0.007, range: 105, pellets: 1, auto: true, adsFov: 54, shape: 'ar',
    desc: 'Low-recoil precision carbine prized for controlled bursts.'
  },
  mp9: {
    id: 'mp9', name: 'MP-9 Vector', cat: 'SMG', slot: 'primary', cost: 0,
    dmg: 20, hsMul: 1.85, rpm: 920, mag: 32, reserve: 160, reload: 1.55, spread: 0.026, adsSpread: 0.010,
    recoilY: 0.016, recoilX: 0.012, range: 60, pellets: 1, auto: true, adsFov: 62, shape: 'smg',
    desc: 'Blistering close-quarters submachine gun with fast handling.'
  },
  p90c: {
    id: 'p90c', name: 'P-90 Chimera', cat: 'SMG', slot: 'primary', cost: 750,
    dmg: 18, hsMul: 1.8, rpm: 860, mag: 50, reserve: 150, reload: 2.2, spread: 0.024, adsSpread: 0.009,
    recoilY: 0.014, recoilX: 0.011, range: 65, pellets: 1, auto: true, adsFov: 60, shape: 'smg',
    desc: 'High-capacity 50-round PDW built for aggressive pushes.'
  },
  sg12: {
    id: 'sg12', name: 'SG-12 Breacher', cat: 'Shotgun', slot: 'primary', cost: 850,
    dmg: 18, hsMul: 1.6, rpm: 95, mag: 8, reserve: 40, reload: 2.4, spread: 0.068, adsSpread: 0.048,
    recoilY: 0.065, recoilX: 0.02, range: 36, pellets: 8, auto: false, adsFov: 64, shape: 'shotgun',
    desc: '8-pellet tactical pump shotgun devastating in corridors.'
  },
  aw50: {
    id: 'aw50', name: 'AW-50 Valkyrie', cat: 'Sniper', slot: 'primary', cost: 0,
    dmg: 96, hsMul: 2.5, rpm: 48, mag: 5, reserve: 25, reload: 2.7, spread: 0.055, adsSpread: 0.0005,
    recoilY: 0.085, recoilX: 0.012, range: 200, pellets: 1, auto: false, adsFov: 24, scoped: true, shape: 'sniper',
    desc: 'Bolt-action anti-materiel sniper rifle with dual-zoom optic.'
  },
  mk14: {
    id: 'mk14', name: 'MK-14 Sentinel', cat: 'DMR', slot: 'primary', cost: 950,
    dmg: 54, hsMul: 2.2, rpm: 240, mag: 15, reserve: 75, reload: 2.15, spread: 0.015, adsSpread: 0.0015,
    recoilY: 0.038, recoilX: 0.009, range: 160, pellets: 1, auto: false, adsFov: 42, shape: 'dmr',
    desc: 'Semi-automatic designated marksman rifle for mid-to-long duels.'
  },
  uspx: {
    id: 'uspx', name: 'USP-X Phantom', cat: 'Pistol', slot: 'secondary', cost: 0,
    dmg: 28, hsMul: 2.3, rpm: 340, mag: 12, reserve: 60, reload: 1.45, spread: 0.013, adsSpread: 0.003,
    recoilY: 0.022, recoilX: 0.006, range: 75, pellets: 1, auto: false, adsFov: 62, shape: 'pistol',
    desc: 'Balanced tactical sidearm with crisp first-shot accuracy.'
  },
  de50: {
    id: 'de50', name: 'DE-50 Titan', cat: 'Pistol', slot: 'secondary', cost: 600,
    dmg: 58, hsMul: 2.4, rpm: 165, mag: 7, reserve: 35, reload: 1.8, spread: 0.022, adsSpread: 0.004,
    recoilY: 0.062, recoilX: 0.014, range: 95, pellets: 1, auto: false, adsFov: 60, shape: 'pistol',
    desc: 'Heavy .50-caliber hand cannon capable of one-tap headshots.'
  },
  g18v: {
    id: 'g18v', name: 'G-18 Viper', cat: 'Pistol', slot: 'secondary', cost: 500,
    dmg: 17, hsMul: 1.8, rpm: 760, mag: 20, reserve: 100, reload: 1.5, spread: 0.032, adsSpread: 0.014,
    recoilY: 0.018, recoilX: 0.012, range: 45, pellets: 1, auto: true, adsFov: 64, shape: 'pistol',
    desc: 'Full-auto machine pistol for emergency close-range backup.'
  }
};

/* ---------- 30 Original CS2-Style Skins Across 6 Rarities ---------- */
const SKIN_TEMPLATES = [
  // Common (5)
  { key: 'slate',     name: 'Tactical Slate',    rar: 'common',    pat: 'solid',   c1: '#3b4252', c2: '#2e3440', c3: '#4c566a', metal: 0.35, rough: 0.65 },
  { key: 'dust',      name: 'Urban Dust',        rar: 'common',    pat: 'camo',    c1: '#8c7d6b', c2: '#6e6050', c3: '#b0a28f', metal: 0.15, rough: 0.8 },
  { key: 'olive',     name: 'Olive Drab',        rar: 'common',    pat: 'solid',   c1: '#4d5e42', c2: '#394730', c3: '#687a5b', metal: 0.2,  rough: 0.75 },
  { key: 'sand',      name: 'Desert Sandstorm',  rar: 'common',    pat: 'camo',    c1: '#c4a77d', c2: '#9e825a', c3: '#e0c79f', metal: 0.1,  rough: 0.85 },
  { key: 'charcoal',  name: 'Matte Charcoal',    rar: 'common',    pat: 'solid',   c1: '#1e242b', c2: '#14181d', c3: '#323a45', metal: 0.25, rough: 0.85 },
  // Uncommon (5)
  { key: 'arctic',    name: 'Arctic Digital',    rar: 'uncommon',  pat: 'camo',    c1: '#d8e2ec', c2: '#9fb3c8', c3: '#627d98', metal: 0.25, rough: 0.6 },
  { key: 'woodland',  name: 'Woodland Ops',      rar: 'uncommon',  pat: 'camo',    c1: '#38593c', c2: '#223625', c3: '#735a3c', metal: 0.2,  rough: 0.7 },
  { key: 'hazard',    name: 'Hazard Stripe',     rar: 'uncommon',  pat: 'stripe',  c1: '#eab308', c2: '#18181b', c3: '#facc15', metal: 0.4,  rough: 0.5 },
  { key: 'cobalt',    name: 'Cobalt Mesh',       rar: 'uncommon',  pat: 'hex',     c1: '#1d4ed8', c2: '#0f172a', c3: '#60a5fa', metal: 0.5,  rough: 0.45 },
  { key: 'rust',      name: 'Rust Forged',       rar: 'uncommon',  pat: 'camo',    c1: '#7c2d12', c2: '#431407', c3: '#c2410c', metal: 0.55, rough: 0.75 },
  // Rare (5)
  { key: 'carbon',    name: 'Carbon Weave',      rar: 'rare',      pat: 'carbon',  c1: '#1f2937', c2: '#111827', c3: '#f59e0b', metal: 0.65, rough: 0.35 },
  { key: 'tiger',     name: 'Crimson Tiger',     rar: 'rare',      pat: 'tiger',   c1: '#b91c1c', c2: '#18181b', c3: '#f87171', metal: 0.45, rough: 0.4 },
  { key: 'copper',    name: 'Copper Patina',     rar: 'rare',      pat: 'damascus',c1: '#b45309', c2: '#0f766e', c3: '#fbbf24', metal: 0.8,  rough: 0.32 },
  { key: 'glacier',   name: 'Glacier Hex',       rar: 'rare',      pat: 'hex',     c1: '#0284c7', c2: '#e0f2fe', c3: '#38bdf8', metal: 0.6,  rough: 0.28 },
  { key: 'viper',     name: 'Emerald Viper',     rar: 'rare',      pat: 'tiger',   c1: '#15803d', c2: '#052e16', c3: '#4ade80', metal: 0.55, rough: 0.38 },
  // Epic (5)
  { key: 'synth',     name: 'Neon Synthwave',    rar: 'epic',      pat: 'stripe',  c1: '#db2777', c2: '#1e1b4b', c3: '#22d3ee', metal: 0.65, rough: 0.25, glow: '#ec4899' },
  { key: 'filigree',  name: 'Gold Filigree',     rar: 'epic',      pat: 'damascus',c1: '#18181b', c2: '#d97706', c3: '#fde047', metal: 0.88, rough: 0.22 },
  { key: 'circuit',   name: 'Plasma Circuit',    rar: 'epic',      pat: 'circuit', c1: '#0f172a', c2: '#06b6d4', c3: '#a5f3fc', metal: 0.7,  rough: 0.25, glow: '#22d3ee' },
  { key: 'sakura',    name: 'Sakura Carbon',     rar: 'epic',      pat: 'carbon',  c1: '#27272a', c2: '#f472b6', c3: '#fbcfe8', metal: 0.6,  rough: 0.3 },
  { key: 'damascus',  name: 'Royal Damascus',    rar: 'epic',      pat: 'damascus',c1: '#4c1d95', c2: '#1e1b4b', c3: '#c084fc', metal: 0.85, rough: 0.2 },
  // Legendary (5)
  { key: 'dragon',    name: 'Dragonfire Ember',  rar: 'legendary', pat: 'flame',   c1: '#dc2626', c2: '#1c1917', c3: '#facc15', metal: 0.75, rough: 0.22, glow: '#f97316' },
  { key: 'nebula',    name: 'Astral Nebula',     rar: 'legendary', pat: 'nebula',  c1: '#6d28d9', c2: '#090d16', c3: '#38bdf8', metal: 0.7,  rough: 0.2,  glow: '#a855f7' },
  { key: 'prism',     name: 'Cybernetic Prism',  rar: 'legendary', pat: 'hex',     c1: '#06b6d4', c2: '#a855f7', c3: '#facc15', metal: 0.9,  rough: 0.15, glow: '#38bdf8' },
  { key: 'obsidian',  name: 'Obsidian Gold',     rar: 'legendary', pat: 'carbon',  c1: '#09090b', c2: '#f59e0b', c3: '#fef08a', metal: 0.92, rough: 0.16, glow: '#f59e0b' },
  { key: 'hypernova', name: 'Hypernova',         rar: 'legendary', pat: 'flame',   c1: '#2563eb', c2: '#0f172a', c3: '#67e8f9', metal: 0.82, rough: 0.18, glow: '#38bdf8' },
  // Mythic / Special Animated (5)
  { key: 'void',      name: 'Chromatic Void',    rar: 'mythic',    pat: 'nebula',  c1: '#ec4899', c2: '#090514', c3: '#22d3ee', metal: 0.95, rough: 0.12, glow: '#ec4899', anim: true },
  { key: 'solar',     name: 'Solar Sovereign',   rar: 'mythic',    pat: 'flame',   c1: '#f59e0b', c2: '#450a0a', c3: '#fef08a', metal: 0.95, rough: 0.12, glow: '#f59e0b', anim: true },
  { key: 'quantum',   name: 'Quantum Core',      rar: 'mythic',    pat: 'circuit', c1: '#0ea5e9', c2: '#020617', c3: '#a855f7', metal: 0.95, rough: 0.12, glow: '#38bdf8', anim: true },
  { key: 'aether',    name: 'Aether Crystal',    rar: 'mythic',    pat: 'damascus',c1: '#34d399', c2: '#064e3b', c3: '#a7f3d0', metal: 0.95, rough: 0.12, glow: '#34d399', anim: true },
  { key: 'omega',     name: 'Omega Reactor',     rar: 'mythic',    pat: 'hex',     c1: '#f43f5e', c2: '#111827', c3: '#fde047', metal: 0.95, rough: 0.12, glow: '#f43f5e', anim: true }
];

// Build full skin registry: every weapon supports every template, with curated drops per case
const SKINS = {};
for (const wid in WEAPONS) {
  for (const st of SKIN_TEMPLATES) {
    const id = `${wid}_${st.key}`;
    SKINS[id] = Object.assign({ id, weaponId: wid, fullName: `${WEAPONS[wid].name} | ${st.name}` }, st);
  }
}

const CASES = [
  { id: 'vanguard', name: 'Vanguard Collection Case', cost: 350, desc: 'Classic tactical, carbon, gold filigree & Solar Sovereign Mythics.',
    weapons: ['vx47', 'm4c', 'uspx', 'aw50'],
    keys: ['slate', 'dust', 'olive', 'arctic', 'hazard', 'carbon', 'tiger', 'copper', 'filigree', 'damascus', 'dragon', 'obsidian', 'solar', 'omega'] },
  { id: 'neon', name: 'Neon Syndicate Case', cost: 450, desc: 'Cyberpunk hex, plasma circuits, Synthwave & Chromatic Void Mythics.',
    weapons: ['mp9', 'p90c', 'g18v', 'mk14'],
    keys: ['charcoal', 'cobalt', 'glacier', 'viper', 'synth', 'circuit', 'sakura', 'nebula', 'prism', 'hypernova', 'void', 'quantum'] },
  { id: 'apex', name: 'Apex Vault Case', cost: 550, desc: 'High-impact Shotgun, Hand Cannon & Sniper showcase finishes.',
    weapons: ['sg12', 'de50', 'aw50', 'vx47'],
    keys: ['sand', 'woodland', 'rust', 'tiger', 'copper', 'filigree', 'dragon', 'obsidian', 'nebula', 'aether', 'solar', 'omega'] }
];

/* ---------- 5 Maps & 5 Game Modes ---------- */
const MAPS = [
  { id: 'urban',      name: 'Urban Strike',        desc: 'European courtyard with mid alley, café arches & flank corridors.' },
  { id: 'industrial', name: 'Industrial Complex',  desc: 'Cargo yard with steel containers, catwalks & tight chokepoints.' },
  { id: 'desert',     name: 'Desert Outpost',      desc: 'Sun-baked sandstone fortress with sniper sightlines & bunkers.' },
  { id: 'facility',   name: 'Abandoned Facility',  desc: 'Dark atmospheric underground research lab with cyan lighting.' },
  { id: 'arena',      name: 'Modern Arena',        desc: 'Symmetrical esports arena built for pure competitive duels.' }
];

const MODES = [
  { id: 'tdm',  name: 'Team Deathmatch', desc: 'First team to 25 kills wins. (5v5)', target: 25, time: 300, teams: true },
  { id: 'ffa',  name: 'Free For All',    desc: 'Every operator for themselves. First to 20 kills.', target: 20, time: 300, teams: false },
  { id: 'dom',  name: 'Domination',      desc: 'Capture & hold zones A, B, C to reach 150 pts.', target: 150, time: 360, teams: true },
  { id: 'elim', name: 'Elimination',     desc: 'Tactical 1-life rounds. First team to 4 rounds.', target: 4, time: 120, teams: true },
  { id: 'range',name: 'Practice Range',  desc: 'Warm up aim & test weapon skins on live targets.', target: 999, time: 999, teams: false }
];

/* Fair Bot Difficulty Profiles (Reaction delay, turn speed, spread error — never wallhacks!) */
const BOT_DIFFS = {
  easy:   { name: 'Easy',   react: 0.48, turnRate: 2.6, spreadMul: 2.6, fireChance: 0.55, strafe: 0.3 },
  normal: { name: 'Normal', react: 0.28, turnRate: 4.5, spreadMul: 1.55, fireChance: 0.78, strafe: 0.65 },
  hard:   { name: 'Hard',   react: 0.16, turnRate: 7.0, spreadMul: 1.05, fireChance: 0.90, strafe: 0.9 }
};

const BOT_NAMES = ['Kestrel', 'Valkyrie', 'Nomad', 'Cipher', 'Rook', 'Mirage', 'Atlas', 'Viper', 'Specter', 'Orion', 'Pulse', 'Cobalt'];

/* ---------- Challenges & Achievements ---------- */
const CHALLENGE_POOL = [
  { id: 'ch_kills15',  type: 'daily',  title: 'Frontline Elimination', desc: 'Get 15 kills in any mode.', metric: 'kills', target: 15, cr: 250, xp: 180 },
  { id: 'ch_hs5',      type: 'daily',  title: 'Precision Marksman',    desc: 'Land 5 headshots.',          metric: 'headshots', target: 5, cr: 300, xp: 200 },
  { id: 'ch_win1',     type: 'daily',  title: 'Victory Protocol',      desc: 'Win 1 match.',               metric: 'wins', target: 1, cr: 350, xp: 250 },
  { id: 'ch_kills50',  type: 'weekly', title: 'Seasoned Operator',     desc: 'Accumulate 50 kills.',       metric: 'kills', target: 50, cr: 700, xp: 500 },
  { id: 'ch_hs20',     type: 'weekly', title: 'Deadeye Specialist',    desc: 'Score 20 headshots.',        metric: 'headshots', target: 20, cr: 850, xp: 600 },
  { id: 'ch_matches5', type: 'weekly', title: 'Tour of Duty',          desc: 'Complete 5 matches.',        metric: 'matches', target: 5, cr: 650, xp: 450 }
];

const ACHIEVEMENTS = [
  { id: 'first_blood',  name: 'First Blood',       desc: 'Eliminate your first opponent.' },
  { id: 'sharpshooter', name: 'Sharpshooter',      desc: 'Score 10 lifetime headshots.' },
  { id: 'veteran',      name: 'Vanguard Veteran',  desc: 'Reach 50 lifetime kills.' },
  { id: 'winner',       name: 'Champion',          desc: 'Win your first match.' },
  { id: 'survivor',     name: 'Untouchable',       desc: 'Finish a match with 3 or fewer deaths.' },
  { id: 'collector',    name: 'Skin Collector',    desc: 'Own 8 or more weapon skins.' },
  { id: 'mythic_pull',  name: 'Mythic Pull',       desc: 'Unbox a Legendary or Mythic skin.' },
  { id: 'arsenal',      name: 'Full Arsenal',      desc: 'Unlock 6 or more weapons.' }
];
