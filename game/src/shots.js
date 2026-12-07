// Harbor Cup — the staged scenes behind ?shot=title|start|play|end. Each one
// sets the real match state to a fixed moment and lets the game's own draw
// code paint it, so a screenshot is what a short game really looks like: the
// title, the kickoff, a shot on goal mid-match, and the full-time whistle.
import { PITCH, TEAMS } from './config.js';
import { resetKickoff } from './match.js';
import { teamOf } from './players.js';

// Put a player somewhere believable and stop them, facing the play.
function place(world, team, role, x, y, faceX) {
  const p = teamOf(world.players, team).find((q) => q.role === role);
  if (!p) return null;
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  p.faceX = faceX;
  p.faceY = 0;
  p.stamina = 62 + ((p.id * 13) % 38);
  return p;
}

export function stageShot(name, world) {
  const cx = PITCH.x + PITCH.width / 2;
  const cy = PITCH.y + PITCH.height / 2;
  if (name === 'title') {
    world.screen = 'title';
    resetKickoff(world, 0);
    world.banner = null;
    world.bannerTimer = 0;
    return;
  }
  if (name === 'start') {
    world.screen = 'play';
    world.score = [0, 0];
    world.clock = 0;
    resetKickoff(world, 0);
    world.crowdExcitement = 0.3;
    return;
  }
  if (name === 'play') {
    // Mid second half, 1-0 to the Gulls, and Wren has just let fly at the
    // Foxes' goal: the ball is rising, the keeper is diving, the crowd is up.
    world.screen = 'play';
    world.score = [1, 0];
    world.clock = 62.7;
    world.crowdExcitement = 0.75;
    world.banner = null;
    world.bannerTimer = 0;
    const ball = world.ball;
    ball.x = 1060;
    ball.y = 348;
    ball.vx = 620;
    ball.vy = -40;
    ball.z = 42;
    ball.vz = 120;
    ball.speed = 620;
    ball.owner = null;
    ball.lastTouch = 0;
    const wren = place(world, 0, 'fw', 985, 385, 1);
    if (wren) {
      wren.stamina = 58;
      world.controlled = wren;
      for (const p of world.players) p.controlled = false;
      wren.controlled = true;
    }
    place(world, 0, 'fw', 880, 250, 1);
    place(world, 0, 'df', 700, 470, 1);
    place(world, 0, 'df', 640, 200, 1);
    place(world, 0, 'gk', PITCH.x + 34, cy + 10, 1);
    const keeper = place(world, 1, 'gk', PITCH.x + PITCH.width - 40, cy - 30, -1);
    if (keeper) keeper.vy = -140;
    place(world, 1, 'df', 1120, 470, -1);
    place(world, 1, 'df', 1080, 200, -1);
    place(world, 1, 'fw', 900, 330, -1);
    place(world, 1, 'fw', 820, 480, -1);
    return;
  }
  if (name === 'end') {
    // The end: full time, 2-1 to the Gulls, and the stats to prove it was a game.
    world.screen = 'fulltime';
    world.score = [2, 1];
    world.clock = 120;
    world.stats = [
      { shots: 9, passes: 41, tackles: 12 },
      { shots: 7, passes: 35, tackles: 10 },
    ];
    world.crowdExcitement = 0.4;
    world.banner = null;
    return;
  }
  // Any other name stages the kickoff, the same as 'start'.
  world.screen = 'play';
  world.score = [0, 0];
  world.clock = 0;
  resetKickoff(world, 0);
  world.crowdExcitement = 0.3;
}
