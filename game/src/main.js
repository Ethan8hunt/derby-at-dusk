// Boot and the one loop: the match is stepped at a fixed 60 Hz, the crowd bounces,
// the clock runs, and the controlled Rover answers the keys. A goal pauses the clock
// for the celebration; full time ends the derby and offers a rematch.
//
// ?shot=play|pass|shot|goal|end stages that scene instead of running the loop, paints
// it twice and sets window.__shotReady for a screenshot — the same pattern the kit's
// starter uses. window.__game exposes the live state for play-testing (screen, score,
// clock, who has the ball).
import { BEST_KEY, STEP } from './config.js';
import { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE, createState, isFullTime, possession } from './state.js';
import { makeCrowd } from './art.js';
import { pickControlled, stepAI } from './ai.js';
import { choosePassTarget, integratePlayer, passBall, separatePlayers, shootBall, stepMatch, tryTackle } from './physics.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { SHOT_TIME, stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') || 1);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

/** Read the best derby kept in this browser, if there is one. */
function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY);
  } catch {
    return null;
  }
}

function saveBest(state) {
  const line = `Rovers ${state.score.home} – ${state.score.away} Blues`;
  try {
    window.localStorage.setItem(BEST_KEY, line);
  } catch {
    // A browser that refuses storage still plays the derby.
  }
  state.best = line;
}

function runShot(name) {
  const staged = stageShot(name);
  renderer.setCrowd(makeCrowd(staged.state.random));
  let painted = 0;
  function paint() {
    renderer.draw(staged.state, staged.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  window.__game = { state: staged.state, screen: staged.screen };
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let state = createState(seedParam);
  state.best = readBest();
  renderer.setCrowd(makeCrowd(state.random));
  let last = performance.now();
  let accumulator = 0;

  window.__game = { state, screen: state.screen };

  function startMatch() {
    state = createState(seedParam);
    state.best = readBest();
    renderer.setCrowd(makeCrowd(state.random));
    window.__game.state = state;
    state.screen = SCREEN_PLAY;
    state.startedAt = performance.now();
    announce('Playing. Rovers against Blues — pass, sprint, shoot.');
  }

  function handleKey(code) {
    if (code === 'Enter' || code === 'Space') {
      if (state.screen === SCREEN_TITLE || state.screen === SCREEN_FULLTIME) {
        if (state.screen === SCREEN_TITLE) startMatch();
        else startMatch();
        return;
      }
    }
    if (state.screen !== SCREEN_PLAY) return;
    if (code === 'Space') {
      const carrier = state.ball.owner;
      if (carrier && carrier === state.controlled) {
        const target = choosePassTarget(state, carrier);
        if (target) {
          passBall(state, carrier, target);
          state.commentary = `${carrier.name} finds ${target.name} with a neat pass.`;
          state.commentaryAt = state.elapsed;
        }
      }
      return;
    }
    if (code === 'KeyX') {
      const carrier = state.ball.owner;
      if (carrier && carrier === state.controlled) {
        shootBall(state, carrier);
        state.commentary = `${carrier.name} pulls the trigger!`;
        state.commentaryAt = state.elapsed;
      }
    }
  }

  function handleClick(point) {
    if (state.screen === SCREEN_TITLE || state.screen === SCREEN_FULLTIME) {
      startMatch();
      return;
    }
    if (state.screen !== SCREEN_PLAY) return;
    const carrier = state.ball.owner;
    if (!carrier || carrier !== state.controlled) return;
    // Click a team-mate to pass straight to them; anywhere else, pass ahead.
    let target = null;
    let bestDist = 44;
    for (const mate of state.players) {
      if (mate.team !== 'home' || mate === carrier) continue;
      const d = Math.hypot(mate.x - point.x, mate.y - point.y);
      if (d < bestDist) {
        bestDist = d;
        target = mate;
      }
    }
    if (!target) target = choosePassTarget(state, carrier);
    if (target) {
      passBall(state, carrier, target);
      state.commentary = `${carrier.name} finds ${target.name} with a neat pass.`;
      state.commentaryAt = state.elapsed;
    }
  }

  /** One fixed step of the match: the human, the AI, the bodies, the ball, the clock. */
  function step(dt) {
    const controlled = state.controlled;
    // Movement: WASD or arrows, Shift to sprint (mind the stamina).
    let mx = 0;
    let my = 0;
    if (input.isHeld('KeyA') || input.isHeld('ArrowLeft')) mx -= 1;
    if (input.isHeld('KeyD') || input.isHeld('ArrowRight')) mx += 1;
    if (input.isHeld('KeyW') || input.isHeld('ArrowUp')) my -= 1;
    if (input.isHeld('KeyS') || input.isHeld('ArrowDown')) my += 1;
    const sprint = input.isHeld('ShiftLeft') || input.isHeld('ShiftRight');
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      // Steer the controlled player directly: their velocity follows the keys.
      controlled.faceX = mx / len;
      controlled.faceY = my / len;
      controlled.sprinting = sprint && controlled.stamina > 1;
      const top = controlled.sprinting ? 305 : 205;
      const tired = controlled.stamina < 25 ? 0.55 + 0.45 * (controlled.stamina / 25) : 1;
      controlled.vx += ((mx / len) * top * tired - controlled.vx) * Math.min(1, dt * 8);
      controlled.vy += ((my / len) * top * tired - controlled.vy) * Math.min(1, dt * 8);
    } else {
      controlled.vx *= 0.8;
      controlled.vy *= 0.8;
      controlled.sprinting = false;
    }

    stepAI(state, state.elapsed, dt);
    for (const player of state.players) integratePlayer(player, dt);
    separatePlayers(state.players);
    // The human tackles by running into the carrier, like the AI does.
    const carrier = state.ball.owner;
    if (carrier && carrier.team !== 'home' && carrier !== controlled) {
      if (tryTackle(state, controlled, carrier, state.elapsed)) {
        state.commentary = `${controlled.name} wins it back with a clean tackle!`;
        state.commentaryAt = state.elapsed;
      }
    }
    stepMatch(state, dt);
    pickControlled(state);

    if (isFullTime(state) && state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_FULLTIME;
      saveBest(state);
      state.commentary = 'Full time at the Harbourside — the derby is done.';
      announce(`Full time: Rovers ${state.score.home}, Blues ${state.score.away}.`);
    }
    window.__game.screen = state.screen;
    window.__game.state = state;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    for (const click of input.takeClicks()) handleClick(click);
    for (const key of input.takeKeys()) handleKey(key);
    if (state.screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        step(STEP);
        accumulator -= STEP;
      }
    }
    renderer.draw(state, now);
  }

  announce('Derby at Dusk. Harbourside Rovers against Dockside Blues. Click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
