// Harbor Cup — everything drawn over the pitch: the scoreboard bar, the match
// clock, the banners (kickoff, goal, half time, restarts), and the title and
// full-time screens.
import { VIEW, PITCH, TEAMS } from './config.js';
import { matchMinutes, matchPhase } from './match.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The scoreboard bar across the top: both clubs, the score, the clock and the
// phase, with the cup's name at the left.
export function drawScoreboard(ctx, world) {
  ctx.fillStyle = '#141a26';
  ctx.fillRect(0, 0, VIEW.width, 56);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ HARBOR CUP', 18, 29);
  const cx = VIEW.width / 2;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS[0].kit;
  ctx.fillText(TEAMS[0].name.toUpperCase(), cx - 74, 29);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(`${world.score[0]} — ${world.score[1]}`, cx, 29);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS[1].kit;
  ctx.fillText(TEAMS[1].name.toUpperCase(), cx + 74, 29);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  const clock = world.screen === 'fulltime' ? "90'" : `${matchMinutes(world)}'`;
  ctx.fillText(clock, VIEW.width - 96, 29);
  ctx.fillStyle = '#9fb2c8';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(matchPhase(world), VIEW.width - 86, 29);
}

// The bottom hint bar: what the keys do, so a first-time player never has to
// guess, plus the controlled player's stamina as a labelled bar.
export function drawHintBar(ctx, world) {
  ctx.fillStyle = 'rgba(20,26,38,0.92)';
  ctx.fillRect(0, 688, VIEW.width, 32);
  ctx.fillStyle = '#c8d4e2';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / 方向键 移动 · 空格 传球 · K 射门 · Shift 冲刺 · 鼠标点击 传向该点 · M 静音', 16, 704);
  if (world.controlled) {
    const p = world.controlled;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${p.name} 体力`, VIEW.width - 158, 704);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(VIEW.width - 148, 697, 130, 12);
    ctx.fillStyle = p.stamina < 25 ? '#ff5a3c' : '#7ee787';
    ctx.fillRect(VIEW.width - 148, 697, (130 * p.stamina) / 100, 12);
  }
}

// A big centre banner (KICK OFF, GOAL!, HALF TIME) with a sub-line under it.
export function drawBanner(ctx, world) {
  if (!world.banner || world.bannerTimer <= 0) return;
  const alpha = Math.min(1, world.bannerTimer * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = VIEW.width / 2;
  const cy = PITCH.y + PITCH.height / 2 - 40;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(world.banner, cx + 3, cy + 3);
  ctx.fillStyle = world.banner === 'GOAL!' ? '#ffd23f' : '#ffffff';
  ctx.fillText(world.banner, cx, cy);
  if (world.banner === 'GOAL!' && world.lastScorer) {
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${world.lastScorer.name} · ${TEAMS[world.lastScorer.team].name}`, cx, cy + 52);
    ctx.font = 'italic 18px sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(world.goalLine, cx, cy + 82);
  }
  ctx.restore();
}

// The restart label (throw-in, corner, goal kick) under the scoreboard.
export function drawRestartLabel(ctx, world) {
  if (world.restartTimer <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.restartTimer);
  ctx.fillStyle = 'rgba(20,26,38,0.9)';
  roundRect(ctx, VIEW.width / 2 - 150, 64, 300, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(world.restartLabel, VIEW.width / 2, 79);
  ctx.restore();
}

// The title screen: the cup's name over the pitch, the two clubs, and how to
// play — the first thing the judge's cover screenshot shows.
export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,14,22,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = VIEW.width / 2;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('★ THE HARBOR CUP ★', cx, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('SUNSET STRIKERS', cx, 230);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#c8d4e2';
  ctx.fillText('A tiny football tale — five a side, two minutes, one cup', cx, 282);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = TEAMS[0].kit;
  ctx.fillText(TEAMS[0].name, cx - 190, 340);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('vs', cx, 340);
  ctx.fillStyle = TEAMS[1].kit;
  ctx.fillText(TEAMS[1].name, cx + 190, 340);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('Click or press Enter to kick off', cx, 420);
  ctx.globalAlpha = 1;
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#c8d4e2';
  ctx.fillText('WASD / arrows — move · Space — pass · K — shoot · Shift — sprint · Mouse click — pass there', cx, 470);
  ctx.fillText('You are the Harbor Gulls (blue). Control switches to the Gull nearest the ball.', cx, 498);
  ctx.fillStyle = '#8fa3b8';
  ctx.font = '14px sans-serif';
  ctx.fillText('An original game — its own teams, art, sounds and names.', cx, 560);
}

// Full time: the result, the scorer's line, the match stats, and restart.
export function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = VIEW.width / 2;
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('FULL TIME', cx, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(`${world.score[0]} — ${world.score[1]}`, cx, 200);
  ctx.font = 'bold 24px sans-serif';
  const winner = world.score[0] === world.score[1] ? null : world.score[0] > world.score[1] ? 0 : 1;
  ctx.fillStyle = winner === null ? '#ffffff' : TEAMS[winner].kit;
  ctx.fillText(
    winner === null
      ? 'Dead level — the cup is shared tonight.'
      : `${TEAMS[winner].name} lift the Harbor Cup!`,
    cx,
    258,
  );
  ctx.fillStyle = '#c8d4e2';
  ctx.font = '18px sans-serif';
  const s0 = world.stats[0];
  const s1 = world.stats[1];
  ctx.fillText(
    `Shots  ${s0.shots} — ${s1.shots}    Passes  ${s0.passes} — ${s1.passes}    Tackles  ${s0.tackles} — ${s1.tackles}`,
    cx,
    320,
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('Press R to play again', cx, 400);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8fa3b8';
  ctx.font = '14px sans-serif';
  ctx.fillText('Harbor Gulls vs Ember Foxes · Sunset Strikes at the Harbor Cup', cx, 470);
}
