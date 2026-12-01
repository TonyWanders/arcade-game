// STARFORGE — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=start|play|boss|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?autoplay=1 lets a bot fly the ship,
// for headless play-testing; the live state is mirrored into #status.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BOSS, EVENT_HIT, EVENT_OVER, EVENT_WAVE_CLEAR } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { autopilot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 2147483647);
const shot = params.get('shot');
const autoplay = params.get('autoplay') === '1';

const world = createWorld(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
const rng = createRandom(seed + 1);

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
} catch {
  best = 0;
}
world.state.best = best;

let lastKills = 0;
let lastLives = 3;
let lastShotAt = 0;

window.addEventListener('error', (event) => {
  statusEl.dataset.error = String(event.message || event.error || 'error');
});

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    world.state.best = best;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode or no storage: the score still shows this session.
    }
  }
}

function reportState() {
  const s = world.state;
  statusEl.textContent = `STARFORGE score ${s.score} wave ${s.wave} lives ${s.lives} kills ${s.kills} multiplier x${s.multiplier} phase ${s.phase} screen ${screen}`;
  window.__state = {
    score: s.score, wave: s.wave, lives: s.lives, kills: s.kills,
    multiplier: s.multiplier, phase: s.phase, screen,
    enemies: s.enemies.length, bullets: s.bullets.length,
  };
}

function handleEvents(events) {
  if (events & EVENT_HIT) audio.hurt();
  if (events & EVENT_WAVE_CLEAR) audio.waveClear();
  if (events & EVENT_BOSS) audio.bossHorn();
  if (events & EVENT_OVER) {
    audio.gameOver();
    saveBest();
  }
  if (world.state.kills > lastKills) {
    audio.explosion(world.state.kills % 10 === 0);
    lastKills = world.state.kills;
  }
  if (world.state.lives < lastLives) lastLives = world.state.lives;
}

function stepGame(dt, actions) {
  const mouse = input.mouse();
  const inputState = {
    move: input.moveX(),
    moveY: input.moveY(),
    fire: autoplay || input.firing(),
    mouseX: autoplay ? null : mouse && mouse.x,
    mouseY: autoplay ? null : mouse && mouse.y,
  };
  if (autoplay) {
    const pilot = autopilot(world.state);
    inputState.move = pilot.move;
    inputState.moveY = pilot.moveY;
    inputState.fire = true;
  }
  if (inputState.fire && world.state.bullets.length > 0 && performance.now() - lastShotAt > 90) {
    audio.shoot();
    lastShotAt = performance.now();
  }
  const events = world.step(dt, inputState);
  handleEvents(events);
  if (world.state.phase === 'over') screen = SCREEN_OVER;
}

let lastNow = 0;
let accumulator = 0;

function frame(now) {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) audio.toggleMute();
  if (actions & ACTION_PAUSE && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
    if (screen === SCREEN_PLAY) {
      world.state.phase = 'paused';
      screen = SCREEN_PAUSED;
    } else {
      world.state.phase = 'play';
      screen = SCREEN_PLAY;
    }
  }
  if (actions & ACTION_CONFIRM) {
    audio.unlock();
    audio.startMusic();
    if (screen === SCREEN_TITLE) {
      world.start();
      lastKills = 0;
      lastLives = 3;
      screen = SCREEN_PLAY;
    } else if (screen === SCREEN_OVER) {
      world.start();
      lastKills = 0;
      lastLives = 3;
      screen = SCREEN_PLAY;
    } else if (screen === SCREEN_PAUSED) {
      world.state.phase = 'play';
      screen = SCREEN_PLAY;
    }
  }
  // Fixed 1/60 s steps, however fast the display refreshes.
  if (lastNow === 0) lastNow = now;
  accumulator += Math.min(0.1, (now - lastNow) / 1000);
  lastNow = now;
  // Headless play-testing: the bot flies from the title screen on its own.
  if (autoplay && screen === SCREEN_TITLE) {
    world.start();
    lastKills = 0;
    lastLives = 3;
    screen = SCREEN_PLAY;
  }
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    accumulator -= STEP;
    steps += 1;
    if (screen === SCREEN_PLAY) {
      stepGame(STEP, actions);
    } else if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      world.step(STEP, { move: 0, fire: false, mouseX: null });
    }
  }
  if (steps === 5) accumulator = 0;
  renderer.draw(world.state, screen, best);
  reportState();
  requestAnimationFrame(frame);
}

if (shot) {
  // Staged screenshot: paint the scene twice, then signal readiness.
  const staged = stageShot(shot, world);
  screen = staged.screen;
  if (screen === SCREEN_OVER) saveBest();
  renderer.draw(world.state, screen, best);
  renderer.draw(world.state, screen, best);
  reportState();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
