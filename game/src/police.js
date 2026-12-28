// police.js - wanted stars, police cruisers that chase / ram / block.
import { WORLD } from './city.js';
export function makeCop(x, y) {
  return { x, y, angle: 0, speed: 0, maxSpeed: 235, color: '#f4f6f8', name: 'Patrulla Coral', hp: 130, w: 48, h: 25, stuck: 0 };
}
export function wantedFromHeat(heat) { return Math.min(5, Math.floor(heat / 25)); }
export function updateCop(c, dt, target) {
  const dx = target.x - c.x, dy = target.y - c.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wantAngle = Math.atan2(dy, dx);
  let diff = wantAngle - c.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  c.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
  const want = dist > 46 ? c.maxSpeed : c.maxSpeed * 0.35;
  c.speed += Math.sign(want - c.speed) * Math.min(Math.abs(want - c.speed), 260 * dt);
  const nx = c.x + Math.cos(c.angle) * c.speed * dt, ny = c.y + Math.sin(c.angle) * c.speed * dt;
  c.x = Math.max(20, Math.min(WORLD - 20, nx)); c.y = Math.max(20, Math.min(WORLD - 120, ny));
  return dist;
}
export function drawCop(ctx, c, camX, camY, t) {
  const sx = c.x - camX, sy = c.y - camY;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(c.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-21, -9, 50, 27);
  ctx.fillStyle = c.color; ctx.fillRect(-24, -12, 48, 25);
  ctx.fillStyle = '#203a5e'; ctx.fillRect(-24, -4, 48, 8);
  ctx.fillStyle = '#22303a'; ctx.fillRect(-6, -9, 16, 18);
  ctx.fillStyle = Math.floor(t * 4) % 2 ? '#ff3355' : '#3388ff';
  ctx.fillRect(-4, -3, 10, 6);
  ctx.fillStyle = '#111'; ctx.fillRect(-18, -15, 10, 4); ctx.fillRect(-18, 11, 10, 4); ctx.fillRect(11, -15, 10, 4); ctx.fillRect(11, 11, 10, 4);
  ctx.restore();
}
