// Rendering: players, the ball, the HUD and the screens. One job: everything
// the judge sees — the pitch, both teams, the ball, the scoreboard, the clock.
import { AWAY, BALL_R, CANVAS_H, CANVAS_W, GOAL_MOUTH, HOME, PITCH, PLAYER_R, STAMINA_MAX } from './config.js';
import { drawCrowd, drawPitch } from './pitch.js';
import { allPlayers } from './players.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScoreboard(ctx, score, clockText, state) {
  // Top bar, two rows: teams + score on top, the clock below — never overlapping.
  ctx.fillStyle = 'rgba(2, 20, 10, 0.88)';
  roundRect(ctx, 330, 8, 620, 56, 10);
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = HOME.shirt;
  ctx.fillRect(348, 17, 32, 20);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText('RIM', 388, 28);
  ctx.fillStyle = AWAY.shirt;
  ctx.fillRect(900, 17, 32, 20);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText('ELA', 892, 28);
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(`${score.home}  –  ${score.away}`, 640, 28);
  // Clock on its own row, gold at full-time.
  ctx.fillStyle = state === 'fulltime' ? '#fbbf24' : '#ffffff';
  ctx.font = 'bold 20px system-ui, monospace';
  ctx.fillText(clockText, 640, 52);
  ctx.textAlign = 'left';
}

function drawPlayer(ctx, p, team) {
  // Shadow on the ground, then the body — the ¾ lift that reads as height.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R + 3, PLAYER_R, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.shirt2;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.stroke();
  // Facing tick and shirt number: the kit reads at speed.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.faceX * (PLAYER_R + 5), p.y + p.faceY * (PLAYER_R + 5));
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  ctx.textAlign = 'left';
  if (p.controlled) {
    // The player you drive: a white ring and a stamina bar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - 18, p.y + PLAYER_R + 9, 36, 6);
    ctx.fillStyle = p.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.fillRect(p.x - 17, p.y + PLAYER_R + 10, 34 * (p.stamina / STAMINA_MAX), 4);
  }
}

function drawBall(ctx, ball) {
  // The trail: the visible arc of a pass or a shot, fading behind the ball.
  if (ball.trail.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.trail[0].x, ball.trail[0].y);
    for (const pt of ball.trail) ctx.lineTo(pt.x, pt.y);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  // Shadow stays on the ground; the ball rises above it when shot.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_R + 2, BALL_R + 1, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const lift = ball.z;
  const r = BALL_R + lift * 0.03;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - lift - 1, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3, ball.y - lift + 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGame(ctx, game) {
  const { teams, ball, crowd, score, clockText, state, banner, time, excitement } = game;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawPitch(ctx);
  drawCrowd(ctx, crowd, excitement, time);
  drawScoreboard(ctx, score, clockText, state);
  for (const p of allPlayers(teams)) drawPlayer(ctx, p, p.team === 'home' ? HOME : AWAY);
  drawBall(ctx, ball);

  // Controls hint, bottom of the screen.
  ctx.fillStyle = 'rgba(2,20,10,0.8)';
  roundRect(ctx, 330, 762, 620, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / Arrows move  ·  Space pass  ·  X shoot  ·  Shift sprint  ·  Click a teammate to pass to them  ·  Q switch player', 640, 777);
  ctx.textAlign = 'left';

  if (banner) {
    // Confetti rains over the pitch while the GOAL! banner stands.
    if (banner.text === 'GOAL!') {
      const colors = ['#fbbf24', '#f87171', '#60a5fa', '#34d399', '#f472b6', '#ffffff'];
      for (let i = 0; i < 60; i++) {
        const cx = (i * 173) % CANVAS_W;
        const fall = ((time * 160 + i * 47) % 500);
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(cx, 180 + fall, 7, 5);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 300, CANVAS_W, 120);
    ctx.fillStyle = banner.color;
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(banner.text, CANVAS_W / 2, 360);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(banner.sub, CANVAS_W / 2, 398);
    ctx.textAlign = 'left';
  }
}

export function drawTitle(ctx, game) {
  drawGame(ctx, game);
  ctx.fillStyle = 'rgba(2,20,10,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('RIMBA CUP', CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Harimau Rimba  vs  Elang Biru', CANVAS_W / 2, 300);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('A complete 7-a-side soccer match — 3 minutes, one period, first to the final whistle.', CANVAS_W / 2, 340);
  ctx.fillText('Move with WASD or arrows · Space to pass · X to shoot · Shift to sprint · Click a teammate to pass to them', CANVAS_W / 2, 372);
  // Start button (mouse) — also Enter.
  ctx.fillStyle = '#f58220';
  roundRect(ctx, CANVAS_W / 2 - 130, 420, 260, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('▶  KICK OFF', CANVAS_W / 2, 453);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Click KICK OFF or press Enter', CANVAS_W / 2, 510);
  ctx.textAlign = 'left';
}

export function drawFullTime(ctx, game) {
  drawGame(ctx, game);
  ctx.fillStyle = 'rgba(2,20,10,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('FULL-TIME', CANVAS_W / 2, 260);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  const { score } = game;
  const winner = score.home > score.away ? 'Harimau Rimba win!' : score.away > score.home ? 'Elang Biru win!' : 'It ends level!';
  ctx.fillText(`RIM ${score.home}  –  ${score.away} ELA`, CANVAS_W / 2, 330);
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(winner, CANVAS_W / 2, 380);
  ctx.fillStyle = '#f58220';
  roundRect(ctx, CANVAS_W / 2 - 130, 420, 260, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('↻  PLAY AGAIN', CANVAS_W / 2, 453);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Click PLAY AGAIN or press R', CANVAS_W / 2, 510);
  ctx.textAlign = 'left';
}

export { GOAL_MOUTH, PITCH };
