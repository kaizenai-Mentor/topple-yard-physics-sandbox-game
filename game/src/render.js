// Topple Yard rendering: everything the player sees, drawn on one canvas.
// The sky, yard and parts are all procedural — no image files, no network.
import { WORLD } from './config.js';

const SKY_TOP = '#7ec8e3';
const SKY_BOTTOM = '#e8f6ff';

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function drawSky(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.7, SKY_BOTTOM);
  g.addColorStop(1, '#f7e8c9');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Sun and slow clouds. The sun sits below the top-right HUD text, so the
  // score and hint never cross it.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1150, 300, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[220, 90, 1], [520, 60, 0.7], [820, 130, 0.85]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 30 * s, cy + 6 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx - 32 * s, cy + 8 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = '#a8d08d';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(300, 560, 640, 630);
  ctx.quadraticCurveTo(980, 700, 1280, 600);
  ctx.lineTo(1280, h);
  ctx.lineTo(0, h);
  ctx.fill();
}

function drawFloor(ctx, world) {
  ctx.fillStyle = '#8a6b46';
  ctx.fillRect(0, world.floorY, WORLD.width, WORLD.height - world.floorY);
  ctx.fillStyle = '#6f9e4f';
  ctx.fillRect(0, world.floorY, WORLD.width, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = 0; x < WORLD.width; x += 64) {
    ctx.fillRect(x, world.floorY + 24, 34, 6);
  }
  if (world.pit) {
    ctx.fillStyle = '#2b3a4a';
    ctx.fillRect(world.pit.x0, world.floorY, world.pit.x1 - world.pit.x0, WORLD.height - world.floorY);
    ctx.fillStyle = '#4a6b8a';
    ctx.fillRect(world.pit.x0, world.floorY + 46, world.pit.x1 - world.pit.x0, 8);
  }
}

function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  if (b.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = b.dark;
    ctx.stroke();
    // Spokes on wheels, a shine on balls.
    if (b.mat === 'rubber') {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (b.r - 5), Math.sin(a) * (b.r - 5));
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-b.r * 0.35, -b.r * 0.35, b.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = b.color;
    ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.lineWidth = 3;
    ctx.strokeStyle = b.dark;
    ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    if (b.mat === 'wood') {
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-b.w / 2 + 4, 0);
      ctx.lineTo(b.w / 2 - 4, 0);
      ctx.stroke();
    }
    if (b.mat === 'stone') {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(-b.w / 2 + 6, -b.h / 2 + 6, 10, 8);
      ctx.fillRect(b.w / 2 - 20, b.h / 2 - 16, 12, 8);
    }
  }
  ctx.restore();
}

function drawJoints(ctx, world) {
  ctx.strokeStyle = '#5d4a2a';
  ctx.lineWidth = 4;
  for (const j of world.joints) {
    const ra = rotatePoint(j.a, j.ax, j.ay);
    const rb = rotatePoint(j.b, j.bx, j.by);
    // Rope joints (anchor to ball) draw as rope; car joints are hidden pins.
    if (j.a.stat) {
      ctx.beginPath();
      ctx.moveTo(ra.x, ra.y);
      ctx.lineTo(rb.x, rb.y);
      ctx.stroke();
    }
  }
}

function rotatePoint(b, x, y) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return { x: b.x + x * c - y * s, y: b.y + x * s + y * c };
}

function drawGoal(ctx, world) {
  if (!world.goal) return;
  const pulse = 1 + 0.06 * Math.sin(world.time * 4);
  ctx.save();
  ctx.translate(world.goal.x, world.goal.y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = world.won ? '#ffd94d' : '#37d67a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, world.goal.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = world.won ? 'rgba(255,217,77,0.25)' : 'rgba(55,214,122,0.15)';
  ctx.fill();
  ctx.fillStyle = '#1d7a44';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL', 0, 7);
  ctx.restore();
}

function drawFlag(ctx, world) {
  if (!world.flag) return;
  ctx.strokeStyle = '#5d4a2a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(world.flag.x, world.floorY);
  ctx.lineTo(world.flag.x, world.flag.y);
  ctx.stroke();
  ctx.fillStyle = '#e05d5d';
  ctx.beginPath();
  ctx.moveTo(world.flag.x, world.flag.y);
  ctx.lineTo(world.flag.x + 44, world.flag.y + 12);
  ctx.lineTo(world.flag.x, world.flag.y + 24);
  ctx.closePath();
  ctx.fill();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(renderer, world, ui) {
  const { ctx } = renderer;
  const w = WORLD.width;
  const h = WORLD.height;
  drawSky(ctx, w, h);
  drawFloor(ctx, world);
  drawFlag(ctx, world);
  drawGoal(ctx, world);
  drawJoints(ctx, world);
  for (const b of world.bodies) if (!b.hidden) drawBody(ctx, b);
  drawParticles(ctx, world);
  // Ghost preview of the part about to be placed.
  if (ui.ghost) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(ui.ghost.x, ui.ghost.y);
    ctx.rotate(ui.ghost.angle);
    ctx.fillStyle = '#ffffff';
    if (ui.ghost.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, ui.ghost.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-ui.ghost.w / 2, -ui.ghost.h / 2, ui.ghost.w, ui.ghost.h);
    }
    ctx.restore();
  }
  // Drag line from the grabbed part to the mouse.
  if (ui.dragLine) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ui.dragLine.x1, ui.dragLine.y1);
    ctx.lineTo(ui.dragLine.x2, ui.dragLine.y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawHud(ctx, world, ui);
}

function drawHud(ctx, world, ui) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#22303c';
  ctx.fillText(ui.levelName, 20, 44);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#3a4a58';
  ctx.fillText(ui.levelGoal, 20, 68);
  ctx.textAlign = 'right';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#22303c';
  ctx.fillText(`Score ${world.score}`, WORLD.width - 20, 44);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#3a4a58';
  ctx.fillText(ui.hint, WORLD.width - 20, 68);
  if (world.message) {
    const age = world.time - world.messageAt;
    if (age < 3) {
      ctx.globalAlpha = Math.max(0, 1 - (age - 2));
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillStyle = '#1d7a44';
      ctx.fillText(world.message, WORLD.width / 2, 150);
      ctx.globalAlpha = 1;
    }
  }
  if (ui.paused) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillStyle = 'rgba(34,48,60,0.85)';
    ctx.fillText('PAUSED — Space to resume', WORLD.width / 2, WORLD.height / 2);
  }
}
