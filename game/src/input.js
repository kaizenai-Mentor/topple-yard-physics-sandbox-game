// Topple Yard input: mouse and keyboard. The toolbar lives in the DOM;
// the canvas handles the yard itself: place parts, grab and fling them,
// rotate with R, drive the car with A/D.
import { TOOLS, WORLD } from './config.js';
import { makeBody, bodyAt, explode } from './physics.js';
import { spawnCar } from './world.js';
import { playBoom, playClick, unlockAudio } from './audio.js';

export function makeInput(canvas, getWorld, ui, hooks) {
  const state = {
    tool: 'grab',
    angle: 0,
    mouse: { x: 0, y: 0, down: false },
    grabbed: null,
    grabOffset: { x: 0, y: 0 },
    dragSpring: null,
    keys: new Set(),
  };

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WORLD.width,
      y: ((event.clientY - rect.top) / rect.height) * WORLD.height,
    };
  }

  function spawnForTool(tool, x, y) {
    switch (tool) {
      case 'ball':
        return makeBody('circle', { x, y, r: 24, mat: 'rubber' });
      case 'box':
        return makeBody('box', { x, y, w: 56, h: 56, angle: state.angle, mat: 'wood' });
      case 'plank':
        return makeBody('box', { x, y, w: 150, h: 16, angle: state.angle, mat: 'wood' });
      case 'wheel':
        return makeBody('circle', { x, y, r: 30, mat: 'metal' });
      case 'ramp':
        return makeBody('box', { x, y, w: 200, h: 18, angle: state.angle || -0.5, mat: 'stone', stat: true });
      case 'spring':
        return makeBody('box', { x, y, w: 90, h: 18, mat: 'rubber', stat: true, rest: 1.4 });
      default:
        return null;
    }
  }

  function placeAt(x, y) {
    const world = getWorld();
    if (world.bodies.length >= WORLD.maxBodies) return;
    if (state.tool === 'car') {
      spawnCar(world, x, y);
      playClick();
      return;
    }
    const body = spawnForTool(state.tool, x, y);
    if (!body) return;
    world.bodies.push(body);
    body.bornAt = world.time;
    playClick();
  }

  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const world = getWorld();
    const p = toWorld(event);
    state.mouse = { x: p.x, y: p.y, down: true };
    if (state.tool === 'bomb') {
      const impacts = explode(world, p.x, p.y, 900, 260);
      for (const hit of impacts) hooks.burst(p.x, p.y, hit);
      hooks.burst(p.x, p.y, { strength: 900 });
      playBoom();
      return;
    }
    if (state.tool === 'erase') {
      const target = bodyAt(world.bodies, p.x, p.y);
      if (target && target.invMass !== 0) {
        world.bodies = world.bodies.filter((b) => b !== target);
        world.joints = world.joints.filter((j) => j.a !== target && j.b !== target);
        if (world.car && (world.car.chassis === target || world.car.wheelL === target || world.car.wheelR === target)) world.car = null;
        playClick();
      }
      return;
    }
    if (state.tool === 'grab') {
      const target = bodyAt(world.bodies, p.x, p.y);
      if (target && target.invMass !== 0) {
        state.grabbed = target;
        target.sleeping = false;
        target.restTimer = 0;
        state.grabOffset = { x: p.x - target.x, y: p.y - target.y };
        state.dragSpring = { body: target, px: p.x, py: p.y };
      }
      return;
    }
    placeAt(p.x, p.y);
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toWorld(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    if (state.dragSpring) {
      state.dragSpring.px = p.x;
      state.dragSpring.py = p.y;
    }
  });

  function endPointer(event) {
    if (state.grabbed && event) {
      // Fling: the release velocity becomes the part's velocity.
      const p = toWorld(event);
      state.grabbed.vx = (p.x - state.mouse.x) * 8 + state.grabbed.vx * 0.4;
      state.grabbed.vy = (p.y - state.mouse.y) * 8 + state.grabbed.vy * 0.4;
    }
    state.mouse.down = false;
    state.grabbed = null;
    state.dragSpring = null;
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointerleave', () => endPointer(null));

  window.addEventListener('keydown', (event) => {
    unlockAudio();
    const key = event.key.toLowerCase();
    state.keys.add(key);
    const tool = TOOLS.find((t) => t.key === key);
    if (tool) {
      state.tool = tool.id;
      hooks.onTool(tool.id);
    }
    if (key === 'r') state.angle += Math.PI / 8;
    if (key === ' ') {
      event.preventDefault();
      ui.paused = !ui.paused;
    }
    if (key === 'c') hooks.onClear();
    if (key === 'g') hooks.onGravity();
  });
  window.addEventListener('keyup', (event) => state.keys.delete(event.key.toLowerCase()));

  // The drag spring: pull the grabbed part toward the pointer each step.
  function applyDrag(dt) {
    if (!state.dragSpring) return;
    const { body, px, py } = state.dragSpring;
    const tx = px - state.grabOffset.x;
    const ty = py - state.grabOffset.y;
    const k = 60;
    body.vx += (tx - body.x) * k * dt;
    body.vy += (ty - body.y) * k * dt;
    body.vx *= 0.92;
    body.vy *= 0.92;
    ui.dragLine = { x1: body.x, y1: body.y, x2: px, y2: py };
  }

  function ghostFor() {
    if (state.tool === 'grab' || state.tool === 'bomb' || state.tool === 'erase') return null;
    if (state.tool === 'car') return { kind: 'box', x: state.mouse.x, y: state.mouse.y, w: 96, h: 26, angle: 0 };
    const probe = spawnForTool(state.tool, state.mouse.x, state.mouse.y);
    if (!probe) return null;
    return { kind: probe.kind, x: probe.x, y: probe.y, w: probe.w, h: probe.h, r: probe.r, angle: probe.angle };
  }

  return { state, applyDrag, ghostFor };
}
