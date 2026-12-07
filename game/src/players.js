// Harbor Cup — the players: who they are, where they stand, how the AI moves
// them, and how stamina and the tackle shape a move.
import { PITCH, GOAL, PLAYER, TEAMS, FORMATION, FOX_NAMES } from './config.js';

let nextId = 1;

// Build both teams from the formation table: the Gulls as listed, the Foxes
// mirrored, each with a name, a role and a home spot to fall back to.
export function createPlayers() {
  const players = [];
  for (const team of TEAMS) {
    FORMATION.forEach((spot, i) => {
      const fx = team.attackDir === 1 ? spot.x : 1 - spot.x;
      players.push({
        id: nextId,
        team: team.id,
        role: spot.role,
        name: team.id === 0 ? spot.name : FOX_NAMES[i],
        x: PITCH.x + PITCH.width * fx,
        y: PITCH.y + PITCH.height * spot.y,
        homeX: PITCH.x + PITCH.width * fx,
        homeY: PITCH.y + PITCH.height * spot.y,
        vx: 0,
        vy: 0,
        faceX: team.attackDir,
        faceY: 0,
        stamina: PLAYER.staminaMax,
        tackleTimer: 0,
        tackleCooldown: 0,
        hasBall: false,
        controlled: false,
        speedBoost: 0,
      });
      nextId += 1;
    });
  }
  return players;
}

export function teamOf(players, teamId) {
  return players.filter((p) => p.team === teamId);
}

export function goalXFor(teamId) {
  return TEAMS[teamId].attackDir === 1 ? PITCH.x + PITCH.width : PITCH.x;
}

export function ownGoalXFor(teamId) {
  return TEAMS[teamId].attackDir === 1 ? PITCH.x : PITCH.x + PITCH.width;
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER.radius, Math.min(PITCH.x + PITCH.width - PLAYER.radius, p.x));
  p.y = Math.max(PITCH.y + PLAYER.radius, Math.min(PITCH.y + PITCH.height - PLAYER.radius, p.y));
}

function moveToward(p, tx, ty, dt, speed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const want = Math.min(speed, (d / dt) * 0.9);
  p.vx += ((dx / d) * want - p.vx) * Math.min(1, 10 * dt);
  p.vy += ((dy / d) * want - p.vy) * Math.min(1, 10 * dt);
  p.faceX = dx / d;
  p.faceY = dy / d;
}

// The user drives one player with the keys: sprint on Shift drains stamina,
// walking lets it come back. Stamina under 25 slows the player down.
export function drivePlayer(p, input, dt) {
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my) || 1;
  const sprinting = input.sprint && p.stamina > 1 && (mx !== 0 || my !== 0);
  if (sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
  const tired = p.stamina < 25 ? 0.75 : 1;
  const dribble = p.hasBall ? 0.85 : 1;
  const speed = (sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * tired * dribble;
  const tx = (mx / len) * speed;
  const ty = (my / len) * speed;
  p.vx += (tx - p.vx) * Math.min(1, 12 * dt);
  p.vy += (ty - p.vy) * Math.min(1, 12 * dt);
  if (mx !== 0 || my !== 0) {
    p.faceX = mx / len;
    p.faceY = my / len;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
}

// The AI for one outfield player. It reads the same world the human sees:
// who has the ball, where it is going, and where home is.
export function aiPlayer(p, world, dt) {
  const { ball, players } = world;
  const carrier = ball.owner;
  const myGoal = goalXFor(p.team);
  const dir = TEAMS[p.team].attackDir;
  const speed = PLAYER.walkSpeed * (p.stamina < 25 ? 0.8 : 1) * (p.hasBall ? 0.85 : 1);
  p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);

  if (p.role === 'gk') {
    // The keeper shadows the ball along the goal line and rushes a slow ball.
    const gx = ownGoalXFor(p.team) + (dir === 1 ? 26 : -26);
    const ballNear = Math.abs(ball.x - ownGoalXFor(p.team)) < 260;
    const tx = ballNear && ball.speed < 300 ? ball.x : gx;
    const ty = ballNear
      ? Math.max(PITCH.y + 60, Math.min(PITCH.y + PITCH.height - 60, ball.y))
      : PITCH.y + PITCH.height / 2 + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.35;
    moveToward(p, tx, ty, dt, ballNear ? speed * 1.15 : speed * 0.8);
  } else if (carrier === p) {
    // With the ball: dribble up the pitch, then shoot when the goal is close
    // and the angle is open, or the keeper has come too far out.
    const gx = myGoal;
    const gy = PITCH.y + PITCH.height / 2;
    const dist = Math.hypot(gx - p.x, gy - p.y);
    const keeper = players.find((q) => q.team !== p.team && q.role === 'gk');
    const keeperOut = keeper ? Math.abs(keeper.x - ownGoalXFor(keeper.team)) > 90 : false;
    if ((dist < 240 && Math.random() < dt * 1.0) || (dist < 190 && keeperOut)) {
      world.shoot(p);
    } else if (dist < 420 && Math.random() < dt * 0.5) {
      world.pass(p, null);
    } else {
      const laneY = PITCH.y + PITCH.height / 2 + (p.homeY - (PITCH.y + PITCH.height / 2)) * 0.4;
      moveToward(p, p.x + dir * 160, laneY, dt, speed);
    }
  } else if (carrier && carrier.team === p.team) {
    // A teammate has it: spread out ahead of the ball, one runner wide.
    const ahead = carrier.x + dir * 150;
    const spread = p.homeY + (p.role === 'fw' ? dir * 0 : 0);
    const tx = Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.width - 40, ahead + (p.id % 2 === 0 ? 60 : -60)));
    const ty = Math.max(PITCH.y + 40, Math.min(PITCH.y + PITCH.height - 40, spread));
    moveToward(p, tx, ty, dt, speed * 0.85);
  } else if (carrier) {
    // The other team has it: the two nearest press, the rest drop to their
    // home spots and guard the goal side of the ball.
    const mates = teamOf(players, p.team).filter((q) => q.role !== 'gk');
    const sorted = [...mates].sort((a, b) => Math.hypot(a.x - carrier.x, a.y - carrier.y) - Math.hypot(b.x - carrier.x, b.y - carrier.y));
    const pressing = sorted[0] === p || sorted[1] === p;
    if (pressing) {
      moveToward(p, carrier.x, carrier.y, dt, speed * 1.12);
    } else {
      const guardX = p.homeX + dir * -40 + (carrier.x - p.homeX) * 0.25;
      moveToward(p, guardX, p.homeY, dt, speed * 0.8);
    }
  } else {
    // Loose ball: the nearest of my team chases it, the rest hold shape.
    const mates = teamOf(players, p.team);
    const nearest = [...mates].sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[0];
    if (nearest === p) moveToward(p, ball.x + ball.vx * 0.25, ball.y + ball.vy * 0.25, dt, speed * 1.1);
    else moveToward(p, p.homeX, p.homeY, dt, speed * 0.7);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
}

// Pressing: stand on the carrier long enough and the ball is yours. The timer
// only runs while close, so a tackle has to be held, not tapped.
export function tryTackle(defender, carrier, dt, onSteal) {
  if (defender.team === carrier.team) return;
  if (defender.tackleCooldown > 0) {
    defender.tackleCooldown -= dt;
    return;
  }
  const d = Math.hypot(defender.x - carrier.x, defender.y - carrier.y);
  if (d < PLAYER.radius * 2 + 6) {
    defender.tackleTimer += dt;
    if (defender.tackleTimer >= PLAYER.tackleTime) {
      defender.tackleTimer = 0;
      defender.tackleCooldown = PLAYER.tackleCooldown;
      onSteal(defender, carrier);
    }
  } else {
    defender.tackleTimer = Math.max(0, defender.tackleTimer - dt * 2);
  }
}

// A player, drawn top-down: shadow, kit circle with a number, skin-tone head,
// and a thin stamina bar when it is not full. The controlled player gets a
// ring and a little arrow so the eye finds them at a glance.
export function drawPlayer(ctx, p, time) {
  const team = TEAMS[p.team];
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 10, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 26 + bob);
    ctx.lineTo(p.x - 6, p.y - 36 + bob);
    ctx.lineTo(p.x + 6, p.y - 36 + bob);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.skin[p.id % team.skin.length];
  ctx.beginPath();
  ctx.arc(p.x, p.y - 3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.trim;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String((p.id % 5) + 1), p.x, p.y + 7);
  if (p.stamina < PLAYER.staminaMax - 1) {
    const w = 26;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(p.x - w / 2, p.y + 17, w, 4);
    ctx.fillStyle = p.stamina < 25 ? '#ff5a3c' : '#7ee787';
    ctx.fillRect(p.x - w / 2, p.y + 17, (w * p.stamina) / PLAYER.staminaMax, 4);
  }
}
