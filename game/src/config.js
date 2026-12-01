// STARFORGE — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 18,
  speed: 540,
  fireInterval: 0.16,
  overdriveInterval: 0.07,
  bulletSpeed: 820,
  invulnerable: 2.0,
  minY: 360,
  maxY: 676,
};

export const LIVES = 3;
export const MAX_LIVES = 5;

/** Shard streak that raises the score multiplier by one step. */
export const MULT_KILLS = 8;
export const MULT_MAX = 8;

/** Enemy kinds, by threat. */
export const KIND = {
  DRIFTER: 0,
  WEAVER: 1,
  GUNNER: 2,
  SPLITTER: 3,
  DREADNOUGHT: 4,
};

/** Per-kind tuning: hit points, radius, base score, speed. */
export const ENEMY = {
  [KIND.DRIFTER]: { hp: 1, radius: 20, score: 50, speed: 90 },
  [KIND.WEAVER]: { hp: 1, radius: 16, score: 100, speed: 190 },
  [KIND.GUNNER]: { hp: 2, radius: 22, score: 150, speed: 70 },
  [KIND.SPLITTER]: { hp: 2, radius: 26, score: 200, speed: 80 },
  [KIND.DREADNOUGHT]: { hp: 34, radius: 64, score: 1000, speed: 34 },
};

/** Wave shape: how many enemies a wave holds and how fast they arrive. */
export const WAVE = {
  baseCount: 8,
  perWave: 4,
  interval: 1.05,
  intervalPerWave: 0.055,
  minInterval: 0.32,
  speedPerWave: 7,
  clearBonus: 250,
  clearBonusPerWave: 50,
  intermission: 2.2,
};

/** Pickups: what they pay or grant. */
export const PICKUP = {
  shardPoints: 25,
  dropChance: 0.12,
  overdriveSeconds: 8,
};

export const PALETTE = {
  spaceTop: '#070312',
  spaceBottom: '#14082e',
  nebulaA: '#3b1d6e',
  nebulaB: '#0d3b4d',
  star: '#dfe9ff',
  player: '#37e6ff',
  playerGlow: '#1fb6ff',
  bullet: '#ffe45e',
  enemyBullet: '#ff5d7a',
  drifter: '#ff9f43',
  weaver: '#ff5d7a',
  gunner: '#c86bff',
  splitter: '#7dff6a',
  dreadnought: '#ff3d5e',
  shard: '#ffe45e',
  shield: '#37e6ff',
  overdrive: '#ff8a3d',
  repair: '#7dff6a',
  hud: '#eef4ff',
  hudDim: '#9aa7c7',
  danger: '#ff3d5e',
  gold: '#ffd166',
  panel: 'rgba(10, 8, 28, 0.82)',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starforge.best';
