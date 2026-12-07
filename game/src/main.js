// Harbor Cup — the boot and the frame loop: build the world, wire the input
// to the match's actions, and paint pitch, players, ball, crowd and screens
// sixty times a second. ?shot=title|start|play|end stages one fixed moment
// for a screenshot instead of running the game.
import { VIEW } from './config.js';
import { createWorld, startMatch, updateWorld } from './match.js';
import { drawPitch, drawGoals, drawCrowd, drawConfetti } from './pitch.js';
import { drawPlayer } from './players.js';
import { drawBall } from './ball.js';
import { drawScoreboard, drawHintBar, drawBanner, drawRestartLabel, drawTitle, drawFullTime } from './ui.js';
import { createInput, mouseIsAiming } from './input.js';
import { stageShot } from './shots.js';
import { SoundFX } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const world = createWorld();
window.__world = world;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// What the actions do, for the keyboard and the mouse alike. Pass and shoot
// only fire while the match is actually being played.
function onAction(kind, point) {
  SoundFX.resume();
  if (kind === 'start' && world.screen === 'title') {
    SoundFX.click();
    startMatch(world);
    return;
  }
  if (kind === 'restart' && world.screen === 'fulltime') {
    SoundFX.click();
    startMatch(world);
    return;
  }
  if (world.screen !== 'play' || world.kickoffTimer > 0) return;
  const ctrl = world.controlled;
  if (!ctrl) return;
  if (kind === 'pass') {
    world.pass(ctrl, null);
  } else if (kind === 'shoot') {
    world.shoot(ctrl);
  } else if (kind === 'click' && point) {
    // A click passes toward the clicked point: find the teammate nearest
    // that point and weight the pass that way, or shoot when the click is
    // inside the goal the Gulls attack.
    const goalX = 1210;
    const goalY = 366;
    if (Math.abs(point.x - goalX) < 60 && Math.abs(point.y - goalY) < 90 && world.ball.owner === ctrl) {
      world.shoot(ctrl);
      return;
    }
    let best = null;
    let bestD = Infinity;
    for (const m of world.players) {
      if (m.team !== 0 || m === ctrl) continue;
      const d = Math.hypot(m.x - point.x, m.y - point.y);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    if (best) world.pass(ctrl, best);
  }
}

const input = createInput(canvas, world, onAction);

// One frame: the world, then the paint order — crowd, pitch, goals, ball,
// players, effects, and the screens over the top.
function draw(now) {
  const time = now / 1000;
  drawCrowd(ctx, world.crowd, world.crowdExcitement, time);
  drawPitch(ctx);
  drawGoals(ctx);
  drawBall(ctx, world.ball);
  for (const p of world.players) drawPlayer(ctx, p, time);
  drawConfetti(ctx, world.confetti);
  drawScoreboard(ctx, world);
  drawRestartLabel(ctx, world);
  drawBanner(ctx, world);
  if (world.screen === 'play' || world.screen === 'goal') drawHintBar(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'fulltime') drawFullTime(ctx, world);
  const status = document.getElementById('status');
  if (status) {
    status.textContent =
      world.screen === 'title'
        ? 'Harbor Cup title screen. Press Enter to kick off.'
        : world.screen === 'fulltime'
          ? `Full time: Harbor Gulls ${world.score[0]}, Ember Foxes ${world.score[1]}. Press R to play again.`
          : `Harbor Gulls ${world.score[0]}, Ember Foxes ${world.score[1]}, minute ${Math.floor((world.clock / 120) * 90)}.`;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!mouseIsAiming(world)) world.mouse.active = false;
  updateWorld(world, input, dt);
  draw(now);
  requestAnimationFrame(frame);
}

if (shot) {
  stageShot(shot, world);
  let painted = 0;
  const paint = (now) => {
    draw(now);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  requestAnimationFrame(frame);
}
