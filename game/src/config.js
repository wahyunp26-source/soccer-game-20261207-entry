// Night Strikers — shared tuning and team definitions.
// Every number that shapes how the match feels lives here so the rest
// of the game reads like a rulebook, not a bag of magic constants.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The pitch sits inside the stadium bowl; the stands fill the margins.
export const PITCH = { x: 140, y: 132, w: 1000, h: 536 };
export const PITCH_CENTER_X = PITCH.x + PITCH.w / 2;
export const PITCH_CENTER_Y = PITCH.y + PITCH.h / 2;
export const GOAL_HALF_HEIGHT = 78;
export const GOAL_DEPTH = 30;
export const GOAL_LINE_LEFT = PITCH.x;
export const GOAL_LINE_RIGHT = PITCH.x + PITCH.w;

export const MATCH_SECONDS = 180; // a full match lasts three minutes
export const GOAL_CELEBRATION_SECONDS = 3.0;
export const KICKOFF_PAUSE_SECONDS = 1.4;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 7;
export const PLAYER_WALK_SPEED = 172;
export const PLAYER_SPRINT_SPEED = 242;
export const PLAYER_WITH_BALL_SPEED = 152;
export const PLAYER_SPRINT_WITH_BALL_SPEED = 214;
export const AI_SPEED = 168;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN_PER_SECOND = 34;
export const STAMINA_REGEN_PER_SECOND = 20;
export const STAMINA_MIN_TO_SPRINT = 8;

export const BALL_FRICTION = 0.85; // exponential damping per second while rolling
export const BALL_WALL_BOUNCE = 0.55;
export const BALL_GRAVITY = 620; // pulls a lifted ball back to the turf
export const BALL_PICKUP_RADIUS = 22;
export const TACKLE_CONTACT_RADIUS = 21;
export const TACKLE_STEAL_SECONDS = 0.38;
export const PASS_SPEED = 430;
export const SHOT_BASE_SPEED = 520;
export const SHOT_CHARGE_SPEED = 480;
export const SHOT_BASE_LIFT = 170;
export const SHOT_CHARGE_LIFT = 260;
export const MAX_SHOT_CHARGE = 0.6; // seconds of holding shoot to full power

// Fictional clubs, invented for this game. No real team, no real player.
export const HOME_TEAM = {
  id: 'home',
  name: 'Solaris FC',
  short: 'SOL',
  shirt: '#f5a623',
  shirtDark: '#c47f0e',
  trim: '#fff7e0',
  shorts: '#1d2a5e',
  socks: '#f5a623',
  number: '#1d2a5e',
};
export const AWAY_TEAM = {
  id: 'away',
  name: 'Lunar Rovers',
  short: 'LUN',
  shirt: '#22d3ee',
  shirtDark: '#0e7490',
  trim: '#ecfeff',
  shorts: '#0f2a33',
  socks: '#22d3ee',
  number: '#0f2a33',
};

// Starting spots, five a side: keeper, two defenders, a midfielder, a striker.
// Home attacks the right-hand goal; away attacks the left-hand goal.
export const HOME_FORMATION = [
  { role: 'GK', x: 188, y: 400 },
  { role: 'DF', x: 382, y: 252 },
  { role: 'DF', x: 382, y: 548 },
  { role: 'MF', x: 582, y: 400 },
  { role: 'FW', x: 798, y: 400 },
];
export const AWAY_FORMATION = [
  { role: 'GK', x: 1092, y: 400 },
  { role: 'DF', x: 898, y: 252 },
  { role: 'DF', x: 898, y: 548 },
  { role: 'MF', x: 698, y: 400 },
  { role: 'FW', x: 482, y: 400 },
];

export const PLAYER_NAMES_HOME = ['Raka', 'Dimas', 'Bimo', 'Arka', 'Sena'];
export const PLAYER_NAMES_AWAY = ['Luno', 'Mira', 'Kiko', 'Tara', 'Vega'];

// The crowd is seeded, never random at runtime, so a scene renders the same
// way every time it is drawn.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const CROWD_COLORS = [
  '#f5a623', '#22d3ee', '#f87171', '#a78bfa', '#fbbf24',
  '#34d399', '#f472b6', '#e2e8f0', '#fb923c', '#60a5fa',
];

export const CONTROLS_TEXT = [
  'WASD / Arrows — move',
  'SPACE (hold) — charge shot, release to shoot',
  'X — pass to a teammate',
  'SHIFT — sprint (uses stamina)',
  'R — restart after full time',
];

// Menu and full-time buttons, shared by the state machine and the renderer.
export const START_BUTTON = { x: 490, y: 566, w: 300, h: 64 };
export const RESTART_BUTTON = { x: 490, y: 566, w: 300, h: 64 };
