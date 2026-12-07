// Harbor Cup — keyboard and mouse, read into one small object the match
// update consumes: movement keys, sprint, pass, shoot, and the mouse point a
// click-pass should travel toward.
import { SoundFX } from './audio.js';

const KEYS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Space: 'pass',
  KeyJ: 'pass',
  KeyK: 'shoot',
  KeyX: 'shoot',
  Enter: 'start',
  KeyR: 'restart',
  KeyM: 'mute',
};

export function createInput(canvas, world, onAction) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    sprint: false,
    pass: false,
    shoot: false,
  };
  const held = new Set();

  function press(code) {
    const name = KEYS[code];
    if (!name) return;
    if (name === 'pass') {
      input.pass = true;
      onAction('pass');
    } else if (name === 'shoot') {
      input.shoot = true;
      onAction('shoot');
    } else if (name === 'start') onAction('start');
    else if (name === 'restart') onAction('restart');
    else if (name === 'mute') {
      SoundFX.muted = !SoundFX.muted;
    } else {
      input[name] = true;
    }
    held.add(code);
  }

  function release(code) {
    const name = KEYS[code];
    if (!name) return;
    if (name === 'pass') input.pass = false;
    else if (name === 'shoot') input.shoot = false;
    else if (input[name] !== undefined) input[name] = false;
    held.delete(code);
  }

  window.addEventListener('keydown', (e) => {
    if (KEYS[e.code]) {
      e.preventDefault();
      if (!e.repeat) press(e.code);
    }
  });
  window.addEventListener('keyup', (e) => release(e.code));
  window.addEventListener('blur', () => {
    for (const code of [...held]) release(code);
    input.left = input.right = input.up = input.down = input.sprint = false;
  });

  // The mouse: where it points is where a click-pass goes, and where a shot
  // aims when it is over the goal. Coordinates are canvas pixels, so scale
  // the client point by the canvas's own size.
  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    world.mouse.x = p.x;
    world.mouse.y = p.y;
    world.mouse.active = true;
    world.mouse.activeAt = performance.now();
  });
  canvas.addEventListener('mousedown', (e) => {
    SoundFX.resume();
    const p = toCanvas(e);
    world.mouse.x = p.x;
    world.mouse.y = p.y;
    world.mouse.active = true;
    world.mouse.activeAt = performance.now();
    onAction('click', p);
  });
  return input;
}

// The mouse stops counting as "pointing" two seconds after it last moved, so
// a shot aims at the goal's centre unless the player is actively aiming.
export function mouseIsAiming(world) {
  return world.mouse.active && performance.now() - world.mouse.activeAt < 2000;
}
