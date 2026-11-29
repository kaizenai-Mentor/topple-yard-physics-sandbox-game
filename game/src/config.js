// Topple Yard — a physics sandbox. Shared constants, tool definitions and
// challenge levels. Every number here is a gameplay choice, not a copy.
export const WORLD = {
  width: 1280,
  height: 800,
  floorY: 720,
  gravity: 980,
  maxBodies: 140,
  step: 1 / 120,
};

export const MATERIALS = {
  wood: { color: '#c98f4e', dark: '#8a5f2c', density: 1.0, rest: 0.15, fric: 0.55 },
  stone: { color: '#9aa3ad', dark: '#6b7280', density: 2.2, rest: 0.05, fric: 0.7 },
  metal: { color: '#7fb3d5', dark: '#4a7ba6', density: 2.8, rest: 0.25, fric: 0.35 },
  rubber: { color: '#e05d5d', dark: '#a83232', density: 0.9, rest: 0.75, fric: 0.9 },
  rope: { color: '#d9c27a', dark: '#a68d4d', density: 0.4, rest: 0.1, fric: 0.4 },
  ice: { color: '#bfe8ff', dark: '#7fb3d5', density: 1.0, rest: 0.1, fric: 0.05 },
};

// The build toolbar, in the order it is drawn. `key` is the keyboard shortcut.
export const TOOLS = [
  { id: 'grab', name: 'Grab', key: '1', hint: 'Drag parts, fling them' },
  { id: 'ball', name: 'Ball', key: '2', hint: 'Bouncy rubber ball' },
  { id: 'box', name: 'Crate', key: '3', hint: 'Wooden crate' },
  { id: 'plank', name: 'Plank', key: '4', hint: 'Long wooden plank' },
  { id: 'wheel', name: 'Wheel', key: '5', hint: 'Heavy metal wheel' },
  { id: 'ramp', name: 'Ramp', key: '6', hint: 'Static ramp, R rotates' },
  { id: 'car', name: 'Car', key: '7', hint: 'A little car with wheels' },
  { id: 'spring', name: 'Spring', key: '8', hint: 'Bouncy pad — click to place' },
  { id: 'bomb', name: 'Boom', key: '9', hint: 'Click to detonate a blast' },
  { id: 'erase', name: 'Erase', key: '0', hint: 'Click a part to remove it' },
];

// Challenges: goals beyond free play. Each names what counts as progress.
export const LEVELS = [
  {
    id: 'tower',
    name: '1 · Knock the Tower',
    goal: 'Topple the tower — every block that ends up lying down scores.',
    build: 'tower',
  },
  {
    id: 'goal',
    name: '2 · Score a Goal',
    goal: 'Roll or throw a ball into the glowing goal ring.',
    build: 'goal',
  },
  {
    id: 'bridge',
    name: '3 · Bridge the Gap',
    goal: 'Build a bridge so the car can cross the pit.',
    build: 'bridge',
  },
  {
    id: 'free',
    name: 'Free Play',
    goal: 'An empty yard. Build whatever you like.',
    build: 'empty',
  },
];

export const SHOT_NAMES = ['cover', 'tower', 'car', 'goal'];
