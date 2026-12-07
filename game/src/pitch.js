// The pitch: grass stripes, markings, goals and the crowd. One job: draw the
// stadium so the whole match reads at a glance, even shrunk to a thumbnail.
import { GOAL_DEPTH, GOAL_MOUTH, PITCH } from './config.js';
import { makeRandom } from './random.js';

const CROWD_COLORS = ['#f8fafc', '#fbbf24', '#f87171', '#60a5fa', '#34d399', '#f472b6', '#a78bfa'];

export function makeCrowd(seed) {
  const random = makeRandom(seed);
  const fans = [];
  for (const stand of ['top', 'bottom']) {
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 64; i++) {
        fans.push({
          stand, row, i,
          x: 60 + (i + random() * 0.8) * ((PITCH.w + 20) / 64),
          color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
          phase: random() * Math.PI * 2,
        });
      }
    }
  }
  return fans;
}

function standY(stand, row) {
  if (stand === 'top') return 78 + row * 16;
  return 700 + row * 16;
}

export function drawCrowd(ctx, fans, excitement, time) {
  for (const f of fans) {
    // When the crowd erupts, the jump is big and fast — legible even shrunk.
    const jump = excitement > 0.05
      ? Math.abs(Math.sin(time * 14 + f.phase)) * excitement * 20
      : Math.sin(time * 1.5 + f.phase) * 0.8;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, standY(f.stand, f.row) - jump, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPitch(ctx) {
  // Surround: dark green apron, then the striped pitch.
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, 1280, 800);
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#22a355' : '#1e9e4e';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }

  // Stands: two terraces above and below the pitch.
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(40, 64, 1200, 56);
  ctx.fillRect(40, 692, 1200, 56);
  ctx.fillStyle = '#334155';
  ctx.fillRect(40, 64, 1200, 4);
  ctx.fillRect(40, 692, 1200, 4);

  // Markings: boundary, halfway line, centre circle, boxes, penalty spots.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const bx = side === 0 ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(bx, PITCH.y + 124, 150, PITCH.h - 248);
    const sx = side === 0 ? PITCH.x : PITCH.x + PITCH.w - 56;
    ctx.strokeRect(sx, PITCH.y + 196, 56, PITCH.h - 392);
    ctx.beginPath();
    ctx.arc(side === 0 ? PITCH.x + 104 : PITCH.x + PITCH.w - 104, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy of [PITCH.y, PITCH.y + PITCH.h]) {
      ctx.beginPath();
      ctx.arc(side === 0 ? PITCH.x : PITCH.x + PITCH.w, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Goals: white frames standing off the pitch behind each line.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, GOAL_MOUTH.top, GOAL_DEPTH, GOAL_MOUTH.bottom - GOAL_MOUTH.top);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, GOAL_MOUTH.top, GOAL_DEPTH, GOAL_MOUTH.bottom - GOAL_MOUTH.top);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let y = GOAL_MOUTH.top + 12; y < GOAL_MOUTH.bottom; y += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + GOAL_DEPTH, y);
      ctx.stroke();
    }
  }
}
