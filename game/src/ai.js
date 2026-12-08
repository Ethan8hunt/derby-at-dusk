// The brains of the other nine players: pressing the carrier, shaping a move, shooting
// when the goal is there, and a keeper who shuffles and dives. The human's player is
// never decided here — the keyboard decides them.
import { AI, GOAL, PITCH, PLAYER } from './config.js';
import {
  attackGoalX, distance, goalCentreY, possession,
} from './state.js';
import {
  choosePassTarget, movePlayerToward, passBall, shootBall, tryTackle,
} from './physics.js';

/** Where an outfield player should stand when their team has the ball: push up, wide. */
function attackingSpot(state, player) {
  const attackX = player.team === 'home' ? 1 : -1;
  const baseX = player.homeX + attackX * 150;
  const spreadY = player.homeY + (player.role === 'striker' ? 0 : 0);
  return { x: baseX, y: spreadY };
}

/** Where an outfield player should stand when defending: between the ball and their goal. */
function defendingSpot(state, player) {
  const ownGoalX = player.team === 'home' ? PITCH.x : PITCH.x + PITCH.width;
  const ball = state.ball;
  const t = 0.35;
  return {
    x: player.homeX + (ball.x - player.homeX) * t * 0.4 + (ownGoalX - player.homeX) * 0,
    y: player.homeY + (ball.y - player.homeY) * t,
  };
}

/** The keeper's spot: on the line between the ball and the middle of the goal. */
function keeperSpot(state, player) {
  const ownGoalX = player.team === 'home' ? PITCH.x + 26 : PITCH.x + PITCH.width - 26;
  const ball = state.ball;
  const t = 0.22;
  const y = goalCentreY() + (ball.y - goalCentreY()) * t;
  return { x: ownGoalX, y: Math.max(goalCentreY() - GOAL.halfHeight + 10, Math.min(goalCentreY() + GOAL.halfHeight - 10, y)) };
}

/** A carrier decides: shoot if the goal is there, pass if pressed, else dribble up. */
function carrierDecision(state, player, now) {
  const goalX = attackGoalX(player.team);
  const goalDist = distance(player.x, player.y, goalX, goalCentreY());
  const pressed = state.players.some(
    (foe) => foe.team !== player.team && distance(foe.x, foe.y, player.x, player.y) < AI.pressRadius,
  );
  if (goalDist < AI.shootRange && Math.abs(player.y - goalCentreY()) < 190) {
    const aim = shootBall(state, player);
    state.commentary = `${player.name} pulls the trigger!`;
    state.commentaryAt = state.elapsed;
    return;
  }
  if (pressed || now - player.decideAt > 1.6) {
    const target = choosePassTarget(state, player);
    if (target) {
      passBall(state, player, target);
      state.commentary = `${player.name} spreads it wide to ${target.name}.`;
      state.commentaryAt = state.elapsed;
      player.decideAt = now;
      return;
    }
  }
  // Dribble: carry the ball toward the goal, a little wide of the nearest defender.
  const foe = state.players
    .filter((p) => p.team !== player.team)
    .sort((a, b) => distance(a.x, a.y, player.x, player.y) - distance(b.x, b.y, player.x, player.y))[0];
  let ty = player.y;
  if (foe && distance(foe.x, foe.y, player.x, player.y) < 90) {
    ty = player.y + (player.y < goalCentreY() ? -60 : 60);
  }
  movePlayerToward(player, player.x + (player.team === 'home' ? 120 : -120), ty, 1 / 60, false);
  player.decideAt = now;
}

/** One AI step for a single player. `now` is the match clock in seconds. */
export function stepPlayerAI(state, player, now, dt) {
  const ball = state.ball;
  const carrier = ball.owner;
  const myTeamHasIt = carrier && carrier.team === player.team;

  if (player.role === 'keeper') {
    // A shot in flight at my goal: dive across to cut it off.
    if (state.shotFlight && state.shotFlight.team !== player.team) {
      const goalX = player.team === 'home' ? PITCH.x : PITCH.x + PITCH.width;
      const diving = Math.abs(ball.x - goalX) < 320 && Math.abs(ball.y - goalCentreY()) < 200;
      if (diving) {
        movePlayerToward(player, goalX, ball.y, dt, true);
        return;
      }
    }
    const spot = keeperSpot(state, player);
    const dx = spot.x - player.x;
    const dy = spot.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) movePlayerToward(player, spot.x, spot.y, dt, false);
    else {
      player.vx *= 0.8;
      player.vy *= 0.8;
    }
    return;
  }

  if (carrier === player) {
    if (now >= player.decideAt) carrierDecision(state, player, now);
    return;
  }

  // A pass is coming to this player: run onto it, don't hold shape.
  if (state.passFlight && state.passFlight.to === player) {
    movePlayerToward(player, ball.x + ball.vx * 0.25, ball.y + ball.vy * 0.25, dt, false);
    return;
  }

  if (myTeamHasIt) {
    // My team has it: spread out and offer a pass — strikers run at the goal.
    const spot = attackingSpot(state, player);
    movePlayerToward(player, spot.x, spot.y, dt, false);
    return;
  }

  // Defending: the nearest outfield player presses the carrier, the rest hold shape.
  const presser = state.players
    .filter((p) => p.team === player.team && p.role !== 'keeper')
    .sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y))[0];
  if (presser === player) {
    const targetX = carrier ? carrier.x : ball.x;
    const targetY = carrier ? carrier.y : ball.y;
    // Press, but do not sprint from distance: the carrier gets a beat to play the
    // ball, and the press only becomes a sprint once the defender is on them.
    const closing = distance(player.x, player.y, targetX, targetY) < 150;
    movePlayerToward(player, targetX, targetY, dt, closing);
    if (carrier && carrier.team !== player.team) {
      if (tryTackle(state, player, carrier, now)) {
        state.commentary = `${player.name} wins it back with a clean tackle!`;
        state.commentaryAt = state.elapsed;
      }
    }
    return;
  }
  const spot = defendingSpot(state, player);
  movePlayerToward(player, spot.x, spot.y, dt, false);
}

/** Run the AI for every player the human is not controlling. */
export function stepAI(state, now, dt) {
  for (const player of state.players) {
    if (player === state.controlled) continue;
    stepPlayerAI(state, player, now, dt);
  }
  // The human's team-mates still need a presser when the human is the carrier's
  // marker: handled above, since stepPlayerAI runs for all of them.
}

/** After a pass or a turnover, the human takes the Rover nearest the ball. */
export function pickControlled(state) {
  const ball = state.ball;
  const rovers = state.players.filter((p) => p.team === 'home' && p.role !== 'keeper');
  let best = state.controlled;
  let bestDist = Infinity;
  for (const rover of rovers) {
    const d = distance(rover.x, rover.y, ball.x, ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = rover;
    }
  }
  // Only switch when the ball is loose or with the Blues, or the new man is much closer.
  if (!ball.owner || ball.owner.team === 'away' || bestDist < distance(state.controlled.x, state.controlled.y, ball.x, ball.y) - 120) {
    state.controlled = best;
  }
}
