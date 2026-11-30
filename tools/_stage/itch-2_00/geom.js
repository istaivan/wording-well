// One spatial frame for the well. Piece motion, letter meshes and the
// floor-cell job all read these functions. Tilt is a grid direction, not a
// camera yaw: visualTilt only pitches the slab so the low edge reads.
//
// The floor is 15 cells on a side. LAST is the same constant the WAT module
// subtracts. Wall boxes, letter tiles and floor meshes are derived from FLOOR
// so a camera test and the renderer share one pit.

export const FLOOR = 15;
export const LAST = FLOOR - 1;
export const CENTER = LAST / 2;
export const WALL_H = 12;

const FACE = FLOOR / 2 + 0.4;
const BOX = FLOOR / 2 + 0.7;
const SPAN = FLOOR + 0.8;

export const CAMERAS = {
  well:   { pos: [0, 34, 14], look: [0, 1, 0], fov: 42 },
  corner: { pos: [9, 30, 16], look: [0, 2, 0], fov: 46 },
  wall:   { pos: [0, 8, 2], look: [0, 2, -6], fov: 46 },
  throne: { pos: [0, 4.6, -3.2], look: [0, 0.5, 3], fov: 52 },
};

// Backdrop slabs. The playable shaft is inside these. Cameras look over them.
export const WALL_BOXES = [
  { x: 0, y: 5, z: -BOX, w: SPAN, h: 12, d: 0.3 },
  { x: 0, y: 5, z: BOX, w: SPAN, h: 12, d: 0.3 },
  { x: -BOX, y: 5, z: 0, w: 0.3, h: 12, d: SPAN },
  { x: BOX, y: 5, z: 0, w: 0.3, h: 12, d: SPAN },
];

function rayHitsBox(ox, oy, oz, dx, dy, dz, box) {
  const axes = [
    [ox, dx, box.x - box.w / 2, box.x + box.w / 2],
    [oy, dy, box.y - box.h / 2, box.y + box.h / 2],
    [oz, dz, box.z - box.d / 2, box.z + box.d / 2],
  ];
  let tmin = 0;
  let tmax = 1;
  for (const [o, d, mn, mx] of axes) {
    if (Math.abs(d) < 1e-9) {
      if (o < mn || o > mx) return false;
      continue;
    }
    let t1 = (mn - o) / d;
    let t2 = (mx - o) / d;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return false;
  }
  return tmax > 0 && tmin < 1;
}

// The floor center stays visible. A camera parked outside a solid wall fails this.
export function cameraSeesFloor(name) {
  const cam = CAMERAS[name];
  const dx = -cam.pos[0];
  const dy = 0.45 - cam.pos[1];
  const dz = -cam.pos[2];
  return !WALL_BOXES.some((box) => rayHitsBox(cam.pos[0], cam.pos[1], cam.pos[2], dx, dy, dz, box));
}

export function cycleCamera(name) {
  const keys = Object.keys(CAMERAS);
  const i = Math.max(0, keys.indexOf(name));
  return keys[(i + 1) % keys.length];
}

// Orbit around the camera's look point. Drag right is clockwise seen from
// above: a camera parked on +z (offset 0, +, +z) moves toward −x. Drag up
// (negative dy) raises the camera. Distance to the look point stays put.
export function orbitOffset(offset, dx, dy, sens = 0.005) {
  const yaw = -dx * sens;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  let x = offset.x * cos + offset.z * sin;
  let z = -offset.x * sin + offset.z * cos;
  const radius = Math.hypot(x, offset.y, z) || 1;
  const elev = Math.asin(Math.min(1, Math.max(-1, offset.y / radius)));
  const next = Math.min(Math.PI / 2 - 0.08, Math.max(0.18, elev - dy * sens));
  const hyp = Math.cos(next) * radius;
  let horiz = Math.hypot(x, z);
  if (horiz < 1e-6) { x = 0; z = 1; horiz = 1; }
  return { x: (x / horiz) * hyp, y: Math.sin(next) * radius, z: (z / horiz) * hyp };
}

// North 0: x = col, z = inward. East 1: z = col, x = LAST-inward.
// South 2: x = LAST-col, z = LAST-inward. West 3: z = LAST-col, x = inward.
export function floorCell(wall, col, inward) {
  let x;
  let z;
  if (wall === 0) { x = col; z = inward; }
  else if (wall === 1) { z = col; x = LAST - inward; }
  else if (wall === 2) { x = LAST - col; z = LAST - inward; }
  else if (wall === 3) { z = LAST - col; x = inward; }
  else return null;
  if (x < 0 || x > LAST || z < 0 || z > LAST) return null;
  return { x, z };
}

export function floorCellPacked(wall, col, inward) {
  const c = floorCell(wall, col, inward);
  if (!c) return -1;
  return c.x | (c.z << 8);
}

export function worldOfFloor(x, z) {
  return { x: x - CENTER, y: 0.45, z: z - CENTER };
}

// Letter tiles use a plane whose local +x is `right`, local +y is the top of
// the glyph, and local +z is `normal` (out of the stone, into the well).
// Wall right follows increasing column, the same step as worldOfWall.
// On the floor the glyph's top points north (−z), so a view from the south reads it upright.
const TILE_WALLS = [
  { right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1] },
  { right: [0, 0, 1], up: [0, 1, 0], normal: [-1, 0, 0] },
  { right: [-1, 0, 0], up: [0, 1, 0], normal: [0, 0, -1] },
  { right: [0, 0, -1], up: [0, 1, 0], normal: [1, 0, 0] },
];
const TILE_FLOOR = { right: [1, 0, 0], up: [0, 0, -1], normal: [0, 1, 0] };

export function tileAxes(where, wall) {
  if (where === "floor") return TILE_FLOOR;
  return TILE_WALLS[wall] || TILE_WALLS[0];
}

// Row 0 is the top of the wall. The horizontal axis matches floorCell at inward 0.
export function worldOfWall(wall, col, row) {
  const y = (WALL_H - row) * 0.72 + 0.4;
  if (wall === 0) return { x: col - CENTER, y, z: -FACE };
  if (wall === 1) return { x: FACE, y, z: col - CENTER };
  if (wall === 2) return { x: (LAST - col) - CENTER, y, z: FACE };
  return { x: -FACE, y, z: (LAST - col) - CENTER };
}

// Walls face each other across the shaft: north opposite south, east opposite west.
export function oppositeWall(wall) {
  return (wall + 2) % 4;
}

// A frozen wall keeps its stone. The glow sits just behind the letters, toward
// the stone. The lamp sits in the shaft so its light falls on the other faces.
export function frostSeat(wall) {
  const face = worldOfWall(wall, 7, 5);
  const n = tileAxes("wall", wall).normal;
  return {
    glow: { x: face.x - n[0] * 0.08, y: face.y, z: face.z - n[2] * 0.08 },
    lamp: { x: face.x + n[0] * 1.4, y: face.y * 0.72 + 0.4, z: face.z + n[2] * 1.4 },
    face,
    normal: n,
  };
}

// A light sheet lies flat. Its width follows the wall. Its depth follows the
// wall's inward normal, so the sheet reaches into the shaft and faces up.
export function frostSheetAxes(wall) {
  const axes = tileAxes("wall", wall);
  return {
    right: axes.right.slice(),
    up: axes.normal.slice(),
    normal: [0, 1, 0],
  };
}

// End of a clear that leaves a wall. The path starts on this wall, crosses the
// shaft along the wall's inward normal, and stops a short way past the far wall.
export function wallFlightEnd(wall, col, row) {
  const start = worldOfWall(wall, col, row);
  const n = tileAxes("wall", wall).normal;
  const plane = worldOfWall(oppositeWall(wall), 0, 0);
  const gap = (plane.x - start.x) * n[0] + (plane.y - start.y) * n[1] + (plane.z - start.z) * n[2];
  const span = gap + 1.4;
  return { x: start.x + n[0] * span, y: start.y + n[1] * span, z: start.z + n[2] * span };
}

// Signed distance past the opposite wall, along the travel normal.
// Negative means the point is still inside the shaft.
export function alongOpposite(wall, point) {
  const n = tileAxes("wall", wall).normal;
  const plane = worldOfWall(oppositeWall(wall), 0, 0);
  return (point.x - plane.x) * n[0] + (point.y - plane.y) * n[1] + (point.z - plane.z) * n[2];
}

// Nearest wall face under a ray. -1 when the ray misses every wall.
export function pickWall(origin, dir) {
  let best = null;
  for (let wall = 0; wall < 4; wall++) {
    const axes = tileAxes("wall", wall);
    const n = axes.normal;
    const p0 = worldOfWall(wall, 0, 0);
    const denom = dir.x * n[0] + dir.y * n[1] + dir.z * n[2];
    if (Math.abs(denom) < 1e-8) continue;
    const t = ((p0.x - origin.x) * n[0] + (p0.y - origin.y) * n[1] + (p0.z - origin.z) * n[2]) / denom;
    if (!(t > 0)) continue;
    const hx = origin.x + dir.x * t;
    const hy = origin.y + dir.y * t;
    const hz = origin.z + dir.z * t;
    const edge = worldOfWall(wall, FLOOR - 1, 0);
    const foot = worldOfWall(wall, 0, WALL_H - 1);
    const along = (a, b) => a.x * b[0] + a.y * b[1] + a.z * b[2];
    const hit = { x: hx - p0.x, y: hy - p0.y, z: hz - p0.z };
    const rx = along(hit, axes.right);
    const uy = along(hit, axes.up);
    const width = along({ x: edge.x - p0.x, y: edge.y - p0.y, z: edge.z - p0.z }, axes.right);
    const height = along({ x: foot.x - p0.x, y: foot.y - p0.y, z: foot.z - p0.z }, axes.up);
    const u0 = Math.min(0, width) - 0.35;
    const u1 = Math.max(0, width) + 0.35;
    const v0 = Math.min(0, height) - 0.35;
    const v1 = Math.max(0, height) + 0.35;
    if (rx < u0 || rx > u1 || uy < v0 || uy > v1) continue;
    if (!best || t < best.t) best = { wall, t };
  }
  return best ? best.wall : -1;
}

// Small-angle dip of the slab. +z is south, +x is east.
// y' ≈ -z*rx - x*rz, so a positive rx lowers the south corner.
export function visualTilt(down) {
  if (down === 2) return { rx: 0.12, rz: 0 };
  if (down === 0) return { rx: -0.12, rz: 0 };
  if (down === 1) return { rx: 0, rz: 0.12 };
  return { rx: 0, rz: -0.12 };
}

export function cornerDip(down) {
  const { rx, rz } = visualTilt(down);
  return { ySouth: -rx, yEast: -rz };
}

export const DOWN_NAME = ["north", "east", "south", "west"];
