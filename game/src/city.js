// city.js - Bahia Coral layout: roads, blocks, landmarks, collision.
// The world is a square measured in pixels. Roads run on a regular grid,
// blocks between them hold buildings, and a beach strip sits at the south.
export const WORLD = 3200;
export const ROAD = 128;
export const BLOCK = 384;
export const STEP = ROAD + BLOCK; // 512

export const LANDMARKS = [
  { name: 'Marina Azul', x: 420, y: 2760, color: '#2aa7c9' },
  { name: 'Palm Court Hotel', x: 1150, y: 420, color: '#e8b34b' },
  { name: 'Mercado Sol', x: 2150, y: 1150, color: '#e2703a' },
  { name: 'Faro Lighthouse', x: 2920, y: 2920, color: '#f2ead8' },
  { name: 'Puerto Coral Docks', x: 2680, y: 620, color: '#7a6a53' },
  { name: 'Garaje Tito', x: 620, y: 1180, color: '#5b8c5a' },
  { name: 'Playa Serena', x: 1500, y: 3050, color: '#f4d58a' },
];

export function isRoad(x, y) {
  if (x < 0 || y < 0 || x >= WORLD || y >= WORLD) return false;
  if (y > WORLD - 220) return false; // beach / water edge is not road
  const mx = x % STEP, my = y % STEP;
  return mx < ROAD || my < ROAD;
}
export function roadCenter(v) { return Math.floor(v / STEP) * STEP + ROAD / 2; }

// Buildings: one or two per block, deterministic via a tiny seeded hash.
export const buildings = [];
function hash(n) { let t = n * 2654435761; t ^= t >> 13; return ((t >>> 0) % 1000) / 1000; }
for (let by = 0; by < 6; by++) for (let bx = 0; bx < 6; bx++) {
  const ox = bx * STEP + ROAD, oy = by * STEP + ROAD;
  if (oy > WORLD - 500) continue;
  const seed = bx * 31 + by * 57;
  const palette = ['#e9c46a', '#f4a261', '#e76f51', '#a8dadc', '#f1fa8c', '#ffb4a2', '#b5838d', '#90be6d'];
  const w = 200 + hash(seed) * 120, h = 180 + hash(seed + 9) * 130;
  buildings.push({ x: ox + 28, y: oy + 28, w, h, color: palette[seed % palette.length], floors: 3 + Math.floor(hash(seed + 3) * 6) });
  if (hash(seed + 5) > 0.45) buildings.push({ x: ox + 210, y: oy + 200, w: 130, h: 120, color: palette[(seed + 2) % palette.length], floors: 2 });
}
export function collideBuildings(x, y, r) {
  for (const b of buildings) {
    if (x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) return b;
  }
  return null;
}
export function drawCity(ctx, camX, camY, w, h) {
  ctx.fillStyle = '#f7d774'; ctx.fillRect(0, 0, w, h); // sun-bleached ground
  const x0 = Math.max(0, camX - 40), y0 = Math.max(0, camY - 40);
  const x1 = camX + w + 40, y1 = camY + h + 40;
  // blocks (sidewalk slabs)
  ctx.fillStyle = '#e8dcc0';
  for (let by = 0; by < 6; by++) for (let bx = 0; bx < 6; bx++) {
    const sx = bx * STEP + ROAD - camX, sy = by * STEP + ROAD - camY;
    if (sx + BLOCK < 0 || sy + BLOCK < 0 || sx > w || sy > h) continue;
    ctx.fillRect(sx, sy, BLOCK, BLOCK);
  }
  // roads
  ctx.fillStyle = '#3d3d44';
  for (let i = 0; i <= 6; i++) {
    const p = i * STEP - camX; if (p + ROAD > 0 && p < w) ctx.fillRect(p, -camY, ROAD, WORLD);
    const q = i * STEP - camY; if (q + ROAD > 0 && q < h) ctx.fillRect(-camX, q, WORLD, ROAD);
  }
  // lane dashes
  ctx.fillStyle = '#ffd94d';
  for (let i = 0; i <= 6; i++) for (let d = 0; d < WORLD; d += 64) {
    const cx = i * STEP + ROAD / 2 - camX, cy = d - camY;
    if (cx > -10 && cx < w && cy > -10 && cy < h) ctx.fillRect(cx - 2, cy, 4, 30);
    const dx = d - camX, dy = i * STEP + ROAD / 2 - camY;
    if (dx > -10 && dx < w && dy > -10 && dy < h) ctx.fillRect(dx, dy - 2, 30, 4);
  }
  // beach + water at south
  ctx.fillStyle = '#f9e29c'; ctx.fillRect(-camX, WORLD - 220 - camY, WORLD, 120);
  ctx.fillStyle = '#2ec4d6'; ctx.fillRect(-camX, WORLD - 100 - camY, WORLD, 220);
  // buildings with simple shading + windows
  for (const b of buildings) {
    const sx = b.x - camX, sy = b.y - camY;
    if (sx + b.w < 0 || sy + b.h < 0 || sx > w || sy > h) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(sx + 8, sy + 10, b.w, b.h);
    ctx.fillStyle = b.color; ctx.fillRect(sx, sy, b.w, b.h);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let wy = sy + 16; wy < sy + b.h - 12; wy += 30) for (let wx = sx + 14; wx < sx + b.w - 12; wx += 30) ctx.fillRect(wx, wy, 12, 10);
  }
  // landmarks
  ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
  for (const L of LANDMARKS) {
    const sx = L.x - camX, sy = L.y - camY;
    if (sx < -80 || sy < -40 || sx > w + 80 || sy > h + 40) continue;
    ctx.fillStyle = L.color; ctx.beginPath(); ctx.arc(sx, sy, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#20303a'; ctx.fillText(L.name, sx, sy - 28);
  }
  void x0; void y0; void x1; void y1;
}
