// Topple Yard physics: a small 2D rigid-body engine written for this game.
// Bodies are circles or rotated boxes. Collisions are circle-circle,
// circle-box (closest point) and box-box (separating axis). Pin joints hold
// wheels to car chassis. No library: every line below is ours.
import { MATERIALS } from './config.js';

let nextId = 1;

export function makeBody(kind, opts) {
  const mat = MATERIALS[opts.mat ?? 'wood'];
  const body = {
    id: nextId,
    kind,
    x: opts.x ?? 0,
    y: opts.y ?? 0,
    vx: 0,
    vy: 0,
    angle: opts.angle ?? 0,
    av: 0,
    w: opts.w ?? 40,
    h: opts.h ?? 40,
    r: opts.r ?? 20,
    stat: opts.stat ?? false,
    mat: opts.mat ?? 'wood',
    color: mat.color,
    dark: mat.dark,
    rest: opts.rest ?? mat.rest,
    fric: opts.fric ?? mat.fric,
    scored: false,
    bornAt: opts.bornAt ?? 0,
    hidden: opts.hidden ?? false,
    sleeping: false,
    restTimer: 0,
  };
  const area = kind === 'circle' ? Math.PI * body.r * body.r : body.w * body.h;
  const mass = (opts.density ?? mat.density) * area * 0.001;
  body.mass = body.stat ? 0 : mass;
  body.invMass = body.stat ? 0 : 1 / mass;
  body.inertia =
    body.stat ? 0
    : kind === 'circle' ? 0.5 * mass * body.r * body.r
    : (mass * (body.w * body.w + body.h * body.h)) / 12;
  body.invInertia = body.stat ? 0 : 1 / body.inertia;
  return body;
}

export function makeJoint(a, b, ax, ay, bx, by) {
  const dx = b.x + bx - (a.x + ax);
  const dy = b.y + by - (a.y + ay);
  return { a, b, ax, ay, bx, by, rest: Math.hypot(dx, dy) };
}

function rotate(x, y, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: x * c - y * s, y: x * s + y * c };
}

function boxCorners(b) {
  const hw = b.w / 2;
  const hh = b.h / 2;
  return [
    rotate(-hw, -hh, b.angle),
    rotate(hw, -hh, b.angle),
    rotate(hw, hh, b.angle),
    rotate(-hw, hh, b.angle),
  ].map((p) => ({ x: p.x + b.x, y: p.y + b.y }));
}

function boxAxes(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return [
    { x: c, y: s },
    { x: -s, y: c },
  ];
}

function project(corners, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of corners) {
    const d = p.x * axis.x + p.y * axis.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function applyImpulse(b, jx, jy, px, py) {
  if (b.invMass === 0 || b.sleeping) return;
  b.vx += jx * b.invMass;
  b.vy += jy * b.invMass;
  const rx = px - b.x;
  const ry = py - b.y;
  b.av += (rx * jy - ry * jx) * b.invInertia;
}

// Resolve a contact between two bodies along `nx, ny` with penetration
// `depth` at point (`px`, `py`). Returns the impact speed for sound.
// A sleeping body counts as static; a hard hit wakes both bodies.
function resolveContact(a, b, nx, ny, depth, px, py) {
  const aMass = a.sleeping ? 0 : a.invMass;
  const bMass = b.sleeping ? 0 : b.invMass;
  const aInertia = a.sleeping ? 0 : a.invInertia;
  const bInertia = b.sleeping ? 0 : b.invInertia;
  const rxA = px - a.x;
  const ryA = py - a.y;
  const rxB = px - b.x;
  const ryB = py - b.y;
  const vax = a.vx - a.av * ryA;
  const vay = a.vy + a.av * rxA;
  const vbx = b.vx - b.av * ryB;
  const vby = b.vy + b.av * rxB;
  const rvx = vbx - vax;
  const rvy = vby - vay;
  const vn = rvx * nx + rvy * ny;
  const totalInv = aMass + bMass;
  if (totalInv === 0) return 0;
  // Positional correction, split by inverse mass.
  const percent = 0.6;
  const corr = (Math.max(depth - 0.5, 0) * percent) / totalInv;
  a.x -= nx * corr * aMass;
  a.y -= ny * corr * aMass;
  b.x += nx * corr * bMass;
  b.y += ny * corr * bMass;
  if (vn >= 0) return 0;
  if (-vn > 30 || depth > 2) {
    a.sleeping = false;
    b.sleeping = false;
    a.restTimer = 0;
    b.restTimer = 0;
  }
  // Restitution only on a real impact; a resting contact just holds still.
  const rest = vn < -60 ? Math.min(a.rest, b.rest) : 0;
  const rnA = rxA * ny - ryA * nx;
  const rnB = rxB * ny - ryB * nx;
  const kn = totalInv + rnA * rnA * aInertia + rnB * rnB * bInertia;
  const jn = (-(1 + rest) * vn) / kn;
  const ix = jn * nx;
  const iy = jn * ny;
  applyImpulse(a, -ix, -iy, px, py);
  applyImpulse(b, ix, iy, px, py);
  // Friction along the tangent.
  const tx = -ny;
  const ty = nx;
  const vt = rvx * tx + rvy * ty;
  const rtA = rxA * ty - ryA * tx;
  const rtB = rxB * ty - ryB * tx;
  const kt = totalInv + rtA * rtA * aInertia + rtB * rtB * bInertia;
  const mu = Math.sqrt(a.fric * b.fric);
  const jt = Math.max(-jn * mu, Math.min(jn * mu, -vt / kt));
  applyImpulse(a, -jt * tx, -jt * ty, px, py);
  applyImpulse(b, jt * tx, jt * ty, px, py);
  return -vn;
}

function collideCircleCircle(a, b, impacts) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = a.r + b.r;
  if (dist >= min || dist === 0) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const px = a.x + nx * a.r;
  const py = a.y + ny * a.r;
  const hit = resolveContact(a, b, nx, ny, min - dist, px, py);
  if (hit > 120) impacts.push({ x: px, y: py, strength: hit });
}

function collideCircleBox(c, box, impacts) {
  const local = rotate(c.x - box.x, c.y - box.y, -box.angle);
  const cx = Math.max(-box.w / 2, Math.min(box.w / 2, local.x));
  const cy = Math.max(-box.h / 2, Math.min(box.h / 2, local.y));
  let dx = local.x - cx;
  let dy = local.y - cy;
  let dist = Math.hypot(dx, dy);
  let px;
  let py;
  if (dist === 0) {
    // Centre is inside the box: push out along the smallest axis.
    const ox = box.w / 2 - Math.abs(local.x);
    const oy = box.h / 2 - Math.abs(local.y);
    if (ox < oy) {
      dx = local.x >= 0 ? 1 : -1;
      dy = 0;
      dist = ox;
    } else {
      dx = 0;
      dy = local.y >= 0 ? 1 : -1;
      dist = oy;
    }
    const world = rotate(dx, dy, box.angle);
    const hit = resolveContact(box, c, world.x, world.y, dist + c.r, c.x, c.y);
    if (hit > 120) impacts.push({ x: c.x, y: c.y, strength: hit });
    return;
  }
  if (dist >= c.r) return;
  const n = rotate(dx / dist, dy / dist, box.angle);
  const closest = rotate(cx, cy, box.angle);
  px = box.x + closest.x;
  py = box.y + closest.y;
  const hit = resolveContact(box, c, n.x, n.y, c.r - dist, px, py);
  if (hit > 120) impacts.push({ x: px, y: py, strength: hit });
}

function collideBoxBox(a, b, impacts) {
  const cornersA = boxCorners(a);
  const cornersB = boxCorners(b);
  const axes = [...boxAxes(a), ...boxAxes(b)];
  let minOverlap = Infinity;
  let bestAxis = null;
  for (const axis of axes) {
    const pa = project(cornersA, axis);
    const pb = project(cornersB, axis);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxis = axis;
    }
  }
  // Face the axis from A toward B.
  let nx = bestAxis.x;
  let ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  // Two contact points: the deepest corner of each box along the axis.
  // One corner alone torques a resting box and walks a stack apart; two
  // points balance the torque and keep stacks standing. The depth of a
  // corner is how far it has crossed the other box's near face.
  const axis = { x: nx, y: ny };
  const projA = cornersA.map((p) => p.x * axis.x + p.y * axis.y);
  const projB = cornersB.map((p) => p.x * axis.x + p.y * axis.y);
  const minB = Math.min(...projB);
  const maxA = Math.max(...projA);
  let deepestA = cornersA[0];
  let depthA = -Infinity;
  for (let i = 0; i < cornersA.length; i += 1) {
    const d = projA[i] - minB;
    if (d > depthA) {
      depthA = d;
      deepestA = cornersA[i];
    }
  }
  let deepestB = cornersB[0];
  let depthB = -Infinity;
  for (let i = 0; i < cornersB.length; i += 1) {
    const d = maxA - projB[i];
    if (d > depthB) {
      depthB = d;
      deepestB = cornersB[i];
    }
  }
  const hitA = resolveContact(a, b, nx, ny, Math.min(minOverlap, Math.max(0, depthA)), deepestA.x, deepestA.y);
  const hitB = resolveContact(a, b, nx, ny, Math.min(minOverlap, Math.max(0, depthB)), deepestB.x, deepestB.y);
  const hit = Math.max(hitA, hitB);
  if (hit > 120) {
    impacts.push({ x: deepestA.x, y: deepestA.y, strength: hit });
  }
}

function collidePair(a, b, impacts) {
  const aSleep = a.sleeping ? 0 : a.invMass;
  const bSleep = b.sleeping ? 0 : b.invMass;
  if (aSleep === 0 && bSleep === 0) return;
  if (a.kind === 'circle' && b.kind === 'circle') collideCircleCircle(a, b, impacts);
  else if (a.kind === 'circle') collideCircleBox(a, b, impacts);
  else if (b.kind === 'circle') collideCircleBox(b, a, impacts);
  else collideBoxBox(a, b, impacts);
}

function solveJoint(j) {
  const ra = rotate(j.ax, j.ay, j.a.angle);
  const rb = rotate(j.bx, j.by, j.b.angle);
  const ax = j.a.x + ra.x;
  const ay = j.a.y + ra.y;
  const bx = j.b.x + rb.x;
  const by = j.b.y + rb.y;
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return;
  const diff = (dist - j.rest) / dist;
  const total = j.a.invMass + j.b.invMass;
  if (total === 0) return;
  const ka = j.a.invMass / total;
  const kb = j.b.invMass / total;
  j.a.x += dx * diff * ka;
  j.a.y += dy * diff * ka;
  j.b.x -= dx * diff * kb;
  j.b.y -= dy * diff * kb;
  // Velocity constraint: a rope cannot stretch, so remove the relative
  // velocity along it, or the rope gains speed without bound. (Position
  // alone only moves the body back onto the circle each step.)
  const nx = dx / dist;
  const ny = dy / dist;
  const rvx = j.b.vx - j.a.vx;
  const rvy = j.b.vy - j.a.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn === 0) return;
  const imp = -vn / total;
  j.a.vx -= imp * nx * j.a.invMass;
  j.a.vy -= imp * ny * j.a.invMass;
  j.b.vx += imp * nx * j.b.invMass;
  j.b.vy += imp * ny * j.b.invMass;
}

// One fixed step of the world. Returns impacts (for sound and particles).
export function stepWorld(world, dt, impacts) {
  const bodies = world.bodies;
  for (const b of bodies) {
    if (b.invMass === 0) continue;
    // A push from outside (a grab, a motor) wakes a sleeping body.
    if (b.sleeping && (Math.abs(b.vx) > 20 || Math.abs(b.vy) > 20)) {
      b.sleeping = false;
      b.restTimer = 0;
    }
    if (b.sleeping) continue;
    b.vy += world.gravity * dt;
    b.vx *= 0.999;
    b.vy *= 0.999;
    b.av *= 0.98;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.av * dt;
  }
  for (let i = 0; i < 2; i += 1) {
    for (const j of world.joints) solveJoint(j);
  }
  for (let iter = 0; iter < 4; iter += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      for (let k = i + 1; k < bodies.length; k += 1) {
        collidePair(bodies[i], bodies[k], impacts);
      }
    }
  }
  // World bounds: side walls and ceiling as hard stops. The floor is a
  // real body (see buildFloors), so it is not clamped here.
  for (const b of bodies) {
    if (b.invMass === 0) continue;
    let left;
    let right;
    if (b.kind === 'circle') {
      left = b.x - b.r;
      right = b.x + b.r;
    } else {
      const corners = boxCorners(b);
      left = Math.min(...corners.map((p) => p.x));
      right = Math.max(...corners.map((p) => p.x));
    }
    if (left < 4) {
      b.x += 4 - left;
      if (b.vx < 0) b.vx = -b.vx * b.rest;
    }
    if (right > world.width - 4) {
      b.x -= right - (world.width - 4);
      if (b.vx > 0) b.vx = -b.vx * b.rest;
    }
    if (b.y < -400) {
      b.y = -400;
      b.vy = Math.abs(b.vy) * 0.5;
    }
    // Safety net: nothing falls through the world.
    if (b.y > world.height + 400) {
      b.y = world.height + 400;
      b.vy = 0;
      b.vx = 0;
    }
  }
  // Resting bodies fall asleep: a still stack stops jittering, and a hit
  // wakes it again (see resolveContact).
  for (const b of bodies) {
    if (b.invMass === 0 || b.sleeping) continue;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 12 && Math.abs(b.av) < 0.15) {
      b.restTimer += 1;
      if (b.restTimer > 25) {
        b.sleeping = true;
        b.vx = 0;
        b.vy = 0;
        b.av = 0;
      }
    } else {
      b.restTimer = 0;
    }
  }
}

// A radial blast: pushes every body away from (x, y).
export function explode(world, x, y, power, radius) {
  const impacts = [];
  for (const b of world.bodies) {
    if (b.invMass === 0) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius || dist === 0) continue;
    const force = power * (1 - dist / radius);
    b.vx += (dx / dist) * force;
    b.vy += (dy / dist) * force - force * 0.35;
    b.av += (Math.random() - 0.5) * 6;
    impacts.push({ x: b.x, y: b.y, strength: force });
  }
  return impacts;
}

// Point-in-body test for picking parts with the mouse.
export function bodyAt(bodies, x, y) {
  for (let i = bodies.length - 1; i >= 0; i -= 1) {
    const b = bodies[i];
    if (b.invMass === 0 && b.kind !== 'box') continue;
    if (b.kind === 'circle') {
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) return b;
    } else {
      const local = rotate(x - b.x, y - b.y, -b.angle);
      if (Math.abs(local.x) <= b.w / 2 + 4 && Math.abs(local.y) <= b.h / 2 + 4) return b;
    }
  }
  return null;
}
