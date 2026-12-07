// Night Strikers — the brains of the nine players you do not control.
// Teammates hold a shape, make runs and offer for a pass; opponents press
// the ball, mark the danger and shoot when they smell a goal. The keeper
// guards the line and rushes a loose ball near the box.

import {
  PITCH, PITCH_CENTER_X, PITCH_CENTER_Y, GOAL_LINE_LEFT, GOAL_LINE_RIGHT,
  GOAL_HALF_HEIGHT, PLAYER_RADIUS,
} from './config.js';
import { distanceBetween } from './physics.js';

function clampSpeed(vx, vy, maxSpeed) {
  const speed = Math.hypot(vx, vy);
  if (speed <= maxSpeed || speed === 0) return { vx, vy };
  return { vx: (vx / speed) * maxSpeed, vy: (vy / speed) * maxSpeed };
}

function steerToward(player, targetX, targetY, speed) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 6) return { vx: 0, vy: 0 };
  const capped = clampSpeed(dx, dy, speed);
  return capped;
}

function goalTargetX(teamId) {
  return teamId === 'home' ? GOAL_LINE_RIGHT : GOAL_LINE_LEFT;
}

function ownGoalX(teamId) {
  return teamId === 'home' ? GOAL_LINE_LEFT : GOAL_LINE_RIGHT;
}

// Where a player stands when the ball is elsewhere: their formation spot,
// shifted toward the ball so the whole team breathes with the play.
export function formationAnchor(player, ball) {
  const shift = 0.28;
  const anchorX = player.homeX + (ball.x - PITCH_CENTER_X) * shift * (player.role === 'GK' ? 0.25 : 1);
  const anchorY = player.homeY + (ball.y - PITCH_CENTER_Y) * shift * (player.role === 'GK' ? 0.35 : 1);
  return { x: anchorX, y: anchorY };
}

// A keeper lives on the line between the posts, sliding with the ball, and
// charges out only when a loose ball sits close to the box.
export function keeperMove(player, ball, dt) {
  const goalX = ownGoalX(player.team);
  const standOff = player.team === 'home' ? 34 : -34;
  const ballLooseNearBox = ball.z < 10
    && Math.abs(ball.x - goalX) < 210
    && Math.abs(ball.y - PITCH_CENTER_Y) < 190;
  if (ballLooseNearBox) {
    return steerToward(player, ball.x, ball.y, 205);
  }
  const targetY = PITCH_CENTER_Y + (ball.y - PITCH_CENTER_Y) * 0.42;
  const clampedY = Math.max(
    PITCH_CENTER_Y - GOAL_HALF_HEIGHT + 6,
    Math.min(PITCH_CENTER_Y + GOAL_HALF_HEIGHT - 6, targetY),
  );
  return steerToward(player, goalX + standOff, clampedY, 150);
}

// Decide one AI player's movement for this frame. `world` carries the ball,
// both teams, who has the ball and who the human controls.
export function decideAiMove(player, world, dt) {
  const { ball, carrier, players } = world;
  const myTeamHasBall = carrier && carrier.team === player.team;
  const iHaveBall = carrier === player;

  if (player.role === 'GK') return keeperMove(player, ball, dt);

  if (iHaveBall) return carrierMove(player, world, dt);

  if (myTeamHasBall) {
    // Support play: push up the pitch and drift into space away from the
    // nearest opponent so a pass has somewhere to go.
    const anchor = formationAnchor(player, ball);
    const attackDir = player.team === 'home' ? 1 : -1;
    let targetX = anchor.x + attackDir * 90;
    let targetY = anchor.y;
    const nearestFoe = nearestOpponent(player, players);
    if (nearestFoe && distanceBetween(player, nearestFoe) < 70) {
      const awayX = player.x - nearestFoe.x;
      const awayY = player.y - nearestFoe.y;
      const awayLength = Math.hypot(awayX, awayY) || 1;
      targetX += (awayX / awayLength) * 60;
      targetY += (awayY / awayLength) * 60;
    }
    // The striker makes a run in behind when the carrier is a defender.
    if (player.role === 'FW' && carrier && carrier.role !== 'FW') {
      targetX = goalTargetX(player.team) - attackDir * 130;
      targetY = PITCH_CENTER_Y + (player.homeY > PITCH_CENTER_Y ? 120 : -120);
    }
    return steerToward(player, targetX, targetY, 168);
  }

  // Defending: the closest outfielder presses the carrier, the rest fall
  // back between the ball and their own goal and pick up a man.
  const mates = players.filter((p) => p.team === player.team && p.role !== 'GK');
  const presser = closestTo(mates, ball);
  if (presser === player) {
    // Chase where the ball is going, not where it has been.
    const leadX = ball.x + ball.vx * 0.25;
    const leadY = ball.y + ball.vy * 0.25;
    const target = carrier || { x: leadX, y: leadY };
    return steerToward(player, target.x, target.y, 196);
  }
  const goalX = ownGoalX(player.team);
  const defendX = ball.x + (goalX - ball.x) * 0.35;
  const defendY = ball.y + (PITCH_CENTER_Y - ball.y) * 0.2;
  const anchor = formationAnchor(player, ball);
  return steerToward(player, (defendX + anchor.x) / 2, (defendY + anchor.y) / 2, 168);
}

// An AI carrier dribbles at goal, shoots inside range, and passes when a
// defender closes in or a teammate is clearly free up the pitch.
export function carrierMove(player, world, dt) {
  const { ball, players } = world;
  const goalX = goalTargetX(player.team);
  const goalY = PITCH_CENTER_Y;
  const distanceToGoal = Math.hypot(goalX - player.x, goalY - player.y);
  const nearestFoe = nearestOpponent(player, players);
  const pressure = nearestFoe ? distanceBetween(player, nearestFoe) : 999;

  if (distanceToGoal < 250 && Math.abs(player.y - PITCH_CENTER_Y) < 150) {
    return { vx: 0, vy: 0, action: 'shoot' };
  }
  if (pressure < 46) {
    const mate = bestPassTarget(player, players);
    if (mate) return { vx: 0, vy: 0, action: 'pass', passTarget: mate };
  }
  // Dribble: toward goal, but veer away from the nearest defender.
  let dirX = goalX - player.x;
  let dirY = goalY - player.y;
  const length = Math.hypot(dirX, dirY) || 1;
  dirX /= length;
  dirY /= length;
  if (nearestFoe && pressure < 110) {
    const awayX = player.x - nearestFoe.x;
    const awayY = player.y - nearestFoe.y;
    const awayLength = Math.hypot(awayX, awayY) || 1;
    dirX += (awayX / awayLength) * 0.55;
    dirY += (awayY / awayLength) * 0.55;
    const combined = Math.hypot(dirX, dirY) || 1;
    dirX /= combined;
    dirY /= combined;
  }
  const speed = 150;
  return { vx: dirX * speed, vy: dirY * speed };
}

export function nearestOpponent(player, players) {
  let best = null;
  let bestDistance = Infinity;
  for (const other of players) {
    if (other.team === player.team) continue;
    const distance = distanceBetween(player, other);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = other;
    }
  }
  return best;
}

export function closestTo(players, point) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of players) {
    const distance = distanceBetween(player, point);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = player;
    }
  }
  return best;
}

// The best pass: a teammate up the pitch, in space, roughly in the
// direction the carrier is already facing.
export function bestPassTarget(carrier, players) {
  const attackDir = carrier.team === 'home' ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of players) {
    if (mate.team !== carrier.team || mate === carrier || mate.role === 'GK') continue;
    const forward = (mate.x - carrier.x) * attackDir;
    if (forward < -30) continue;
    const foe = nearestOpponent(mate, players);
    const space = foe ? distanceBetween(mate, foe) : 200;
    const distance = distanceBetween(carrier, mate);
    const score = forward * 0.6 + space * 1.4 - distance * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// Pick the pass receiver for the human: prefer a teammate in the direction
// the human is moving (or facing), otherwise the most forward open mate.
export function humanPassTarget(carrier, players, direction) {
  const attackDir = carrier.team === 'home' ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of players) {
    if (mate.team !== carrier.team || mate === carrier || mate.role === 'GK') continue;
    const dx = mate.x - carrier.x;
    const dy = mate.y - carrier.y;
    const distance = Math.hypot(dx, dy) || 1;
    let score = 0;
    if (direction) score += ((dx / distance) * direction.x + (dy / distance) * direction.y) * 220;
    score += (dx * attackDir) * 0.5;
    const foe = nearestOpponent(mate, players);
    if (foe) score += distanceBetween(mate, foe) * 0.8;
    score -= distance * 0.2;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}
