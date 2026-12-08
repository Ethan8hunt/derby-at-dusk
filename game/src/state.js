// The match state: two teams of five, the ball, the score, the clock, and what the
// screen is showing. One state object is the whole game; the renderer only reads it.
import {
  AI, BALL, GOAL, MATCH_SECONDS, PITCH, PLAYER, SQUAD, SQUAD_AWAY, STAMINA, TEAMS,
} from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_FULLTIME = 'fulltime';

/** Where a player stands at kickoff: their formation spot, from their own goal. */
function formationSpot(team, squad, index) {
  const slot = squad[index];
  const x = team.attackX === 1
    ? PITCH.x + slot.fx * PITCH.width
    : PITCH.x + PITCH.width - slot.fx * PITCH.width;
  return { x, y: PITCH.y + slot.fy * PITCH.height };
}

function makePlayer(team, squad, index) {
  const slot = squad[index];
  const spot = formationSpot(team, squad, index);
  return {
    team: team.id,
    number: slot.number,
    name: slot.name,
    role: slot.role,
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    homeX: spot.x,
    homeY: spot.y,
    faceX: team.attackX,
    faceY: 0,
    stamina: STAMINA.max,
    sprinting: false,
    tackleAt: -10,
    decideAt: 0,
    targetX: spot.x,
    targetY: spot.y,
  };
}

export function createState(seed = 1) {
  const random = createRandom(seed);
  const state = {
    screen: SCREEN_TITLE,
    random,
    seed,
    home: TEAMS.home,
    away: TEAMS.away,
    players: [
      ...SQUAD.map((slot, i) => makePlayer(TEAMS.home, SQUAD, i)),
      ...SQUAD_AWAY.map((slot, i) => makePlayer(TEAMS.away, SQUAD_AWAY, i)),
    ],
    ball: { x: PITCH.x + PITCH.width / 2, y: PITCH.y + PITCH.height / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 'home' },
    score: { home: 0, away: 0 },
    /** Seconds of match played. The clock shows it as 0' to 90'. */
    elapsed: 0,
    /** The player the human controls right now (always a Rover). */
    controlled: null,
    /** Seconds left of the goal celebration; 0 when play is live. */
    celebrate: 0,
    celebrateTeam: null,
    /** Seconds left of the kickoff pause after a goal. */
    kickoffPause: 0,
    /** No tackle lands before this match time: the kickoff team gets a beat to play. */
    protectUntil: 0,
    /** Crowd excitement 0..1: jumps on a goal, then fades. */
    crowd: 0.25,
    /** Confetti particles, each {x, y, vx, vy, colour, size, spin}. */
    confetti: [],
    /** The ball's recent positions, for the trail that shows a pass travelling. */
    ballTrail: [],
    /** The commentary line under the pitch, and who said it. */
    commentary: 'Welcome to the Harbourside — Rovers against Blues, under the lights.',
    commentaryAt: 0,
    /** Shots on target, for the full-time panel. */
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    /** Best result kept in this browser, read at boot. */
    best: null,
    startedAt: 0,
    /** A pass in flight: {from, to, at} so the receiver can be ringed. */
    passFlight: null,
    /** A shot in flight: {team} so the keeper can dive at it. */
    shotFlight: null,
  };
  state.controlled = state.players[4]; // Ferreira, the Rovers striker, starts on the ball
  resetKickoff(state, 'home');
  return state;
}

/** Put everyone on their formation spots and the ball on the centre spot. */
export function resetKickoff(state, kickoffTeam) {
  for (const player of state.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.faceX = player.team === 'home' ? 1 : -1;
    player.faceY = 0;
  }
  state.ball.x = PITCH.x + PITCH.width / 2;
  state.ball.y = PITCH.y + PITCH.height / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.owner = null;
  state.ballTrail = [];
  state.passFlight = null;
  state.shotFlight = null;
  state.kickoffPause = 0;
  state.protectUntil = state.elapsed + 1.5;
  // The kickoff team's striker starts a step behind the ball, facing the goal.
  const taker = state.players.find((p) => p.team === kickoffTeam && p.role === 'striker');
  if (taker) {
    taker.x = state.ball.x - (kickoffTeam === 'home' ? 34 : -34);
    taker.y = state.ball.y;
    state.ball.owner = taker;
    if (kickoffTeam === 'home') state.controlled = taker;
  }
}

/** The clock as the crowd sees it: 0' to 90'. */
export function matchMinute(state) {
  return Math.min(90, Math.floor((state.elapsed / MATCH_SECONDS) * 90));
}

/** True once the 90 minutes are up. */
export function isFullTime(state) {
  return state.elapsed >= MATCH_SECONDS;
}

export function scoreLine(state) {
  return `${state.score.home} – ${state.score.away}`;
}

/** The result line for the full-time panel. */
export function resultLine(state) {
  if (state.score.home > state.score.away) return 'Rovers win the derby!';
  if (state.score.home < state.score.away) return 'Blues take the derby.';
  return 'Honours even in the derby.';
}

/** Stamina as a fraction, for the bar under the controlled player. */
export function staminaFraction(player) {
  return Math.max(0, Math.min(1, player.stamina / STAMINA.max));
}

/** A player's top speed right now: tired legs are slower legs. */
export function topSpeed(player) {
  const tired = player.stamina < STAMINA.tiredBelow
    ? 0.55 + 0.45 * (player.stamina / STAMINA.tiredBelow)
    : 1;
  return (player.sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * tired;
}

export function goalCentreY() {
  return PITCH.y + PITCH.height / 2;
}

/** The x of the goal line a team attacks. */
export function attackGoalX(teamId) {
  return teamId === 'home' ? PITCH.x + PITCH.width : PITCH.x;
}

/** True when the ball is inside the goal mouth's height. */
export function inGoalMouth(y) {
  return Math.abs(y - goalCentreY()) < GOAL.halfHeight;
}

/** Distance between two points. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The ball's owner, or null when it is loose. */
export function ballOwner(state) {
  return state.ball.owner;
}

/** Which team has the ball, or null when it is loose. */
export function possession(state) {
  return state.ball.owner ? state.ball.owner.team : null;
}
