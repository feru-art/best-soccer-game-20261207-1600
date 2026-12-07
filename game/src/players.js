// Players: teams, formations, control and the AI. One job: who runs where,
// who has the ball, and how the other thirteen players think.
import {
  AI_SPEED, BALL_R, DRIBBLE_OFFSET, FORMATION_AWAY, FORMATION_HOME,
  KEEPER_SPEED, PASS_SPEED, PITCH, PLAYER_R, SHOT_LIFT, SHOT_SPEED,
  SPRINT_SPEED, STAMINA_DRAIN, STAMINA_MAX, STAMINA_REGEN, TACKLE_COOLDOWN,
  TACKLE_RANGE, WALK_SPEED,
} from './config.js';
import { kickBall } from './ball.js';

export function makePlayer(team, role, number, x, y) {
  return {
    team, role, number, x, y,
    vx: 0, vy: 0, faceX: team === 'home' ? 1 : -1, faceY: 0,
    stamina: STAMINA_MAX, tackleTimer: 0, passTimer: 0,
    homeX: x, homeY: y,       // formation anchor, shifts with the ball
    controlled: false,
  };
}

export function buildTeams() {
  const home = FORMATION_HOME.map((f, i) => makePlayer(
    'home', f.role, i + 1,
    PITCH.x + PITCH.w * f.x, PITCH.y + PITCH.h * f.y,
  ));
  const away = FORMATION_AWAY.map((f, i) => makePlayer(
    'away', f.role, i + 1,
    PITCH.x + PITCH.w * f.x, PITCH.y + PITCH.h * f.y,
  ));
  return { home, away };
}

export function allPlayers(teams) {
  return [...teams.home, ...teams.away];
}

function clampToPitch(p, margin = PLAYER_R + 2) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.faceX = dx / d; p.faceY = dy / d;
}

// The human controls one player: the closest teammate to the ball, switching
// automatically when possession changes, or with Q / Tab.
export function pickControlled(teams, ball) {
  const mine = ball.lastTouch === 'away' ? teams.away : teams.home;
  let best = mine[0], bestD = Infinity;
  for (const p of mine) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  for (const p of allPlayers(teams)) p.controlled = false;
  best.controlled = true;
  return best;
}

export function cycleControlled(teams, ball) {
  const mine = ball.lastTouch === 'away' ? teams.away : teams.home;
  const field = mine.filter((p) => p.role !== 'GK');
  const cur = field.findIndex((p) => p.controlled);
  for (const p of allPlayers(teams)) p.controlled = false;
  const next = field[(cur + 1) % field.length];
  next.controlled = true;
  return next;
}

// A pass: pick the teammate best placed ahead of the carrier (or the one the
// mouse clicked), lead them, and send the ball rolling to meet them.
export function passBall(ball, teams, carrier, clickedTeammate) {
  const mates = (carrier.team === 'home' ? teams.home : teams.away)
    .filter((p) => p !== carrier && p.role !== 'GK');
  let target = clickedTeammate ?? null;
  if (!target) {
    let bestScore = -Infinity;
    for (const m of mates) {
      const dx = m.x - carrier.x, dy = m.y - carrier.y;
      const d = Math.hypot(dx, dy) || 1;
      // Prefer a teammate ahead of the carrier, in the direction they face.
      const ahead = (dx * carrier.faceX + dy * carrier.faceY) / d;
      const score = ahead * 2 - d / 400;
      if (score > bestScore) { bestScore = score; target = m; }
    }
  }
  if (!target) return false;
  const dx = target.x - ball.x, dy = target.y - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  // Lead the receiver further: aim where they will be, not where they stand.
  // Through balls that reward a runner, not a chase.
  const lead = 0.45;
  const aimX = target.x + target.vx * lead;
  const aimY = target.y + target.vy * lead;
  const ax = aimX - ball.x, ay = aimY - ball.y;
  const ad = Math.hypot(ax, ay) || 1;
  const speed = Math.min(PASS_SPEED, 320 + d * 0.9);
  ball.lastTouch = carrier.team;
  kickBall(ball, (ax / ad) * speed, (ay / ad) * speed, 0);
  carrier.passTimer = 0.35;
  return true;
}

// A shot: toward the middle of the far goal with lift, so the ball rises and
// its shadow stays on the ground — the visible arc of a shot.
export function shootBall(ball, carrier) {
  const goalX = carrier.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2 + (carrier.y > PITCH.y + PITCH.h / 2 ? -40 : 40);
  const dx = goalX - ball.x, dy = goalY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.lastTouch = carrier.team;
  kickBall(ball, (dx / d) * SHOT_SPEED, (dy / d) * SHOT_SPEED, SHOT_LIFT);
  carrier.passTimer = 0.5;
}

function nearestTo(players, x, y) {
  let best = null, bestD = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return { player: best, dist: bestD };
}

// One frame of thinking for every player that is not human-controlled.
export function stepAI(teams, ball, dt, time) {
  const carrier = ball.carrier;
  const attackRight = ball.lastTouch === 'home';
  for (const p of allPlayers(teams)) {
    if (p.controlled) continue;
    p.tackleTimer = Math.max(0, p.tackleTimer - dt);
    p.passTimer = Math.max(0, p.passTimer - dt);

    if (p.role === 'GK') {
      // The keeper shuffles along the goal line, tracking the ball.
      const gx = p.team === 'home' ? PITCH.x + 14 : PITCH.x + PITCH.w - 14;
      const gy = PITCH.y + PITCH.h / 2 + Math.max(-70, Math.min(70, (ball.y - (PITCH.y + PITCH.h / 2)) * 0.45));
      moveToward(p, gx, gy, KEEPER_SPEED, dt);
      continue;
    }

    if (carrier && carrier.team === p.team) {
      // Teammates of the carrier hold their shape and offer a passing lane:
      // they shift toward the ball, but never all chase it.
      const shift = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.28;
      const tx = p.homeX + shift + (p.team === 'home' ? 40 : -40);
      const ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.18;
      moveToward(p, tx, ty, AI_SPEED * 0.75, dt);
      continue;
    }

    if (!carrier) {
      // Loose ball: the nearest player of each side goes for it, the rest hold.
      const mine = p.team === 'home' ? teams.home : teams.away;
      const { player } = nearestTo(mine, ball.x, ball.y);
      if (player === p) moveToward(p, ball.x, ball.y, AI_SPEED, dt);
      else moveToward(p, p.homeX, p.homeY, AI_SPEED * 0.6, dt);
      continue;
    }

    // Defending: the two nearest press the carrier, the rest mark space.
    const mine = p.team === 'home' ? teams.home : teams.away;
    const sorted = [...mine].filter((q) => q.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
    const pressing = sorted.slice(0, 2).includes(p);
    if (pressing) {
      moveToward(p, carrier.x, carrier.y, AI_SPEED + 12, dt);
      // A tackle: close enough, and the carrier is not already being stolen from.
      if (Math.hypot(p.x - ball.x, p.y - ball.y) < TACKLE_RANGE && p.tackleTimer <= 0 && ball.z === 0) {
        ball.carrier = p;
        ball.lastTouch = p.team;
        carrier.tackleTimer = TACKLE_COOLDOWN;
        p.tackleTimer = TACKLE_COOLDOWN;
      }
    } else {
      // Mark the goal side: stay between the ball and your own goal.
      const goalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
      const tx = ball.x + (goalX - ball.x) * 0.25;
      const ty = p.homeY + (ball.y - p.homeY) * 0.3;
      moveToward(p, tx, ty, AI_SPEED * 0.7, dt);
    }
  }
  void attackRight; void time;
}

// The human-controlled player: run, dribble, sprint on stamina.
export function stepControlled(p, input, ball, dt) {
  const sprinting = input.sprint && p.stamina > 1 && (input.moveX !== 0 || input.moveY !== 0);
  if (sprinting) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
  else p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
  const speed = sprinting ? SPRINT_SPEED : WALK_SPEED;
  p.x += input.moveX * speed * dt;
  p.y += input.moveY * speed * dt;
  if (input.moveX !== 0 || input.moveY !== 0) {
    const len = Math.hypot(input.moveX, input.moveY);
    p.faceX = input.moveX / len; p.faceY = input.moveY / len;
  }
  clampToPitch(p);
  // Picking up a loose ball: close enough and on the ground.
  if (!ball.carrier && ball.z === 0 && Math.hypot(p.x - ball.x, p.y - ball.y) < PLAYER_R + BALL_R + 6) {
    ball.carrier = p;
    ball.lastTouch = p.team;
  }
}

// Keep every player inside the pitch and stop them overlapping each other.
export function separatePlayers(teams) {
  const ps = allPlayers(teams);
  for (const p of ps) clampToPitch(p);
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i], b = ps[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 + 1;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    }
  }
}

export { DRIBBLE_OFFSET };
