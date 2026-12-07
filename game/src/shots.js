// Night Strikers — deterministic scenes for screenshots.
// A ?shot= URL query picks a frozen moment of the match: the menu, a
// kickoff, live play, a goal celebration or full time. Each scene sets the
// exact state to draw, so a screenshot is a real render of the game's own
// code at a moment the game can genuinely reach.

import {
  PITCH, PITCH_CENTER_X, PITCH_CENTER_Y, HOME_FORMATION, AWAY_FORMATION,
} from './config.js';
import { createMatch, resetKickoff } from './match.js';

export const SHOT_NAMES = ['menu', 'kickoff', 'play', 'goal', 'fulltime'];

function placePlayers(match, spots) {
  match.players.forEach((player, i) => {
    const spot = spots[i];
    player.x = spot.x;
    player.y = spot.y;
    player.vx = 0;
    player.vy = 0;
    player.faceX = player.team === 'home' ? 1 : -1;
    player.faceY = 0;
  });
}

function midfieldSpots() {
  // A lively mid-match spread: both teams up the pitch around the ball.
  const home = [
    { x: 250, y: 400 }, { x: 470, y: 250 }, { x: 480, y: 560 },
    { x: 640, y: 330 }, { x: 830, y: 430 },
  ];
  const away = [
    { x: 1030, y: 400 }, { x: 880, y: 260 }, { x: 870, y: 550 },
    { x: 700, y: 470 }, { x: 760, y: 350 },
  ];
  return [...home, ...away];
}

function attackSpots() {
  // The striker is through on goal, the keeper is out, the shot is away.
  const home = [
    { x: 240, y: 400 }, { x: 480, y: 240 }, { x: 500, y: 570 },
    { x: 660, y: 380 }, { x: 880, y: 400 },
  ];
  const away = [
    { x: 1060, y: 400 }, { x: 900, y: 250 }, { x: 920, y: 560 },
    { x: 740, y: 470 }, { x: 1010, y: 330 },
  ];
  return [...home, ...away];
}

// Build a match frozen at the requested moment. `frozen` scenes never
// advance their phase or clock while they are drawn.
export function buildShotScene(shotName) {
  const match = createMatch();
  match.time = 2.4; // crowd mid-bounce, banners settled
  match.frozen = true;

  if (shotName === 'menu') {
    match.phase = 'menu';
    match.phaseT = 0;
    placePlayers(match, [...HOME_FORMATION, ...AWAY_FORMATION]);
    match.ball.x = PITCH_CENTER_X;
    match.ball.y = PITCH_CENTER_Y;
    match.ball.z = 0;
    return match;
  }

  if (shotName === 'kickoff') {
    resetKickoff(match, 'home');
    match.phase = 'play';
    match.phaseT = 0;
    match.clock = 167;
    match.score.home = 0;
    match.score.away = 0;
    match.ball.x = PITCH_CENTER_X;
    match.ball.y = PITCH_CENTER_Y;
    return match;
  }

  if (shotName === 'play') {
    match.phase = 'play';
    match.phaseT = 0;
    match.clock = 72;
    match.score.home = 1;
    match.score.away = 0;
    match.crowdExcite = 0.6;
    placePlayers(match, attackSpots());
    const striker = match.players[4]; // home FW, through on goal
    match.carrier = null;
    match.ball.x = 960;
    match.ball.y = 380;
    match.ball.z = 34;
    match.ball.vx = 620;
    match.ball.vy = -40;
    match.ball.vz = 90;
    striker.faceX = 1;
    striker.faceY = -0.2;
    return match;
  }

  if (shotName === 'goal') {
    match.phase = 'goal';
    match.phaseT = 0.9; // banner popped, confetti falling
    match.clock = 58;
    match.score.home = 2;
    match.score.away = 1;
    match.goalTeam = 'home';
    match.goalText = 'GOAL! Solaris FC';
    match.crowdExcite = 1;
    match.shake = 0; // a still frame reads better than a shaken one
    placePlayers(match, midfieldSpots());
    match.carrier = null;
    match.ball.x = 1168;
    match.ball.y = 400;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    const colors = ['#f5a623', '#22d3ee', '#f472b6', '#a78bfa', '#34d399', '#fbbf24', '#ffffff'];
    for (let i = 0; i < 110; i++) {
      const seed = (i * 2654435761) % 1000 / 1000;
      match.particles.push({
        kind: 'confetti',
        x: 240 + seed * 800,
        y: 60 + ((i * 7919) % 260),
        vx: (seed - 0.5) * 120,
        vy: 60 + ((i * 104729) % 140),
        rot: seed * Math.PI * 2,
        vr: (seed - 0.5) * 9,
        color: colors[i % colors.length],
        size: 5 + (i % 6),
        life: 2.5,
      });
    }
    return match;
  }

  // fulltime
  match.phase = 'fulltime';
  match.phaseT = 0.6;
  match.clock = 0;
  match.score.home = 3;
  match.score.away = 2;
  match.winnerText = 'Solaris FC win the Lumen Cup!';
  placePlayers(match, midfieldSpots());
  match.carrier = null;
  match.ball.x = 700;
  match.ball.y = 470;
  match.ball.z = 0;
  return match;
}

// Read ?shot= from the page URL; null means a normal interactive game.
export function shotNameFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    return SHOT_NAMES.includes(shot) ? shot : null;
  } catch (error) {
    return null;
  }
}
