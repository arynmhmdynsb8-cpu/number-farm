'use strict';
/* ============================================================
   مزرعه اعداد — موتور اصلی بازی
   بازی آموزشی ریاضی با تم مزرعه (فارسی / RTL)
   ============================================================ */

/* ---------- ابزارهای کمکی ---------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const toFa = n => String(n).replace(/\d/g, d => FA[+d]);
const faToEn = s => String(s).replace(/[۰-۹]/g, d => String(FA.indexOf(d)));
const rand = n => Math.floor(Math.random() * n);
const rand1 = n => rand(n) + 1;
const now = () => Date.now();

/* ---------- داده‌های بازی ---------- */
const SAVE_KEY = 'number-farm-save-v1';
const PLOT_COUNT = 12;
const HARVESTS_PER_DAY = 6;

const CROPS = {
  wheat:   { name: 'گندم',       value: 3,  growMs: 6000,  tier: 1 },
  carrot:  { name: 'هویج',       value: 5,  growMs: 8000,  tier: 1 },
  tomato:  { name: 'گوجه‌فرنگی', value: 8,  growMs: 11000, tier: 2 },
  corn:    { name: 'ذرت',        value: 12, growMs: 14000, tier: 2 },
  pumpkin: { name: 'کدو حلوایی', value: 18, growMs: 18000, tier: 3 }
};
const TIER_CROPS = { 1: ['wheat', 'carrot'], 2: ['tomato', 'corn'], 3: ['pumpkin', 'corn'] };

const DECOR = {
  well:      { name: 'چاه آبیاری', price: 80,  perk: 'رشد محصولات ۱۰٪ سریع‌تر می‌شود' },
  scarecrow: { name: 'مترسک',      price: 150, perk: '۵٪ سکهٔ بیشتر از هر برداشت' },
  windmill:  { name: 'آسیاب بادی', price: 400, perk: '۱۰٪ سکهٔ بیشتر از هر برداشت' }
};

const WEATHERS = {
  sun:  { name: 'آفتابی', grow: 1,   time: 1 },
  rain: { name: 'بارانی', grow: 0.6, time: 1 },
  wind: { name: 'بادی',   grow: 1,   time: 0.8 }
};

const ACHIEVEMENTS = {
  first_harvest: { name: 'نخستین برداشت' },
  harvest_10:    { name: 'کشاورز کوچک' },
  streak_10:     { name: 'زنجیرهٔ آتشین' },
  level_5:       { name: 'استاد ضرب' },
  coins_100:     { name: 'خزانه‌دار' },
  farm_full:     { name: 'مزرعهٔ کامل' }
};

/* ---------- گرافیک SVG ---------- */
const LOCK_SVG = '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="5" y="10" width="14" height="10" rx="2" fill="#5d4037"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#5d4037" stroke-width="2.5"/></svg>';

const COIN_SVG = '<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="10" fill="#f9a825"/><circle cx="12" cy="12" r="6.5" fill="#ffd54f"/></svg>';

const DROP_FULL = '<svg viewBox="0 0 24 24" width="19" height="19"><path d="M12 2C12 2 5 10.5 5 15a7 7 0 0 0 14 0C19 10.5 12 2 12 2z" fill="#4fc3f7" stroke="#0288d1" stroke-width="1.4"/></svg>';
const DROP_EMPTY = '<svg viewBox="0 0 24 24" width="19" height="19"><path d="M12 2C12 2 5 10.5 5 15a7 7 0 0 0 14 0C19 10.5 12 2 12 2z" fill="#cfd8dc" stroke="#b0bec5" stroke-width="1.4"/></svg>';

function weatherSVG(w) {
  if (w === 'rain') return '<svg viewBox="0 0 24 24" width="17" height="17"><path d="M7 13a4 4 0 1 1 .6-7.96A5 5 0 0 1 17 6a3.5 3.5 0 0 1 .5 6.96H7z" fill="#90a4ae"/><path d="M9 16l-1 3M13 16l-1 3M17 16l-1 3" stroke="#4fc3f7" stroke-width="2" stroke-linecap="round"/></svg>';
  if (w === 'wind') return '<svg viewBox="0 0 24 24" width="17" height="17"><path d="M3 8h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 18h8" stroke="#78909c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  return '<svg viewBox="0 0 24 24" width="17" height="17"><circle cx="12" cy="12" r="5" fill="#ffb300"/><g stroke="#ffb300" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></g></svg>';
}

const BUD_COLOR = { wheat: '#f2c14e', carrot: '#ff8a3c', tomato: '#e53935', corn: '#fdd835', pumpkin: '#fb8c00' };

function cropSVG(type, stage) {
  if (stage === 0) return '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="46" rx="11" ry="5" fill="#6d4c33"/><ellipse cx="32" cy="44" rx="5" ry="3" fill="#8d6e63"/></svg>';
  if (stage === 1) return '<svg viewBox="0 0 64 64"><path d="M32 48 V34" stroke="#2e7d32" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M32 37 C26 35 23 29 26 25 C31 28 32 33 32 37" fill="#66bb6a"/><path d="M32 40 C38 38 41 32 38 28 C33 31 32 36 32 40" fill="#43a047"/></svg>';
  if (stage === 2) return '<svg viewBox="0 0 64 64"><path d="M32 52 V32" stroke="#2e7d32" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M32 42 C26 40 23 34 26 30 C31 33 32 38 32 42" fill="#66bb6a"/><path d="M32 46 C38 44 41 38 38 34 C33 37 32 42 32 46" fill="#43a047"/><circle cx="32" cy="28" r="6" fill="' + BUD_COLOR[type] + '"/></svg>';
  const FULL = {
    wheat: '<svg viewBox="0 0 64 64"><g stroke="#c9a227" stroke-width="3" stroke-linecap="round" fill="none"><path d="M22 54 C22 40 24 32 26 24"/><path d="M32 54 C32 38 32 30 32 20"/><path d="M42 54 C42 40 40 32 38 24"/></g><g fill="#f2c14e"><ellipse cx="26" cy="20" rx="4" ry="8"/><ellipse cx="32" cy="15" rx="4" ry="9"/><ellipse cx="38" cy="20" rx="4" ry="8"/></g></svg>',
    carrot: '<svg viewBox="0 0 64 64"><g fill="#4caf50"><path d="M32 24 C28 14 20 12 16 14 C20 20 26 24 32 24"/><path d="M32 24 C36 14 44 12 48 14 C44 20 38 24 32 24"/></g><path d="M32 22 V10" stroke="#388e3c" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M24 26 L40 26 L34 50 Q32 54 30 50 Z" fill="#ff8a3c"/><path d="M26 32 H38 M27 38 H37" stroke="#e65100" stroke-width="1.6"/></svg>',
    tomato: '<svg viewBox="0 0 64 64"><path d="M32 30 C28 22 24 19 19 19 M32 30 C36 22 40 19 45 19 M32 28 V12" stroke="#2e7d32" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="19" cy="40" r="10" fill="#e53935"/><circle cx="45" cy="40" r="10" fill="#e53935"/><circle cx="32" cy="46" r="11" fill="#d32f2f"/><path d="M32 26 l-5 -3 l5 -4 l5 4 z" fill="#43a047"/></svg>',
    corn: '<svg viewBox="0 0 64 64"><path d="M32 54 V16" stroke="#2e7d32" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M32 34 C24 32 20 26 21 20 C27 24 31 29 32 34" fill="#43a047"/><path d="M32 40 C40 38 44 32 43 26 C37 30 33 35 32 40" fill="#388e3c"/><ellipse cx="32" cy="22" rx="9" ry="13" fill="#fdd835"/><g stroke="#f9a825" stroke-width="1.4"><path d="M26 17 H38 M25 22 H39 M26 27 H38"/><path d="M29 11 V33 M35 11 V33"/></g><path d="M32 9 c0 -4 3 -6 6 -6" stroke="#2e7d32" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
    pumpkin: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="42" rx="18" ry="14" fill="#fb8c00"/><ellipse cx="32" cy="42" rx="8" ry="14" fill="none" stroke="#ef6c00" stroke-width="2"/><path d="M24 42 h16" stroke="#ef6c00" stroke-width="2"/><rect x="29" y="24" width="6" height="9" rx="2" fill="#5d4037"/><path d="M35 26 C40 22 44 24 46 20" stroke="#2e7d32" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'
  };
  return FULL[type];
}

const DECOR_SVGS = {
  barn: '<svg viewBox="0 0 120 92"><rect x="14" y="36" width="92" height="52" rx="4" fill="#c62828"/><path d="M8 40 L60 10 L112 40 L106 48 L60 22 L14 48 Z" fill="#8d1f1f"/><rect x="42" y="52" width="36" height="36" rx="3" fill="#a11d1d"/><path d="M42 52 L78 88 M78 52 L42 88" stroke="#fff" stroke-width="3"/><rect x="57" y="28" width="6" height="12" fill="#8d6e63"/></svg>',
  well: '<svg viewBox="0 0 80 80"><path d="M20 30 L40 12 L60 30" fill="none" stroke="#5d4037" stroke-width="4" stroke-linecap="round"/><path d="M40 16 V34" stroke="#5d4037" stroke-width="3"/><rect x="34" y="30" width="12" height="9" rx="2" fill="#4fc3f7"/><rect x="14" y="30" width="52" height="8" rx="3" fill="#795548"/><rect x="18" y="38" width="44" height="28" rx="4" fill="#9e9e9e"/><rect x="23" y="43" width="34" height="18" rx="3" fill="#8d8d8d"/></svg>',
  scarecrow: '<svg viewBox="0 0 80 90"><rect x="37" y="30" width="6" height="52" rx="2" fill="#795548"/><path d="M14 38 H66" stroke="#795548" stroke-width="5" stroke-linecap="round"/><rect x="26" y="42" width="28" height="20" rx="4" fill="#8bc34a"/><circle cx="40" cy="24" r="11" fill="#ffcc80"/><circle cx="36" cy="22" r="1.8" fill="#4e342e"/><circle cx="44" cy="22" r="1.8" fill="#4e342e"/><path d="M35 28 Q40 32 45 28" stroke="#4e342e" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M26 14 H54 L48 8 H32 Z" fill="#e07b39"/><rect x="36" y="2" width="8" height="8" rx="2" fill="#e07b39"/></svg>',
  windmill: '<svg viewBox="0 0 90 100"><path d="M35 96 L40 34 H50 L55 96 Z" fill="#a1887f"/><circle cx="45" cy="32" r="5" fill="#6d4c41"/><g fill="#efebe9"><path d="M45 32 L45 4 L52 8 L47 30 Z"/><path d="M45 32 L45 4 L52 8 L47 30 Z" transform="rotate(90 45 32)"/><path d="M45 32 L45 4 L52 8 L47 30 Z" transform="rotate(180 45 32)"/><path d="M45 32 L45 4 L52 8 L47 30 Z" transform="rotate(270 45 32)"/></g></svg>'
};

/* ---------- وضعیت بازی و ذخیره‌سازی ---------- */
function defaultState() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push({ unlocked: i < 4, crop: null });
  return {
    coins: 20, xp: 0, level: 1, hearts: 5, maxHearts: 5,
    day: 1, weather: 'sun',
    harvests: 0, todayHarvests: 0, streak: 0, bestStreak: 0,
    stats: { correct: 0, wrong: 0, harvested: 0 },
    decor: { well: false, scarecrow: false, windmill: false },
    settings: { sound: true, music: true },
    achievements: {},
    plots: plots
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const d = JSON.parse(raw);
    const s = defaultState();
    Object.assign(s, d);
    s.stats = Object.assign(defaultState().stats, d.stats || {});
    s.decor = Object.assign(defaultState().decor, d.decor || {});
    s.settings = Object.assign(defaultState().settings, d.settings || {});
    s.achievements = (d && typeof d.achievements === 'object') ? d.achievements : {};
    if (Array.isArray(d.plots) && d.plots.length === PLOT_COUNT) {
      s.plots = d.plots.map(p => ({ unlocked: !!p.unlocked, crop: p.crop || null }));
    }
    if (!WEATHERS[s.weather]) s.weather = 'sun';
    if (s.hearts > s.maxHearts) s.hearts = s.maxHearts;
    if (s.hearts < 0) s.hearts = s.maxHearts;
    return s;
  } catch (e) {
    return defaultState();
  }
}

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ذخیره‌سازی اختیاری است */ }
}

let state = loadState();

/* ---------- محاسبات بازی ---------- */
const xpNeed = () => 6 + state.level * 4;
const unlockedCount = () => state.plots.filter(p => p.unlocked).length;
const plotCost = () => 25 + (unlockedCount() - 4) * 20;
const tierForLevel = l => (l <= 2 ? 1 : (l <= 6 ? 2 : 3));
const pickCrop = t => { const arr = TIER_CROPS[t]; return arr[rand(arr.length)]; };
const bonusMult = () =>
  1 + Math.min(0.5, Math.floor(state.streak / 5) * 0.25) +
  (state.decor.scarecrow ? 0.05 : 0) + (state.decor.windmill ? 0.10 : 0);

function genProblem(level) {
  let a, b, ans, op;
  const l = level;
  if (l === 1)      { a = rand1(5);      b = rand1(5);      op = '+'; ans = a + b; }
  else if (l === 2) { a = rand1(15);     b = rand1(5);      op = '+'; ans = a + b; }
  else if (l === 3) { a = rand1(10);     b = rand1(a);      op = '-'; ans = a - b; }
  else if (l === 4) {
    if (Math.random() < 0.5) { a = rand1(10); b = rand1(10); op = '+'; ans = a + b; }
    else { a = rand1(10) + 9; b = rand1(10); op = '-'; ans = a - b; }
  }
  else if (l === 5) { a = rand1(5); b = rand1(5); op = '×'; ans = a * b; }
  else if (l === 6) { a = rand1(9); b = rand1(9); op = '×'; ans = a * b; }
  else if (l === 7) { b = rand1(9); ans = rand1(9); a = b * ans; op = '÷'; }
  else {
    const pick = rand(4);
    if (pick === 0)      { a = rand(31) + 10;   b = rand(30) + 1;     op = '+'; ans = a + b; }
    else if (pick === 1) { a = rand(41) + 20;   b = rand(a - 5) + 1;  op = '-'; ans = a - b; }
    else if (pick === 2) { a = rand(12) + 1;    b = rand(9) + 1;      op = '×'; ans = a * b; }
    else                 { b = rand(9) + 1;     ans = rand(12) + 1;   a = b * ans; op = '÷'; }
  }
  const sym = op === '-' ? '−' : op;
  return { text: toFa(a) + ' ' + sym + ' ' + toFa(b) + ' = ؟', answer: ans };
}

/* ---------- رابط کاربری: HUD ---------- */
function renderHearts() {
  let h = '';
  for (let i = 0; i < state.maxHearts; i++) h += (i < state.hearts) ? DROP_FULL : DROP_EMPTY;
  $('#chip-hearts').innerHTML = h;
}

function updateHud() {
  $('#hud-coins').textContent = toFa(state.coins);
  $('#hud-level').textContent = toFa(state.level);
  $('#hud-streak').textContent = toFa(state.streak);
  $('#hud-day').textContent = 'روز ' + toFa(state.day);
  $('#hud-weather-icon').innerHTML = weatherSVG(state.weather);
  $('#xp-fill').style.width = Math.min(100, state.xp / xpNeed() * 100) + '%';
  renderHearts();
}

/* ---------- باغچه‌ها ---------- */
const plotEls = [];

function buildPlots() {
  const wrap = $('#plots');
  wrap.innerHTML = '';
  for (let i = 0; i < PLOT_COUNT; i++) {
    const d = document.createElement('div');
    d.className = 'plot';
    d.addEventListener('click', () => onPlotClick(i));
    wrap.appendChild(d);
    plotEls.push(d);
  }
}

function updatePlots() {
  const t = now();
  for (let i = 0; i < PLOT_COUNT; i++) {
    const p = state.plots[i];
    const el = plotEls[i];
    el.classList.toggle('locked', !p.unlocked);
    if (!p.unlocked || !p.crop) el.classList.remove('ready', 'growing');
    let sig, html;
    if (!p.unlocked) {
      const cost = plotCost();
      sig = 'L' + cost;
      html = '<div class="lock">' + LOCK_SVG + '</div><div class="price-badge">' + toFa(cost) + '</div>';
    } else if (!p.crop) {
      sig = 'E';
      html = '<div class="plant-hint">+</div>';
    } else {
      const c = p.crop;
      const ready = t >= c.readyAt;
      const ratio = Math.min(1, (t - c.plantedAt) / c.growMs);
      const stage = ready ? 3 : (ratio < 0.25 ? 0 : (ratio < 0.6 ? 1 : 2));
      sig = 'C' + c.type + stage + (ready ? '1' : '0');
      html = '<div class="crop">' + cropSVG(c.type, stage) + '</div>';
      el.classList.toggle('ready', ready);
      el.classList.toggle('growing', !ready);
    }
    if (el.dataset.sig !== sig) {
      el.dataset.sig = sig;
      el.innerHTML = html;
    }
  }
}

function onPlotClick(i) {
  if (problemLocked) return;
  const p = state.plots[i];
  if (!p.unlocked) {
    const cost = plotCost();
    if (state.coins >= cost) {
      state.coins -= cost;
      p.unlocked = true;
      AudioSys.S.coin();
      showToast('باغچهٔ تازه باز شد!');
      updateHud(); updatePlots(); save(); checkAchievements();
    } else {
      showToast('برای این باغچه ' + toFa(cost) + ' سکه لازم داری');
    }
    return;
  }
  if (state.hearts <= 0) { openSummary(); return; }
  if (!p.crop) { openProblem(i); return; }
  if (now() >= p.crop.readyAt) harvest(i);
  else showToast('محصول هنوز در حال رشد است...');
}

/* ---------- مودال مسئله ---------- */
let pendingPlot = null, pendingProblem = null, problemTimerId = null;
let problemLocked = false, inputBuffer = '';

function openProblem(i) {
  if (problemLocked) return;
  if (state.hearts <= 0) { openSummary(); return; }
  pendingPlot = i;
  pendingProblem = genProblem(state.level);
  inputBuffer = '';
  $('#problem-text').textContent = pendingProblem.text;
  const fb = $('#problem-feedback');
  fb.textContent = '';
  fb.className = 'problem-feedback';
  renderAnswer();
  show($('#modal-problem'));
  startTimer();
}

function startTimer() {
  const secs = Math.max(8, 16 - state.level) * WEATHERS[state.weather].time;
  const fill = $('#problem-timer');
  fill.style.transition = 'none';
  fill.style.width = '100%';
  void fill.offsetWidth;
  fill.style.transition = 'width ' + secs + 's linear';
  fill.style.width = '0%';
  clearTimeout(problemTimerId);
  problemTimerId = setTimeout(() => {
    if (problemLocked || !pendingProblem) return;
    onWrong('وقت تمام شد! پاسخ درست: ' + toFa(pendingProblem.answer));
  }, secs * 1000);
}

function renderAnswer() {
  $('#answer-display').textContent = inputBuffer === '' ? '؟' : toFa(inputBuffer);
}

function addDigit(d) {
  if (problemLocked || !pendingProblem) return;
  if (inputBuffer.length < 3) { inputBuffer += d; renderAnswer(); }
}

function submitAnswer() {
  if (problemLocked || !pendingProblem) return;
  if (inputBuffer === '') {
    const ad = $('#answer-display');
    ad.classList.add('shake');
    setTimeout(() => ad.classList.remove('shake'), 380);
    return;
  }
  clearTimeout(problemTimerId);
  const val = parseInt(faToEn(inputBuffer), 10);
  if (val === pendingProblem.answer) onCorrect();
  else onWrong('پاسخ درست: ' + toFa(pendingProblem.answer));
}

function onCorrect() {
  problemLocked = true;
  const fb = $('#problem-feedback');
  fb.textContent = 'آفرین! درست جواب دادی';
  fb.className = 'problem-feedback good';
  AudioSys.S.correct();
  state.stats.correct++;
  state.streak++;
  if (state.streak > state.bestStreak) state.bestStreak = state.streak;
  const tier = tierForLevel(state.level);
  gainXp(tier * 2 + (state.streak >= 5 ? 1 : 0));
  const type = pickCrop(tier);
  const growMs = Math.round(CROPS[type].growMs * WEATHERS[state.weather].grow * (state.decor.well ? 0.9 : 1));
  state.plots[pendingPlot].crop = { type: type, plantedAt: now(), readyAt: now() + growMs, growMs: growMs, bonus: bonusMult() };
  AudioSys.S.plant();
  checkAchievements();
  save(); updateHud(); updatePlots();
  closeProblem(700);
}

function onWrong(msg) {
  problemLocked = true;
  const fb = $('#problem-feedback');
  fb.textContent = msg;
  fb.className = 'problem-feedback bad';
  AudioSys.S.wrong();
  state.stats.wrong++;
  state.streak = 0;
  state.hearts--;
  save(); updateHud();
  closeProblem(1300);
  if (state.hearts <= 0) setTimeout(openSummary, 1500);
}

function closeProblem(delay) {
  clearTimeout(problemTimerId);
  setTimeout(() => {
    hide($('#modal-problem'));
    pendingPlot = null;
    pendingProblem = null;
    problemLocked = false;
    inputBuffer = '';
  }, delay);
}

function cancelProblem() {
  if (problemLocked) return;
  AudioSys.S.click();
  clearTimeout(problemTimerId);
  hide($('#modal-problem'));
  pendingPlot = null;
  pendingProblem = null;
  inputBuffer = '';
}

/* ---------- برداشت، سکه و روز ---------- */
function harvest(i) {
  const p = state.plots[i];
  if (!p.crop) return;
  const c = p.crop;
  const gain = Math.max(1, Math.round(CROPS[c.type].value * c.bonus));
  state.coins += gain;
  state.stats.harvested++;
  state.harvests++;
  state.todayHarvests++;
  p.crop = null;
  AudioSys.S.harvest();
  setTimeout(() => AudioSys.S.coin(), 260);
  coinFly(i, gain);
  updateHud(); updatePlots(); save();
  checkAchievements();
  if (state.todayHarvests % HARVESTS_PER_DAY === 0) setTimeout(newDay, 650);
}

function newDay() {
  state.day++;
  state.todayHarvests = 0;
  const r = rand(100);
  state.weather = r < 50 ? 'sun' : (r < 80 ? 'rain' : 'wind');
  state.hearts = state.maxHearts;
  showToast('روز ' + toFa(state.day) + ' شروع شد — هوا: ' + WEATHERS[state.weather].name);
  updateHud(); save();
}

/* ---------- XP و مرحله ---------- */
function gainXp(n) {
  state.xp += n;
  let leveled = false;
  while (state.xp >= xpNeed()) {
    state.xp -= xpNeed();
    state.level++;
    leveled = true;
  }
  if (leveled) celebrate();
}

function celebrate() {
  confetti();
  AudioSys.S.levelup();
  showToast('آفرین! به مرحلهٔ ' + toFa(state.level) + ' رسیدی', 'gold');
  if (state.level % 3 === 0 && state.maxHearts < 7) {
    state.maxHearts++;
    state.hearts = state.maxHearts;
    setTimeout(() => showToast('یک آب‌پاش تازه اضافه شد!', 'gold'), 2700);
  }
  checkAchievements();
}

/* ---------- دستاوردها ---------- */
function checkAchievements() {
  const cond = {
    first_harvest: state.stats.harvested >= 1,
    harvest_10: state.stats.harvested >= 10,
    streak_10: state.bestStreak >= 10,
    level_5: state.level >= 5,
    coins_100: state.coins >= 100,
    farm_full: unlockedCount() >= PLOT_COUNT
  };
  for (const id in cond) {
    if (cond[id] && !state.achievements[id]) {
      state.achievements[id] = true;
      setTimeout(() => {
        showToast('دستاورد تازه: ' + ACHIEVEMENTS[id].name, 'gold');
        AudioSys.S.ach();
      }, 500);
    }
  }
}

/* ---------- افکت‌ها ---------- */
function coinFly(plotIndex, gain) {
  const src = plotEls[plotIndex].getBoundingClientRect();
  const dst = $('#chip-coins').getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'coin-fly';
  el.innerHTML = COIN_SVG + '<span>+' + toFa(gain) + '</span>';
  $('#coin-layer').appendChild(el);
  const w = el.offsetWidth || 60;
  const h = el.offsetHeight || 30;
  el.style.left = (src.left + src.width / 2 - w / 2) + 'px';
  el.style.top = (src.top + src.height / 2 - h / 2) + 'px';
  const dx = (dst.left + dst.width / 2) - (src.left + src.width / 2);
  const dy = (dst.top + dst.height / 2) - (src.top + src.height / 2);
  const anim = el.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.45)', opacity: .25 }
  ], { duration: 750, easing: 'cubic-bezier(.35,-.25,.65,1)' });
  anim.onfinish = () => el.remove();
}

function confetti() {
  const colors = ['#ef5350', '#ffca28', '#66bb6a', '#42a5f5', '#ab47bc', '#ff8a65'];
  const layer = $('#confetti-layer');
  for (let i = 0; i < 36; i++) {
    const p = document.createElement('div');
    p.className = 'confetti';
    p.style.left = (Math.random() * 100) + 'vw';
    p.style.background = colors[rand(colors.length)];
    const sz = 6 + Math.random() * 8;
    p.style.width = sz + 'px';
    p.style.height = sz + 'px';
    p.style.animationDuration = (2 + Math.random() * 1.4) + 's';
    p.style.animationDelay = (Math.random() * 0.4) + 's';
    layer.appendChild(p);
    setTimeout(() => p.remove(), 3800);
  }
}

let toastTimer = null;
function showToast(msg, cls) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('gold');
  if (cls === 'gold') t.classList.add('gold');
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- فروشگاه و حیاط ---------- */
function renderDecor() {
  let h = '<div class="yard-item barn">' + DECOR_SVGS.barn + '</div>';
  if (state.decor.windmill) h += '<div class="yard-item">' + DECOR_SVGS.windmill + '</div>';
  if (state.decor.scarecrow) h += '<div class="yard-item">' + DECOR_SVGS.scarecrow + '</div>';
  if (state.decor.well) h += '<div class="yard-item">' + DECOR_SVGS.well + '</div>';
  $('#yard').innerHTML = h;
}

function renderShop() {
  $('#shop-coins').textContent = toFa(state.coins);
  const wrap = $('#shop-items');
  wrap.innerHTML = '';
  for (const id in DECOR) {
    const d = DECOR[id];
    const owned = state.decor[id];
    const row = document.createElement('div');
    row.className = 'shop-item' + (owned ? ' owned' : '');
    const label = owned ? 'خریداری شده' : toFa(d.price);
    row.innerHTML =
      '<div class="shop-icon">' + DECOR_SVGS[id] + '</div>' +
      '<div class="shop-info"><div class="shop-name">' + d.name + '</div>' +
      '<div class="shop-perk">' + d.perk + '</div></div>' +
      '<button class="btn shop-buy" data-item="' + id + '"' + (owned ? ' disabled' : '') + '>' +
      (owned ? label : COIN_SVG + '<span>' + label + '</span>') + '</button>';
    wrap.appendChild(row);
  }
}

/* ---------- پایان روز ---------- */
function openSummary() {
  $('#sum-correct').textContent = toFa(state.stats.correct);
  $('#sum-wrong').textContent = toFa(state.stats.wrong);
  $('#sum-harvest').textContent = toFa(state.stats.harvested);
  $('#sum-coins').textContent = toFa(state.coins);
  $('#sum-level').textContent = toFa(state.level);
  $('#btn-refill').disabled = state.coins < 10;
  show($('#modal-summary'));
}

/* ---------- صفحهٔ شروع ---------- */
function updateStartStats() {
  const hasSave = state.stats.correct > 0 || state.stats.harvested > 0;
  $('#btn-start').textContent = hasSave ? 'ادامهٔ بازی' : 'شروع بازی';
  const box = $('#start-stats');
  if (hasSave) {
    box.innerHTML =
      '<span>مرحلهٔ ' + toFa(state.level) + '</span>' +
      '<span>' + toFa(state.coins) + ' سکه</span>' +
      '<span>' + toFa(state.stats.harvested) + ' برداشت</span>' +
      '<span>بهترین زنجیره: ' + toFa(state.bestStreak) + '</span>';
    box.style.display = 'flex';
  } else {
    box.style.display = 'none';
  }
}

/* ---------- کمکی‌های مودال ---------- */
function show(el) { el.classList.remove('hidden'); }
function hide(el) { el.classList.add('hidden'); }

/* ---------- اتصال رویدادها ---------- */
function bindEvents() {
  $('#btn-start').addEventListener('click', () => {
    AudioSys.ensure();
    if (state.settings.music) AudioSys.startMusic();
    AudioSys.S.click();
    hide($('#start-screen'));
    show($('#game-screen'));
  });

  ['btn-help', 'btn-help-start'].forEach(id =>
    $('#' + id).addEventListener('click', () => { AudioSys.S.click(); show($('#modal-help')); }));
  ['btn-settings', 'btn-settings-start'].forEach(id =>
    $('#' + id).addEventListener('click', () => { AudioSys.S.click(); show($('#modal-settings')); }));

  $('#btn-shop').addEventListener('click', () => { AudioSys.S.click(); renderShop(); show($('#modal-shop')); });

  $$('.btn-close-modal').forEach(b =>
    b.addEventListener('click', () => { AudioSys.S.click(); hide(b.closest('.modal-overlay')); }));

  $$('.modal-overlay').forEach(ov => {
    ov.addEventListener('click', e => {
      if (e.target !== ov) return;
      if (ov.id === 'modal-problem' || ov.id === 'modal-summary') return;
      hide(ov);
    });
  });

  $$('.key[data-k]').forEach(k =>
    k.addEventListener('click', () => { AudioSys.S.click(); addDigit(k.dataset.k); }));
  $('#btn-clear').addEventListener('click', () => {
    if (problemLocked) return;
    AudioSys.S.click();
    inputBuffer = inputBuffer.slice(0, -1);
    renderAnswer();
  });
  $('#btn-submit').addEventListener('click', submitAnswer);
  $('#btn-cancel-problem').addEventListener('click', cancelProblem);

  $('#shop-items').addEventListener('click', e => {
    const btn = e.target.closest('.shop-buy');
    if (!btn || btn.disabled) return;
    const id = btn.dataset.item;
    const d = DECOR[id];
    if (state.decor[id]) return;
    if (state.coins < d.price) { showToast('سکهٔ کافی نداری'); return; }
    state.coins -= d.price;
    state.decor[id] = true;
    AudioSys.S.coin();
    renderDecor(); renderShop(); updateHud(); save();
    showToast(d.name + ' به مزرعه اضافه شد!');
  });

  $('#chk-sound').addEventListener('change', e => {
    state.settings.sound = e.target.checked;
    AudioSys.setSfx(state.settings.sound);
    save();
  });
  $('#chk-music').addEventListener('change', e => {
    state.settings.music = e.target.checked;
    AudioSys.ensure();
    AudioSys.setMusic(state.settings.music);
    save();
  });

  let resetArmed = false, resetTimer = null;
  $('#btn-reset').addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      $('#btn-reset').textContent = 'مطمئنی؟ دوباره کلیک کن';
      resetTimer = setTimeout(() => {
        resetArmed = false;
        $('#btn-reset').textContent = 'پاک کردن کل پیشرفت';
      }, 3000);
    } else {
      clearTimeout(resetTimer);
      localStorage.removeItem(SAVE_KEY);
      location.reload();
    }
  });

  $('#btn-refill').addEventListener('click', () => {
    if (state.coins < 10) return;
    state.coins -= 10;
    state.hearts = state.maxHearts;
    hide($('#modal-summary'));
    updateHud(); save();
    AudioSys.S.coin();
    showToast('آب‌پاش‌ها پُر شدند! ادامه بده');
  });
  $('#btn-restart-day').addEventListener('click', () => {
    state.hearts = state.maxHearts;
    state.streak = 0;
    hide($('#modal-summary'));
    updateHud(); save();
    AudioSys.S.click();
    showToast('روز تازه‌ای شروع شد!');
  });

  document.addEventListener('keydown', e => {
    const problemOpen = !$('#modal-problem').classList.contains('hidden');
    if (problemOpen) {
      const ch = faToEn(e.key);
      if (/^[0-9]$/.test(ch)) { addDigit(ch); e.preventDefault(); return; }
      if (e.key === 'Backspace') { inputBuffer = inputBuffer.slice(0, -1); renderAnswer(); e.preventDefault(); return; }
      if (e.key === 'Enter') { submitAnswer(); e.preventDefault(); return; }
      if (e.key === 'Escape') { cancelProblem(); }
      return;
    }
    if (e.key === 'Escape') {
      ['#modal-summary', '#modal-shop', '#modal-help', '#modal-settings'].forEach(id => hide($(id)));
    }
  });
}

/* ---------- راه‌اندازی ---------- */
function init() {
  buildPlots();
  renderDecor();
  $('#chk-sound').checked = state.settings.sound;
  $('#chk-music').checked = state.settings.music;
  AudioSys.setSfx(state.settings.sound);
  bindEvents();
  updateHud();
  updatePlots();
  updateStartStats();
  setInterval(updatePlots, 300);
}

init();
