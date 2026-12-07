// Night Strikers — everything the eye sees.
// A night stadium: floodlit stands full of a seeded crowd, a striped
// mowed pitch with marked areas, shaded players with shadows, a ball that
// lifts off the turf with a shrinking shadow, confetti, screen shake and a
// glass scoreboard that never leaves the top of the screen.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, PITCH, PITCH_CENTER_X, PITCH_CENTER_Y,
  GOAL_HALF_HEIGHT, GOAL_DEPTH, GOAL_LINE_LEFT, GOAL_LINE_RIGHT,
  HOME_TEAM, AWAY_TEAM, CROWD_COLORS, CONTROLS_TEXT, seededRandom,
  START_BUTTON, RESTART_BUTTON,
} from './config.js';
import { formatClock, scoreLine, controlledPlayer } from './match.js';

let crowdDots = null;

function getCrowdDots() {
  if (crowdDots) return crowdDots;
  const rand = seededRandom(20261207);
  crowdDots = [];
  for (let stand = 0; stand < 2; stand++) {
    const yStart = stand === 0 ? 12 : 692;
    const yEnd = stand === 0 ? 108 : 788;
    for (let y = yStart; y <= yEnd; y += 11) {
      for (let x = 18; x <= 1262; x += 11) {
        if (rand() < 0.12) continue; // gaps: aisles and empty seats
        crowdDots.push({
          x: x + (rand() - 0.5) * 7,
          y: y + (rand() - 0.5) * 6,
          color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
          phase: rand() * Math.PI * 2,
          size: 2.2 + rand() * 1.8,
        });
      }
    }
  }
  return crowdDots;
}

function roundRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStadiumBackground(ctx, match) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#070d24');
  sky.addColorStop(0.5, '#0d1738');
  sky.addColorStop(1, '#070d24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Floodlight glow pooling over the pitch.
  const glow = ctx.createRadialGradient(
    PITCH_CENTER_X, PITCH_CENTER_Y, 60, PITCH_CENTER_X, PITCH_CENTER_Y, 720,
  );
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.14)');
  glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawFloodlight(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#3b4a6b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(tilt * 26, -46);
  ctx.stroke();
  const headGlow = ctx.createRadialGradient(tilt * 26, -52, 2, tilt * 26, -52, 60);
  headGlow.addColorStop(0, 'rgba(255, 250, 220, 0.9)');
  headGlow.addColorStop(1, 'rgba(255, 250, 220, 0)');
  ctx.fillStyle = headGlow;
  ctx.beginPath();
  ctx.arc(tilt * 26, -52, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ecf7';
  ctx.fillRect(tilt * 26 - 14, -58, 28, 12);
  ctx.fillStyle = '#fff8cf';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(tilt * 26 - 9 + i * 6, -52, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrowd(ctx, match) {
  const dots = getCrowdDots();
  const bounce = match.crowdExcite * 7;
  for (const dot of dots) {
    const jump = Math.max(0, Math.sin(match.time * 7 + dot.phase)) * bounce;
    ctx.fillStyle = dot.color;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBoards(ctx) {
  const messages = ['LUMEN CUP', 'NIGHT STRIKERS', 'SOLARIS FC', 'LUNAR ROVERS', 'MAKE.FUN', 'LUMEN CUP'];
  const colors = ['#f5a623', '#22d3ee', '#f472b6', '#34d399', '#a78bfa', '#fbbf24'];
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const rowY of [120, 672]) {
    for (let i = 0; i < 6; i++) {
      const x = 150 + i * 164;
      ctx.fillStyle = '#0b1230';
      roundRect(ctx, x, rowY, 156, 18, 4);
      ctx.fill();
      ctx.fillStyle = colors[i];
      ctx.fillText(messages[i], x + 78, rowY + 9.5);
    }
  }
}

function drawPitch(ctx) {
  // Mowed stripes.
  const stripeCount = 10;
  const stripeWidth = PITCH.w / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(PITCH.x + i * stripeWidth, PITCH.y, stripeWidth + 1, PITCH.h);
  }
  // Soft wear in the middle third where the play lives.
  const wear = ctx.createRadialGradient(
    PITCH_CENTER_X, PITCH_CENTER_Y, 40, PITCH_CENTER_X, PITCH_CENTER_Y, 420,
  );
  wear.addColorStop(0, 'rgba(255,255,255,0.05)');
  wear.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = wear;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH_CENTER_X, PITCH.y);
  ctx.lineTo(PITCH_CENTER_X, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CENTER_X, PITCH_CENTER_Y, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(PITCH_CENTER_X, PITCH_CENTER_Y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas, six-yard boxes, spots and arcs, both ends.
  for (const side of [1, -1]) {
    const boxX = side === 1 ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(boxX, PITCH_CENTER_Y - 150, 150, 300);
    const sixX = side === 1 ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(sixX, PITCH_CENTER_Y - 92, 62, 184);
    const spotX = side === 1 ? PITCH.x + 108 : PITCH.x + PITCH.w - 108;
    ctx.beginPath();
    ctx.arc(spotX, PITCH_CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, PITCH_CENTER_Y, 82, side === 1 ? -0.93 : Math.PI - 0.93, side === 1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  // Corner arcs: a quarter circle tucked inside each corner.
  const corners = [
    { x: PITCH.x, y: PITCH.y, from: 0, to: Math.PI / 2 },
    { x: PITCH.x + PITCH.w, y: PITCH.y, from: Math.PI / 2, to: Math.PI },
    { x: PITCH.x, y: PITCH.y + PITCH.h, from: -Math.PI / 2, to: 0 },
    { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h, from: Math.PI, to: Math.PI * 1.5 },
  ];
  for (const corner of corners) {
    ctx.beginPath();
    ctx.arc(corner.x, corner.y, 16, corner.from, corner.to);
    ctx.stroke();
  }
}

function drawGoal(ctx, side) {
  const lineX = side === 'left' ? GOAL_LINE_LEFT : GOAL_LINE_RIGHT;
  const netX = side === 'left' ? lineX - GOAL_DEPTH : lineX;
  const top = PITCH_CENTER_Y - GOAL_HALF_HEIGHT;
  const height = GOAL_HALF_HEIGHT * 2;
  // Net.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(netX, top, GOAL_DEPTH, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = top + (height / 4) * i;
    ctx.beginPath();
    ctx.moveTo(netX, y);
    ctx.lineTo(netX + GOAL_DEPTH, y);
    ctx.stroke();
  }
  for (let i = 0; i <= 3; i++) {
    const x = netX + (GOAL_DEPTH / 3) * i;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineX, top);
  ctx.lineTo(lineX, top + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(lineX, top, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lineX, top + height, 4, 0, Math.PI * 2);
  ctx.fill();
}

function teamColors(player) {
  return player.team === 'home' ? HOME_TEAM : AWAY_TEAM;
}

function drawPlayer(ctx, match, player) {
  const colors = teamColors(player);
  const isControlled = match.controlledId === player.id && match.phase !== 'menu';
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 11, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring and marker.
  if (isControlled) {
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 19, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(match.time * 5) * 2;
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - 30 + bob);
    ctx.lineTo(player.x - 7, player.y - 40 + bob);
    ctx.lineTo(player.x + 7, player.y - 40 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Shaded body: light from the floodlights above.
  const body = ctx.createRadialGradient(
    player.x - 4, player.y - 5, 2, player.x, player.y, 14,
  );
  body.addColorStop(0, colors.trim);
  body.addColorStop(0.25, colors.shirt);
  body.addColorStop(1, colors.shirtDark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 13, 0, Math.PI * 2);
  ctx.fill();
  // Shorts and kit stripe.
  ctx.fillStyle = colors.shorts;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 13, Math.PI * 0.15, Math.PI * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = colors.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x - 9, player.y - 8);
  ctx.lineTo(player.x + 9, player.y + 2);
  ctx.stroke();
  // Keeper sash so the keeper reads at a glance.
  if (player.role === 'GK') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x - 8, player.y + 8);
    ctx.lineTo(player.x + 8, player.y - 8);
    ctx.stroke();
  }
  // Number.
  ctx.fillStyle = colors.number;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y - 1);
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(player.x + player.faceX * 13, player.y + player.faceY * 13);
  ctx.lineTo(player.x + player.faceX * 18, player.y + player.faceY * 18);
  ctx.stroke();
  // Shot-charge meter above the carrier while the human winds up.
  if (isControlled && match.charging) {
    const ratio = match.charge / 0.6;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, player.x - 26, player.y - 52, 52, 8, 4);
    ctx.fill();
    ctx.fillStyle = ratio > 0.66 ? '#ff5a5a' : ratio > 0.33 ? '#ffd34d' : '#7ed491';
    roundRect(ctx, player.x - 24, player.y - 50, 48 * ratio, 4, 2);
    ctx.fill();
  }
}

function drawBall(ctx, match) {
  const ball = match.ball;
  const speed = Math.hypot(ball.vx, ball.vy);
  // Motion trail at speed so the ball reads while it flies.
  if (speed > 320) {
    for (let i = 1; i <= 4; i++) {
      const t = i * 0.022;
      const trailX = ball.x - ball.vx * t;
      const trailY = ball.y - ball.vy * t;
      ctx.fillStyle = `rgba(255,255,255,${0.22 - i * 0.045})`;
      ctx.beginPath();
      ctx.arc(trailX, trailY, 6 - i * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Shadow stays on the turf and shrinks as the ball climbs.
  const heightFactor = Math.max(0.25, 1 - ball.z / 220);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * heightFactor})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, 9 * heightFactor + 2, 3.5 * heightFactor + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by its height above the turf.
  const drawY = ball.y - ball.z;
  const angle = ball.x * 0.045 + ball.y * 0.02;
  ctx.save();
  ctx.translate(ball.x, drawY);
  ctx.rotate(angle);
  const shade = ctx.createRadialGradient(-3, -4, 1, 0, 0, 9);
  shade.addColorStop(0, '#ffffff');
  shade.addColorStop(0.7, '#e8ecf7');
  shade.addColorStop(1, '#b9c2d8');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const patchAngle = (i / 3) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(Math.cos(patchAngle) * 5.4, Math.sin(patchAngle) * 5.4, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, match) {
  for (const particle of match.particles) {
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, particle.life));
    ctx.fillStyle = particle.color;
    if (particle.kind === 'confetti') {
      ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
    } else {
      ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, match) {
  const x = 470;
  const y = 12;
  const w = 340;
  const h = 56;
  ctx.fillStyle = 'rgba(5,10,28,0.82)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5a623';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(HOME_TEAM.short, x + 52, y + 22);
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(AWAY_TEAM.short, x + w - 52, y + 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${match.score.home} — ${match.score.away}`, x + w / 2, y + 22);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(formatClock(match.clock), x + w / 2, y + 46);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('LUMEN CUP', x + 52, y + 46);
  ctx.fillText('3:00 MATCH', x + w - 52, y + 46);
}

function drawStaminaBar(ctx, match) {
  const player = controlledPlayer(match);
  if (!player || match.phase === 'menu' || match.phase === 'fulltime') return;
  const x = 24;
  const y = CANVAS_HEIGHT - 46;
  ctx.fillStyle = 'rgba(5,10,28,0.7)';
  roundRect(ctx, x - 8, y - 8, 228, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA  ${player.name.toUpperCase()}`, x, y + 2);
  const ratio = player.stamina / 100;
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, x + 108, y - 4, 100, 10, 5);
  ctx.fill();
  ctx.fillStyle = ratio > 0.4 ? '#34d399' : ratio > 0.15 ? '#fbbf24' : '#f87171';
  roundRect(ctx, x + 108, y - 4, 100 * ratio, 10, 5);
  ctx.fill();
}

function drawControlsHint(ctx, match) {
  if (match.phase === 'menu' || match.phase === 'fulltime') return;
  const text = 'WASD move · SPACE shoot · X pass · SHIFT sprint';
  ctx.font = '12px system-ui, sans-serif';
  const width = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(5,10,28,0.7)';
  roundRect(ctx, CANVAS_WIDTH - 24 - width - 16, CANVAS_HEIGHT - 34, width + 16, 22, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_WIDTH - 24, CANVAS_HEIGHT - 22);
}

function drawButton(ctx, rect, label, hovered) {
  ctx.fillStyle = hovered ? '#ffd34d' : '#f5a623';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff7e0';
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#1d2a5e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
}

function drawMenuOverlay(ctx, match, input) {
  ctx.fillStyle = 'rgba(4,8,22,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('★ THE LUMEN CUP ★', CANVAS_WIDTH / 2, 118);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('NIGHT STRIKERS', CANVAS_WIDTH / 2, 196);
  ctx.fillStyle = '#f5a623';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Solaris FC  vs  Lunar Rovers', CANVAS_WIDTH / 2, 258);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Five-a-side under the lights. Three minutes. One cup.', CANVAS_WIDTH / 2, 300);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '15px system-ui, sans-serif';
  CONTROLS_TEXT.forEach((line, i) => {
    ctx.fillText(line, CANVAS_WIDTH / 2, 348 + i * 26);
  });
  const hovered = input && input.mouseX >= START_BUTTON.x && input.mouseX <= START_BUTTON.x + START_BUTTON.w
    && input.mouseY >= START_BUTTON.y && input.mouseY <= START_BUTTON.y + START_BUTTON.h;
  drawButton(ctx, START_BUTTON, '▶  KICK OFF', hovered);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Click the button or press Enter — sound starts on your first click', CANVAS_WIDTH / 2, 662);
}

function drawKickoffBanner(ctx, match) {
  const alpha = Math.min(1, match.phaseT * 4);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('KICK-OFF', CANVAS_WIDTH / 2, 330);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const kicking = match.kickoffTeam === 'home' ? HOME_TEAM.name : AWAY_TEAM.name;
  ctx.fillText(`${kicking} to kick off`, CANVAS_WIDTH / 2, 380);
  ctx.globalAlpha = 1;
}

function drawGoalBanner(ctx, match) {
  const pop = match.phaseT < 0.35 ? 0.6 + (match.phaseT / 0.35) * 0.4 : 1;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 300);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4,8,22,0.55)';
  roundRect(ctx, -260, -58, 520, 116, 18);
  ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('GOAL!', 0, -6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(match.goalText, 0, 40);
  ctx.restore();
}

function drawFullTimeOverlay(ctx, match, input) {
  ctx.fillStyle = 'rgba(4,8,22,0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('★ FULL TIME ★', CANVAS_WIDTH / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(scoreLine(match), CANVAS_WIDTH / 2, 230);
  ctx.fillStyle = '#f5a623';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(match.winnerText, CANVAS_WIDTH / 2, 300);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Solaris FC vs Lunar Rovers — Lumen Cup Final', CANVAS_WIDTH / 2, 344);
  const hovered = input && input.mouseX >= RESTART_BUTTON.x && input.mouseX <= RESTART_BUTTON.x + RESTART_BUTTON.w
    && input.mouseY >= RESTART_BUTTON.y && input.mouseY <= RESTART_BUTTON.y + RESTART_BUTTON.h;
  drawButton(ctx, RESTART_BUTTON, '↻  PLAY AGAIN', hovered);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Press R or click the button to run it back', CANVAS_WIDTH / 2, 662);
}

// One frame of the game. `input` is only needed for button hover states.
export function drawScene(ctx, match, input) {
  ctx.save();
  if (match.shake > 0.3) {
    const magnitude = match.shake;
    ctx.translate((Math.random() - 0.5) * magnitude, (Math.random() - 0.5) * magnitude);
  }
  drawStadiumBackground(ctx, match);
  drawFloodlight(ctx, 70, 130, 1);
  drawFloodlight(ctx, 1210, 130, -1);
  drawFloodlight(ctx, 70, 700, 1);
  drawFloodlight(ctx, 1210, 700, -1);
  drawCrowd(ctx, match);
  drawBoards(ctx);
  drawPitch(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
  // Players furthest up the pitch draw first so the ball and near players
  // sit on top, like a camera looking slightly down the stands.
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, match, player);
  drawBall(ctx, match);
  drawParticles(ctx, match);
  ctx.restore();

  drawScoreboard(ctx, match);
  drawStaminaBar(ctx, match);
  drawControlsHint(ctx, match);

  if (match.phase === 'menu') drawMenuOverlay(ctx, match, input);
  if (match.phase === 'kickoff') drawKickoffBanner(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match);
  if (match.phase === 'fulltime') drawFullTimeOverlay(ctx, match, input);
}
