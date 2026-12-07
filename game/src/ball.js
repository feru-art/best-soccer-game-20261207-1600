// The ball: rolling, passing, shooting with lift, and goals. One job: the
// ball's physics and the answer to "did that cross the line?".
import { BALL_R, BALL_ROLL_DAMP, GOAL_DEPTH, GOAL_MOUTH, GRAVITY, PITCH } from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2,
    vx: 0, vy: 0, z: 0, vz: 0,
    carrier: null,        // player currently dribbling it, or null when loose
    lastTouch: null,      // team key that touched it last ('home' | 'away')
    trail: [],            // recent ground positions, for the pass/shot arc line
    trailTimer: 0,
  };
}

export function resetBall(ball, x, y) {
  ball.x = x; ball.y = y;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.carrier = null;
  ball.trail.length = 0;
}

// A kick: set ground velocity and, for a shot, lift the ball off the ground
// so its shadow stays behind and the ball visibly rises.
export function kickBall(ball, vx, vy, lift = 0) {
  ball.carrier = null;
  ball.vx = vx; ball.vy = vy;
  ball.vz = lift;
  ball.z = Math.max(ball.z, 0);
}

export function ballInGoalMouth(y) {
  return y > GOAL_MOUTH.top && y < GOAL_MOUTH.bottom;
}

// Step the ball one frame. Returns 'home' when the away goal is scored,
// 'away' when the home goal is scored, or null.
export function stepBall(ball, dt) {
  if (ball.carrier) {
    // Dribbling: the ball rides just ahead of its carrier.
    const c = ball.carrier;
    ball.x = c.x + c.faceX * 20;
    ball.y = c.y + c.faceY * 20;
    ball.z = 0; ball.vz = 0;
    ball.vx = 0; ball.vy = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-BALL_ROLL_DAMP * dt);
  ball.vx *= damp; ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }

  // Lifted ball: gravity brings it back down; it cannot be caught mid-air.
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= GRAVITY * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }

  // Trail for the visible pass/shot arc (ground positions only).
  ball.trailTimer -= dt;
  if (ball.trailTimer <= 0 && Math.hypot(ball.vx, ball.vy) > 60) {
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 22) ball.trail.shift(); // a long, readable arc
    ball.trailTimer = 0.03;
  } else if (Math.hypot(ball.vx, ball.vy) <= 60 && ball.trail.length > 0) {
    ball.trail.shift();
  }

  const left = PITCH.x, right = PITCH.x + PITCH.w;
  const top = PITCH.y, bottom = PITCH.y + PITCH.h;

  // Goals: crossing the line inside the mouth is a goal, not a bounce.
  if (ball.x - BALL_R <= left && ballInGoalMouth(ball.y)) return 'away';
  if (ball.x + BALL_R >= right && ballInGoalMouth(ball.y)) return 'home';
  if (ball.x - BALL_R <= left - GOAL_DEPTH) { ball.x = left - GOAL_DEPTH + BALL_R; ball.vx = Math.abs(ball.vx) * 0.6; }
  if (ball.x + BALL_R >= right + GOAL_DEPTH) { ball.x = right + GOAL_DEPTH - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.6; }

  // Sidelines and the goal-line outside the mouth: bounce back in.
  if (ball.y - BALL_R < top) { ball.y = top + BALL_R; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y + BALL_R > bottom) { ball.y = bottom - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.55; }
  if (ball.x - BALL_R < left && !ballInGoalMouth(ball.y)) { ball.x = left + BALL_R; ball.vx = Math.abs(ball.vx) * 0.55; }
  if (ball.x + BALL_R > right && !ballInGoalMouth(ball.y)) { ball.x = right - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.55; }
  return null;
}
