// Night Strikers — the game loop and wiring.
// Boots the canvas, owns the frame loop, and hands frozen screenshot
// scenes to the same renderer the live game uses, so a screenshot is
// always a real frame of the real game.

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { createInput, consumeFrame } from './input.js';
import { createSoundBank, unlockAudio } from './audio.js';
import { createMatch, updateMatch } from './match.js';
import { drawScene } from './render.js';
import { buildShotScene, shotNameFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const context = canvas.getContext('2d');

const input = createInput(canvas);
const soundBank = createSoundBank();

const shotName = shotNameFromUrl();
const match = shotName ? buildShotScene(shotName) : createMatch();
let frozen = Boolean(shotName);

// The first click or keypress unlocks synthesized audio.
function unlockOnGesture() {
  unlockAudio(soundBank);
}
window.addEventListener('pointerdown', unlockOnGesture, { once: false });
window.addEventListener('keydown', unlockOnGesture, { once: false });

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  if (!frozen) {
    updateMatch(match, input, soundBank, dt);
  } else {
    // A frozen scene still breathes: the crowd bounces and confetti falls.
    match.time += dt;
    for (const particle of match.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.rot += particle.vr * dt;
      particle.life -= dt;
      if (particle.kind === 'confetti') particle.vy += 26 * dt;
    }
    match.particles = match.particles.filter((p) => p.life > 0 && p.y < 820);
    if (match.phase === 'goal' && match.particles.length < 90) {
      match.particles.push({
        kind: 'confetti',
        x: 240 + Math.random() * 800,
        y: 60,
        vx: (Math.random() - 0.5) * 120,
        vy: 60 + Math.random() * 140,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 9,
        color: ['#f5a623', '#22d3ee', '#f472b6', '#a78bfa', '#34d399'][Math.floor(Math.random() * 5)],
        size: 5 + Math.random() * 6,
        life: 2.5,
      });
    }
  }
  context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawScene(context, match, input);
  consumeFrame(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// A tiny handle for scripted checks: the page exposes its live state so a
// test can prove kickoff, goal and full-time transitions without clicking.
window.__nightStrikers = {
  match,
  start: () => {
    frozen = false;
    match.phase = 'menu';
  },
};
