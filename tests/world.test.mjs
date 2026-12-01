// STARFORGE — TDD evidence first (ecc-applied tdd-workflow: test first, RED then GREEN).
// These tests import the pure game logic (world.js, random.js) and run under Node only:
//   node --test tests/
// No DOM, no canvas, no audio: world.js must stay dependency-free so this works.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/src/random.js';
import {
  createWorld, EVENT_HIT, EVENT_OVER, EVENT_WAVE_CLEAR,
  KIND_DRIFTER, KIND_WEAVER, KIND_GUNNER, KIND_SPLITTER, KIND_DREADNOUGHT,
} from '../game/src/world.js';
import { FIELD, PLAYER, STEP } from '../game/src/config.js';

const IDLE = { move: 0, fire: false, mouseX: null };

test('seeded RNG is deterministic', () => {
  const a = createRandom(7);
  const b = createRandom(7);
  const seqA = [a.next(), a.next(), a.next(), a.range(0, 100), a.pick([1, 2, 3])];
  const seqB = [b.next(), b.next(), b.next(), b.range(0, 100), b.pick([1, 2, 3])];
  assert.deepEqual(seqA, seqB);
  assert.notEqual(createRandom(8).next(), a.next());
});

test('world starts in wave 1 with 3 lives and score 0', () => {
  const w = createWorld(1);
  assert.equal(w.state.wave, 1);
  assert.equal(w.state.lives, 3);
  assert.equal(w.state.score, 0);
  assert.equal(w.state.multiplier, 1);
  assert.equal(w.state.phase, 'title');
});

test('starting the game spawns the first wave', () => {
  const w = createWorld(1);
  w.start();
  assert.equal(w.state.phase, 'play');
  assert.ok(w.state.enemies.length > 0 || w.state.spawnQueue > 0);
});

test('bullets kill a drifter and pay score times multiplier', () => {
  const w = createWorld(42);
  w.start();
  // Place a drifter directly above the player and fire straight up.
  const e = w.spawnEnemy(KIND_DRIFTER, w.state.player.x, w.state.player.y - 200, 0);
  e.hp = 1;
  const before = w.state.score;
  w.state.player.fireTimer = 0;
  for (let i = 0; i < 120; i += 1) w.step(STEP, { move: 0, fire: true, mouseX: null });
  assert.ok(!w.state.enemies.includes(e), 'drifter should be dead');
  assert.ok(w.state.score > before, 'score should rise');
  assert.equal(w.state.kills, 1);
});

test('taking a hit costs a life, resets the multiplier, and grants invulnerability', () => {
  const w = createWorld(3);
  w.start();
  w.state.multiplier = 4;
  const lives = w.state.lives;
  w.hurtPlayer();
  assert.equal(w.state.lives, lives - 1);
  assert.equal(w.state.multiplier, 1);
  assert.ok(w.state.player.invuln > 0);
  // A second hurt during invulnerability must not cost another life.
  w.hurtPlayer();
  assert.equal(w.state.lives, lives - 1);
});

test('losing the last life ends the game', () => {
  const w = createWorld(3);
  w.start();
  w.state.lives = 1;
  w.state.player.invuln = 0;
  const events = w.hurtPlayer();
  assert.ok(events & EVENT_OVER);
  assert.equal(w.state.phase, 'over');
});

test('a splitter births two minis on death', () => {
  const w = createWorld(9);
  w.start();
  const s = w.spawnEnemy(KIND_SPLITTER, 640, 200, 0);
  const countBefore = w.state.enemies.length;
  w.killEnemy(s, true);
  const minis = w.state.enemies.filter((e) => e.kind === KIND_DRIFTER && e.mini);
  assert.equal(minis.length, 2);
  assert.equal(w.state.enemies.length, countBefore + 1); // splitter gone, two minis added
});

test('clearing a wave pays a bonus and starts the next wave', () => {
  const w = createWorld(5);
  w.start();
  w.state.spawnQueue = 0;
  w.state.enemies.length = 0;
  const scoreBefore = w.state.score;
  const events = w.step(STEP, IDLE);
  assert.ok(events & EVENT_WAVE_CLEAR);
  assert.equal(w.state.wave, 2);
  assert.ok(w.state.score > scoreBefore, 'wave-clear bonus should be paid');
});

test('wave 5 spawns a dreadnought boss', () => {
  const w = createWorld(11);
  w.start();
  w.state.wave = 5;
  w.state.spawnQueue = 0;
  w.state.enemies.length = 0;
  w.beginWave();
  assert.ok(w.state.enemies.some((e) => e.kind === KIND_DREADNOUGHT), 'boss should spawn on wave 5');
});

test('killing eight enemies without a hit raises the multiplier', () => {
  const w = createWorld(13);
  w.start();
  for (let i = 0; i < 8; i += 1) {
    const e = w.spawnEnemy(KIND_DRIFTER, 100 + i * 10, 100, 0);
    w.killEnemy(e, true);
  }
  assert.equal(w.state.multiplier, 2);
  assert.equal(w.state.kills, 8);
});

test('the same seed and inputs always give the same score (deterministic)', () => {
  function run() {
    const w = createWorld(21);
    w.start();
    for (let i = 0; i < 600; i += 1) {
      w.step(STEP, { move: i % 120 < 60 ? 1 : -1, fire: true, mouseX: null });
    }
    return [w.state.score, w.state.kills, w.state.wave, w.state.lives];
  }
  assert.deepEqual(run(), run());
});

test('player cannot leave the field', () => {
  const w = createWorld(2);
  w.start();
  for (let i = 0; i < 300; i += 1) w.step(STEP, { move: -1, fire: false, mouseX: null });
  assert.ok(w.state.player.x >= PLAYER.radius);
  for (let i = 0; i < 600; i += 1) w.step(STEP, { move: 1, fire: false, mouseX: null });
  assert.ok(w.state.player.x <= FIELD.width - PLAYER.radius);
});

test('a shard pickup adds score and a shield blocks one hit', () => {
  const w = createWorld(4);
  w.start();
  const before = w.state.score;
  w.collectPickup({ kind: 'shard', x: w.state.player.x, y: w.state.player.y });
  assert.ok(w.state.score > before);
  w.collectPickup({ kind: 'shield', x: 0, y: 0 });
  assert.equal(w.state.shield, true);
  const lives = w.state.lives;
  w.hurtPlayer();
  assert.equal(w.state.lives, lives, 'shield should absorb the hit');
  assert.equal(w.state.shield, false);
});
