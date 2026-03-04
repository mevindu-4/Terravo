/* ═══════════════════════════════════════════
   Terravo AIoT Dashboard — app.js
   ═══════════════════════════════════════════ */

// ─── SPARKLINE DRAWER ───
function drawSparkline(canvasId, data, color) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * W,
    y: H - ((v - min) / range) * (H - 4) - 2
  }));

  // Gradient fill
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, color + '50');
  grad.addColorStop(1, color + '00');

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const cpx = (pts[i - 1].x + pts[i].x) / 2;
    ctx.bezierCurveTo(cpx, pts[i - 1].y, cpx, pts[i].y, pts[i].x, pts[i].y);
  }
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const cpx = (pts[i - 1].x + pts[i].x) / 2;
    ctx.bezierCurveTo(cpx, pts[i - 1].y, cpx, pts[i].y, pts[i].x, pts[i].y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Last dot
  const last = pts[pts.length - 1];
  ctx.beginPath();
  ctx.arc(last.x, last.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  ctx.fill();
  ctx.shadowBlur = 0;
}

// Seed data
const sparkData = {
  moisture: [65, 70, 68, 72, 74, 71, 76, 74],
  temp: [24, 25, 25.8, 26.1, 26.4, 26.0, 26.2, 26.4],
  ph: [6.5, 6.6, 6.7, 6.7, 6.9, 6.8, 6.8, 6.8],
  light: [30, 38, 42, 45, 48, 50, 47, 48.2]
};

function initSparklines() {
  drawSparkline('spark-moisture', sparkData.moisture, '#60a5fa');
  drawSparkline('spark-temp', sparkData.temp, '#fb923c');
  drawSparkline('spark-ph', sparkData.ph, '#a78bfa');
  drawSparkline('spark-light', sparkData.light, '#facc15');
}

// ─── LIVE DATA SIMULATION ───
function jitter(val, range) {
  return +(val + (Math.random() - 0.5) * range).toFixed(1);
}

function updateLiveData() {
  // Moisture
  const mVal = jitter(74, 2);
  document.querySelector('#card-moisture .sensor-val').innerHTML =
    `${mVal}<span class="sensor-unit">%</span>`;
  document.querySelector('#card-moisture .gauge-fill').style.width = mVal + '%';
  sparkData.moisture.push(mVal); sparkData.moisture.shift();
  drawSparkline('spark-moisture', sparkData.moisture, '#60a5fa');

  // Temp
  const tVal = jitter(26.4, 0.4);
  document.querySelector('#card-temp .sensor-val').innerHTML =
    `${tVal}<span class="sensor-unit">°C</span>`;
  document.querySelector('#card-temp .gauge-fill').style.width = (tVal / 40 * 100) + '%';
  sparkData.temp.push(tVal); sparkData.temp.shift();
  drawSparkline('spark-temp', sparkData.temp, '#fb923c');

  // pH
  const phVal = jitter(6.8, 0.1);
  document.querySelector('#card-ph .sensor-val').innerHTML =
    `${phVal.toFixed(1)}<span class="sensor-unit">pH</span>`;
  sparkData.ph.push(phVal); sparkData.ph.shift();
  drawSparkline('spark-ph', sparkData.ph, '#a78bfa');

  // Light
  const lVal = jitter(48.2, 3);
  document.querySelector('#card-light .sensor-val').innerHTML =
    `${lVal}<span class="sensor-unit">klux</span>`;
  document.querySelector('#card-light .gauge-fill').style.width = (lVal / 60 * 100) + '%';
  sparkData.light.push(lVal); sparkData.light.shift();
  drawSparkline('spark-light', sparkData.light, '#facc15');

  // floating chips
  document.querySelector('.fc-moisture').textContent = `💧 ${mVal}%`;
  document.querySelector('.fc-ph').textContent = `pH ${phVal.toFixed(1)}`;
}

// ─── SENSOR TOGGLES ───
function initToggles() {
  const pairs = [
    { id: 'toggle-moisture', card: 'card-moisture' },
    { id: 'toggle-temp', card: 'card-temp' },
    { id: 'toggle-ph', card: 'card-ph' },
    { id: 'toggle-light', card: 'card-light' }
  ];

  pairs.forEach(({ id, card }) => {
    document.getElementById(id)?.addEventListener('change', e => {
      const cardEl = document.getElementById(card);
      const on = e.target.checked;
      if (!on) {
        cardEl.style.opacity = '0.45';
        cardEl.style.filter = 'grayscale(60%)';
      } else {
        cardEl.style.opacity = '1';
        cardEl.style.filter = 'none';
      }
      showToast(on ? '✓ Sensor enabled' : '⚠ Sensor disabled');
    });
  });
}

// ─── SIDEBAR NAV ───
function initSidebarNav() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.dataset.view;
      const labels = { home: 'Home', live: 'Live View', sensors: 'Sensors', plant: 'AI Plant', activity: 'Activity' };
      showToast(`📡 Switched to ${labels[view] || view}`);
    });
  });
}

// ─── MOBILE NAV ───
function initMobileNav() {
  const hamburger = document.getElementById('hamburger');
  const overlay = document.getElementById('overlayNav');
  const closeBtn = document.getElementById('closeNav');

  function openNav() {
    overlay.classList.add('open');
    hamburger.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeNav() {
    overlay.classList.remove('open');
    hamburger.classList.remove('open');
    document.body.style.overflow = '';
  }

  hamburger?.addEventListener('click', openNav);
  closeBtn?.addEventListener('click', closeNav);

  document.querySelectorAll('.overlay-links .nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      document.querySelectorAll('.overlay-links .nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      closeNav();
      showToast(`📡 Viewing ${link.textContent.trim()}`);
    });
  });

  // close on backdrop click
  overlay?.addEventListener('click', e => {
    if (e.target === overlay) closeNav();
  });

  // close on Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeNav();
  });
}

// ─── ACTION BUTTONS ───
function initButtons() {
  document.getElementById('waterBtn')?.addEventListener('click', () => {
    showToast('💧 Irrigation started — Drip 3L/min');
    updateWaterTime();
  });

  document.getElementById('waterNowBtn')?.addEventListener('click', () => {
    showToast('💧 Irrigation started — Drip 3L/min');
    updateWaterTime();
  });

  document.getElementById('analyzeBtn')?.addEventListener('click', () => {
    showToast('🤖 AI scan in progress...');
    setTimeout(() => showToast('✅ Plant is healthy — No anomalies detected'), 2000);
  });

  document.getElementById('growthBtn')?.addEventListener('click', () => {
    showToast('📈 Harvest forecast: ~18 days');
  });

  document.getElementById('editBtn')?.addEventListener('click', () => {
    showToast('✏️ Edit mode — Coming soon');
  });

  document.getElementById('addSensorBtn')?.addEventListener('click', () => {
    showToast('➕ Sensor pairing mode active');
  });
}

function updateWaterTime() {
  const el = document.querySelectorAll('.bs-val')[2];
  if (el) { el.textContent = 'Just now'; }
}

// ─── TOAST ───
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

// ─── PLANT RANDOM HEALTH ───
function animatePlantHealth() {
  const val = Math.round(90 + Math.random() * 8);
  const fill = document.querySelector('.progress-fill');
  const label = document.querySelector('.health-val');
  const badge = document.querySelector('.health-badge');
  if (fill) fill.style.width = val + '%';
  if (label) label.textContent = val + '%';
  if (badge) badge.lastChild.textContent = ` Healthy — ${val}%`;
}

// ─── PARTICLE SPAWN (extra flair) ───
function spawnParticle() {
  const scene = document.getElementById('plantScene');
  if (!scene) return;
  const p = document.createElement('div');
  p.style.cssText = `
    position:absolute;
    width:${3 + Math.random() * 3}px;
    height:${3 + Math.random() * 3}px;
    border-radius:50%;
    background:${Math.random() > 0.5 ? '#4ade80' : '#86efac'};
    left:${30 + Math.random() * 40}%;
    top:${20 + Math.random() * 60}%;
    pointer-events:none;
    z-index:4;
    opacity:0.8;
    transition:transform 2s ease,opacity 2s ease;
  `;
  scene.appendChild(p);
  requestAnimationFrame(() => {
    p.style.transform = `translate(${(Math.random() - 0.5) * 40}px, ${-30 - Math.random() * 40}px)`;
    p.style.opacity = '0';
  });
  setTimeout(() => p.remove(), 2100);
}

// ─── INIT ───
document.addEventListener('DOMContentLoaded', () => {
  initSparklines();
  initToggles();
  initSidebarNav();
  initMobileNav();
  initButtons();

  // Live updates
  setInterval(updateLiveData, 3500);
  setInterval(animatePlantHealth, 8000);
  setInterval(spawnParticle, 1200);
});
