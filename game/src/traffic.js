// traffic.js - civilian cars following the road grid + pedestrians.
import { WORLD, STEP, ROAD, isRoad, collideBuildings } from './city.js';
let seed = 1234567;
export function rand() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
export const CAR_MODELS = [
  { name: 'Brisa Hatch', color: '#e63946', speed: 150 },
  { name: 'Solstice Coupe', color: '#ffb703', speed: 185 },
  { name: 'Palmera Van', color: '#8ecae6', speed: 130 },
  { name: 'Coral Taxi', color: '#ffd60a', speed: 160 },
  { name: 'Duna Pickup', color: '#6a994e', speed: 145 },
];
export function makeCar(x, y, modelIdx, parked = false) {
  const m = CAR_MODELS[modelIdx % CAR_MODELS.length];
  return { x, y, angle: 0, speed: 0, maxSpeed: m.speed, color: m.color, name: m.name, hp: 100, parked, dir: 1, axis: 'x', targetSpeed: m.speed, driver: true, w: 46, h: 24 };
}
export function spawnTraffic(count) {
  const cars = [];
  for (let i = 0; i < count; i++) {
    const lane = Math.floor(rand() * 6);
    const horizontal = rand() > 0.5;
    const pos = rand() * (WORLD - 400) + 100;
    let c;
    if (horizontal) c = makeCar(pos, lane * STEP + ROAD / 2 + (rand() > 0.5 ? 28 : -28), Math.floor(rand() * 5));
    else c = makeCar(lane * STEP + ROAD / 2 + (rand() > 0.5 ? 28 : -28), pos, Math.floor(rand() * 5));
    c.axis = horizontal ? 'x' : 'y'; c.dir = rand() > 0.5 ? 1 : -1;
    c.angle = horizontal ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    cars.push(c);
  }
  // parked cars near blocks (stealable)
  for (let i = 0; i < 16; i++) {
    const gx = Math.floor(rand() * 6) * STEP + ROAD / 2, gy = rand() * (WORLD - 600) + 80;
    const c = makeCar(gx + 34, gy, Math.floor(rand() * 5), true); c.angle = Math.PI / 2; cars.push(c);
  }
  return cars;
}
export function updateTrafficCar(c, dt, player) {
  if (c.parked) return;
  // simple grid driving: move along axis, at intersections maybe turn
  let want = c.targetSpeed;
  if (player && Math.hypot(player.x - c.x, player.y - c.y) < 70) want = 0; // brake near player
  c.speed += Math.sign(want * c.dir - c.speed) * Math.min(Math.abs(want * c.dir - c.speed), 180 * dt);
  c.x += Math.cos(c.angle) * c.speed * dt; c.y += Math.sin(c.angle) * c.speed * dt;
  if (c.x < 40 || c.x > WORLD - 40 || c.y < 40 || c.y > WORLD - 260) { c.angle += Math.PI; c.dir *= -1; c.x = Math.max(40, Math.min(WORLD - 40, c.x)); c.y = Math.max(40, Math.min(WORLD - 260, c.y)); }
  const nearCross = Math.abs((c.x % STEP) - ROAD / 2) < 14 && Math.abs((c.y % STEP) - ROAD / 2) < 14;
  if (nearCross && rand() > 0.996) {
    c.angle += (rand() > 0.5 ? Math.PI / 2 : -Math.PI / 2);
  }
  void isRoad; void collideBuildings;
}
export function spawnPeds(count) {
  const peds = [];
  const shirts = ['#ef476f', '#06d6a0', '#118ab2', '#ffd166', '#f78c6b', '#c77dff'];
  for (let i = 0; i < count; i++) {
    peds.push({ x: 100 + rand() * (WORLD - 200), y: 100 + rand() * (WORLD - 500), angle: rand() * 6.28, speed: 34 + rand() * 26, color: shirts[i % shirts.length], flee: 0, hp: 30, down: false });
  }
  return peds;
}
export function updatePed(p, dt, danger) {
  if (p.down) return;
  let sp = p.speed;
  if (danger && Math.hypot(danger.x - p.x, danger.y - p.y) < 150) { p.flee = 1.2; p.angle = Math.atan2(p.y - danger.y, p.x - danger.x); }
  if (p.flee > 0) { p.flee -= dt; sp = 150; }
  else if (rand() > 0.995) p.angle += (rand() - 0.5) * 1.6;
  const nx = p.x + Math.cos(p.angle) * sp * dt, ny = p.y + Math.sin(p.angle) * sp * dt;
  if (!collideBuildings(nx, ny, 10) && nx > 10 && ny > 10 && nx < WORLD - 10 && ny < WORLD - 120) { p.x = nx; p.y = ny; }
  else p.angle += Math.PI / 2;
}
export function drawCar(ctx, c, camX, camY) {
  const sx = c.x - camX, sy = c.y - camY;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(c.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-20, -8, 48, 26);
  ctx.fillStyle = c.color; ctx.fillRect(-23, -12, 46, 24);
  ctx.fillStyle = '#22303a'; ctx.fillRect(-6, -9, 16, 18);
  ctx.fillStyle = '#cfeef5'; ctx.fillRect(8, -8, 6, 16);
  ctx.fillStyle = '#111'; ctx.fillRect(-18, -14, 10, 4); ctx.fillRect(-18, 10, 10, 4); ctx.fillRect(10, -14, 10, 4); ctx.fillRect(10, 10, 10, 4);
  if (c.hp < 50) { ctx.fillStyle = 'rgba(60,60,60,0.5)'; ctx.beginPath(); ctx.arc(-8, 0, 9, 0, 7); ctx.fill(); }
  ctx.restore();
}
export function drawPed(ctx, p, camX, camY) {
  const sx = p.x - camX, sy = p.y - camY;
  ctx.fillStyle = p.down ? '#888' : p.color;
  ctx.beginPath(); ctx.arc(sx, sy, p.down ? 6 : 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c094'; ctx.beginPath(); ctx.arc(sx, sy - 2, 4, 0, 7); ctx.fill();
  if (p.flee > 0) { ctx.fillStyle = '#20303a'; ctx.font = 'bold 13px system-ui'; ctx.fillText('!', sx - 2, sy - 14); }
}
