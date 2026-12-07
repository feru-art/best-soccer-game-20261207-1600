// Rimba Cup — tuning and layout constants. One job: every number the game
// plays by, so a variant can retune the match by editing this file alone.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// Pitch rectangle (the whole pitch is always on screen: fixed full-pitch camera).
export const PITCH = { x: 70, y: 132, w: 1140, h: 548 };
export const GOAL_MOUTH = { top: 332, bottom: 468 }; // y range of the goal opening
export const GOAL_DEPTH = 26;

// One period, counting down to FULL-TIME.
export const MATCH_SECONDS = 180;
export const GOAL_FREEZE_SECONDS = 2.4;

// Teams. Original names, kits and colours — nothing borrowed.
export const HOME = {
  key: 'home', name: 'Harimau Rimba', short: 'RIM',
  shirt: '#f58220', shirt2: '#1c1c1c', shorts: '#1c1c1c', socks: '#f58220',
};
export const AWAY = {
  key: 'away', name: 'Elang Biru', short: 'ELA',
  shirt: '#2563eb', shirt2: '#ffffff', shorts: '#ffffff', socks: '#2563eb',
};

export const PLAYER_R = 13;
export const BALL_R = 8;
export const WALK_SPEED = 178;      // px per second
export const SPRINT_SPEED = 252;    // px per second while Shift is held
export const AI_SPEED = 168;        // opponents and off-ball teammates
export const KEEPER_SPEED = 190;
export const DRIBBLE_OFFSET = 20;   // ball sits this far ahead of its carrier
export const PASS_SPEED = 580;
export const SHOT_SPEED = 660;
export const SHOT_LIFT = 300;       // starting vertical speed of a shot
export const GRAVITY = 980;         // pulls a lifted ball back to the ground
export const BALL_ROLL_DAMP = 1.7;  // rolling friction, per second
export const TACKLE_RANGE = 26;     // an opponent this close steals the ball
export const TACKLE_COOLDOWN = 0.9; // seconds between steals on one carrier

// Stamina: sprinting drains it, resting refills it; empty means walk speed.
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 34;    // per second of sprinting
export const STAMINA_REGEN = 20;    // per second while not sprinting

// Formations: SEVEN players a side — an extra midfielder and an extra
// forward, so there is always a passing lane and a runner to lead.
export const FORMATION_HOME = [
  { role: 'GK', x: 0.04, y: 0.50 },
  { role: 'DF', x: 0.22, y: 0.22 },
  { role: 'DF', x: 0.22, y: 0.78 },
  { role: 'MF', x: 0.42, y: 0.30 },
  { role: 'MF', x: 0.42, y: 0.70 },
  { role: 'FW', x: 0.62, y: 0.38 },
  { role: 'FW', x: 0.62, y: 0.62 },
];
export const FORMATION_AWAY = [
  { role: 'GK', x: 0.96, y: 0.50 },
  { role: 'DF', x: 0.78, y: 0.22 },
  { role: 'DF', x: 0.78, y: 0.78 },
  { role: 'MF', x: 0.58, y: 0.30 },
  { role: 'MF', x: 0.58, y: 0.70 },
  { role: 'FW', x: 0.38, y: 0.38 },
  { role: 'FW', x: 0.38, y: 0.62 },
];

export const SHOT_STAGING = ['cover', 'play', 'goal', 'end'];
