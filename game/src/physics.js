// Night Strikers — ball and player physics.
// The ball has a height (z) as well as x and y: a shot rises, its shadow
// stays on the turf and shrinks as the ball climbs, and only a ball near
// the ground can be trapped or tackled.

import {
  PITCH, GOAL_HALF_HEIGHT, GOAL_DEPTH, GOAL_LINE_LEFT, GOAL_LINE_RIGHT,
  PITCH_CENTER_Y, BALL_RADIUS, BALL_FRICTION, BALL_WALL_BOUNCE, BALL_GRAVITY,
  PLAYER_RADIUS,
} from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH_CENTER_Y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    lastKickBy: null,
  };
}

export function kickBall(ball, fromX, fromY, targetX, targetY, speed, lift) {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const length = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / length) * speed;
  ball.vy = (dy / length) * speed;
  ball.vz = lift || 0;
  ball.spin = speed * 0.02;
}

// Advance a loose ball one step. Returns 'home' or 'away' when the ball
// crosses that side's goal line inside the mouth, otherwise null.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) {
    ball.vz -= BALL_GRAVITY * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const damp = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 4) {
    ball.vx = 0;
    ball.vy = 0;
  }

  const inMouth = Math.abs(ball.y - PITCH_CENTER_Y) < GOAL_HALF_HEIGHT;
  // A goal only counts while the ball is low enough to be under the bar.
  if (ball.x - BALL_RADIUS < GOAL_LINE_LEFT - GOAL_DEPTH && inMouth && ball.z < 46) return 'away';
  if (ball.x + BALL_RADIUS > GOAL_LINE_RIGHT + GOAL_DEPTH && inMouth && ball.z < 46) return 'home';
  if (ball.x - BALL_RADIUS < GOAL_LINE_LEFT && inMouth && ball.z < 46) return 'away';
  if (ball.x + BALL_RADIUS > GOAL_LINE_RIGHT && inMouth && ball.z < 46) return 'home';

  // Walls: bounce everywhere except the goal mouth, where the net catches it.
  if (ball.x - BALL_RADIUS < PITCH.x) {
    if (!inMouth || ball.z >= 46) {
      ball.x = PITCH.x + BALL_RADIUS;
      ball.vx = Math.abs(ball.vx) * BALL_WALL_BOUNCE;
    }
  }
  if (ball.x + BALL_RADIUS > PITCH.x + PITCH.w) {
    if (!inMouth || ball.z >= 46) {
      ball.x = PITCH.x + PITCH.w - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx) * BALL_WALL_BOUNCE;
    }
  }
  if (ball.y - BALL_RADIUS < PITCH.y) {
    ball.y = PITCH.y + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * BALL_WALL_BOUNCE;
  }
  if (ball.y + BALL_RADIUS > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * BALL_WALL_BOUNCE;
  }
  return null;
}

// Keep a player inside the pitch (goalkeepers may step a little past the
// line into the mouth, everyone else stays on the grass).
export function clampPlayerToPitch(player) {
  const margin = PLAYER_RADIUS + 2;
  player.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, player.x));
  player.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, player.y));
}

// Push overlapping players apart so the pack never collapses into one dot.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      const minDistance = PLAYER_RADIUS * 2 - 2;
      if (distance > 0 && distance < minDistance) {
        const push = (minDistance - distance) / 2;
        const nx = dx / distance;
        const ny = dy / distance;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// The ball rides a stride ahead of its carrier while it is dribbled.
export function carryBall(ball, carrier) {
  const faceX = carrier.faceX || 0;
  const faceY = carrier.faceY || 1;
  const ahead = 15;
  ball.x = carrier.x + faceX * ahead;
  ball.y = carrier.y + faceY * ahead;
  ball.z = 0;
  ball.vx = carrier.vx * 0.9;
  ball.vy = carrier.vy * 0.9;
  ball.vz = 0;
}

export function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
