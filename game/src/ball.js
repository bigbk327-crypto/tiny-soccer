// Harbor Cup — the ball: rolling, friction, the little hop a shot takes, and
// what happens at the lines (goal, throw-in, goal kick, corner).
import { PITCH, GOAL, BALL, TEAMS } from './config.js';
import { SoundFX } from './audio.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.width / 2,
    y: PITCH.y + PITCH.height / 2,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    speed: 0,
    owner: null,
    lastTouch: 0,
    spin: 0,
  };
}

// A shot rises: give the ball height and let gravity bring it back down.
// Height is only ever visual — the game still plays on the flat pitch.
export function liftBall(ball, height) {
  ball.z = 0;
  ball.vz = height;
}

function placeBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.speed = 0;
  ball.owner = null;
}

// Roll the ball one step. Returns 'goal' with the scoring team, 'out' with
// what kind of restart, or null. The caller owns the restart itself.
export function updateBall(world, dt) {
  const ball = world.ball;
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its carrier's facing.
    const carrier = ball.owner;
    ball.x = carrier.x + carrier.faceX * BALL.dribbleGap;
    ball.y = carrier.y + carrier.faceY * BALL.dribbleGap;
    ball.vx = carrier.vx;
    ball.vy = carrier.vy;
    ball.speed = Math.hypot(ball.vx, ball.vy);
    ball.spin += ball.speed * dt * 0.05;
    return null;
  }
  ball.vx *= Math.exp(-BALL.friction * dt);
  ball.vy *= Math.exp(-BALL.friction * dt);
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= 900 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
      if (Math.hypot(ball.vx, ball.vy) > 200) SoundFX.bounce();
    }
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.speed = Math.hypot(ball.vx, ball.vy);
  ball.spin += ball.speed * dt * 0.05;
  if (ball.speed < BALL.stopSpeed) {
    ball.vx = 0;
    ball.vy = 0;
    ball.speed = 0;
  }
  const cy = PITCH.y + PITCH.height / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL.mouth / 2;
  // Into a goal mouth, past the line: a goal, for the team attacking that end.
  if (ball.x < PITCH.x - 4 && inMouth) return { kind: 'goal', team: 1 };
  if (ball.x > PITCH.x + PITCH.width + 4 && inMouth) return { kind: 'goal', team: 0 };
  // Over a goal line outside the mouth: a corner if the defence touched it
  // last, else a goal kick for the defending team.
  if (ball.x < PITCH.x - BALL.radius || ball.x > PITCH.x + PITCH.width + BALL.radius) {
    const attackingRight = ball.x > PITCH.x + PITCH.width;
    const defending = attackingRight ? 1 : 0;
    const kind = ball.lastTouch === defending ? 'corner' : 'goalkick';
    return { kind: 'out', restart: kind, side: attackingRight ? 'right' : 'left' };
  }
  // Over a touchline: a throw-in for the team that did not touch it last.
  if (ball.y < PITCH.y - BALL.radius || ball.y > PITCH.y + PITCH.height + BALL.radius) {
    return { kind: 'out', restart: 'throwin', side: ball.y < PITCH.y ? 'top' : 'bottom' };
  }
  return null;
}

// Where the ball goes back after an out: throw-in at the touchline, goal kick
// from the six-yard box, corner from the corner arc — given to the team the
// restart belongs to, at the feet of its nearest player.
export function restartBall(world, result) {
  const ball = world.ball;
  const restartTeam = result.restart === 'throwin' ? 1 - ball.lastTouch : result.restart === 'corner' ? 1 - (result.side === 'right' ? 1 : 0) : result.side === 'right' ? 1 : 0;
  let x = ball.x;
  let y = ball.y;
  if (result.restart === 'throwin') {
    x = Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.width - 30, ball.x));
    y = result.side === 'top' ? PITCH.y + 20 : PITCH.y + PITCH.height - 20;
  } else if (result.restart === 'goalkick') {
    x = result.side === 'right' ? PITCH.x + PITCH.width - 130 : PITCH.x + 130;
    y = PITCH.y + PITCH.height / 2;
  } else {
    x = result.side === 'right' ? PITCH.x + PITCH.width - 24 : PITCH.x + 24;
    y = ball.y < PITCH.y + PITCH.height / 2 ? PITCH.y + 24 : PITCH.y + PITCH.height - 24;
  }
  placeBall(ball, x, y);
  const taker = world.players
    .filter((p) => p.team === restartTeam)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  taker.x = x - TEAMS[restartTeam].attackDir * 26;
  taker.y = y;
  taker.vx = 0;
  taker.vy = 0;
  ball.owner = taker;
  taker.hasBall = true;
  ball.lastTouch = restartTeam;
  return { team: restartTeam, restart: result.restart };
}

// The ball, drawn with its shadow on the grass and the ball itself above it
// when a shot is in the air, plus its spin so it reads at speed.
export function drawBall(ctx, ball) {
  const shadowScale = 1 - Math.min(0.45, ball.z / 300);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, BALL.radius * shadowScale, (BALL.radius * shadowScale) / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z * 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(ball.spin) * 3.5, by + Math.sin(ball.spin) * 3.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - Math.cos(ball.spin + 1.2) * 4, by - Math.sin(ball.spin + 1.2) * 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
}
