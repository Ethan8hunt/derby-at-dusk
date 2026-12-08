// The deterministic screenshot scenes behind ?shot=play|pass|shot|goal (and title, for
// an unknown name). Each one stages the real state directly — no separate mock scene —
// and paints it at a fixed time, so the same URL always gives the same frame and the
// frame is what the game really looks like.
// Every staged play scene shows as much of a complete soccer game as the state allows:
// the marked pitch with both goals, two teams in their kits, the ball, the scoreboard
// and the clock, with the match live and able to end.
import { BALL, GOAL, PITCH } from './config.js';
import { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE, createState, goalCentreY } from './state.js';

/** The fixed clock each shot paints at, so the crowd bounce and glow never vary. */
export const SHOT_TIME = 2400;

function baseState() {
  const state = createState(7);
  state.screen = SCREEN_PLAY;
  state.elapsed = 46; // 34' on the board
  state.score = { home: 1, away: 0 };
  state.crowd = 0.45;
  return state;
}

/** Put the Rovers in a passing shape: Ferreira on the ball, Adeyemi ahead in space. */
function passingShape(state) {
  const [keeper, def1, def2, mid, striker] = state.players.slice(0, 5);
  striker.x = 640;
  striker.y = 380;
  striker.faceX = 1;
  striker.faceY = -0.3;
  mid.x = 780;
  mid.y = 250;
  mid.faceX = 1;
  mid.faceY = 0;
  def1.x = 480;
  def1.y = 220;
  def2.x = 500;
  def2.y = 520;
  keeper.x = PITCH.x + 30;
  keeper.y = goalCentreY();
  const blues = state.players.slice(5);
  blues[0].x = PITCH.x + PITCH.width - 30;
  blues[0].y = goalCentreY();
  blues[1].x = 700;
  blues[1].y = 470;
  blues[2].x = 760;
  blues[2].y = 330;
  blues[3].x = 880;
  blues[3].y = 210;
  blues[4].x = 920;
  blues[4].y = 430;
  return { keeper, def1, def2, mid, striker, blues };
}

export function stageShot(name) {
  if (name === 'pass') {
    const state = baseState();
    const { mid, striker } = passingShape(state);
    // The pass is travelling: Ferreira has released it, Adeyemi is ringed to receive.
    state.ball.owner = null;
    state.ball.x = 712;
    state.ball.y = 312;
    state.ball.vx = 420;
    state.ball.vy = -160;
    state.ball.z = 8;
    state.ball.vz = 0;
    state.ball.lastTouch = 'home';
    state.ballTrail = [
      { x: 648, y: 372, z: 2 },
      { x: 668, y: 354, z: 4 },
      { x: 688, y: 336, z: 6 },
      { x: 700, y: 324, z: 7 },
    ];
    state.passFlight = { from: striker, to: mid, at: state.elapsed };
    state.controlled = striker;
    state.commentary = 'Ferreira slides it through — Adeyemi is away down the right!';
    return { state, screen: SCREEN_PLAY, time: SHOT_TIME };
  }
  if (name === 'shot') {
    const state = baseState();
    const { striker, blues } = passingShape(state);
    // Ferreira has shot: the ball rises toward the top corner, the keeper dives.
    striker.x = 900;
    striker.y = 420;
    striker.faceX = 1;
    striker.faceY = -0.5;
    // The marking defender gives the striker room, so the shot reads cleanly.
    blues[4].x = 980;
    blues[4].y = 510;
    state.ball.owner = null;
    state.ball.x = 1010;
    state.ball.y = 330;
    state.ball.vx = 560;
    state.ball.vy = -190;
    state.ball.z = 34;
    state.ball.vz = 40;
    state.ball.lastTouch = 'home';
    state.ballTrail = [
      { x: 918, y: 408, z: 4 },
      { x: 946, y: 386, z: 14 },
      { x: 974, y: 362, z: 24 },
      { x: 996, y: 344, z: 30 },
    ];
    state.shotFlight = { team: 'home', at: state.elapsed };
    const keeper = blues[0];
    keeper.x = PITCH.x + PITCH.width - 46;
    keeper.y = goalCentreY() - 52;
    state.controlled = striker;
    state.shots.home = 3;
    state.commentary = 'Ferreira pulls the trigger — it is rising toward the top corner!';
    return { state, screen: SCREEN_PLAY, time: SHOT_TIME };
  }
  if (name === 'goal') {
    const state = baseState();
    state.score = { home: 2, away: 0 };
    state.elapsed = 71; // 53' on the board
    passingShape(state);
    // The ball is in the net, the crowd is up, the confetti is falling.
    state.ball.owner = null;
    state.ball.x = PITCH.x + PITCH.width - 8;
    state.ball.y = goalCentreY() - 30;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.z = 0;
    state.celebrate = 2.2;
    state.celebrateTeam = 'home';
    state.crowd = 1;
    state.commentary = 'GOAL! Ferreira finds the corner — the Harbourside erupts!';
    const colours = ['#f5a623', '#f8fafc', '#3b82f6', '#f2c94c'];
    for (let i = 0; i < 90; i += 1) {
      state.confetti.push({
        x: PITCH.x + PITCH.width - 60 + (state.random() - 0.5) * 260,
        y: PITCH.y + state.random() * 60,
        vx: (state.random() - 0.5) * 120,
        vy: 40 + state.random() * 130,
        colour: colours[Math.floor(state.random() * colours.length)],
        size: 4 + state.random() * 5,
        spin: state.random() * Math.PI,
      });
    }
    return { state, screen: SCREEN_PLAY, time: SHOT_TIME };
  }
  if (name === 'end') {
    const state = baseState();
    state.screen = SCREEN_FULLTIME;
    state.elapsed = 120;
    state.score = { home: 2, away: 1 };
    state.shots = { home: 7, away: 5 };
    state.passes = { home: 31, away: 26 };
    state.best = 'Rovers 2 – 1 Blues';
    state.commentary = 'Full time at the Harbourside — the derby is done.';
    return { state, screen: SCREEN_FULLTIME, time: SHOT_TIME };
  }
  if (name === 'play') {
    const state = baseState();
    const { mid, striker } = passingShape(state);
    // Mid-match, Rovers a goal up: Ferreira carries the ball into the Blues half,
    // Adeyemi ahead of him, the Blues pressing, the clock at 34'.
    striker.x = 660;
    striker.y = 360;
    striker.faceX = 1;
    striker.faceY = -0.2;
    state.ball.owner = striker;
    state.ball.lastTouch = 'home';
    state.controlled = striker;
    state.passes.home = 12;
    state.passes.away = 9;
    state.shots.home = 2;
    state.commentary = 'Rovers build from the back — Ferreira carries it into the Blues half.';
    return { state, screen: SCREEN_PLAY, time: SHOT_TIME };
  }
  const state = createState(7);
  state.screen = SCREEN_TITLE;
  state.commentary = 'Welcome to the Harbourside — Rovers against Blues, under the lights.';
  return { state, screen: SCREEN_TITLE, time: SHOT_TIME };
}
