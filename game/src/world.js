// Topple Yard world: what is in the yard, the challenge levels and the
// scoring. The physics engine owns motion; this file owns meaning.
import { WORLD } from './config.js';
import { makeBody, makeJoint } from './physics.js';
import { makeRng } from './rng.js';

export function makeWorld(levelId) {
  const world = {
    bodies: [],
    joints: [],
    particles: [],
    gravity: WORLD.gravity,
    floorY: WORLD.floorY,
    width: WORLD.width,
    height: WORLD.height,
    time: 0,
    levelId,
    score: 0,
    best: 0,
    message: '',
    messageAt: 0,
    goal: null,
    pit: null,
    car: null,
    won: false,
  };
  buildLevel(world, levelId, makeRng(20261129));
  buildFloors(world);
  return world;
}

// The yard's floor is real static bodies, not a clamp: a box resting on
// it gets two contact points, so the load above cannot spin it. The pit
// has its own floor at the bottom and no floor over the gap.
function buildFloors(world) {
  const floor = (x, w, topY) => {
    const f = addStaticBox(world, x, topY + 250, w, 500, 0, 'stone');
    f.hidden = true;
    return f;
  };
  if (world.pit) {
    floor(world.pit.x0 / 2, world.pit.x0, world.floorY);
    floor((world.pit.x1 + world.width) / 2, world.width - world.pit.x1, world.floorY);
    floor((world.pit.x0 + world.pit.x1) / 2, world.pit.x1 - world.pit.x0, world.height);
  } else {
    floor(world.width / 2, world.width, world.floorY);
  }
}

export function addBody(world, body) {
  body.bornAt = world.time;
  world.bodies.push(body);
  return body;
}

function addStaticBox(world, x, y, w, h, angle, mat) {
  return addBody(world, makeBody('box', { x, y, w, h, angle, mat, stat: true }));
}

// A little car: a chassis box pinned to two wheels. It can be driven with
// A/D (or the arrow keys) by spinning its wheels.
export function spawnCar(world, x, y) {
  const chassis = addBody(world, makeBody('box', { x, y: y - 26, w: 96, h: 26, mat: 'metal' }));
  const wheelL = addBody(world, makeBody('circle', { x: x - 30, y, r: 20, mat: 'rubber' }));
  const wheelR = addBody(world, makeBody('circle', { x: x + 30, y, r: 20, mat: 'rubber' }));
  world.joints.push(makeJoint(chassis, wheelL, -30, 13, 0, 0));
  world.joints.push(makeJoint(chassis, wheelR, 30, 13, 0, 0));
  world.car = { chassis, wheelL, wheelR };
  return world.car;
}

export function driveCar(world, direction, dt) {
  const car = world.car;
  if (!car) return;
  const spin = direction * 26 * dt;
  car.wheelL.av += spin;
  car.wheelR.av += spin;
  car.wheelL.av = Math.max(-14, Math.min(14, car.wheelL.av));
  car.wheelR.av = Math.max(-14, Math.min(14, car.wheelR.av));
  // Motor force on the chassis while a wheel is near the ground (floor or
  // a plank bridge): the wheels' grip is what pushes the car, not the
  // spin alone.
  const grounded =
    car.wheelL.y + car.wheelL.r >= world.floorY - 40 ||
    car.wheelR.y + car.wheelR.r >= world.floorY - 40;
  if (grounded) {
    car.chassis.vx += direction * 420 * dt;
    car.chassis.vx = Math.max(-260, Math.min(260, car.chassis.vx));
  }
}

function buildTower(world, rng) {
  // A stone-and-wood pyramid on the right, a wrecking ball on the left.
  // A pyramid loads every block symmetrically, so the tower stands until
  // the player knocks it down; exact spacing, no jitter.
  const rows = [
    { y: 0, xs: [784, 848, 912, 976], mat: 'stone' },
    { y: 1, xs: [816, 880, 944], mat: 'wood' },
    { y: 2, xs: [848, 912], mat: 'wood' },
    { y: 3, xs: [880], mat: 'stone' },
  ];
  for (const row of rows) {
    const y = world.floorY - 21 - row.y * 42;
    for (const x of row.xs) {
      const b = addBody(world, makeBody('box', { x, y, w: 60, h: 40, mat: row.mat }));
      b.homeX = x;
    }
  }
  // Wrecking ball on a long rope from a gantry beam across the top, so a
  // good swing reaches the tower. Drag it left, let go, and it smashes in.
  addStaticBox(world, 740, 60, 360, 22, 0, 'metal');
  const ball = addBody(world, makeBody('circle', { x: 740, y: 620, r: 34, mat: 'metal' }));
  const anchor = addBody(world, makeBody('box', { x: 740, y: 60, w: 10, h: 10, stat: true, mat: 'metal' }));
  world.joints.push(makeJoint(anchor, ball, 0, 0, 0, 0));
  world.towerBlocks = world.bodies.filter((b) => b.x > 700 && !b.stat);
  void rng;
}

function buildGoal(world) {
  // A glowing ring on the right; a ball spawns on the left.
  world.goal = { x: 1060, y: world.floorY - 70, r: 46 };
  addStaticBox(world, 1010, world.floorY - 30, 16, 120, 0, 'stone');
  addStaticBox(world, 1110, world.floorY - 30, 16, 120, 0, 'stone');
  addBody(world, makeBody('circle', { x: 240, y: 300, r: 26, mat: 'rubber' }));
  addStaticBox(world, 560, 560, 220, 20, -0.35, 'wood');
}

function buildBridge(world) {
  // A pit in the floor; a car on the left; planks in the tray. The pit's
  // walls are sheer ice, so the car cannot climb out without a bridge.
  world.pit = { x0: 580, x1: 700 };
  addStaticBox(world, 180, world.floorY - 12, 360, 24, 0, 'stone');
  addStaticBox(world, 940, world.floorY - 12, 340, 24, 0, 'stone');
  addStaticBox(world, 574, world.floorY + 40, 12, 80, 0, 'ice');
  addStaticBox(world, 706, world.floorY + 40, 12, 80, 0, 'ice');
  spawnCar(world, 300, world.floorY - 44);
  for (let i = 0; i < 5; i += 1) {
    addBody(world, makeBody('box', { x: 180 + i * 46, y: 620, w: 110, h: 16, mat: 'wood' }));
  }
  world.flag = { x: 1000, y: world.floorY - 90 };
}

function buildLevel(world, levelId, rng) {
  if (levelId === 'tower') buildTower(world, rng);
  else if (levelId === 'goal') buildGoal(world);
  else if (levelId === 'bridge') buildBridge(world);
  // 'free' stays an empty yard.
}

// Score the tower level: blocks that have tipped over or fallen far.
export function scoreTower(world) {
  if (!world.towerBlocks) return 0;
  let fallen = 0;
  for (const b of world.towerBlocks) {
    const tipped = Math.abs(Math.sin(b.angle)) > 0.3;
    const dropped = b.y > world.floorY - 60 && Math.abs(b.x - (b.homeX ?? 880)) > 90;
    if ((tipped || dropped) && !b.scored) {
      b.scored = true;
      fallen += 1;
    }
  }
  return fallen;
}

// The goal level is won when any ball sits inside the ring, slow enough.
export function checkGoal(world) {
  if (!world.goal || world.won) return false;
  for (const b of world.bodies) {
    if (b.kind !== 'circle' || b.invMass === 0) continue;
    const d = Math.hypot(b.x - world.goal.x, b.y - world.goal.y);
    if (d < world.goal.r && Math.hypot(b.vx, b.vy) < 220) {
      world.won = true;
      return true;
    }
  }
  return false;
}

// The bridge level is won when the car chassis crosses the pit.
export function checkBridge(world) {
  if (!world.pit || world.won || !world.car) return false;
  if (world.car.chassis.x > world.pit.x1 + 60 && world.car.chassis.y < world.floorY - 10) {
    world.won = true;
    return true;
  }
  return false;
}

export function clearDynamic(world) {
  world.bodies = world.bodies.filter((b) => b.stat);
  world.joints = [];
  world.particles = [];
  world.car = null;
  world.score = 0;
  world.won = false;
}
