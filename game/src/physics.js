// The ball and the bodies: rolling, bouncing, lofted passes, rising shots, tackles,
// goals and kickoffs. Nothing here draws anything; it only moves the state.
import { AI, BALL, GOAL, MATCH_SECONDS, PITCH, PLAYER, STAMINA } from './config.js';
import {
  attackGoalX, distance, goalCentreY, inGoalMouth, isFullTime, resetKickoff, topSpeed,
} from './state.js';

/** Move a player toward (tx, ty) at their top speed, facing the way they run. */
export function movePlayerToward(player, tx, ty, dt, sprint) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return;
  }
  player.sprinting = sprint && player.stamina > 1;
  const speed = topSpeed(player);
  const ux = dx / dist;
  const uy = dy / dist;
  player.vx += (ux * speed - player.vx) * Math.min(1, dt * 8);
  player.vy += (uy * speed - player.vy) * Math.min(1, dt * 8);
  player.faceX = ux;
  player.faceY = uy;
}

/** Apply velocity, keep players on the pitch, drain or refill stamina. */
export function integratePlayer(player, dt) {
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const margin = PLAYER.radius + 2;
  player.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.width - margin, player.x));
  player.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.height - margin, player.y));
  if (player.sprinting && Math.hypot(player.vx, player.vy) > 60) {
    player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrain * dt);
  } else {
    player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.regen * dt);
  }
}

/** Keep two players from standing inside each other. */
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 2;
      if (dist > 0 && dist < min) {
        const push = (min - dist) / 2;
        const ux = dx / dist;
        const uy = dy / dist;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
      }
    }
  }
}

/** A pass: pick the teammate the passer should find, and the speed to reach them. */
export function choosePassTarget(state, passer) {
  const mates = state.players.filter((p) => p.team === passer.team && p !== passer);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    // Prefer a mate ahead of the passer, toward the goal, and in space.
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    const attackX = passer.team === 'home' ? 1 : -1;
    const forward = (dx * attackX) / (dist || 1);
    let space = 0;
    for (const foe of state.players) {
      if (foe.team !== passer.team) space += Math.max(0, 120 - distance(mate.x, mate.y, foe.x, foe.y));
    }
    const score = forward * 2.2 - dist / 420 - space / 260 + (mate.role === 'striker' ? 0.35 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** Kick the ball from a player toward a point, with optional loft. */
export function kickBall(state, from, tx, ty, speed, height) {
  const ball = state.ball;
  const dx = tx - from.x;
  const dy = ty - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.z = 0;
  ball.vz = height > 0 ? Math.sqrt(2 * BALL.gravity * height) : 0;
  ball.owner = null;
  ball.lastTouch = from.team;
}

/** Pass to a teammate: the ball travels, rising a little, and the receiver is ringed. */
export function passBall(state, passer, target) {
  const dist = distance(passer.x, passer.y, target.x, target.y);
  // Lead the receiver: aim where they will be, not where they are.
  const lead = Math.min(0.45, dist / BALL.passSpeed);
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  kickBall(state, passer, tx, ty, BALL.passSpeed + dist * 0.4, BALL.passHeight);
  state.passFlight = { from: passer, to: target, at: state.elapsed };
  state.passes[passer.team] += 1;
  return target;
}

/** Shoot at the goal the shooter's team attacks. A shot rises off the boot. */
export function shootBall(state, shooter) {
  const goalX = attackGoalX(shooter.team);
  const cy = goalCentreY();
  // Aim at a corner: top or bottom, away from the keeper's spot.
  const keeper = state.players.find((p) => p.team !== shooter.team && p.role === 'keeper');
  const aimY = keeper && keeper.y > cy ? cy - GOAL.halfHeight * 0.72 : cy + GOAL.halfHeight * 0.72;
  kickBall(state, shooter, goalX, aimY, BALL.shotSpeed, BALL.shotHeight);
  state.shotFlight = { team: shooter.team, at: state.elapsed };
  state.shots[shooter.team] += 1;
  return { x: goalX, y: aimY };
}

/** A tackle: a defender running into the carrier wins the ball, then cannot try again. */
export function tryTackle(state, defender, carrier, now) {
  if (now < state.protectUntil) return false; // the kickoff team gets a beat
  if (now - defender.tackleAt < PLAYER.tackleCooldown) return false;
  defender.tackleAt = now;
  if (distance(defender.x, defender.y, carrier.x, carrier.y) < PLAYER.radius * 2 + 6) {
    state.ball.owner = defender;
    state.ball.lastTouch = defender.team;
    return true;
  }
  return false;
}

/** Step the ball: roll, bounce off the boards, rise and fall, cross the line. */
export function stepBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    const owner = ball.owner;
    ball.x = owner.x + owner.faceX * (PLAYER.radius + BALL.radius + 2);
    ball.y = owner.y + owner.faceY * (PLAYER.radius + BALL.radius + 2);
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
    state.ballTrail = [];
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const keep = Math.pow(BALL.friction, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  if (Math.hypot(ball.vx, ball.vy) < 12 && ball.z === 0) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Trail for the pass that travels: the last few spots, fading as it rolls.
  state.ballTrail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (state.ballTrail.length > 14) state.ballTrail.shift();

  // Top and bottom boards: the ball bounces back into play.
  if (ball.y < PITCH.y + BALL.radius) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.72;
  }
  if (ball.y > PITCH.y + PITCH.height - BALL.radius) {
    ball.y = PITCH.y + PITCH.height - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.72;
  }

  // The end lines: in the mouth it is a goal, outside it the ball bounces back.
  const left = PITCH.x;
  const right = PITCH.x + PITCH.width;
  if (ball.x < left + BALL.radius) {
    if (inGoalMouth(ball.y) && ball.vx < 0) return 'away';
    ball.x = left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.72;
  }
  if (ball.x > right - BALL.radius) {
    if (inGoalMouth(ball.y) && ball.vx > 0) return 'home';
    ball.x = right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.72;
  }
  return null;
}

/** A loose ball is trapped by the first player close enough to it. The pass's intended
 * receiver can trap a hotter ball than anyone else — a pass should find its man. */
export function trapLooseBall(state) {
  const ball = state.ball;
  if (ball.owner || ball.z > 26) return;
  const receiver = state.passFlight ? state.passFlight.to : null;
  const speed = Math.hypot(ball.vx, ball.vy);
  let best = null;
  let bestDist = PLAYER.trapRadius;
  for (const player of state.players) {
    const limit = player === receiver ? 580 : 420;
    if (speed > limit) continue;
    const d = distance(player.x, player.y, ball.x, ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  if (best) {
    ball.owner = best;
    ball.lastTouch = best.team;
    state.passFlight = null;
    state.shotFlight = null;
  }
}

/** A goal: the score, the celebration, the crowd, and the kickoff that follows. */
export function onGoal(state, scoringTeam) {
  state.score[scoringTeam] += 1;
  state.celebrate = 2.6;
  state.celebrateTeam = scoringTeam;
  state.crowd = 1;
  state.ball.owner = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  const scorer = state.players.find((p) => p.team === scoringTeam && p.role === 'striker');
  const name = scorer ? scorer.name : scoringTeam === 'home' ? 'Rovers' : 'Blues';
  state.commentary = `GOAL! ${name} finds the corner — the Harbourside erupts!`;
  state.commentaryAt = state.elapsed;
  // Confetti over the goal that was scored in.
  const gx = scoringTeam === 'home' ? PITCH.x + PITCH.width - 60 : PITCH.x + 60;
  const colours = ['#f5a623', '#f8fafc', '#3b82f6', '#f2c94c'];
  for (let i = 0; i < 90; i += 1) {
    state.confetti.push({
      x: gx + (state.random() - 0.5) * 260,
      y: PITCH.y + state.random() * 60,
      vx: (state.random() - 0.5) * 120,
      vy: 40 + state.random() * 130,
      colour: colours[Math.floor(state.random() * colours.length)],
      size: 4 + state.random() * 5,
      spin: state.random() * Math.PI,
    });
  }
}

/** After the celebration, everyone goes back for the kickoff. */
export function afterGoalKickoff(state) {
  const conceding = state.celebrateTeam === 'home' ? 'away' : 'home';
  resetKickoff(state, conceding);
  state.celebrate = 0;
  state.celebrateTeam = null;
  state.commentary = 'Back underway at the Harbourside — the derby is alive.';
  state.commentaryAt = state.elapsed;
}

/** One fixed simulation step while the match is live. */
export function stepMatch(state, dt) {
  if (state.celebrate > 0) {
    state.celebrate -= dt;
    state.crowd = Math.max(0.5, state.crowd - dt * 0.12);
    for (const piece of state.confetti) {
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.vy += 60 * dt;
      piece.spin += dt * 6;
    }
    state.confetti = state.confetti.filter((p) => p.y < PITCH.y + PITCH.height + 40);
    if (state.celebrate <= 0) afterGoalKickoff(state);
    return;
  }
  state.elapsed += dt;
  state.crowd = Math.max(0.25, state.crowd - dt * 0.05);
  const goal = stepBall(state, dt);
  if (goal) {
    onGoal(state, goal);
    return;
  }
  trapLooseBall(state);
}
