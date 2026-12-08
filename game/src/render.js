// The screens: title, the match itself, the goal banner, and full time. The canvas
// letterboxes the fixed 1280x720 pitch into the window, so the game looks the same
// at any size and the screenshots are always the same frame.
import { PALETTE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { matchMinute, resultLine, scoreLine, SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { drawBall, drawConfetti, drawGoals, drawPassTarget, drawPitch, drawPlayer, drawStands } from './art.js';

export { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let crowd = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
  }

  function frame() {
    const scale = Math.min(canvas.width / VIEW_WIDTH, canvas.height / VIEW_HEIGHT);
    const offsetX = (canvas.width - VIEW_WIDTH * scale) / 2;
    const offsetY = (canvas.height - VIEW_HEIGHT * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.fillStyle = '#0b0f16';
    ctx.fillRect(-offsetX / scale, -offsetY / scale, canvas.width / scale, canvas.height / scale);
  }

  function drawScoreboard(state) {
    const minute = matchMinute(state);
    const label = `ROV  ${state.score.home} – ${state.score.away}  DOC    ${minute}'`;
    ctx.font = '700 24px system-ui, sans-serif';
    const width = ctx.measureText(label).width + 44;
    const x = (VIEW_WIDTH - width) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, 6, width, 40, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, VIEW_WIDTH / 2, 27);
    ctx.textBaseline = 'alphabetic';
    // Possession dot: whose ball it is, under the score.
    const poss = state.ball.owner ? state.ball.owner.team : state.ball.lastTouch;
    ctx.fillStyle = poss === 'home' ? '#f5a623' : '#3b82f6';
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH / 2 - width / 2 + 16, 26, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = poss === 'home' ? '#3b82f6' : '#f5a623';
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH / 2 + width / 2 - 16, 26, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCommentary(state) {
    const text = state.commentary;
    ctx.font = '500 15px system-ui, sans-serif';
    const width = Math.min(1060, ctx.measureText(text).width + 36);
    const x = (VIEW_WIDTH - width) / 2;
    const y = VIEW_HEIGHT - 58;
    ctx.fillStyle = 'rgba(16,22,35,0.88)';
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, width, 32, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, VIEW_WIDTH / 2, y + 17);
    ctx.textBaseline = 'alphabetic';
  }

  function drawControlsHint() {
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'center';
    ctx.fillText('Move  WASD / arrows      Sprint  Shift      Pass  Space (or click a team-mate)      Shoot  X', VIEW_WIDTH / 2, VIEW_HEIGHT - 8);
  }

  function drawMatch(state, time) {
    drawStands(ctx, crowd, state.crowd, time);
    drawPitch(ctx, time);
    drawGoals(ctx);
    drawPassTarget(ctx, state, time);
    const players = [...state.players].sort((a, b) => a.y - b.y);
    for (const player of players) drawPlayer(ctx, player, player === state.controlled, time);
    drawBall(ctx, state);
    drawConfetti(ctx, state);
    drawScoreboard(state);
    drawCommentary(state);
    drawControlsHint();
    if (state.celebrate > 0 && state.celebrateTeam) {
      const team = state.celebrateTeam === 'home' ? 'ROVERS' : 'BLUES';
      const alpha = Math.min(1, state.celebrate);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 84px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = PALETTE.banner;
      ctx.fillText(`GOAL! ${team}`, VIEW_WIDTH / 2, 300);
      ctx.shadowBlur = 0;
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(scoreLine(state), VIEW_WIDTH / 2, 348);
      ctx.restore();
    }
  }

  function drawTitle(state, time) {
    drawStands(ctx, crowd, 0.3, time);
    drawPitch(ctx, time);
    drawGoals(ctx);
    // The two teams lined up for kickoff behind a dim veil.
    const players = [...state.players].sort((a, b) => a.y - b.y);
    for (const player of players) drawPlayer(ctx, player, false, time);
    drawBall(ctx, state);
    ctx.fillStyle = 'rgba(11,15,22,0.62)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText('DERBY AT DUSK', VIEW_WIDTH / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText('Harbourside Rovers  vs  Dockside Blues', VIEW_WIDTH / 2, 300);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '500 17px system-ui, sans-serif';
    ctx.fillText('Five-a-side under the lights. Pass it, shape the move, bend one into the corner.', VIEW_WIDTH / 2, 336);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('Click or press Enter to kick off', VIEW_WIDTH / 2, 400);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText('Move  WASD / arrows      Sprint  Shift (mind your stamina)      Pass  Space or click a team-mate      Shoot  X', VIEW_WIDTH / 2, 448);
    ctx.fillText('Two minutes on the clock — 90 minutes on the board. Most goals wins the derby.', VIEW_WIDTH / 2, 476);
    drawScoreboard(state);
  }

  function drawFullTime(state, time) {
    drawMatch(state, time);
    ctx.fillStyle = 'rgba(11,15,22,0.66)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.fillText('FULL TIME', VIEW_WIDTH / 2, 240);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText(`Rovers ${state.score.home} – ${state.score.away} Blues`, VIEW_WIDTH / 2, 300);
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(resultLine(state), VIEW_WIDTH / 2, 344);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '500 17px system-ui, sans-serif';
    ctx.fillText(`Shots  Rovers ${state.shots.home} – ${state.shots.away} Blues      Passes  Rovers ${state.passes.home} – ${state.passes.away} Blues`, VIEW_WIDTH / 2, 388);
    if (state.best) {
      ctx.fillText(`Best derby in this browser: ${state.best}`, VIEW_WIDTH / 2, 416);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('Click or press Enter for a rematch', VIEW_WIDTH / 2, 470);
    drawScoreboard(state);
  }

  return {
    setCrowd(seats) {
      crowd = seats;
    },
    resize,
    draw(state, time) {
      resize();
      frame();
      if (state.screen === SCREEN_TITLE) drawTitle(state, time);
      else if (state.screen === SCREEN_FULLTIME) drawFullTime(state, time);
      else drawMatch(state, time);
    },
  };
}
