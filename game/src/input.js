// Night Strikers — keyboard and mouse input.
// One object owns every key and click so the match logic never touches
// DOM events directly. Edge detection (justPressed / justClicked) is
// consumed once per frame by the state machine.

const MOVE_KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function createInput(canvas) {
  const input = {
    held: new Set(),
    pressed: new Set(), // keys pressed since the last frame was consumed
    mouseX: 0,
    mouseY: 0,
    clicked: false, // a mouse click waiting to be consumed
    clickX: 0,
    clickY: 0,
    anyKey: false,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.held.add(event.code);
    input.anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.clicked = true;
    input.clickX = point.x;
    input.clickY = point.y;
    input.anyKey = true;
  });

  return input;
}

// The unit movement direction from the keys currently held, or null.
export function moveDirection(input) {
  let x = 0;
  let y = 0;
  for (const code of input.held) {
    const dir = MOVE_KEYS[code];
    if (dir === 'up') y -= 1;
    if (dir === 'down') y += 1;
    if (dir === 'left') x -= 1;
    if (dir === 'right') x += 1;
  }
  if (x === 0 && y === 0) return null;
  const length = Math.hypot(x, y);
  return { x: x / length, y: y / length };
}

export function isSprinting(input) {
  return input.held.has('ShiftLeft') || input.held.has('ShiftRight');
}

export function isChargingShot(input) {
  return input.held.has('Space');
}

export function justPressed(input, code) {
  return input.pressed.has(code);
}

export function consumeFrame(input) {
  input.pressed.clear();
  input.clicked = false;
  input.anyKey = false;
}

// True when the waiting click landed inside the given rectangle.
export function clickedInside(input, rect) {
  return input.clicked
    && input.clickX >= rect.x && input.clickX <= rect.x + rect.w
    && input.clickY >= rect.y && input.clickY <= rect.y + rect.h;
}
