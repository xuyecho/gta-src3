// hud.js - DOM HUD updates + canvas minimap.
import { WORLD, STEP, ROAD, LANDMARKS } from './city.js';
export function drawMinimap(canvas, state) {
  const ctx = canvas.getContext('2d');
  const S = canvas.width, k = S / WORLD;
  ctx.fillStyle = '#f7d774'; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#3d3d44';
  for (let i = 0; i <= 6; i++) { ctx.fillRect(i * STEP * k, 0, ROAD * k, S); ctx.fillRect(0, i * STEP * k, S, ROAD * k); }
  ctx.fillStyle = '#2ec4d6'; ctx.fillRect(0, (WORLD - 100) * k, S, 100 * k);
  ctx.fillStyle = '#888';
  for (const L of LANDMARKS) ctx.fillRect(L.x * k - 2, L.y * k - 2, 4, 4);
  const step = state.step;
  if (step) {
    ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(step.x * k, step.y * k, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff3355'; ctx.beginPath(); ctx.arc(step.x * k, step.y * k, 9 + Math.sin(state.t * 5) * 2, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = '#ff8800';
  for (const c of state.cops) ctx.fillRect(c.x * k - 2, c.y * k - 2, 4, 4);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000';
  const px = state.player.x * k, py = state.player.y * k;
  ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.fill(); ctx.stroke();
  if (state.player.car) { ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(px, py, 3, 0, 7); ctx.fill(); }
}
export function starString(stars) { return '★'.repeat(stars) + '☆'.repeat(5 - stars); }
