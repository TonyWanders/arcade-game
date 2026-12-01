// STARFORGE — the whole game state: one world, no DOM, no canvas, no audio.
// Everything the tests and the screenshots drive goes through here, so the same
// seed and the same inputs always replay the same game.
import {
  FIELD, PLAYER, LIVES, MAX_LIVES, MULT_KILLS, MULT_MAX,
  KIND, ENEMY, WAVE, PICKUP, STEP,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_BOSS = 8;

export const KIND_DRIFTER = KIND.DRIFTER;
export const KIND_WEAVER = KIND.WEAVER;
export const KIND_GUNNER = KIND.GUNNER;
export const KIND_SPLITTER = KIND.SPLITTER;
export const KIND_DREADNOUGHT = KIND.DREADNOUGHT;

const TAU = Math.PI * 2;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const state = {
    seed,
    phase: 'title', // title | play | paused | over
    time: 0,
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    multiplier: 1,
    multProgress: 0,
    kills: 0,
    shield: false,
    overdrive: 0,
    shake: 0,
    spawnQueue: 0,
    spawnTimer: 0,
    waveTimer: 0,
    banner: null,
    bannerTimer: 0,
    bossSpawned: false,
    player: {
      x: FIELD.width / 2,
      y: 640,
      fireTimer: 0,
      invuln: 0,
      tilt: 0,
    },
    enemies: [],
    bullets: [],
    ebullets: [],
    pickups: [],
    particles: [],
    popups: [],
  };

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color: color || '#eef4ff', life: 1.1, max: 1.1 });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.next() * TAU;
      const v = (speed || 220) * (0.3 + rng.next() * 0.9);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.45 + rng.next() * 0.5, max: 0.95,
        size: 2 + rng.next() * 4, color, kind: 'spark',
      });
    }
    state.particles.push({
      x, y, vx: 0, vy: 0, life: 0.35, max: 0.35,
      size: 10, color, kind: 'ring',
    });
  }

  function waveSpeed() {
    return WAVE.speedPerWave * (state.wave - 1);
  }

  function pickKind() {
    const w = state.wave;
    const roll = rng.next();
    if (w >= 4 && roll < 0.14) return KIND.SPLITTER;
    if (w >= 3 && roll < 0.34) return KIND.GUNNER;
    if (w >= 2 && roll < 0.58) return KIND.WEAVER;
    return KIND.DRIFTER;
  }

  function spawnEnemy(kind, x, y, age) {
    const tune = ENEMY[kind];
    const enemy = {
      kind,
      x: x === undefined ? rng.range(40, FIELD.width - 40) : x,
      y: y === undefined ? -40 : y,
      baseX: x === undefined ? 0 : x,
      t: age || 0,
      phase: rng.next() * TAU,
      hp: tune.hp,
      maxHp: tune.hp,
      radius: tune.radius,
      score: tune.score,
      speed: tune.speed + waveSpeed(),
      fireTimer: rng.range(1.2, 2.4),
      mini: false,
      dead: false,
    };
    if (x !== undefined) enemy.baseX = x;
    else enemy.baseX = enemy.x;
    state.enemies.push(enemy);
    return enemy;
  }

  function beginWave() {
    state.spawnQueue = WAVE.baseCount + WAVE.perWave * state.wave;
    state.spawnTimer = 0.6;
    state.bossSpawned = false;
    let events = 0;
    if (state.wave % 5 === 0) {
      const boss = spawnEnemy(KIND.DREADNOUGHT, FIELD.width / 2, -80, 0);
      boss.baseX = FIELD.width / 2;
      state.bossSpawned = true;
      state.spawnQueue = Math.max(4, Math.floor(state.spawnQueue / 2));
      state.banner = { text: 'DREADNOUGHT', sub: `WAVE ${state.wave} — BRING IT DOWN` };
      state.bannerTimer = 2.4;
      events |= EVENT_BOSS;
    } else {
      state.banner = { text: `WAVE ${state.wave}`, sub: waveSub() };
      state.bannerTimer = 1.8;
    }
    return events;
  }

  function waveSub() {
    if (state.wave === 1) return 'DRIFTERS INBOUND — HOLD THE LINE';
    if (state.wave === 2) return 'WEAVERS JOIN THE FRAY';
    if (state.wave === 3) return 'GUNNERS ARE FIRING BACK';
    if (state.wave === 4) return 'SPLITTERS — WATCH THE TWINS';
    return 'THE FORGE BURNS HOTTER';
  }

  function addScore(points) {
    state.score += points * state.multiplier;
  }

  function killEnemy(enemy, scored) {
    const index = state.enemies.indexOf(enemy);
    if (index !== -1) state.enemies.splice(index, 1);
    const color = enemy.kind === KIND.DRIFTER ? '#ff9f43'
      : enemy.kind === KIND.WEAVER ? '#ff5d7a'
      : enemy.kind === KIND.GUNNER ? '#c86bff'
      : enemy.kind === KIND.SPLITTER ? '#7dff6a' : '#ff3d5e';
    burst(enemy.x, enemy.y, color, enemy.kind === KIND.DREADNOUGHT ? 60 : 16, enemy.kind === KIND.DREADNOUGHT ? 420 : 260);
    state.shake = Math.min(14, state.shake + (enemy.kind === KIND.DREADNOUGHT ? 12 : 4));
    if (scored) {
      addScore(enemy.score);
      popup(enemy.x, enemy.y, `+${enemy.score * state.multiplier}`, color);
      state.kills += 1;
      state.multProgress += 1;
      if (state.multProgress >= MULT_KILLS && state.multiplier < MULT_MAX) {
        state.multiplier += 1;
        state.multProgress = 0;
        popup(state.player.x, state.player.y - 40, `MULTIPLIER x${state.multiplier}`, '#ffd166');
      }
      if (enemy.kind === KIND.SPLITTER) {
        for (const side of [-1, 1]) {
          const mini = spawnEnemy(KIND.DRIFTER, enemy.x + side * 26, enemy.y, 0);
          mini.mini = true;
          mini.radius = 12;
          mini.hp = 1;
          mini.maxHp = 1;
          mini.score = 25;
          mini.speed = 150 + waveSpeed();
        }
      }
      if (enemy.kind === KIND.DREADNOUGHT) {
        addScore(0); // boss score already paid above; shower pickups instead
        dropPickup('shield', enemy.x - 40, enemy.y);
        dropPickup('overdrive', enemy.x, enemy.y);
        dropPickup('repair', enemy.x + 40, enemy.y);
      } else if (rng.next() < PICKUP.dropChance) {
        const roll = rng.next();
        dropPickup(roll < 0.55 ? 'shard' : roll < 0.75 ? 'shield' : roll < 0.92 ? 'overdrive' : 'repair', enemy.x, enemy.y);
      }
    }
  }

  function dropPickup(kind, x, y) {
    state.pickups.push({ kind, x: Math.max(24, Math.min(FIELD.width - 24, x)), y, vy: 90, t: 0 });
  }

  function collectPickup(pickup) {
    const index = state.pickups.indexOf(pickup);
    if (index !== -1) state.pickups.splice(index, 1);
    if (pickup.kind === 'shard') {
      addScore(PICKUP.shardPoints);
      popup(state.player.x, state.player.y - 34, `+${PICKUP.shardPoints * state.multiplier} SHARD`, '#ffe45e');
      burst(state.player.x, state.player.y - 10, '#ffe45e', 8, 160);
    } else if (pickup.kind === 'shield') {
      state.shield = true;
      popup(state.player.x, state.player.y - 34, 'SHIELD UP', '#37e6ff');
    } else if (pickup.kind === 'overdrive') {
      state.overdrive = PICKUP.overdriveSeconds;
      popup(state.player.x, state.player.y - 34, 'OVERDRIVE!', '#ff8a3d');
    } else if (pickup.kind === 'repair') {
      state.lives = Math.min(MAX_LIVES, state.lives + 1);
      popup(state.player.x, state.player.y - 34, '+1 HULL', '#7dff6a');
    }
  }

  function hurtPlayer() {
    if (state.phase !== 'play' || state.player.invuln > 0) return 0;
    burst(state.player.x, state.player.y, '#37e6ff', 26, 340);
    state.shake = 16;
    if (state.shield) {
      state.shield = false;
      state.player.invuln = 1.2;
      popup(state.player.x, state.player.y - 40, 'SHIELD DOWN', '#37e6ff');
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.multiplier = 1;
    state.multProgress = 0;
    state.player.invuln = PLAYER.invulnerable;
    if (state.lives <= 0) {
      state.lives = 0;
      state.phase = 'over';
      burst(state.player.x, state.player.y, '#ff3d5e', 70, 460);
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function fireBullet() {
    const p = state.player;
    const twin = state.overdrive > 0;
    const offsets = twin ? [-12, 12] : [0];
    for (const off of offsets) {
      state.bullets.push({ x: p.x + off, y: p.y - 24, vx: 0, vy: -PLAYER.bulletSpeed, r: 5 });
    }
  }

  function enemyShoot(enemy) {
    const p = state.player;
    if (enemy.kind === KIND.DREADNOUGHT) {
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * TAU + enemy.t * 0.35;
        state.ebullets.push({
          x: enemy.x, y: enemy.y + 30,
          vx: Math.cos(a) * 190, vy: Math.sin(a) * 190 + 60, r: 6,
        });
      }
      return;
    }
    const dx = p.x - enemy.x;
    const dy = p.y - enemy.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    state.ebullets.push({
      x: enemy.x, y: enemy.y + enemy.radius,
      vx: (dx / d) * 280, vy: (dy / d) * 280, r: 6,
    });
  }

  function updatePlayer(dt, input) {
    const p = state.player;
    const mx = input.move ?? 0;
    const my = input.moveY ?? 0;
    let nx = p.x + mx * PLAYER.speed * dt;
    let ny = p.y + my * PLAYER.speed * dt;
    if (input.mouseX !== null && input.mouseX !== undefined) {
      nx = p.x + (input.mouseX - p.x) * Math.min(1, dt * 14);
    }
    if (input.mouseY !== null && input.mouseY !== undefined) {
      ny = p.y + (input.mouseY - p.y) * Math.min(1, dt * 14);
    }
    p.tilt = Math.max(-0.35, Math.min(0.35, (nx - p.x) * 0.02));
    p.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, nx));
    p.y = Math.max(PLAYER.minY, Math.min(PLAYER.maxY, ny));
    p.fireTimer -= dt;
    if (input.fire && p.fireTimer <= 0) {
      fireBullet();
      p.fireTimer = state.overdrive > 0 ? PLAYER.overdriveInterval : PLAYER.fireInterval;
    }
    if (p.invuln > 0) p.invuln -= dt;
    if (state.overdrive > 0) state.overdrive -= dt;
  }

  function updateEnemies(dt) {
    for (const e of state.enemies) {
      e.t += dt;
      if (e.kind === KIND.DRIFTER) {
        e.y += e.speed * dt;
        e.x = e.baseX + Math.sin(e.t * 1.6 + e.phase) * 26;
      } else if (e.kind === KIND.WEAVER) {
        e.y += e.speed * dt;
        e.x = e.baseX + Math.sin(e.t * 3.1 + e.phase) * 110;
      } else if (e.kind === KIND.GUNNER) {
        if (e.y < 150) e.y += e.speed * dt;
        else {
          e.x = e.baseX + Math.sin(e.t * 0.9 + e.phase) * 160;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            enemyShoot(e);
            e.fireTimer = 2.1 + rng.next() * 0.9;
          }
        }
      } else if (e.kind === KIND.SPLITTER) {
        e.y += e.speed * dt;
        e.x = e.baseX + Math.sin(e.t * 1.1 + e.phase) * 40;
      } else if (e.kind === KIND.DREADNOUGHT) {
        if (e.y < 130) e.y += e.speed * dt;
        else {
          e.x = FIELD.width / 2 + Math.sin(e.t * 0.5) * 380;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            enemyShoot(e);
            e.fireTimer = 2.4;
          }
        }
      }
      if (e.y > FIELD.height + 80) e.dead = true;
      if (e.x < -60 || e.x > FIELD.width + 60) e.dead = true;
    }
    state.enemies = state.enemies.filter((e) => !e.dead);
  }

  function updateBullets(dt) {
    for (const b of state.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20) b.dead = true;
    }
    for (const b of state.ebullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.y > FIELD.height + 20 || b.x < -20 || b.x > FIELD.width + 20) b.dead = true;
    }
    // Player bullets vs enemies.
    for (const b of state.bullets) {
      if (b.dead) continue;
      for (const e of state.enemies) {
        if (e.dead) continue;
        const rr = e.radius + b.r;
        if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          b.dead = true;
          e.hp -= 1;
          burst(b.x, b.y, '#ffe45e', 3, 140);
          if (e.hp <= 0) killEnemy(e, true);
          break;
        }
      }
    }
    // Enemy bullets vs player.
    const p = state.player;
    for (const b of state.ebullets) {
      if (b.dead) continue;
      const rr = PLAYER.radius + b.r;
      if (dist2(b.x, b.y, p.x, p.y) < rr * rr) {
        b.dead = true;
        hurtPlayer();
      }
    }
    // Enemies ramming the player.
    for (const e of state.enemies) {
      if (e.dead) continue;
      const rr = e.radius + PLAYER.radius - 4;
      if (dist2(e.x, e.y, p.x, p.y) < rr * rr) {
        killEnemy(e, false);
        hurtPlayer();
      }
    }
    state.bullets = state.bullets.filter((b) => !b.dead);
    state.ebullets = state.ebullets.filter((b) => !b.dead);
  }

  function updatePickups(dt) {
    const p = state.player;
    for (const pk of state.pickups) {
      pk.t += dt;
      pk.y += pk.vy * dt;
      const d2 = dist2(pk.x, pk.y, p.x, p.y);
      if (d2 < 150 * 150) {
        const d = Math.max(1, Math.sqrt(d2));
        pk.x += ((p.x - pk.x) / d) * 340 * dt;
        pk.y += ((p.y - pk.y) / d) * 340 * dt;
      }
      if (d2 < 32 * 32) collectPickup(pk);
      if (pk.y > FIELD.height + 20) pk.dead = true;
    }
    state.pickups = state.pickups.filter((pk) => !pk.dead);
  }

  function updateParticles(dt) {
    for (const pt of state.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      if (pt.kind === 'ring') pt.size += 260 * dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const pp of state.popups) {
      pp.life -= dt;
      pp.y -= 34 * dt;
    }
    state.popups = state.popups.filter((pp) => pp.life > 0);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 42 * dt);
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) state.banner = null;
    }
  }

  function step(dt, input) {
    state.time += dt;
    let events = 0;
    if (state.phase === 'title') {
      // Ambient drifters behind the title screen: pretty, harmless.
      if (state.enemies.length < 6 && rng.next() < dt * 0.9) {
        spawnEnemy(rng.next() < 0.7 ? KIND.DRIFTER : KIND.WEAVER, undefined, -40, 0);
      }
      updateEnemies(dt);
      updateParticles(dt);
      return 0;
    }
    if (state.phase !== 'play') {
      updateParticles(dt);
      return 0;
    }
    if (state.waveTimer > 0) {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) events |= beginWave();
    } else if (state.spawnQueue > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy(pickKind(), undefined, -40, 0);
        state.spawnQueue -= 1;
        state.spawnTimer = Math.max(WAVE.minInterval, WAVE.interval - WAVE.intervalPerWave * state.wave) * (0.75 + rng.next() * 0.5);
      }
    }
    updatePlayer(dt, input || { move: 0, fire: false, mouseX: null });
    updateEnemies(dt);
    updateBullets(dt);
    updatePickups(dt);
    updateParticles(dt);
    if (state.phase === 'over') return events | EVENT_OVER;
    if (state.spawnQueue === 0 && state.enemies.length === 0 && state.waveTimer <= 0) {
      const bonus = WAVE.clearBonus + WAVE.clearBonusPerWave * state.wave;
      state.score += bonus;
      popup(FIELD.width / 2, 300, `WAVE CLEAR +${bonus}`, '#ffd166');
      state.wave += 1;
      state.waveTimer = WAVE.intermission;
      events |= EVENT_WAVE_CLEAR;
    }
    return events;
  }

  function start() {
    state.phase = 'play';
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.multiplier = 1;
    state.multProgress = 0;
    state.kills = 0;
    state.shield = false;
    state.overdrive = 0;
    state.enemies = [];
    state.bullets = [];
    state.ebullets = [];
    state.pickups = [];
    state.particles = [];
    state.popups = [];
    state.spawnQueue = 0;
    state.spawnTimer = 0;
    state.waveTimer = 0;
    state.player.x = FIELD.width / 2;
    state.player.y = 640;
    state.player.fireTimer = 0;
    state.player.invuln = 0;
    beginWave();
  }

  function reset() {
    state.phase = 'title';
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.multiplier = 1;
    state.multProgress = 0;
    state.kills = 0;
    state.shield = false;
    state.overdrive = 0;
    state.enemies = [];
    state.bullets = [];
    state.ebullets = [];
    state.pickups = [];
    state.particles = [];
    state.popups = [];
    state.spawnQueue = 0;
    state.spawnTimer = 0;
    state.waveTimer = 0;
    state.banner = null;
    state.bannerTimer = 0;
    state.player.x = FIELD.width / 2;
    state.player.y = 640;
    state.player.invuln = 0;
  }

  return {
    state, rng,
    start, reset, step, beginWave, spawnEnemy, killEnemy,
    hurtPlayer, collectPickup, dropPickup, burst, popup,
  };
}
