// All procedural painting: the pitch and its markings, the two goals and their nets,
// the crowd in the stands, the players in their kits, and the ball — which reads at
// speed by its trail, its shadow and the lift of a shot. No images anywhere.
import { BALL, GOAL, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';
import { goalCentreY, staminaFraction } from './state.js';

/** The crowd dots: fixed seats, colours and phases, so the stands never jump. */
export function makeCrowd(random) {
  const seats = [];
  const rows = [
    { y: 18, count: 46, size: 7 },
    { y: 40, count: 46, size: 7 },
    { y: 62, count: 46, size: 7 },
    { y: 668, count: 46, size: 7 },
    { y: 690, count: 46, size: 7 },
  ];
  const colours = [PALETTE.crowdA, PALETTE.crowdB, PALETTE.crowdC, PALETTE.crowdD];
  for (const row of rows) {
    for (let i = 0; i < row.count; i += 1) {
      seats.push({
        x: 60 + (i + 0.5) * ((1280 - 120) / row.count),
        y: row.y,
        size: row.size,
        colour: colours[Math.floor(random() * colours.length)],
        phase: random() * Math.PI * 2,
      });
    }
  }
  return seats;
}

export function drawStands(ctx, crowd, excitement, time) {
  ctx.fillStyle = PALETTE.standRoof;
  ctx.fillRect(0, 0, 1280, 92);
  ctx.fillRect(0, 640, 1280, 80);
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 8, 1280, 76);
  ctx.fillRect(0, 648, 1280, 64);
  for (const seat of crowd) {
    const bounce = excitement * Math.abs(Math.sin(time * 0.006 + seat.phase)) * 7;
    ctx.fillStyle = seat.colour;
    ctx.beginPath();
    ctx.arc(seat.x, seat.y - bounce, seat.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(238,241,245,0.75)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('H A R B O U R S I D E', 640, 84);
}

export function drawPitch(ctx, time) {
  const { x, y, width, height } = PITCH;
  ctx.fillStyle = PALETTE.grassA;
  ctx.fillRect(x, y, width, height);
  // Mowing stripes.
  ctx.fillStyle = PALETTE.grassB;
  const stripes = 8;
  for (let i = 0; i < stripes; i += 1) {
    if (i % 2 === 0) ctx.fillRect(x + (i * width) / stripes, y, width / stripes, height);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 3, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas, six-yard boxes, spots and corner arcs — the marked areas.
  for (const side of [0, 1]) {
    const ex = side === 0 ? x : x + width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(ex, ex + dir * 150), y + height / 2 - 150, 150, 300);
    ctx.strokeRect(Math.min(ex, ex + dir * 62), y + height / 2 - 88, 62, 176);
    ctx.beginPath();
    ctx.arc(ex + dir * 108, y + height / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + dir * 62, y + height / 2, 52, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    const cyTop = y;
    const cyBottom = y + height;
    ctx.beginPath();
    ctx.arc(ex, cyTop, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex, cyBottom, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const cy = goalCentreY();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const dir = side === 0 ? -1 : 1;
    // Net, drawn as a mesh behind the mouth.
    ctx.fillStyle = 'rgba(248,250,252,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), cy - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
    ctx.strokeStyle = 'rgba(248,250,252,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const ny = cy - GOAL.halfHeight + (i * GOAL.halfHeight * 2) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(gx + dir * GOAL.depth, ny);
      ctx.stroke();
    }
    for (let i = 0; i <= 2; i += 1) {
      const nx = gx + dir * (i * GOAL.depth) / 2;
      ctx.beginPath();
      ctx.moveTo(nx, cy - GOAL.halfHeight);
      ctx.lineTo(nx, cy + GOAL.halfHeight);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.halfHeight);
    ctx.lineTo(gx, cy + GOAL.halfHeight);
    ctx.stroke();
  }
}

/** One player: kit, number, the ring on the player you control, a stamina bar. */
export function drawPlayer(ctx, player, controlled, time) {
  const team = player.team === 'home' ? TEAMS.home : TEAMS.away;
  const isKeeper = player.role === 'keeper';
  if (controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 10 + Math.sin(time * 0.005) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER.radius - 2, PLAYER.radius * 0.9, PLAYER.radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: shirt circle, shorts arc, head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(player.x, player.y + PLAYER.radius * 0.45, PLAYER.radius * 0.55, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(player.x + player.faceX * 3, player.y + player.faceY * 3 - 4, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Keeper's gloves: two dots at the sides.
  if (isKeeper) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(player.x - 10, player.y + 2, 3, 0, Math.PI * 2);
    ctx.arc(player.x + 10, player.y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Number, in the shirt's contrast colour.
  ctx.fillStyle = team.shirt === '#f5a623' ? '#1d1300' : '#ffffff';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
  ctx.textBaseline = 'alphabetic';
  // Stamina bar under the controlled player — tired legs show.
  if (controlled) {
    const frac = staminaFraction(player);
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(player.x - w / 2, player.y + PLAYER.radius + 9, w, 5);
    ctx.fillStyle = frac > 0.5 ? '#4ade80' : frac > 0.25 ? '#f2c94c' : '#e5534b';
    ctx.fillRect(player.x - w / 2, player.y + PLAYER.radius + 9, w * frac, 5);
  }
}

/** The ball: a shadow on the grass, the ball itself lifted by its height, and a trail. */
export function drawBall(ctx, state) {
  const ball = state.ball;
  // Trail: the pass that travels, fading behind the ball.
  const trail = state.ballTrail;
  for (let i = 0; i < trail.length; i += 1) {
    const spot = trail[i];
    const alpha = (i / trail.length) * 0.28;
    ctx.fillStyle = `rgba(248,250,252,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y - spot.z, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const lift = ball.z;
  ctx.fillStyle = PALETTE.ballShadow;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 3, BALL.radius * (1 - lift / 160), BALL.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  const scale = 1 + lift / 220;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL.radius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(ball.x - 1.5, by - 1.5, 2, 0, Math.PI * 2);
  ctx.arc(ball.x + 2.5, by + 2, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

/** The receiver of a pass in flight gets a ring, so the pass reads as a move. */
export function drawPassTarget(ctx, state, time) {
  const flight = state.passFlight;
  if (!flight || !flight.to) return;
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(flight.to.x, flight.to.y, PLAYER.radius + 8 + Math.sin(time * 0.006) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Confetti over the goal that was scored in. */
export function drawConfetti(ctx, state) {
  for (const piece of state.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.spin);
    ctx.fillStyle = piece.colour;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}
