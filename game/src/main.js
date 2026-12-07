// Rimba Cup — the match itself. One job: the state machine (title → play →
// goal → full-time), the clock, and staging scenes for screenshots.
import { CANVAS_H, CANVAS_W, GOAL_FREEZE_SECONDS, MATCH_SECONDS, PITCH } from './config.js';
import { createBall, resetBall, stepBall } from './ball.js';
import { createInput } from './input.js';
import { buildTeams, cycleControlled, passBall, pickControlled, shootBall, separatePlayers, stepAI, stepControlled } from './players.js';
import { makeCrowd } from './pitch.js';
import { createAudio } from './audio.js';
import { drawFullTime, drawGame, drawTitle } from './render.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();

const game = {
  teams: buildTeams(),
  ball: createBall(),
  crowd: makeCrowd(seed),
  score: { home: 0, away: 0 },
  clock: MATCH_SECONDS,
  state: 'title',       // title | play | goal | fulltime
  banner: null,
  time: 0,
  excitement: 0,
  freeze: 0,
  controlled: null,
};

function clockText() {
  const s = Math.max(0, Math.ceil(game.clock));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function kickoff(kickTeam) {
  game.teams = buildTeams();
  const cx = PITCH.x + PITCH.w / 2, cy = PITCH.y + PITCH.h / 2;
  resetBall(game.ball, cx, cy);
  game.ball.carrier = (kickTeam === 'home' ? game.teams.home : game.teams.away)[4];
  game.ball.lastTouch = kickTeam;
  game.controlled = pickControlled(game.teams, game.ball);
  game.banner = null;
  game.freeze = 0;
}

function startMatch() {
  game.score = { home: 0, away: 0 };
  game.clock = MATCH_SECONDS;
  game.excitement = 0;
  game.state = 'play';
  kickoff('home');
  audio.whistle();
}

function endMatch() {
  game.state = 'fulltime';
  game.banner = null;
  game.clock = 0;
  audio.whistle(true);
}

function onGoal(scoringTeam) {
  game.score[scoringTeam] += 1;
  game.state = 'goal';
  game.freeze = GOAL_FREEZE_SECONDS;
  game.excitement = 1;
  const scorer = scoringTeam === 'home' ? 'Harimau Rimba' : 'Elang Biru';
  game.banner = {
    text: 'GOAL!',
    sub: `${scorer} score — ${game.score.home} : ${game.score.away}`,
    color: '#fbbf24',
  };
  audio.cheer();
  audio.whistle();
}

function update(dt) {
  game.time += dt;
  game.excitement = Math.max(0, game.excitement - dt * 0.35);
  input.poll();
  const act = input.consume();

  if (game.state === 'title') {
    if (act.start) { startMatch(); return; }
    if (act.click && act.clickX >= CANVAS_W / 2 - 130 && act.clickX <= CANVAS_W / 2 + 130
      && act.clickY >= 420 && act.clickY <= 484) { startMatch(); return; }
    // Title screen idles on the kickoff formation.
    return;
  }

  if (game.state === 'fulltime') {
    if (act.restart) { startMatch(); return; }
    if (act.click && act.clickX >= CANVAS_W / 2 - 130 && act.clickX <= CANVAS_W / 2 + 130
      && act.clickY >= 420 && act.clickY <= 484) { startMatch(); return; }
    return;
  }

  if (game.state === 'goal') {
    game.freeze -= dt;
    if (game.freeze <= 0) {
      game.state = 'play';
      kickoff(game.ball.lastTouch === 'home' ? 'away' : 'home');
    }
    return;
  }

  // Playing.
  game.clock -= dt;
  if (game.clock <= 0) { endMatch(); return; }

  if (act.switch) game.controlled = cycleControlled(game.teams, game.ball);
  const me = game.controlled;
  if (me) {
    stepControlled(me, input, game.ball, dt);
    // Click a teammate to pass straight to them (mouse play).
    let clickedMate = null;
    if (act.click) {
      for (const p of game.teams[me.team === 'home' ? 'home' : 'away']) {
        if (p !== me && Math.hypot(p.x - act.clickX, p.y - act.clickY) < 26) clickedMate = p;
      }
    }
    if (game.ball.carrier === me) {
      if (act.pass) { passBall(game.ball, game.teams, me, clickedMate); audio.kick(); }
      else if (act.shoot) { shootBall(game.ball, me); audio.kick(); }
      else if (act.click && clickedMate) { passBall(game.ball, game.teams, me, clickedMate); audio.kick(); }
    }
  }

  stepAI(game.teams, game.ball, dt, game.time);
  // An AI carrier reads the game: shoot when close, or when a presser is on
  // top of them; pass when a teammate is free and the lane is open.
  const carrier = game.ball.carrier;
  if (carrier && !carrier.controlled) {
    const goalX = carrier.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
    const dist = Math.abs(goalX - carrier.x);
    const foes = carrier.team === 'home' ? game.teams.away : game.teams.home;
    let nearestFoe = Infinity;
    for (const f of foes) nearestFoe = Math.min(nearestFoe, Math.hypot(f.x - carrier.x, f.y - carrier.y));
    if (carrier.passTimer <= 0 && (dist < 280 || nearestFoe < 34)) { shootBall(game.ball, carrier); audio.kick(); }
    else if (carrier.passTimer <= 0 && nearestFoe < 70 && Math.random() < dt * 2.2) { passBall(game.ball, game.teams, carrier, null); }
  }
  // Loose ball pickup for AI players.
  if (!game.ball.carrier && game.ball.z === 0) {
    for (const p of [...game.teams.home, ...game.teams.away]) {
      if (Math.hypot(p.x - game.ball.x, p.y - game.ball.y) < 21) {
        game.ball.carrier = p;
        game.ball.lastTouch = p.team;
        if (p.team === 'home') game.controlled = pickControlled(game.teams, game.ball);
        break;
      }
    }
  }

  const scorer = stepBall(game.ball, dt);
  if (scorer) onGoal(scorer);
  separatePlayers(game.teams);
}

// ---- Screenshot staging: ?shot=cover|play|goal|end stages one frozen scene
// of the real game, so the screenshots show the match at its best. --------
function stageScene(name) {
  game.state = 'play';
  if (name === 'cover') {
    kickoff('home');
    game.clock = 167; // 02:47, just after kickoff
  } else if (name === 'play') {
    // Mid-play: the home forward dribbles up the wing, a pass trail behind.
    game.teams = buildTeams();
    const fw = game.teams.home[4];
    fw.x = PITCH.x + PITCH.w * 0.62; fw.y = PITCH.y + PITCH.h * 0.30;
    fw.faceX = 1; fw.faceY = 0;
    game.ball.carrier = fw;
    game.ball.x = fw.x + 20; game.ball.y = fw.y;
    game.ball.lastTouch = 'home';
    game.ball.trail = [
      { x: fw.x - 150, y: fw.y + 60 }, { x: fw.x - 110, y: fw.y + 40 },
      { x: fw.x - 70, y: fw.y + 20 }, { x: fw.x - 35, y: fw.y + 8 },
    ];
    game.score = { home: 1, away: 0 };
    game.clock = 92; // 01:32
    game.controlled = fw;
    for (const p of [...game.teams.home, ...game.teams.away]) p.controlled = false;
    fw.controlled = true;
  } else if (name === 'goal') {
    // The shot is in the air, rising toward the far goal: GOAL! + crowd up.
    game.teams = buildTeams();
    game.ball.carrier = null;
    game.ball.x = PITCH.x + PITCH.w * 0.82;
    game.ball.y = PITCH.y + PITCH.h * 0.44;
    game.ball.vx = 420; game.ball.vy = -30;
    game.ball.z = 46; game.ball.vz = 120;
    game.ball.trail = [
      { x: game.ball.x - 220, y: game.ball.y + 40 }, { x: game.ball.x - 150, y: game.ball.y + 26 },
      { x: game.ball.x - 80, y: game.ball.y + 12 },
    ];
    game.score = { home: 2, away: 1 };
    game.clock = 58; // 00:58
    game.state = 'goal';
    game.freeze = 99; // hold the celebration for the screenshot
    game.excitement = 1;
    game.banner = { text: 'GOAL!', sub: 'Harimau Rimba score — 2 : 1', color: '#fbbf24' };
    game.controlled = game.teams.home[4];
  } else if (name === 'end') {
    game.state = 'fulltime';
    game.score = { home: 3, away: 2 };
    game.clock = 0;
    game.teams = buildTeams();
    game.ball.carrier = null;
    game.ball.x = PITCH.x + PITCH.w / 2; game.ball.y = PITCH.y + PITCH.h / 2;
  }
  game.time = 1.2;
}

if (shot) stageScene(shot);
else kickoff('home');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else game.time += dt; // staged scenes animate the crowd, but never play on
  if (game.state === 'title') drawTitle(ctx, { ...game, clockText: clockText() });
  else if (game.state === 'fulltime') drawFullTime(ctx, { ...game, clockText: clockText() });
  else drawGame(ctx, { ...game, clockText: clockText() });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
