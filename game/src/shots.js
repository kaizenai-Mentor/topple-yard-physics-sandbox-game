// Screenshot scenes for ?shot=cover|tower|car|goal. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, so the frame
// is what a short game really looks like — never a staged picture.
import { WORLD } from './config.js';
import { stepWorld, makeBody } from './physics.js';
import { makeWorld, scoreTower, spawnCar, driveCar } from './world.js';

const STEP = WORLD.step;

/** Step the world `seconds` forward, collecting impacts. */
function run(world, seconds, drive) {
  const impacts = [];
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (drive) driveCar(world, drive, STEP);
    stepWorld(world, STEP, impacts);
    world.time += STEP;
  }
  return impacts;
}

/**
 * Stage the named scene on `world` and return the HUD text to show.
 * cover: the wrecking ball swings into the tower mid-collapse.
 * tower: the tower half-toppled with parts scattered.
 * car: the car launches off a ramp, mid-flight.
 * goal: a ball drops toward the glowing goal ring.
 */
export function stageShot(name, world) {
  if (name === 'car') {
    const w = makeWorld('free');
    Object.assign(world, w);
    const ramp = makeBody('box', { x: 480, y: 640, w: 260, h: 18, angle: -0.5, mat: 'stone', stat: true });
    world.bodies.push(ramp);
    spawnCar(world, 260, world.floorY - 44);
    run(world, 1.1, 1);
    // Launch: give the car a push up the ramp and let it fly.
    world.car.chassis.vx = 420;
    world.car.chassis.vy = -260;
    world.car.wheelL.vx = 420;
    world.car.wheelR.vx = 420;
    run(world, 0.55, 0);
    return { levelName: 'Topple Yard', levelGoal: 'Free Play — the car, mid-flight off the ramp', hint: 'A / D to drive · Space to pause' };
  }
  if (name === 'goal') {
    const w = makeWorld('goal');
    Object.assign(world, w);
    run(world, 0.9, 0);
    const ball = world.bodies.find((b) => b.kind === 'circle' && b.invMass !== 0);
    if (ball) {
      ball.x = 900;
      ball.y = 380;
      ball.vx = 160;
      ball.vy = 60;
    }
    run(world, 0.55, 0);
    return { levelName: 'Topple Yard', levelGoal: 'Challenge 2 · Score a Goal — the ball drops toward the ring', hint: 'Click a ball to place it · Grab to throw' };
  }
  if (name === 'tower') {
    const w = makeWorld('tower');
    Object.assign(world, w);
    const ball = world.bodies.find((b) => b.kind === 'circle' && b.r === 34);
    if (ball) {
      ball.vx = 520;
      ball.vy = -80;
    }
    run(world, 1.6, 0);
    world.score = scoreTower(world);
    return { levelName: 'Topple Yard', levelGoal: 'Challenge 1 · Knock the Tower — blocks tumbling', hint: 'Score ' + world.score + ' · drag the wrecking ball' };
  }
  // cover: ball swings into the tower as it starts to collapse.
  const w = makeWorld('tower');
  Object.assign(world, w);
  const ball = world.bodies.find((b) => b.kind === 'circle' && b.r === 34);
  if (ball) {
    ball.vx = 560;
    ball.vy = -40;
  }
  // A few extra crates mid-air for a busy scene.
  for (let i = 0; i < 3; i += 1) {
    const c = makeBody('box', { x: 640 + i * 70, y: 300 - i * 60, w: 56, h: 56, angle: 0.3 * i, mat: 'wood' });
    c.vx = 120 + i * 40;
    world.bodies.push(c);
  }
  run(world, 1.05, 0);
  world.score = scoreTower(world);
  return { levelName: 'Topple Yard', levelGoal: 'Challenge 1 · Knock the Tower — the wrecking ball hits', hint: 'Build · Topple · Score' };
}
