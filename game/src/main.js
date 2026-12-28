// main.js - Coral Vice: Bahia Heat. Game state, loop, physics, combat.
import { WORLD, drawCity, collideBuildings, isRoad } from './city.js';
import { spawnTraffic, spawnPeds, updateTrafficCar, updatePed, drawCar, drawPed, makeCar, rand } from './traffic.js';
import { makeCop, updateCop, drawCop, wantedFromHeat } from './police.js';
import { MISSIONS, currentStep, STORY_INTRO } from './missions.js';
import { drawMinimap, starString } from './hud.js';
import { initAudio, sfx, engine, stopEngine, siren, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const el = id => document.getElementById(id);
const keys = {};
let W = 1280, H = 720;
function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

const saveKey = 'bahia-heat-save-v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(saveKey) || '{}'); } catch { saved = {}; }

export const state = {
  mode: 'title', // title | play | pause | busted | wasted | finale
  t: 0, cash: saved.cash || 120, missionIdx: saved.missionIdx || 0, stepIdx: 0,
  heat: 0, stars: 0, hideTimer: 0, missionTimer: 0, msg: '', msgT: 0,
  player: { x: 620, y: 1080, angle: -Math.PI / 2, hp: 100, car: null, speed: 0, punchCd: 0 },
  cars: [], peds: [], cops: [], camX: 0, camY: 0, shake: 0, completed: !!saved.completed,
};
state.cars = spawnTraffic(13);
state.peds = spawnPeds(26);
state.step = currentStep(state.missionIdx, 0);
if (state.missionIdx >= MISSIONS.length) state.completed = true;

function persist() { try { localStorage.setItem(saveKey, JSON.stringify({ cash: state.cash, missionIdx: state.missionIdx, completed: state.completed })); } catch {} }
function toast(msg, secs = 3) { state.msg = msg; state.msgT = secs; }
function addHeat(n) { state.heat = Math.min(125, state.heat + n); state.hideTimer = 0; }

function startGame() { initAudio(); state.mode = 'play'; el('overlay').style.display = 'none'; toast(MISSIONS[Math.min(state.missionIdx, MISSIONS.length - 1)]?.brief || 'Free roam in Bahia Coral!', 5); }
function showOverlay(html) { el('overlay').innerHTML = html; el('overlay').style.display = 'flex'; }

function nearestCar(maxD = 58) {
  let best = null, bd = maxD;
  for (const c of state.cars) { const d = Math.hypot(c.x - state.player.x, c.y - state.player.y); if (d < bd) { bd = d; best = c; } }
  return best;
}
function enterExit() {
  const p = state.player;
  if (p.car) {
    const c = p.car; p.car = null; p.x = c.x + Math.cos(c.angle + Math.PI / 2) * 30; p.y = c.y + Math.sin(c.angle + Math.PI / 2) * 30;
    c.parked = true; c.speed = 0; stopEngine(); sfx('door');
  } else {
    const c = nearestCar();
    if (c) {
      const wasParked = c.parked;
      p.car = c; c.parked = false; sfx('door');
      if (wasParked && c.driver !== false) { /* parked steal is quiet-ish */ }
      if (wasParked) { addHeat(14); toast('Car stolen! Heat rising.', 2); }
      checkModelStep(c);
    }
  }
}
function checkModelStep(car) {
  const s = state.step;
  if (s && s.needsModel && car.name.includes(s.needsModel)) advanceStep();
}
function advanceStep() {
  const m = MISSIONS[state.missionIdx]; if (!m) return;
  const s = m.steps[state.stepIdx];
  if (s && s.heat) addHeat(s.heat);
  state.stepIdx++;
  sfx('pickup');
  if (state.stepIdx >= m.steps.length) {
    state.cash += m.reward; sfx('complete'); sfx('cash');
    toast(`Mission complete! +$${m.reward} - ${m.title}`, 5);
    state.missionIdx++; state.stepIdx = 0; state.missionTimer = 0;
    if (state.missionIdx >= MISSIONS.length) { state.completed = true; state.mode = 'finale'; showOverlay(finaleHtml()); }
    else if (MISSIONS[state.missionIdx].timer) state.missionTimer = MISSIONS[state.missionIdx].timer;
    persist();
  } else {
    const ns = m.steps[state.stepIdx];
    if (ns && ns.timerAdd) state.missionTimer = ns.timerAdd;
    toast(ns ? ns.text : '', 3);
  }
  state.step = currentStep(state.missionIdx, state.stepIdx);
}
function checkStepProximity() {
  const s = state.step; if (!s || s.needsModel) return;
  const p = state.player;
  const d = Math.hypot(p.x - s.x, p.y - s.y);
  if (d > s.r) return;
  if (s.needsCar && !p.car) { if (state.msgT <= 0) toast('You need a car for this delivery.', 1.5); return; }
  if (s.needsCalm && state.stars > 0) { if (state.msgT <= 0) toast('Lose the police first! Hide away from cruisers.', 1.5); return; }
  advanceStep();
}
function busted() { state.mode = 'busted'; state.cash = Math.max(0, state.cash - 150); state.heat = 0; state.cops = []; stopEngine(); sfx('fail'); showOverlay(`<div class="panel"><h1>BUSTED</h1><p>The Patrulla Coral got Lina. Bail cost $150.</p><button id="btn-continue">Continue</button></div>`); bindContinue(); persist(); }
function wasted() { state.mode = 'wasted'; state.player.hp = 100; state.heat = 0; state.cops = []; if (state.player.car) { state.player.car = null; } state.player.x = 1150; state.player.y = 420; stopEngine(); sfx('fail'); showOverlay(`<div class="panel"><h1>WASTED</h1><p>Lina wakes up at Palm Court clinic. The city keeps moving.</p><button id="btn-continue">Continue</button></div>`); bindContinue(); persist(); }
function bindContinue() { const b = el('btn-continue'); if (b) b.onclick = () => { state.mode = 'play'; el('overlay').style.display = 'none'; }; }
function finaleHtml() { return `<div class="panel"><h1>NICO IS FREE</h1><p>Lina paid the Caleta debt: $${state.cash} left in her pocket and a ledger that keeps everyone honest.</p><p>Bahia Coral is yours now - free roam, steal, race, outrun the Patrulla.</p><button id="btn-continue">Free Roam</button></div>`; }

window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true; initAudio();
  if (e.key.toLowerCase() === 'm') { const m = toggleMute(); toast(m ? 'Sound muted' : 'Sound on', 1.2); }
  if (e.key.toLowerCase() === 'p' || e.key === 'Escape') {
    if (state.mode === 'play') { state.mode = 'pause'; showOverlay(`<div class="panel"><h1>PAUSED</h1><p>Cash $${state.cash} - Mission ${Math.min(state.missionIdx + 1, 5)}/5</p><button id="btn-continue">Resume</button></div>`); bindContinue(); }
    else if (state.mode === 'pause') { state.mode = 'play'; el('overlay').style.display = 'none'; }
  }
  if ((e.key.toLowerCase() === 'f' || e.key === 'Enter') && state.mode === 'play') enterExit();
  if (e.key === ' ' && state.mode === 'play') punch();
  if (e.key === 'Enter' && state.mode === 'title') startGame();
  if (['arrowup','arrowdown',' '].includes(e.key.toLowerCase()) || e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

function punch() {
  const p = state.player; if (p.car || p.punchCd > 0) return; p.punchCd = 0.35; sfx('punch');
  for (const ped of state.peds) if (!ped.down && Math.hypot(ped.x - p.x, ped.y - p.y) < 34) { ped.hp -= 18; ped.flee = 1.4; if (ped.hp <= 0) ped.down = true; addHeat(18); toast('Assault! Heat rising.', 1.5); }
  for (const c of state.cars) if (Math.hypot(c.x - p.x, c.y - p.y) < 52) { c.hp -= 8; }
}

function updatePlayer(dt) {
  const p = state.player; p.punchCd = Math.max(0, p.punchCd - dt);
  if (p.car) {
    const c = p.car;
    const fwd = keys['w'] || keys['arrowup'], back = keys['s'] || keys['arrowdown'];
    const left = keys['a'] || keys['arrowleft'], right = keys['d'] || keys['arrowright'];
    if (fwd) c.speed += 260 * dt;
    if (back) c.speed -= (c.speed > 10 ? 340 : 140) * dt;
    c.speed -= c.speed * 0.7 * dt;
    const maxF = 300, maxR = -110;
    c.speed = Math.max(maxR, Math.min(maxF, c.speed));
    if (Math.abs(c.speed) > 4) { const steer = (left ? -1 : 0) + (right ? 1 : 0); c.angle += steer * 1.9 * dt * Math.sign(c.speed) * Math.min(1, Math.abs(c.speed) / 120); }
    const nx = c.x + Math.cos(c.angle) * c.speed * dt, ny = c.y + Math.sin(c.angle) * c.speed * dt;
    const hitB = collideBuildings(nx, ny, 19);
    if (hitB) { if (Math.abs(c.speed) > 90) { c.hp -= 12; p.hp -= 4; state.shake = 6; sfx('crash'); addHeat(6); } c.speed *= -0.25; }
    else { c.x = Math.max(24, Math.min(WORLD - 24, nx)); c.y = Math.max(24, Math.min(WORLD - 110, ny)); }
    p.x = c.x; p.y = c.y; p.angle = c.angle;
    engine(c.speed / maxF, dt);
    // collisions with traffic / cops / peds
    for (const o of [...state.cars, ...state.cops]) {
      if (o === c) continue;
      const d = Math.hypot(o.x - c.x, o.y - c.y);
      if (d < 44 && Math.abs(c.speed) > 40) { o.hp -= Math.abs(c.speed) * 0.08; c.hp -= 5; c.speed *= 0.55; state.shake = 5; sfx('crash'); addHeat(10); toast('Collision! Heat rising.', 1.2); }
    }
    for (const ped of state.peds) {
      if (!ped.down && Math.hypot(ped.x - c.x, ped.y - c.y) < 26 && Math.abs(c.speed) > 30) { ped.down = true; p.hp -= 2; addHeat(30); sfx('crash'); toast('You hit a pedestrian!', 2); }
    }
    if (c.hp <= 0) { toast('Car wrecked! Get out (F).', 2); c.speed = 0; if (p.hp > 20) p.hp = 20; }
  } else {
    stopEngine();
    const run = keys['shift'] ? 235 : 145;
    let mx = 0, my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (mx || my) { const len = Math.hypot(mx, my); p.angle = Math.atan2(my, mx); const nx = p.x + mx / len * run * dt, ny = p.y + my / len * run * dt; if (!collideBuildings(nx, ny, 12)) { p.x = Math.max(12, Math.min(WORLD - 12, nx)); p.y = Math.max(12, Math.min(WORLD - 60, ny)); } }
  }
  if (p.hp <= 0) wasted();
}

function update(dt) {
  state.t += dt;
  if (state.msgT > 0) state.msgT -= dt;
  if (state.mode !== 'play') return;
  updatePlayer(dt);
  const p = state.player;
  for (const c of state.cars) { if (c !== p.car) updateTrafficCar(c, dt, p); }
  const danger = p.car && Math.abs(p.car.speed) > 120 ? p : (state.stars > 0 ? p : null);
  for (const ped of state.peds) updatePed(ped, dt, danger || (p.car ? p : null));
  // wanted logic
  state.stars = wantedFromHeat(state.heat);
  const nearCop = state.cops.some(c => Math.hypot(c.x - p.x, c.y - p.y) < 320);
  if (state.stars > 0 && !nearCop) { state.hideTimer += dt; if (state.hideTimer > 4) { state.heat = Math.max(0, state.heat - 9 * dt); } }
  else state.hideTimer = 0;
  // spawn cops to match stars
  const wantCops = state.stars * 2;
  if (state.cops.length < wantCops) {
    const a = rand() * Math.PI * 2;
    state.cops.push(makeCop(p.x + Math.cos(a) * 620, p.y + Math.sin(a) * 620));
  } else if (state.cops.length > wantCops + 2) state.cops.splice(0, 1);
  let bustD = Infinity;
  for (const c of state.cops) { const d = updateCop(c, dt, p); bustD = Math.min(bustD, d); if (d < 40 && !p.car) { p.hp -= 22 * dt; } if (d < 38 && p.car && Math.abs(p.car.speed) < 12) { p.hp -= 30 * dt; } }
  siren(state.cops.length > 0, dt);
  if (p.hp <= 25 && bustD < 42 && state.stars > 0) { /* pressure zone */ }
  if (p.hp <= 0) wasted();
  // busted: surrounded and slow / low hp near cop
  if (state.stars > 0 && bustD < 44 && (!p.car || Math.abs(p.car.speed) < 8) && p.hp < 55) busted();
  // mission timer
  if (state.missionTimer > 0) { state.missionTimer -= dt; if (state.missionTimer <= 0) { toast('Time up! Mission failed - try again from the last checkpoint.', 4); const m = MISSIONS[state.missionIdx]; if (m && m.timer) state.missionTimer = m.timer; state.stepIdx = 0; state.step = currentStep(state.missionIdx, 0); sfx('fail'); } }
  checkStepProximity();
  // camera
  state.camX = Math.max(0, Math.min(WORLD - W, p.x - W / 2 + (state.shake ? (rand() - 0.5) * state.shake : 0)));
  state.camY = Math.max(0, Math.min(WORLD - H, p.y - H / 2 + (state.shake ? (rand() - 0.5) * state.shake : 0)));
  state.shake = Math.max(0, state.shake - dt * 14);
  void isRoad;
}

function draw() {
  const { camX, camY } = state;
  drawCity(ctx, camX, camY, W, H);
  // mission marker beam
  const s = state.step;
  if (s && state.mode !== 'title') {
    const sx = s.x - camX, sy = s.y - camY;
    ctx.fillStyle = 'rgba(255,51,85,0.22)'; ctx.fillRect(sx - 14, sy - 320, 28, 320);
    ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(sx, sy, 20 + Math.sin(state.t * 4) * 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('▼', sx, sy + 6);
    // offscreen arrow
    if (sx < 0 || sy < 0 || sx > W || sy > H) { const cx = Math.max(30, Math.min(W - 30, sx)), cy = Math.max(30, Math.min(H - 30, sy)); ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('!', cx, cy + 5); }
  }
  for (const ped of state.peds) if (Math.abs(ped.x - (camX + W / 2)) < W / 2 + 40 && Math.abs(ped.y - (camY + H / 2)) < H / 2 + 40) drawPed(ctx, ped, camX, camY);
  for (const c of state.cars) if (c !== state.player.car) drawCar(ctx, c, camX, camY);
  for (const c of state.cops) drawCop(ctx, c, camX, camY, state.t);
  // player
  const p = state.player;
  if (p.car) drawCar(ctx, p.car, camX, camY);
  else {
    const sx = p.x - camX, sy = p.y - camY;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(sx, sy + 4, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.arc(sx, sy, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c094'; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, 7); ctx.fill();
    if (p.punchCd > 0.2) { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(sx + Math.cos(p.angle) * 16, sy + Math.sin(p.angle) * 16, 6, 0, 7); ctx.stroke(); }
    const nc = nearestCar(58);
    if (nc && state.mode === 'play') { ctx.fillStyle = '#20303a'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`F - drive ${nc.name}`, sx, sy - 22); }
  }
  updateHud();
}
function updateHud() {
  el('cash').textContent = '$' + state.cash;
  el('stars').textContent = starString(state.stars);
  el('hpbar').style.width = Math.max(0, state.player.hp) + '%';
  const car = state.player.car;
  el('carhp').textContent = car ? `Car ${Math.max(0, Math.round(car.hp))}% - ${car.name}` : 'On foot';
  const m = MISSIONS[state.missionIdx];
  el('objective').textContent = state.completed ? 'Free roam - Bahia Coral is yours.' : (m ? `${m.title}: ${state.step ? state.step.text : ''}` : '');
  el('toast').textContent = state.msgT > 0 ? state.msg : '';
  el('timer').textContent = state.missionTimer > 0 ? `⏱ ${Math.ceil(state.missionTimer)}s` : '';
  drawMinimap(minimap, state);
}

let last = performance.now(), acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = (now - last) / 1000; last = now;
  dt = Math.min(dt, 0.05); acc += dt;
  while (acc > 1 / 60) { update(1 / 60); acc -= 1 / 60; }
  draw();
}
requestAnimationFrame(loop);

// title screen
showOverlay(`<div class="panel"><h1>CORAL VICE</h1><h2>Bahia Heat</h2><pre class="story">${STORY_INTRO}</pre><p class="controls">WASD/Arrows move &amp; drive - F enter/steal car - Space punch - Shift run - P pause - M mute - H help</p><button id="btn-start">Start - Play as Lina</button>${saved.missionIdx ? `<p>Save found: $${state.cash}, mission ${Math.min(state.missionIdx + 1, 5)}/5</p>` : ''}</div>`);
el('btn-start').onclick = startGame;
el('help-btn').onclick = () => { el('help').style.display = el('help').style.display === 'block' ? 'none' : 'block'; };
window.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'h') el('help').style.display = el('help').style.display === 'block' ? 'none' : 'block'; });

// debug / screenshot hook
window.__game = { state, startGame, advanceStep, addHeat, enterExit, MISSIONS,
  teleport(x, y) { state.player.x = x; state.player.y = y; if (state.player.car) { state.player.car.x = x; state.player.car.y = y; } },
  giveCar(model = 'Solstice Coupe') { const c = makeCar(state.player.x + 40, state.player.y, 1); c.name = model; state.cars.push(c); return c; },
  setMission(i) { state.missionIdx = i; state.stepIdx = 0; state.step = currentStep(i, 0); if (MISSIONS[i] && MISSIONS[i].timer) state.missionTimer = MISSIONS[i].timer; },
};
// shot modes for screenshots
const q = new URLSearchParams(location.search);
if (q.get('shot')) {
  const mode = q.get('shot');
  startGame();
  if (mode === 'chase') { window.__game.giveCar(); enterExit(); state.player.x = 1150; state.player.y = 600; if (state.player.car) { state.player.car.x = 1150; state.player.car.y = 600; state.player.car.angle = 0; state.player.car.speed = 180; } addHeat(75); state.cops.push(makeCop(1000, 560), makeCop(980, 660)); }
  if (mode === 'drive') { window.__game.giveCar(); enterExit(); state.player.x = 1500; state.player.y = 580; if (state.player.car) { state.player.car.x = 1500; state.player.car.y = 580; state.player.car.speed = 140; } }
  if (mode === 'foot') { state.player.x = 640; state.player.y = 1120; state.missionIdx = 0; state.stepIdx = 0; state.step = currentStep(0, 0); }
  if (mode === 'complete') { state.cash = 1270; toast('Mission complete! +$900 - M3 - Cash on the Sand', 99); state.player.x = 1150; state.player.y = 470; }
}
