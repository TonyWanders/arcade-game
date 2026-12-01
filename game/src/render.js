// STARFORGE — everything the eye sees: the neon void, the ships, the HUD and
// the four screens. All art is drawn vector shapes on one canvas, so the game
// ships no image files. The playfield is a fixed 1280x720 logical area.
import { FIELD, PLAYER, KIND, PALETTE, FONT, FONT_DISPLAY } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const ENEMY_COLOR = {
  [KIND.DRIFTER]: PALETTE.drifter,
  [KIND.WEAVER]: PALETTE.weaver,
  [KIND.GUNNER]: PALETTE.gunner,
  [KIND.SPLITTER]: PALETTE.splitter,
  [KIND.DREADNOUGHT]: PALETTE.dreadnought,
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  // Deterministic starfield: three parallax layers, fixed at boot.
  const rng = createRandom(99);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(0, FIELD.height),
      layer: i % 3,
      size: 0.6 + rng.next() * 1.8,
      twinkle: rng.next() * 6.28,
    });
  }
  const nebulas = [
    { x: 220, y: 150, r: 260, color: PALETTE.nebulaA },
    { x: 1050, y: 420, r: 300, color: PALETTE.nebulaB },
    { x: 700, y: 90, r: 200, color: PALETTE.nebulaA },
    { x: 180, y: 600, r: 220, color: PALETTE.nebulaB },
  ];

  function drawBackground(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.spaceTop);
    g.addColorStop(1, PALETTE.spaceBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const n of nebulas) {
      const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      rg.addColorStop(0, n.color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = rg;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
      ctx.globalAlpha = 1;
    }
    for (const s of stars) {
      const speed = [14, 34, 70][s.layer];
      const y = (s.y + state.time * speed) % FIELD.height;
      const alpha = 0.45 + 0.4 * Math.sin(state.time * 1.5 + s.twinkle);
      ctx.globalAlpha = Math.max(0.15, alpha);
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(s.x, y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawShip(x, y, tilt, invuln, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    if (invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    // Engine flame.
    const flame = 14 + Math.sin(time * 30) * 5;
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath();
    ctx.moveTo(-6, 14);
    ctx.lineTo(0, 14 + flame);
    ctx.lineTo(6, 14);
    ctx.closePath();
    ctx.fill();
    // Hull: a sleek arrow with swept wings.
    ctx.shadowColor = PALETTE.playerGlow;
    ctx.shadowBlur = 16;
    const grad = ctx.createLinearGradient(0, -22, 0, 16);
    grad.addColorStop(0, '#bdf6ff');
    grad.addColorStop(0.45, PALETTE.player);
    grad.addColorStop(1, '#0e7fd6');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(7, -4);
    ctx.lineTo(20, 12);
    ctx.lineTo(9, 10);
    ctx.lineTo(5, 16);
    ctx.lineTo(-5, 16);
    ctx.lineTo(-9, 10);
    ctx.lineTo(-20, 12);
    ctx.lineTo(-7, -4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // Cockpit.
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.ellipse(0, -8, 3.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMiniShip(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = PALETTE.player;
    ctx.shadowColor = PALETTE.playerGlow;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(4, -2);
    ctx.lineTo(10, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-10, 6);
    ctx.lineTo(-4, -2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawAsteroid(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.t * 0.7 + e.phase);
    ctx.shadowColor = ENEMY_COLOR[e.kind];
    ctx.shadowBlur = 12;
    ctx.fillStyle = ENEMY_COLOR[e.kind];
    ctx.beginPath();
    const n = 9;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const r = e.radius * (0.72 + 0.28 * Math.sin(e.phase * 3 + i * 2.4));
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.25, -e.radius * 0.2, e.radius * 0.28, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.3, e.radius * 0.25, e.radius * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWeaver(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(e.t * 3 + e.phase) * 0.5);
    ctx.shadowColor = ENEMY_COLOR[e.kind];
    ctx.shadowBlur = 12;
    ctx.fillStyle = ENEMY_COLOR[e.kind];
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(9, -12);
    ctx.lineTo(20, -16);
    ctx.lineTo(6, -4);
    ctx.lineTo(-6, -4);
    ctx.lineTo(-20, -16);
    ctx.lineTo(-9, -12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGunner(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = ENEMY_COLOR[e.kind];
    ctx.shadowBlur = 12;
    ctx.fillStyle = ENEMY_COLOR[e.kind];
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#2a0a3d';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawHpBar(e);
  }

  function drawSplitter(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = ENEMY_COLOR[e.kind];
    ctx.shadowBlur = 12;
    ctx.fillStyle = ENEMY_COLOR[e.kind];
    ctx.beginPath();
    ctx.arc(-e.radius * 0.42, 0, e.radius * 0.62, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.42, 0, e.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b2b08';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.42, 0, e.radius * 0.24, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.42, 0, e.radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawHpBar(e);
  }

  function drawDreadnought(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = ENEMY_COLOR[e.kind];
    ctx.shadowBlur = 24;
    const grad = ctx.createLinearGradient(0, -e.radius, 0, e.radius);
    grad.addColorStop(0, '#ff8fa5');
    grad.addColorStop(0.5, PALETTE.dreadnought);
    grad.addColorStop(1, '#7a0e24');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-e.radius, -e.radius * 0.4);
    ctx.lineTo(-e.radius * 0.5, -e.radius);
    ctx.lineTo(e.radius * 0.5, -e.radius);
    ctx.lineTo(e.radius, -e.radius * 0.4);
    ctx.lineTo(e.radius * 0.8, e.radius * 0.7);
    ctx.lineTo(0, e.radius);
    ctx.lineTo(-e.radius * 0.8, e.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // Turrets and glowing core.
    ctx.fillStyle = '#2b060e';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.5, 0, 10, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.5, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    const pulse = 0.6 + 0.4 * Math.sin(e.t * 5);
    ctx.fillStyle = `rgba(255, 240, 120, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Boss health bar, below the hull so it never covers the HUD.
    const w = 260;
    const x = e.x - w / 2;
    const y = e.y + e.radius + 16;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 2, y - 2, w + 4, 12);
    ctx.fillStyle = PALETTE.dreadnought;
    ctx.fillRect(x, y, w * (e.hp / e.maxHp), 8);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('DREADNOUGHT', e.x, y + 24);
  }

  function drawHpBar(e) {
    if (e.hp >= e.maxHp) return;
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w, 5);
    ctx.fillStyle = ENEMY_COLOR[e.kind];
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w * (e.hp / e.maxHp), 5);
  }

  function drawEnemy(e) {
    if (e.kind === KIND.DRIFTER) drawAsteroid(e);
    else if (e.kind === KIND.WEAVER) drawWeaver(e);
    else if (e.kind === KIND.GUNNER) drawGunner(e);
    else if (e.kind === KIND.SPLITTER) drawSplitter(e);
    else drawDreadnought(e);
  }

  function drawPickup(p) {
    const bob = Math.sin(p.t * 4) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.shadowBlur = 14;
    if (p.kind === 'shard') {
      ctx.shadowColor = PALETTE.shard;
      ctx.fillStyle = PALETTE.shard;
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-8, -8, 16, 16);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff8d0';
      ctx.fillRect(-4, -4, 8, 8);
    } else if (p.kind === 'shield') {
      ctx.shadowColor = PALETTE.shield;
      ctx.strokeStyle = PALETTE.shield;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.shield;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'overdrive') {
      ctx.shadowColor = PALETTE.overdrive;
      ctx.fillStyle = PALETTE.overdrive;
      ctx.beginPath();
      ctx.moveTo(2, -14);
      ctx.lineTo(-8, 2);
      ctx.lineTo(-1, 2);
      ctx.lineTo(-3, 14);
      ctx.lineTo(8, -2);
      ctx.lineTo(1, -2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.shadowColor = PALETTE.repair;
      ctx.fillStyle = PALETTE.repair;
      ctx.fillRect(-3, -11, 6, 22);
      ctx.fillRect(-11, -3, 22, 6);
    }
    ctx.restore();
  }

  function drawHud(state) {
    // Top-left: score and best.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('SCORE', 24, 30);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = `bold 34px ${FONT_DISPLAY}`;
    ctx.fillText(String(state.score).padStart(6, '0'), 24, 64);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`BEST ${String(Math.max(state.best, state.score)).padStart(6, '0')}`, 24, 86);

    // Top-centre: wave and hostiles left.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width / 2, 30);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = `bold 34px ${FONT_DISPLAY}`;
    ctx.fillText(String(state.wave), FIELD.width / 2, 64);
    const hostiles = state.spawnQueue + state.enemies.length;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`HOSTILES ${hostiles}`, FIELD.width / 2, 86);

    // Top-right: lives as ship icons, multiplier, shield, overdrive.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('HULL', FIELD.width - 24, 30);
    for (let i = 0; i < state.lives; i += 1) {
      drawMiniShip(FIELD.width - 34 - i * 30, 56, 1);
    }
    let y = 92;
    if (state.multiplier > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 18px ${FONT_DISPLAY}`;
      ctx.fillText(`x${state.multiplier} SCORE`, FIELD.width - 24, y);
      y += 22;
    }
    if (state.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('SHIELD UP', FIELD.width - 24, y);
      y += 20;
    }
    if (state.overdrive > 0) {
      ctx.fillStyle = PALETTE.overdrive;
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(`OVERDRIVE ${Math.ceil(state.overdrive)}s`, FIELD.width - 24, y);
    }

    // Bottom-left: controls hint, dim.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(154, 167, 199, 0.75)';
    ctx.font = `12px ${FONT}`;
    ctx.fillText('ARROWS / WASD MOVE  ·  SPACE FIRE  ·  MOUSE STEERS  ·  P PAUSE  ·  M MUTE', 24, FIELD.height - 16);
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const alpha = Math.min(1, state.bannerTimer);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.playerGlow;
    ctx.shadowBlur = 24;
    ctx.fillStyle = PALETTE.hud;
    ctx.font = `bold 54px ${FONT_DISPLAY}`;
    ctx.fillText(state.banner.text, FIELD.width / 2, 300);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(state.banner.sub, FIELD.width / 2, 334);
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(5, 2, 16, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.shadowColor = '#1fb6ff';
    ctx.shadowBlur = 34;
    const grad = ctx.createLinearGradient(0, 180, 0, 300);
    grad.addColorStop(0, '#bdf6ff');
    grad.addColorStop(0.5, '#37e6ff');
    grad.addColorStop(1, '#7a5cff');
    ctx.fillStyle = grad;
    ctx.font = `bold 96px ${FONT_DISPLAY}`;
    ctx.fillText('STARFORGE', FIELD.width / 2, 268);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('N E O N   A R C A D E   —   H O L D   T H E   L I N E', FIELD.width / 2, 312);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Blast the swarm. Chain kills to raise your multiplier. Grab shards,', FIELD.width / 2, 372);
    ctx.fillText('shields and overdrive. Every fifth wave wakes the Dreadnought.', FIELD.width / 2, 398);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('ARROWS / WASD or MOUSE to fly   ·   SPACE or CLICK to fire   ·   P pause   ·   M mute', FIELD.width / 2, 452);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 24px ${FONT_DISPLAY}`;
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', FIELD.width / 2, 522);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillText(`BEST SCORE  ${best.toLocaleString('en-US')}`, FIELD.width / 2, 566);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5, 2, 16, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hud;
    ctx.font = `bold 56px ${FONT_DISPLAY}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Press P or click to keep flying', FIELD.width / 2, 382);
  }

  function drawOver(state) {
    ctx.fillStyle = 'rgba(5, 2, 16, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#ff5d7a';
    ctx.font = `bold 72px ${FONT_DISPLAY}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 268);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 322);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = `bold 64px ${FONT_DISPLAY}`;
    ctx.fillText(state.score.toLocaleString('en-US'), FIELD.width / 2, 392);
    const best = Math.max(state.best, state.score);
    ctx.fillStyle = state.score >= state.best && state.score > 0 ? PALETTE.gold : PALETTE.hudDim;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(
      state.score >= state.best && state.score > 0 ? `NEW BEST!  ${best.toLocaleString('en-US')}` : `BEST  ${best.toLocaleString('en-US')}`,
      FIELD.width / 2, 436,
    );
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}  ·  ${state.kills} KILLS  ·  TOP MULTIPLIER x${state.multiplier}`, FIELD.width / 2, 474);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 24px ${FONT_DISPLAY}`;
    ctx.fillText('PRESS SPACE TO FLY AGAIN', FIELD.width / 2, 540);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground(state);
    for (const e of state.enemies) drawEnemy(e);
    for (const p of state.pickups) drawPickup(p);
    // Player bullets: hot bolts.
    for (const b of state.bullets) {
      ctx.shadowColor = PALETTE.bullet;
      ctx.shadowBlur = 10;
      ctx.fillStyle = PALETTE.bullet;
      ctx.fillRect(b.x - 2, b.y - 12, 4, 18);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.fillRect(b.x - 1, b.y - 10, 2, 12);
    }
    // Enemy bullets: angry red orbs.
    for (const b of state.ebullets) {
      ctx.shadowColor = PALETTE.enemyBullet;
      ctx.shadowBlur = 12;
      ctx.fillStyle = PALETTE.enemyBullet;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffd7de';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Particles.
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.max);
      if (pt.kind === 'ring') {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;
    // Floating score popups.
    ctx.textAlign = 'center';
    for (const pp of state.popups) {
      ctx.globalAlpha = Math.max(0, pp.life / pp.max);
      ctx.fillStyle = pp.color;
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;
    // The player ship, unless the game is over.
    if (screen !== SCREEN_OVER) {
      const p = state.player;
      drawShip(p.x, p.y, p.tilt, p.invuln, state.time);
      if (state.shield) {
        ctx.strokeStyle = 'rgba(55, 230, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 32 + Math.sin(state.time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    drawHud(state);
    drawBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state);
    // Vignette: dark corners keep the eye on the action.
    const vg = ctx.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.45,
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.85,
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.restore();
  }

  return { draw };
}
