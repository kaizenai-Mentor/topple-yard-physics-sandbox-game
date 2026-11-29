// Topple Yard — main loop and wiring. Builds the world for the chosen
// challenge, steps the physics, draws the frame, and keeps score.
import { LEVELS, TOOLS, WORLD } from './config.js';
import { stepWorld } from './physics.js';
import { makeWorld, scoreTower, checkGoal, checkBridge, clearDynamic, driveCar } from './world.js';
import { makeRenderer, drawWorld } from './render.js';
import { makeInput } from './input.js';
import { stageShot } from './shots.js';
import { playThud, playWin } from './audio.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const levelParam = params.get('level') ?? 'tower';

const canvas = document.getElementById('game');
canvas.width = WORLD.width;
canvas.height = WORLD.height;
const renderer = makeRenderer(canvas);
const statusEl = document.getElementById('status');

const ui = {
  paused: false,
  ghost: null,
  dragLine: null,
  levelName: 'Topple Yard',
  levelGoal: '',
  hint: '1–0 tools · R rotate · Space pause',
};

let world;
let levelIndex = Math.max(0, LEVELS.findIndex((l) => l.id === levelParam));

function loadLevel(index) {
  levelIndex = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
  const level = LEVELS[levelIndex];
  world = makeWorld(level.build === 'empty' ? 'free' : level.id);
  ui.levelName = `Topple Yard — ${level.name}`;
  ui.levelGoal = level.goal;
  ui.hint = '1–0 tools · R rotate · Space pause';
  statusEl.textContent = `${level.name}. ${level.goal}`;
}

function burst(x, y, hit) {
  const n = Math.min(14, 4 + Math.floor((hit?.strength ?? 200) / 120));
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 420,
      vy: (Math.random() - 0.7) * 380,
      life: 0.7,
      max: 0.7,
      size: 4 + Math.random() * 6,
      color: ['#ffd94d', '#e05d5d', '#c98f4e', '#ffffff'][i % 4],
    });
  }
}

const input = makeInput(canvas, () => world, ui, {
  burst,
  onTool: (id) => {
    const tool = TOOLS.find((t) => t.id === id);
    document.querySelectorAll('#toolbar button').forEach((b) => b.classList.toggle('active', b.dataset.tool === id));
    ui.hint = tool ? tool.hint : ui.hint;
  },
  onClear: () => {
    clearDynamic(world);
    loadLevel(levelIndex);
  },
  onGravity: () => {
    world.gravity = world.gravity > 0 ? -world.gravity : WORLD.gravity;
    ui.hint = world.gravity < 0 ? 'Gravity flipped — everything falls up!' : 'Gravity normal';
  },
});

// Build the first level, then wire the input to it.
loadLevel(levelIndex);
input.state.tool = 'grab';

// The toolbar: one button per tool, plus level and utility buttons.
const toolbar = document.getElementById('toolbar');
for (const tool of TOOLS) {
  const button = document.createElement('button');
  button.dataset.tool = tool.id;
  button.textContent = `${tool.key} ${tool.name}`;
  button.title = tool.hint;
  if (tool.id === 'grab') button.classList.add('active');
  button.addEventListener('click', () => {
    input.state.tool = tool.id;
    document.querySelectorAll('#toolbar button').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool.id));
    ui.hint = tool.hint;
  });
  toolbar.appendChild(button);
}
const levelButton = document.createElement('button');
levelButton.textContent = 'Next challenge ▶';
levelButton.addEventListener('click', () => loadLevel(levelIndex + 1));
toolbar.appendChild(levelButton);
const clearButton = document.createElement('button');
clearButton.textContent = 'Clear (C)';
clearButton.addEventListener('click', () => {
  clearDynamic(world);
  loadLevel(levelIndex);
});
toolbar.appendChild(clearButton);
const pauseButton = document.createElement('button');
pauseButton.textContent = 'Pause (Space)';
pauseButton.addEventListener('click', () => {
  ui.paused = !ui.paused;
});
toolbar.appendChild(pauseButton);

// Screenshot mode: stage a fixed scene and draw one frame, then stop.
if (shotName) {
  const hud = stageShot(shotName, world);
  ui.levelName = hud.levelName;
  ui.levelGoal = hud.levelGoal;
  ui.hint = hud.hint;
  ui.ghost = null;
  ui.dragLine = null;
  drawWorld(renderer, world, ui);
  document.title = `Topple Yard — ${shotName}`;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!ui.paused) {
      acc += dt;
      const impacts = [];
      while (acc >= WORLD.step) {
        input.applyDrag(WORLD.step);
        if (input.state.keys.has('a') || input.state.keys.has('arrowleft')) driveCar(world, -1, WORLD.step);
        if (input.state.keys.has('d') || input.state.keys.has('arrowright')) driveCar(world, 1, WORLD.step);
        stepWorld(world, WORLD.step, impacts);
        world.time += WORLD.step;
        acc -= WORLD.step;
      }
      for (const hit of impacts) {
        playThud(hit.strength);
        if (hit.strength > 320) burst(hit.x, hit.y, hit);
      }
      // Particles.
      for (let i = world.particles.length - 1; i >= 0; i -= 1) {
        const p = world.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 500 * dt;
        if (p.life <= 0) world.particles.splice(i, 1);
      }
      // Scoring.
      if (world.levelId === 'tower') {
        const gained = scoreTower(world);
        if (gained > 0) {
          world.score += gained;
          world.best = Math.max(world.best, world.score);
        }
      }
      if (checkGoal(world) || checkBridge(world)) {
        world.score += 100;
        world.message = 'Challenge complete! +100';
        world.messageAt = world.time;
        playWin();
        statusEl.textContent = 'Challenge complete! Press Next challenge for the next one.';
      }
      ui.ghost = input.ghostFor();
      if (!input.state.dragSpring) ui.dragLine = null;
    }
    drawWorld(renderer, world, ui);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
