// Harbor Cup — everything painted that never moves: the striped pitch, its
// marked areas, the two goals, and the crowd in the stands around it.
import { PITCH, GOAL, TEAMS } from './config.js';

// Mow the pitch in alternating stripes, then chalk its lines: boundary, halfway
// line and centre circle, both penalty boxes and arcs, and the corner arcs.
export function drawPitch(ctx) {
  const { x, y, width, height } = PITCH;
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#379144';
    ctx.fillRect(x + (width / stripes) * i, y, width / stripes, height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and arcs, both ends.
  for (const dir of [1, -1]) {
    const edge = dir === 1 ? x : x + width;
    const boxX = dir === 1 ? x : x + width - 168;
    ctx.strokeRect(boxX, y + height / 2 - 132, 168, 264);
    const sixX = dir === 1 ? x : x + width - 72;
    ctx.strokeRect(sixX, y + height / 2 - 78, 72, 156);
    const spotX = dir === 1 ? x + 118 : x + width - 118;
    ctx.beginPath();
    ctx.arc(spotX, y + height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(spotX, y + height / 2, 62, dir === 1 ? -Math.PI / 3 : Math.PI - Math.PI / 3, dir === 1 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [y, y + height]) {
      ctx.beginPath();
      ctx.arc(dir === 1 ? x : x + width, cy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// The goals stand outside the pitch lines: a frame and a white net, drawn as
// a small grid so the ball visibly disappears into it.
export function drawGoals(ctx) {
  const { x, y, width, height } = PITCH;
  const cy = y + height / 2;
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? x - GOAL.depth : x + width;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(gx, cy - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx + (GOAL.depth / 4) * i, cy - GOAL.mouth / 2);
      ctx.lineTo(gx + (GOAL.depth / 4) * i, cy + GOAL.mouth / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - GOAL.mouth / 2 + (GOAL.mouth / 6) * i);
      ctx.lineTo(gx + GOAL.depth, cy - GOAL.mouth / 2 + (GOAL.mouth / 6) * i);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx - 2, cy - GOAL.mouth / 2 - 2, GOAL.depth + 4, GOAL.mouth + 4);
  }
}

// One crowd member: a fixed seat in the stands, a shirt colour, and a bounce
// phase, so the whole stand can jump when a goal goes in.
export function makeCrowd(count) {
  const crowd = [];
  const strips = [
    { x0: 8, y0: 60, x1: 1272, y1: 90 },
    { x0: 8, y0: 644, x1: 1272, y1: 684 },
    { x0: 8, y0: 100, x1: 60, y1: 636 },
    { x0: 1220, y0: 100, x1: 1272, y1: 636 },
  ];
  const palette = ['#ffd23f', '#ffffff', '#ff8fa3', '#7ec8ff', '#b8f28a', '#ff9f43'];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < count; i += 1) {
    const s = strips[i % strips.length];
    crowd.push({
      x: s.x0 + rnd() * (s.x1 - s.x0),
      y: s.y0 + rnd() * (s.y1 - s.y0),
      color: palette[Math.floor(rnd() * palette.length)],
      phase: rnd() * Math.PI * 2,
      size: 3 + rnd() * 2.5,
    });
  }
  return crowd;
}

// The stands: dark boards behind the dots, then each dot bouncing with the
// crowd's excitement (0 = sitting still, 1 = on its feet).
export function drawCrowd(ctx, crowd, excitement, time) {
  ctx.fillStyle = '#232a3a';
  ctx.fillRect(0, 58, 1280, 34);
  ctx.fillRect(0, 642, 1280, 44);
  ctx.fillRect(0, 96, 66, 544);
  ctx.fillRect(1214, 96, 66, 544);
  for (const fan of crowd) {
    const bounce = excitement * (6 + 3 * Math.sin(time * 9 + fan.phase));
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - Math.max(0, bounce), fan.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // The two club colours fly as flags above the stands.
  drawFlag(ctx, 84, 62, TEAMS[0].kit);
  drawFlag(ctx, 1196, 62, TEAMS[1].kit);
}

function drawFlag(ctx, x, y, color) {
  ctx.strokeStyle = '#dfe6ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + 22);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 26, y + 6);
  ctx.lineTo(x, y + 12);
  ctx.closePath();
  ctx.fill();
}

// Confetti the goal celebration throws over the pitch.
export function drawConfetti(ctx, pieces) {
  for (const p of pieces) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
}
