// STARFORGE — the screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh world for a fixed number
// of steps, steered by a simple autopilot (chase the nearest enemy's line, step
// aside from incoming fire), so the frame is what a real game looks like and
// the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const BOSS_SECONDS = 12;
const END_SECONDS = 30;

/** Steer toward the nearest enemy and away from incoming fire; always shooting. */
export function autopilot(state) {
  const p = state.player;
  let move = 0;
  // Dodge: an enemy bullet closing in from above pushes the ship sideways.
  for (const b of state.ebullets) {
    if (b.y < p.y && b.y > p.y - 170 && Math.abs(b.x - p.x) < 56) {
      move = b.x < p.x ? 1 : -1;
      return { move, moveY: 0, fire: true, mouseX: null, mouseY: null };
    }
  }
  // Chase: line up under the lowest enemy and shoot it.
  let target = null;
  for (const e of state.enemies) {
    if (target === null || e.y > target.y) target = e;
  }
  if (target) {
    const dx = target.x - p.x;
    move = dx > 14 ? 1 : dx < -14 ? -1 : 0;
  } else {
    move = p.x < FIELD.width / 2 - 10 ? 1 : p.x > FIELD.width / 2 + 10 ? -1 : 0;
  }
  return { move, moveY: 0, fire: true, mouseX: null, mouseY: null };
}

/** The reckless pilot for the end scene: never fires, never dodges. */
function recklessPilot() {
  return { move: 0, moveY: 0, fire: false, mouseX: null, mouseY: null };
}

function simulate(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.step(STEP, pilot(world.state)) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, boss or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play' || name === 'boss') {
    world.start();
    if (name === 'boss') {
      world.state.wave = 5;
      world.state.enemies = [];
      world.state.spawnQueue = 0;
      world.beginWave();
    }
    simulate(world, name === 'boss' ? BOSS_SECONDS : PLAY_SECONDS, autopilot);
    if (name === 'play') {
      // Keep playing until the frame is busy: at least five hostiles visible.
      let waited = 0;
      const visible = () => world.state.enemies.filter((e) => e.y >= 0).length;
      while (world.state.phase === 'play' && visible() < 5 && waited < 16) {
        world.step(STEP, autopilot(world.state));
        waited += STEP;
      }
    }
    if (world.state.phase === 'over') {
      // The pilot died: start over and take a shorter, livelier run.
      world.start();
      if (name === 'boss') {
        world.state.wave = 5;
        world.state.enemies = [];
        world.state.spawnQueue = 0;
        world.beginWave();
      }
      simulate(world, 8, autopilot);
    }
    return { screen: world.state.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'end') {
    world.start();
    // Fly well first, so the final score is a real one with kills on it,
    // then stop dodging and let the swarm finish the ship.
    simulate(world, 14, autopilot);
    simulate(world, END_SECONDS, recklessPilot);
    // If the swarm still has not finished the ship, finish it by the real rules.
    while (world.state.phase !== 'over') {
      world.state.player.invuln = 0;
      world.hurtPlayer();
    }
    return { screen: SCREEN_OVER };
  }
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { move: 0, fire: false, mouseX: null });
  return { screen: SCREEN_TITLE };
}
