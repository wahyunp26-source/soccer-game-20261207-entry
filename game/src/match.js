// Night Strikers — the match state machine.
// Phases: menu → kickoff → play ⇄ goal → kickoff … → fulltime.
// This file owns the clock, the score, who has the ball, who the human
// controls, tackles, passes, charged shots and kickoff resets. Drawing
// lives in render.js; brains live in ai.js; physics lives in physics.js.

import {
  PITCH, PITCH_CENTER_X, PITCH_CENTER_Y, GOAL_LINE_LEFT, GOAL_LINE_RIGHT,
  MATCH_SECONDS, GOAL_CELEBRATION_SECONDS, KICKOFF_PAUSE_SECONDS,
  PLAYER_WALK_SPEED, PLAYER_SPRINT_SPEED, PLAYER_WITH_BALL_SPEED,
  PLAYER_SPRINT_WITH_BALL_SPEED, STAMINA_MAX, STAMINA_DRAIN_PER_SECOND,
  STAMINA_REGEN_PER_SECOND, STAMINA_MIN_TO_SPRINT, BALL_PICKUP_RADIUS,
  TACKLE_CONTACT_RADIUS, TACKLE_STEAL_SECONDS, PASS_SPEED,
  SHOT_BASE_SPEED, SHOT_CHARGE_SPEED, SHOT_BASE_LIFT, SHOT_CHARGE_LIFT,
  MAX_SHOT_CHARGE, HOME_TEAM, AWAY_TEAM, HOME_FORMATION, AWAY_FORMATION,
  PLAYER_NAMES_HOME, PLAYER_NAMES_AWAY, START_BUTTON, RESTART_BUTTON,
} from './config.js';
import {
  createBall, kickBall, stepBall, carryBall, clampPlayerToPitch,
  separatePlayers, distanceBetween,
} from './physics.js';
import { decideAiMove, humanPassTarget, nearestOpponent } from './ai.js';
import {
  moveDirection, isSprinting, isChargingShot, justPressed, clickedInside,
} from './input.js';
import {
  playKick, playPass, playWhistle, playGoalCheer, setCrowdExcitement,
} from './audio.js';

export function createPlayer(team, role, name, number, homeX, homeY, id) {
  return {
    id, team: team.id, role, name, number,
    x: homeX, y: homeY, homeX, homeY,
    vx: 0, vy: 0, faceX: team.id === 'home' ? 1 : -1, faceY: 0,
    stamina: STAMINA_MAX, tackleTimer: 0, moving: false,
  };
}

export function createMatch() {
  const players = [];
  HOME_FORMATION.forEach((spot, i) => {
    players.push(createPlayer(HOME_TEAM, spot.role, PLAYER_NAMES_HOME[i], i + 1, spot.x, spot.y, `home-${i}`));
  });
  AWAY_FORMATION.forEach((spot, i) => {
    players.push(createPlayer(AWAY_TEAM, spot.role, PLAYER_NAMES_AWAY[i], i + 1, spot.x, spot.y, `away-${i}`));
  });
  return {
    phase: 'menu',
    phaseT: 0,
    time: 0,
    clock: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    players,
    ball: createBall(),
    carrier: null,
    controlledId: 'home-4',
    kickoffTeam: 'home',
    charge: 0,
    charging: false,
    shake: 0,
    particles: [],
    crowdExcite: 0.12,
    goalTeam: null,
    goalText: '',
    winnerText: '',
    ballGrace: 0,
    lastKickerId: null,
    kickerGrace: 0,
  };
}

function playerById(match, id) {
  return match.players.find((p) => p.id === id) || null;
}

export function controlledPlayer(match) {
  return playerById(match, match.controlledId);
}

// The human always controls the home outfielder closest to the ball.
function switchControlToBall(match) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of match.players) {
    if (player.team !== 'home' || player.role === 'GK') continue;
    const distance = distanceBetween(player, match.ball);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = player;
    }
  }
  if (best) match.controlledId = best.id;
}

export function startMatch(match, soundBank) {
  match.score.home = 0;
  match.score.away = 0;
  match.clock = MATCH_SECONDS;
  match.goalTeam = null;
  match.winnerText = '';
  match.particles = [];
  resetKickoff(match, 'home');
  match.phase = 'kickoff';
  match.phaseT = 0;
  playWhistle(soundBank, 1);
}

export function resetKickoff(match, kickingTeam) {
  for (const player of match.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.faceX = player.team === 'home' ? 1 : -1;
    player.faceY = 0;
    player.stamina = STAMINA_MAX;
    player.tackleTimer = 0;
  }
  match.ball = createBall();
  match.carrier = match.players.find((p) => p.team === kickingTeam && p.role === 'FW') || null;
  // The kicking striker stands beside the ball at the centre spot, ready
  // to tap it off — the ball never teleports when play starts.
  if (match.carrier) {
    match.carrier.x = PITCH_CENTER_X + (kickingTeam === 'home' ? -26 : 26);
    match.carrier.y = PITCH_CENTER_Y;
  }
  match.kickoffTeam = kickingTeam;
  match.charge = 0;
  match.charging = false;
  match.ballGrace = 0;
  match.lastKickerId = null;
  if (kickingTeam === 'home') {
    match.controlledId = match.carrier ? match.carrier.id : 'home-4';
  } else {
    switchControlToBall(match);
  }
}

function spawnConfetti(match, count) {
  const colors = ['#f5a623', '#22d3ee', '#f472b6', '#a78bfa', '#34d399', '#fbbf24', '#ffffff'];
  for (let i = 0; i < count; i++) {
    match.particles.push({
      kind: 'confetti',
      x: PITCH_CENTER_X + (Math.random() - 0.5) * 700,
      y: 60 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 120,
      vy: 60 + Math.random() * 140,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 9,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 5 + Math.random() * 6,
      life: 2.2 + Math.random() * 1.2,
    });
  }
}

function spawnGrassKick(match, x, y) {
  for (let i = 0; i < 8; i++) {
    match.particles.push({
      kind: 'grass',
      x, y,
      vx: (Math.random() - 0.5) * 90,
      vy: -20 - Math.random() * 60,
      rot: 0, vr: 0,
      color: '#7ed491',
      size: 2 + Math.random() * 3,
      life: 0.5 + Math.random() * 0.3,
    });
  }
}

function doPass(match, carrier, target, soundBank) {
  const leadX = target.x + target.vx * 0.4;
  const leadY = target.y + target.vy * 0.4;
  kickBall(match.ball, carrier.x, carrier.y, leadX, leadY, PASS_SPEED, 26);
  match.ball.lastKickBy = carrier.team;
  match.lastKickerId = carrier.id;
  match.kickerGrace = 0.35;
  match.ballGrace = 0.12;
  match.carrier = null;
  playPass(soundBank);
  spawnGrassKick(match, carrier.x, carrier.y);
}

function doShoot(match, carrier, power, aimOffsetY, soundBank) {
  const goalX = carrier.team === 'home' ? GOAL_LINE_RIGHT : GOAL_LINE_LEFT;
  const speed = SHOT_BASE_SPEED + SHOT_CHARGE_SPEED * power;
  const lift = SHOT_BASE_LIFT + SHOT_CHARGE_LIFT * power;
  kickBall(match.ball, carrier.x, carrier.y, goalX, PITCH_CENTER_Y + aimOffsetY, speed, lift);
  match.ball.lastKickBy = carrier.team;
  match.lastKickerId = carrier.id;
  match.kickerGrace = 0.4;
  match.ballGrace = 0.12;
  match.carrier = null;
  match.charge = 0;
  match.charging = false;
  match.shake = Math.max(match.shake, 3 + power * 4);
  playKick(soundBank, power);
  spawnGrassKick(match, carrier.x, carrier.y);
}

function onGoal(match, scoringTeam, soundBank) {
  if (scoringTeam === 'home') match.score.home += 1;
  else match.score.away += 1;
  match.goalTeam = scoringTeam;
  const scorer = scoringTeam === 'home' ? HOME_TEAM : AWAY_TEAM;
  match.goalText = `GOAL! ${scorer.name}`;
  match.phase = 'goal';
  match.phaseT = 0;
  match.carrier = null;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.vz = 0;
  match.crowdExcite = 1;
  match.shake = 15;
  spawnConfetti(match, 90);
  playGoalCheer(soundBank);
}

function onFullTime(match, soundBank) {
  match.phase = 'fulltime';
  match.phaseT = 0;
  match.carrier = null;
  match.charging = false;
  if (match.score.home > match.score.away) {
    match.winnerText = `${HOME_TEAM.name} win the Lumen Cup!`;
  } else if (match.score.away > match.score.home) {
    match.winnerText = `${AWAY_TEAM.name} win the Lumen Cup!`;
  } else {
    match.winnerText = 'A draw under the lights — honours shared.';
  }
  playWhistle(soundBank, 3);
}

function updateParticles(match, dt) {
  for (const particle of match.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.rot += particle.vr * dt;
    particle.life -= dt;
    if (particle.kind === 'confetti') particle.vy += 26 * dt;
    if (particle.kind === 'grass') particle.vy += 220 * dt;
  }
  match.particles = match.particles.filter((p) => p.life > 0 && p.y < 820);
}

function updateCrowd(match, dt) {
  const nearGoal = Math.min(
    Math.abs(match.ball.x - GOAL_LINE_LEFT),
    Math.abs(match.ball.x - GOAL_LINE_RIGHT),
  );
  let target = 0.12;
  if (match.phase === 'goal') target = 1;
  else if (nearGoal < 260) target = 0.55;
  else if (match.carrier) target = 0.25;
  match.crowdExcite += (target - match.crowdExcite) * Math.min(1, dt * 1.5);
}

function updateControlledPlayer(match, input, dt, soundBank) {
  const player = controlledPlayer(match);
  if (!player) return;
  const direction = moveDirection(input);
  const hasBall = match.carrier === player;
  const wantSprint = isSprinting(input) && player.stamina > STAMINA_MIN_TO_SPRINT;
  let speed = PLAYER_WALK_SPEED;
  if (hasBall) speed = wantSprint ? PLAYER_SPRINT_WITH_BALL_SPEED : PLAYER_WITH_BALL_SPEED;
  else if (wantSprint) speed = PLAYER_SPRINT_SPEED;

  if (direction) {
    player.vx = direction.x * speed;
    player.vy = direction.y * speed;
    player.faceX = direction.x;
    player.faceY = direction.y;
    player.moving = true;
  } else {
    player.vx = 0;
    player.vy = 0;
    player.moving = false;
  }

  if (wantSprint && direction) {
    player.stamina = Math.max(0, player.stamina - STAMINA_DRAIN_PER_SECOND * dt);
  } else {
    player.stamina = Math.min(STAMINA_MAX, player.stamina + STAMINA_REGEN_PER_SECOND * dt);
  }

  if (hasBall) {
    if (isChargingShot(input)) {
      match.charging = true;
      match.charge = Math.min(MAX_SHOT_CHARGE, match.charge + dt);
    } else if (match.charging) {
      const aim = direction ? direction.y * 55 : 0;
      doShoot(match, player, match.charge / MAX_SHOT_CHARGE, aim, soundBank);
    }
    if (justPressed(input, 'KeyX')) {
      const target = humanPassTarget(player, match.players, direction);
      if (target) doPass(match, player, target, soundBank);
    }
  }
}

function updateAiPlayers(match, dt, soundBank) {
  const controlled = controlledPlayer(match);
  for (const player of match.players) {
    if (player === controlled) continue;
    const decision = decideAiMove(player, {
      ball: match.ball,
      carrier: match.carrier,
      players: match.players,
    }, dt);
    if (decision.action === 'shoot' && match.carrier === player) {
      const corner = player.y > PITCH_CENTER_Y ? -52 : 52;
      doShoot(match, player, 0.55, corner, soundBank);
      continue;
    }
    if (decision.action === 'pass' && match.carrier === player && decision.passTarget) {
      doPass(match, player, decision.passTarget, soundBank);
      continue;
    }
    player.vx = decision.vx || 0;
    player.vy = decision.vy || 0;
    if (player.vx !== 0 || player.vy !== 0) {
      const speed = Math.hypot(player.vx, player.vy);
      player.faceX = player.vx / speed;
      player.faceY = player.vy / speed;
      player.moving = true;
    } else {
      player.moving = false;
    }
  }
}

function updateTackles(match, dt) {
  const carrier = match.carrier;
  if (!carrier) return;
  for (const foe of match.players) {
    if (foe.team === carrier.team) continue;
    if (distanceBetween(foe, carrier) < TACKLE_CONTACT_RADIUS && match.ball.z < 20) {
      foe.tackleTimer += dt;
      if (foe.tackleTimer >= TACKLE_STEAL_SECONDS) {
        foe.tackleTimer = 0;
        match.carrier = foe;
        match.ball.lastKickBy = foe.team;
        if (foe.team === 'home' && foe.role !== 'GK') match.controlledId = foe.id;
        if (foe.team === 'away') switchControlToBall(match);
        return;
      }
    } else {
      foe.tackleTimer = 0;
    }
  }
}

function updateBallPickup(match, dt) {
  if (match.carrier || match.ballGrace > 0 || match.ball.z > 26) return;
  let best = null;
  let bestDistance = Infinity;
  for (const player of match.players) {
    if (match.kickerGrace > 0 && player.id === match.lastKickerId) continue;
    const distance = distanceBetween(player, match.ball);
    if (distance < BALL_PICKUP_RADIUS && distance < bestDistance) {
      bestDistance = distance;
      best = player;
    }
  }
  if (best) {
    match.carrier = best;
    match.ball.lastKickBy = best.team;
    if (best.team === 'home' && best.role !== 'GK') match.controlledId = best.id;
    if (best.team === 'away') switchControlToBall(match);
  }
}

function updatePlay(match, input, dt, soundBank) {
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    onFullTime(match, soundBank);
    return;
  }
  updateControlledPlayer(match, input, dt, soundBank);
  updateAiPlayers(match, dt, soundBank);
  for (const player of match.players) {
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    clampPlayerToPitch(player);
  }
  separatePlayers(match.players);

  if (match.ballGrace > 0) match.ballGrace -= dt;
  if (match.kickerGrace > 0) match.kickerGrace -= dt;

  if (match.carrier) {
    carryBall(match.ball, match.carrier);
    updateTackles(match, dt);
  } else {
    const goal = stepBall(match.ball, dt);
    if (goal) {
      onGoal(match, goal, soundBank);
      return;
    }
    updateBallPickup(match, dt);
  }
}

export function updateMatch(match, input, soundBank, dt) {
  match.time += dt;
  match.shake = Math.max(0, match.shake - dt * 22);
  updateParticles(match, dt);
  updateCrowd(match, dt);
  setCrowdExcitement(soundBank, match.crowdExcite);

  if (match.phase === 'menu') {
    if (justPressed(input, 'Enter') || justPressed(input, 'Space') || clickedInside(input, START_BUTTON)) {
      startMatch(match, soundBank);
    }
    return;
  }
  if (match.phase === 'kickoff') {
    match.phaseT += dt;
    if (match.phaseT >= KICKOFF_PAUSE_SECONDS) {
      match.phase = 'play';
      match.phaseT = 0;
    }
    return;
  }
  if (match.phase === 'play') {
    updatePlay(match, input, dt, soundBank);
    return;
  }
  if (match.phase === 'goal') {
    match.phaseT += dt;
    if (match.phaseT > 0.4 && match.phaseT < 2.6 && match.particles.length < 120) {
      spawnConfetti(match, 4);
    }
    if (match.phaseT >= GOAL_CELEBRATION_SECONDS) {
      const concedingTeam = match.goalTeam === 'home' ? 'away' : 'home';
      resetKickoff(match, concedingTeam);
      match.phase = 'kickoff';
      match.phaseT = 0;
    }
    return;
  }
  if (match.phase === 'fulltime') {
    match.phaseT += dt;
    if (justPressed(input, 'KeyR') || clickedInside(input, RESTART_BUTTON)) {
      startMatch(match, soundBank);
    }
  }
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function scoreLine(match) {
  return `${HOME_TEAM.short} ${match.score.home} — ${match.score.away} ${AWAY_TEAM.short}`;
}
