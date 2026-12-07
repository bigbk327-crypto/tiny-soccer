// Harbor Cup — the match itself: the state machine (title, play, goal, half
// time, full time), the clock, the score, passing and shooting, and the stats
// the full-time screen reports.
import { PITCH, GOAL, BALL, MATCH_SECONDS, HALF_SECONDS, GOAL_CELEBRATION_SECONDS, KICKOFF_SECONDS, TEAMS, GOAL_LINES } from './config.js';
import { createPlayers, teamOf, goalXFor, ownGoalXFor, drivePlayer, aiPlayer, tryTackle } from './players.js';
import { createBall, updateBall, restartBall, liftBall } from './ball.js';
import { SoundFX } from './audio.js';
import { makeCrowd } from './pitch.js';

export function createWorld() {
  const world = {
    screen: 'title',
    players: createPlayers(),
    ball: createBall(),
    crowd: makeCrowd(520),
    confetti: [],
    time: 0,
    clock: 0,
    score: [0, 0],
    stats: [
      { shots: 0, passes: 0, tackles: 0 },
      { shots: 0, passes: 0, tackles: 0 },
    ],
    controlled: null,
    banner: null,
    bannerTimer: 0,
    goalTimer: 0,
    kickoffTimer: 0,
    halfShown: false,
    crowdExcitement: 0.12,
    lastScorer: null,
    goalLine: '',
    restartLabel: '',
    restartTimer: 0,
    mouse: { x: 0, y: 0, active: false, activeAt: 0 },
    shoot: null,
    pass: null,
  };
  // The match's own actions, bound here so the AI and the input can call them
  // without importing the match back (no import cycle).
  world.shoot = (player) => shootBall(world, player);
  world.pass = (player, target) => passBall(world, player, target);
  setControlled(world, world.players.find((p) => p.team === 0 && p.role === 'fw'));
  return world;
}

export function setControlled(world, player) {
  for (const p of world.players) p.controlled = false;
  player.controlled = true;
  world.controlled = player;
}

// Line the teams up for a kickoff: the team that kicks off puts a forward on
// the ball, everyone else on their home spot.
export function resetKickoff(world, kickingTeam) {
  const ball = world.ball;
  ball.x = PITCH.x + PITCH.width / 2;
  ball.y = PITCH.y + PITCH.height / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.speed = 0;
  ball.lastTouch = kickingTeam;
  for (const p of world.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = 100;
    p.tackleTimer = 0;
    p.tackleCooldown = 0;
    p.hasBall = false;
    p.faceX = TEAMS[p.team].attackDir;
    p.faceY = 0;
  }
  const kicker = teamOf(world.players, kickingTeam).find((p) => p.role === 'fw');
  kicker.x = ball.x - TEAMS[kickingTeam].attackDir * 24;
  kicker.y = ball.y;
  ball.owner = kicker;
  kicker.hasBall = true;
  setControlled(world, teamOf(world.players, 0).find((p) => p.role === 'fw'));
  world.kickoffTimer = KICKOFF_SECONDS;
  world.banner = 'KICK OFF';
  world.bannerTimer = KICKOFF_SECONDS;
}

export function startMatch(world) {
  world.score = [0, 0];
  world.stats = [
    { shots: 0, passes: 0, tackles: 0 },
    { shots: 0, passes: 0, tackles: 0 },
  ];
  world.clock = 0;
  world.halfShown = false;
  world.crowdExcitement = 0.25;
  world.lastScorer = null;
  resetKickoff(world, 0);
  world.screen = 'play';
  SoundFX.resume();
  SoundFX.whistle(1);
}

function passBall(world, player, target) {
  const ball = world.ball;
  if (ball.owner !== player) return;
  const mates = teamOf(world.players, player.team).filter((m) => m !== player);
  let receiver = target || null;
  if (!receiver) {
    // No mouse target: the best teammate is the one furthest up the pitch
    // with the clearest lane — shaping a move beats chasing the ball.
    const dir = TEAMS[player.team].attackDir;
    let bestScore = -Infinity;
    for (const m of mates) {
      const advance = (m.x - player.x) * dir;
      const spread = Math.abs(m.y - player.y);
      const score = advance - spread * 0.4 - Math.hypot(m.x - ball.x, m.y - ball.y) * 0.1;
      if (score > bestScore) {
        bestScore = score;
        receiver = m;
      }
    }
  }
  if (!receiver) return;
  const dx = receiver.x - ball.x;
  const dy = receiver.y - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  // Lead the receiver so the pass arrives where they are running to.
  const lead = 0.35;
  const tx = receiver.x + receiver.vx * lead;
  const ty = receiver.y + receiver.vy * lead;
  const tdx = tx - ball.x;
  const tdy = ty - ball.y;
  const td = Math.hypot(tdx, tdy) || 1;
  ball.owner = null;
  player.hasBall = false;
  ball.vx = (tdx / td) * BALL.passSpeed;
  ball.vy = (tdy / td) * BALL.passSpeed;
  ball.speed = BALL.passSpeed;
  ball.lastTouch = player.team;
  world.stats[player.team].passes += 1;
  SoundFX.pass();
}

function shootBall(world, player) {
  const ball = world.ball;
  if (ball.owner !== player) return;
  const dir = TEAMS[player.team].attackDir;
  const gx = goalXFor(player.team);
  const gy = PITCH.y + PITCH.height / 2;
  // Aim at the goal with a little spread, pulled by the mouse when the
  // player has been pointing at the goal.
  let aimY = gy + (Math.random() - 0.5) * GOAL.mouth * 0.8;
  if (world.mouse.active && Math.abs(world.mouse.x - gx) < 260) {
    aimY = Math.max(gy - GOAL.mouth / 2 + 12, Math.min(gy + GOAL.mouth / 2 - 12, world.mouse.y));
  }
  const dx = gx - ball.x;
  const dy = aimY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  player.hasBall = false;
  ball.vx = (dx / d) * BALL.shootSpeed;
  ball.vy = (dy / d) * BALL.shootSpeed;
  ball.speed = BALL.shootSpeed;
  ball.lastTouch = player.team;
  liftBall(ball, 170 + Math.random() * 60);
  world.stats[player.team].shots += 1;
  SoundFX.kick(SoundFX.kickPower(BALL.shootSpeed));
}

// A goal: freeze play for the celebration, throw confetti, wake the crowd,
// and hand the kickoff to the team that conceded.
function onGoal(world, team) {
  world.score[team] += 1;
  const scorer = world.players.find((p) => p.team === team && p.role === 'fw');
  world.lastScorer = scorer || null;
  world.goalLine = GOAL_LINES[Math.floor(Math.random() * GOAL_LINES.length)];
  world.screen = 'goal';
  world.goalTimer = GOAL_CELEBRATION_SECONDS;
  world.crowdExcitement = 1;
  world.banner = 'GOAL!';
  world.bannerTimer = GOAL_CELEBRATION_SECONDS;
  const colors = ['#ffd23f', '#ffffff', '#ff8fa3', '#7ec8ff', TEAMS[team].kit];
  world.confetti = [];
  for (let i = 0; i < 160; i += 1) {
    world.confetti.push({
      x: PITCH.x + Math.random() * PITCH.width,
      y: PITCH.y + Math.random() * 120,
      vx: (Math.random() - 0.5) * 60,
      vy: 60 + Math.random() * 120,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 6,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }
  SoundFX.goalCheer();
  SoundFX.setCrowd(1);
}

// Pick the Gulls outfield player nearest the ball for the user to drive, but
// never yank control away mid-dribble.
function autoSwitch(world) {
  const ball = world.ball;
  if (ball.owner && ball.owner.team === 0) {
    if (world.controlled !== ball.owner) setControlled(world, ball.owner);
    return;
  }
  if (world.controlled.hasBall) return;
  const candidates = teamOf(world.players, 0).filter((p) => p.role !== 'gk');
  const nearest = candidates.sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[0];
  if (nearest !== world.controlled && Math.hypot(nearest.x - ball.x, nearest.y - ball.y) < Math.hypot(world.controlled.x - ball.x, world.controlled.y - ball.y) - 40) {
    setControlled(world, nearest);
  }
}

function claimLooseBall(world) {
  const ball = world.ball;
  if (ball.owner) return;
  // The keeper's save: a fast ball within reach is parried upfield, not
  // caught — a shot on target still needs beating the keeper.
  if (ball.speed > 300 && ball.z < 60) {
    for (const p of world.players) {
      if (p.role !== 'gk') continue;
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < 44) {
        const dir = TEAMS[p.team].attackDir;
        ball.vx = dir * (240 + Math.random() * 120);
        ball.vy = (Math.random() - 0.5) * 420;
        ball.speed = Math.hypot(ball.vx, ball.vy);
        ball.lastTouch = p.team;
        world.crowdExcitement = Math.min(1, world.crowdExcitement + 0.25);
        SoundFX.kick(0.5);
        return;
      }
    }
  }
  if (ball.speed > 300) return;
  for (const p of world.players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < BALL.controlRadius && ball.z < 30) {
      ball.owner = p;
      p.hasBall = true;
      ball.lastTouch = p.team;
      ball.vx = 0;
      ball.vy = 0;
      ball.speed = 0;
      ball.z = 0;
      ball.vz = 0;
      return;
    }
  }
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.screen === 'title' || world.screen === 'fulltime') return;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.restartTimer > 0) world.restartTimer -= dt;
  world.crowdExcitement += (0.12 - world.crowdExcitement) * dt * 0.15;
  SoundFX.setCrowd(world.crowdExcitement);

  if (world.screen === 'goal') {
    world.goalTimer -= dt;
    for (const c of world.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
    }
    world.confetti = world.confetti.filter((c) => c.y < 720);
    if (world.goalTimer <= 0) {
      // The conceding team kicks off: whoever is behind on the scoreboard.
      resetKickoff(world, world.score[0] > world.score[1] ? 1 : 0);
      world.screen = 'play';
    }
    return;
  }

  // Play: the clock runs, the players move, the ball rolls.
  world.clock += dt;
  const minutes = Math.floor((world.clock / MATCH_SECONDS) * 90);
  if (world.clock >= HALF_SECONDS && !world.halfShown) {
    world.halfShown = true;
    world.banner = 'HALF TIME';
    world.bannerTimer = 2.2;
    SoundFX.whistle(2);
  }
  if (world.clock >= MATCH_SECONDS) {
    world.screen = 'fulltime';
    world.banner = null;
    SoundFX.whistle(3);
    SoundFX.setCrowd(0.4);
    return;
  }

  // The user's player first, then the AI for everyone else.
  if (world.kickoffTimer > 0) world.kickoffTimer -= dt;
  const ctrl = world.controlled;
  if (ctrl && world.kickoffTimer <= 0) drivePlayer(ctrl, input, dt);
  else if (ctrl) {
    ctrl.x += ctrl.vx * dt;
    ctrl.y += ctrl.vy * dt;
  }
  for (const p of world.players) {
    if (p === ctrl) continue;
    aiPlayer(p, world, dt);
  }

  // Tackles: any defender standing on the carrier can win it.
  if (world.ball.owner) {
    const carrier = world.ball.owner;
    for (const p of world.players) {
      if (p.team !== carrier.team && p !== ctrl) {
        tryTackle(p, carrier, dt, (defender) => {
          world.ball.owner = defender;
          defender.hasBall = true;
          carrier.hasBall = false;
          world.ball.lastTouch = defender.team;
          world.stats[defender.team].tackles += 1;
          SoundFX.kick(0.3);
        });
      }
    }
    // The user's own tackle: standing on the carrier steals it too.
    if (ctrl && ctrl.team !== carrier.team) {
      tryTackle(ctrl, carrier, dt, (defender) => {
        world.ball.owner = defender;
        defender.hasBall = true;
        carrier.hasBall = false;
        world.ball.lastTouch = defender.team;
        world.stats[defender.team].tackles += 1;
        SoundFX.kick(0.3);
      });
    }
  }

  const result = updateBall(world, dt);
  if (result && result.kind === 'goal') {
    onGoal(world, result.team);
    return;
  }
  if (result && result.kind === 'out') {
    const info = restartBall(world, result);
    const label = result.restart === 'throwin' ? 'THROW-IN' : result.restart === 'corner' ? 'CORNER' : 'GOAL KICK';
    world.restartLabel = `${label} · ${TEAMS[info.team].name}`;
    world.restartTimer = 1.6;
    SoundFX.whistle(1);
    return;
  }
  claimLooseBall(world);
  autoSwitch(world);
}

export function matchMinutes(world) {
  return Math.min(90, Math.floor((world.clock / MATCH_SECONDS) * 90));
}

export function matchPhase(world) {
  if (world.screen === 'fulltime') return 'FULL TIME';
  return matchMinutes(world) < 45 ? '1ST HALF' : '2ND HALF';
}
