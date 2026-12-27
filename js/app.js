import { BALL_COLORS, CUES, TRICK_LEVELS } from './data.js';
import { audio } from './audio.js';
import { BilliardsEngine, TABLE } from './physics.js';
import { BilliardsRenderer } from './renderer.js';

const STORAGE_KEY = 'tw_neon_billiards_v1';

function loadState() {
  const def = {
    cueId: 'classic',
    totalWins: 0,
    clearedTricks: [],
    muted: false
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    return { ...def, ...p, clearedTricks: Array.isArray(p.clearedTricks) ? p.clearedTricks : [] };
  } catch (_) {
    return def;
  }
}

const state = loadState();
const saveState = () => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
};

// DOM
const canvas = document.getElementById('pool-canvas');
const winsCountEl = document.getElementById('wins-count');
const trickProgressEl = document.getElementById('trick-progress');
const btnMute = document.getElementById('btn-mute');
const turnBadgeEl = document.getElementById('turn-badge');
const suitInfoEl = document.getElementById('suit-info');
const btnResetTable = document.getElementById('btn-reset-table');
const trickBar = document.getElementById('trick-bar');
const trickTitleEl = document.getElementById('trick-title');
const trickShotsEl = document.getElementById('trick-shots');
const btnPrevLv = document.getElementById('btn-prev-lv');
const btnNextLv = document.getElementById('btn-next-lv');

const powerSlider = document.getElementById('power-slider');
const powerPctEl = document.getElementById('power-pct');
const btnAngleLeft = document.getElementById('btn-angle-left');
const btnAngleRight = document.getElementById('btn-angle-right');
const btnShoot = document.getElementById('btn-shoot');
const spinPad = document.getElementById('spin-pad');
const spinDot = document.getElementById('spin-dot');
const spinLabel = document.getElementById('spin-label');
const btnSpinReset = document.getElementById('btn-spin-reset');
const eventBar = document.getElementById('event-bar');
const cueRackEl = document.getElementById('cue-rack');
const ballsTrayEl = document.getElementById('balls-tray');

const overModal = document.getElementById('over-modal');
const overBadge = document.getElementById('over-badge');
const overTitle = document.getElementById('over-title');
const overDesc = document.getElementById('over-desc');
const btnOverNext = document.getElementById('btn-over-next');
const btnOverRetry = document.getElementById('btn-over-retry');
const toastEl = document.getElementById('toast');

let toastT = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (toastEl.hidden = true), 2400);
}

const getCue = () => CUES.find((c) => c.id === state.cueId) || CUES[0];
const getUnlockScore = () => state.totalWins + state.clearedTricks.length;

audio.setMuted(state.muted);
const renderer = new BilliardsRenderer(canvas);
const engine = new BilliardsEngine({
  onCueStrike: (pwr) => audio.cueStrike(pwr),
  onBallClack: (spd) => audio.ballClack(spd),
  onRailThud: (spd) => audio.railThud(spd),
  onPocket: () => audio.pocketDrop(),
  onFoul: () => audio.foul(),
  onStateChange: () => updateUI(),
  onMatchEnd: (res) => {
    const prevUnlocked = CUES.filter((c) => getUnlockScore() >= c.unlockWins).length;
    if (res.win) {
      audio.winFanfare();
      if (res.mode === 'trick') {
        if (!state.clearedTricks.includes(res.level)) state.clearedTricks.push(res.level);
      } else {
        state.totalWins += 1;
      }
      saveState();
      const nowUnlocked = CUES.filter((c) => getUnlockScore() >= c.unlockWins).length;
      if (nowUnlocked > prevUnlocked) {
        const nc = CUES[nowUnlocked - 1];
        showToast(`🔓 解鎖新球桿「${nc.emoji} ${nc.name}」！快到球桿架裝備！`);
      }
    } else {
      audio.foul();
    }
    updateUI();
    openOverModal(res);
  }
});
window.__POOL_APP__ = { engine, state };

function renderCueRack() {
  cueRackEl.innerHTML = '';
  const score = getUnlockScore();
  for (const c of CUES) {
    const unlocked = score >= c.unlockWins;
    const eq = state.cueId === c.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cue-card${eq ? ' equipped' : ''}${!unlocked ? ' locked' : ''}`;
    btn.innerHTML = `
      <div class="cue-top">
        <span>${c.emoji} ${c.name}</span>
        <span>${eq ? '★使用中' : unlocked ? '可裝備' : `🔒${c.unlockWins}勝`}</span>
      </div>
      <div class="cue-bar-preview" style="background:linear-gradient(90deg, ${c.butt} 0%, ${c.butt} 45%, ${c.accent} 48%, ${c.shaft} 52%, ${c.shaft} 100%)"></div>
      <div class="cue-meta">延長瞄準 ×${c.guideBonus.toFixed(2)} • ${c.desc}</div>
    `;
    btn.addEventListener('click', () => {
      if (!unlocked) {
        showToast(`🔒 累計勝場或花式通關達 ${c.unlockWins} 次即可解鎖！`);
        return;
      }
      state.cueId = c.id;
      saveState();
      renderCueRack();
      audio.cueStrike(0.4);
      showToast(`🎱 已換上「${c.emoji} ${c.name}」！`);
    });
    cueRackEl.appendChild(btn);
  }
}

function renderBallsTray() {
  ballsTrayEl.innerHTML = '';
  const objs = engine.balls.filter((b) => b.n !== 0).sort((a, b) => a.n - b.n);
  for (const b of objs) {
    const chip = document.createElement('span');
    chip.className = `ball-chip${b.potted ? ' potted' : ''}`;
    const col = BALL_COLORS[b.n];
    chip.style.background = b.n >= 9 ? `linear-gradient(180deg,#fff 22%,${col} 22%,${col} 78%,#fff 78%)` : col;
    chip.style.color = b.n === 8 || b.n === 2 || b.n === 4 || b.n === 7 ? '#fff' : '#0f172a';
    chip.textContent = String(b.n);
    ballsTrayEl.appendChild(chip);
  }
}

function updateSpinUI() {
  const sx = engine.spinX;
  const sy = engine.spinY;
  spinDot.style.left = `${50 + sx * 36}%`;
  spinDot.style.top = `${50 - sy * 36}%`; // +sy is top (推桿)
  if (Math.hypot(sx, sy) < 0.15) {
    spinLabel.textContent = '正中定桿';
  } else {
    const vTxt = sy > 0.22 ? '推桿(跟球)' : sy < -0.22 ? '拉桿(縮球)' : '';
    const hTxt = sx > 0.22 ? '右塞' : sx < -0.22 ? '左塞' : '';
    spinLabel.textContent = [vTxt, hTxt].filter(Boolean).join(' + ') || '微調旋轉';
  }
}

function updateUI() {
  winsCountEl.textContent = `${state.totalWins} 勝`;
  trickProgressEl.textContent = `${state.clearedTricks.length} / ${TRICK_LEVELS.length}`;
  btnMute.textContent = state.muted ? '🔇' : '🔊';

  trickBar.hidden = engine.mode !== 'trick';
  if (engine.mode === 'trick') {
    const lv = TRICK_LEVELS[engine.trickLevelIdx];
    turnBadgeEl.textContent = `⭐ 花式第 ${lv.id} 關`;
    suitInfoEl.textContent = `目標：清光檯面所有球`;
    trickTitleEl.textContent = lv.name;
    trickShotsEl.textContent = `剩餘 ${engine.shotsRemaining} 桿`;
  } else {
    turnBadgeEl.textContent =
      engine.turn === 1 ? '🎱 1P 出桿回合' : engine.mode === 'ai' ? '🤖 AI 球王思考中…' : '🎱 2P 出桿回合';
    const s1 = engine.playerSuit[1];
    const s2 = engine.playerSuit[2];
    suitInfoEl.textContent = s1
      ? `1P:${s1 === 'solid' ? '全色(1-7)' : '花色(9-15)'} • ${engine.mode === 'ai' ? 'AI' : '2P'}:${s2 === 'solid' ? '全色' : '花色'}`
      : '開放球桌 • 先進球決定花色';
  }

  eventBar.textContent = engine.lastEventMsg;
  powerPctEl.textContent = `${Math.round(engine.power * 100)}%`;
  powerSlider.value = String(Math.round(engine.power * 100));
  updateSpinUI();
  renderCueRack();
  renderBallsTray();
}

function openOverModal(res) {
  overModal.hidden = false;
  if (res.mode === 'trick') {
    overBadge.textContent = res.win ? `⭐ 第 ${res.level} 關清台成功！` : `😅 第 ${res.level} 關桿數用盡`;
    overTitle.textContent = res.win ? '太神啦！精準一桿清台！' : '差一點點就能清台！';
    overDesc.textContent = res.win
      ? `目前花式通關進度 ${state.clearedTricks.length} / ${TRICK_LEVELS.length} 關！`
      : '試著微調下塞角度或力道，再挑戰一次吧！';
    btnOverNext.hidden = !(res.win && engine.trickLevelIdx < TRICK_LEVELS.length - 1);
  } else {
    btnOverNext.hidden = true;
    overBadge.textContent = res.win ? '🏆 撞球館新球王誕生！' : '🤖 本局惜敗！';
    overTitle.textContent =
      res.mode === 'pvp' ? `🎉 恭喜 ${res.winner}P 奪得勝利！` : res.win ? '恭喜擊敗霓虹球王 AI！' : 'AI 球王險勝一局！';
    overDesc.textContent = res.reason || '再來一局展現你的神準下塞吧！';
  }
}

// Canvas Pointer Controls: Aim directly + Pull back to shoot!
let isDragging = false;
let dragPullPower = null;

function canvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * TABLE.W,
    y: ((e.clientY - rect.top) / rect.height) * TABLE.H
  };
}

canvas.addEventListener('pointerdown', (e) => {
  if (engine.phase !== 'AIM') return;
  const pt = canvasCoords(e);
  if (engine.ballInHand) {
    engine.placeCueBall(pt.x, pt.y);
    return;
  }
  isDragging = true;
  const cue = engine.getCueBall();
  if (cue) {
    engine.aimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!isDragging || engine.phase !== 'AIM' || engine.ballInHand) return;
  const pt = canvasCoords(e);
  const cue = engine.getCueBall();
  if (cue) {
    engine.aimAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
  }
});

window.addEventListener('pointerup', () => {
  isDragging = false;
  dragPullPower = null;
});

// Buttons & Controls
document.querySelectorAll('#mode-tabs .mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#mode-tabs .mode-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    overModal.hidden = true;
    engine.setupMatch(btn.dataset.mode, engine.trickLevelIdx);
  });
});

powerSlider.addEventListener('input', () => {
  engine.power = Number(powerSlider.value) / 100;
  powerPctEl.textContent = `${powerSlider.value}%`;
});

btnAngleLeft.addEventListener('click', () => {
  if (engine.phase === 'AIM') engine.aimAngle -= 0.025;
});
btnAngleRight.addEventListener('click', () => {
  if (engine.phase === 'AIM') engine.aimAngle += 0.025;
});

btnShoot.addEventListener('click', () => {
  if (engine.ballInHand) {
    showToast('✋ 請先點擊球桌任意空位擺放母球喔！');
    return;
  }
  engine.shoot();
});

btnResetTable.addEventListener('click', () => {
  overModal.hidden = true;
  engine.setupMatch(engine.mode, engine.trickLevelIdx);
  showToast('🔄 球桌已重新排好開球陣型！');
});

btnPrevLv.addEventListener('click', () => {
  const next = (engine.trickLevelIdx - 1 + TRICK_LEVELS.length) % TRICK_LEVELS.length;
  overModal.hidden = true;
  engine.setupMatch('trick', next);
});

btnNextLv.addEventListener('click', () => {
  const next = (engine.trickLevelIdx + 1) % TRICK_LEVELS.length;
  overModal.hidden = true;
  engine.setupMatch('trick', next);
});

btnOverNext.addEventListener('click', () => {
  overModal.hidden = true;
  engine.setupMatch('trick', (engine.trickLevelIdx + 1) % TRICK_LEVELS.length);
});

btnOverRetry.addEventListener('click', () => {
  overModal.hidden = true;
  engine.setupMatch(engine.mode, engine.trickLevelIdx);
});

spinPad.addEventListener('click', (e) => {
  const rect = spinPad.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width - 0.5) * 2.2;
  const sy = -(((e.clientY - rect.top) / rect.height - 0.5) * 2.2);
  engine.setSpin(sx, sy);
  updateSpinUI();
});

btnSpinReset.addEventListener('click', () => {
  engine.setSpin(0, 0);
  updateSpinUI();
});

btnMute.addEventListener('click', () => {
  state.muted = !state.muted;
  audio.setMuted(state.muted);
  saveState();
  updateUI();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    if (engine.phase === 'AIM') engine.aimAngle -= 0.03;
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    if (engine.phase === 'AIM') engine.aimAngle += 0.03;
  } else if (e.key === ' ') {
    e.preventDefault();
    if (overModal.hidden && engine.phase === 'AIM' && !engine.ballInHand) engine.shoot();
  }
});

// 60fps loop
let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.033, (ts - lastTs) / 1000);
  lastTs = ts;
  engine.step(dt);
  renderer.render(engine, getCue(), dt, dragPullPower);
  requestAnimationFrame(loop);
}

updateUI();
requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
