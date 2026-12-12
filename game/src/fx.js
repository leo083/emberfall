// fx.js — canvas embers behind the game, floating combat numbers,
// screen shake and hit flashes. Pure presentation; no game rules here.

let canvas = null;
let ctx = null;
let embers = [];
let rafId = null;

export function startEmberField(element) {
  canvas = element;
  ctx = canvas.getContext('2d');
  resizeEmberField();
  embers = [];
  for (let i = 0; i < 70; i++) embers.push(newEmber(true));
  if (rafId) cancelAnimationFrame(rafId);
  const tick = () => {
    drawEmbers();
    rafId = requestAnimationFrame(tick);
  };
  tick();
}

function newEmber(anywhere) {
  return {
    x: Math.random() * (canvas ? canvas.width : 1280),
    y: anywhere ? Math.random() * (canvas ? canvas.height : 800)
      : (canvas ? canvas.height + 10 : 810),
    r: 0.8 + Math.random() * 2.4,
    vy: 0.25 + Math.random() * 0.8,
    vx: (Math.random() - 0.5) * 0.35,
    sway: Math.random() * Math.PI * 2,
    alpha: 0.25 + Math.random() * 0.65,
  };
}

export function resizeEmberField() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function drawEmbers() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const e of embers) {
    e.sway += 0.02;
    e.x += e.vx + Math.sin(e.sway) * 0.3;
    e.y -= e.vy;
    if (e.y < -12 || e.x < -12 || e.x > canvas.width + 12) {
      Object.assign(e, newEmber(false));
    }
    const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
    glow.addColorStop(0, 'rgba(255, 178, 84, ' + e.alpha + ')');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A burst of sparks at a screen position (card plays, kills).
export function burst(x, y, color, count) {
  if (!ctx) return;
  for (let i = 0; i < (count || 14); i++) {
    embers.push({
      x, y,
      r: 1 + Math.random() * 2.2,
      vy: 0.6 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 2.4,
      sway: Math.random() * Math.PI * 2,
      alpha: 0.9,
      burstColor: color,
    });
  }
  if (embers.length > 220) embers.splice(70, embers.length - 220);
}

// Floating damage / heal / status text anchored to an element.
export function floatText(anchorEl, text, className) {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-text ' + (className || '');
  el.textContent = text;
  el.style.left = (rect.left + rect.width / 2 + (Math.random() * 36 - 18)) + 'px';
  el.style.top = (rect.top + rect.height * 0.28) + 'px';
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('rise'));
  setTimeout(() => el.remove(), 1150);
}

export function shakeScreen(strength) {
  const app = document.getElementById('app');
  if (!app) return;
  app.classList.remove('shake');
  void app.offsetWidth;
  app.style.setProperty('--shake', (strength || 6) + 'px');
  app.classList.add('shake');
  setTimeout(() => app.classList.remove('shake'), 420);
}

export function flashElement(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
  setTimeout(() => el.classList.remove(className), 480);
}
