import { TRICK_LEVELS } from './data.js';

export const TABLE = {
  W: 760,
  H: 440,
  LEFT: 48,
  RIGHT: 712,
  TOP: 48,
  BOTTOM: 392,
  BALL_R: 11.5,
  POCKET_R: 22,
  POCKETS: [
    { x: 48, y: 48 },
    { x: 380, y: 42 },
    { x: 712, y: 48 },
    { x: 48, y: 392 },
    { x: 380, y: 398 },
    { x: 712, y: 392 }
  ]
};

export class BilliardsEngine {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.mode = 'ai'; // ai | pvp | trick
    this.trickLevelIdx = 0;

    this.balls = [];
    this.aimAngle = 0;
    this.power = 0.65; // 0.1 .. 1.0
    this.spinX = 0; // -1 left .. +1 right English
    this.spinY = 0; // -1 backspin .. +1 topspin

    // Match state
    this.turn = 1; // 1 (player 1) | 2 (AI or player 2)
    this.playerSuit = { 1: null, 2: null }; // 'solid' | 'stripe'
    this.shotsRemaining = 0; // trick mode
    this.ballInHand = false;
    this.phase = 'AIM'; // AIM | MOVING | AI_THINK | OVER
    this.aiTimer = 0;
    this.shotPotted = [];
    this.cueFirstHit = false;
    this.cueSpinY = 0;
    this.cueSpinX = 0;
    this.particles = [];
    this.lastEventMsg = '瞄準目標球，拉動出桿！';

    this.setupMatch('ai', 0, true);
  }

  setupMatch(mode = this.mode, trickIdx = this.trickLevelIdx, silent = false) {
    this.mode = mode;
    this.trickLevelIdx = trickIdx;
    this.turn = 1;
    this.playerSuit = { 1: null, 2: null };
    this.ballInHand = false;
    this.phase = 'AIM';
    this.shotPotted = [];
    this.particles = [];
    this.spinX = 0;
    this.spinY = 0;
    this.power = 0.68;

    if (mode === 'trick') {
      const lv = TRICK_LEVELS[trickIdx % TRICK_LEVELS.length];
      this.shotsRemaining = lv.shotsLimit;
      this.balls = [
        this.makeBall(0, lv.cue.x, lv.cue.y),
        ...lv.balls.map((b) => this.makeBall(b.n, b.x, b.y))
      ];
      // Pre-aim directly toward first object ball!
      if (lv.balls.length > 0) {
        this.aimAngle = Math.atan2(lv.balls[0].y - lv.cue.y, lv.balls[0].x - lv.cue.x);
      }
      this.lastEventMsg = lv.tip;
    } else {
      this.rackEightBall();
      this.aimAngle = 0;
      this.lastEventMsg = mode === 'ai' ? '🎱 開球！先打進一顆決定花色（全色 1-7 或花色 9-15）' : '👥 雙人對戰！1P 先開球！';
    }
    if (!silent) this.cb.onStateChange?.();
  }

  makeBall(n, x, y) {
    return { n, x, y, vx: 0, vy: 0, potted: false };
  }

  rackEightBall() {
    this.balls = [this.makeBall(0, 212, 220)];
    // Standard 15-ball triangle rack with 8-ball in the exact center
    const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
    const startX = 524;
    const startY = 220;
    const d = TABLE.BALL_R * 2 + 0.6;
    const rowDx = d * 0.875;
    let idx = 0;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col <= row; col++) {
        const bx = startX + row * rowDx;
        const by = startY + (col - row / 2) * d;
        this.balls.push(this.makeBall(order[idx++], bx, by));
      }
    }
  }

  getCueBall() {
    return this.balls.find((b) => b.n === 0);
  }

  setSpin(sx, sy) {
    const len = Math.hypot(sx, sy);
    if (len > 1) {
      this.spinX = sx / len;
      this.spinY = sy / len;
    } else {
      this.spinX = sx;
      this.spinY = sy;
    }
  }

  placeCueBall(x, y) {
    if (!this.ballInHand || this.phase !== 'AIM') return false;
    const r = TABLE.BALL_R + 2;
    const cx = Math.max(TABLE.LEFT + r, Math.min(TABLE.RIGHT - r, x));
    const cy = Math.max(TABLE.TOP + r, Math.min(TABLE.BOTTOM - r, y));
    // Ensure not overlapping any active ball
    for (const b of this.balls) {
      if (b.n === 0 || b.potted) continue;
      if (Math.hypot(b.x - cx, b.y - cy) < TABLE.BALL_R * 2.15) return false;
    }
    const cue = this.getCueBall();
    cue.x = cx;
    cue.y = cy;
    cue.vx = 0;
    cue.vy = 0;
    cue.potted = false;
    this.ballInHand = false;
    this.lastEventMsg = '✅ 母球已擺放！請瞄準出桿！';
    this.cb.onStateChange?.();
    return true;
  }

  shoot(powerOverride = null) {
    if (this.phase !== 'AIM' || this.ballInHand) return false;
    const cue = this.getCueBall();
    if (!cue || cue.potted) return false;
    const pwr = Math.max(0.14, Math.min(1.0, powerOverride ?? this.power));
    const speed = 260 + pwr * 790;
    cue.vx = Math.cos(this.aimAngle) * speed;
    cue.vy = Math.sin(this.aimAngle) * speed;
    this.cueSpinX = this.spinX;
    this.cueSpinY = this.spinY;
    this.cueFirstHit = false;
    this.shotPotted = [];
    if (this.mode === 'trick') {
      this.shotsRemaining = Math.max(0, this.shotsRemaining - 1);
    }
    this.phase = 'MOVING';
    this.cb.onCueStrike?.(pwr);
    this.cb.onStateChange?.();
    return true;
  }

  // Raycast helper for crisp Ghost-Ball aiming guide
  computeAimGuide(guideScale = 1.0) {
    const cue = this.getCueBall();
    if (!cue || cue.potted) return null;
    const dx = Math.cos(this.aimAngle);
    const dy = Math.sin(this.aimAngle);
    const R = TABLE.BALL_R;
    let bestT = 9999;
    let hitBall = null;

    // 1. Check rail wall distance
    const maxRailX = dx > 0 ? (TABLE.RIGHT - R - cue.x) / dx : dx < 0 ? (TABLE.LEFT + R - cue.x) / dx : 9999;
    const maxRailY = dy > 0 ? (TABLE.BOTTOM - R - cue.y) / dy : dy < 0 ? (TABLE.TOP + R - cue.y) / dy : 9999;
    bestT = Math.min(maxRailX, maxRailY);

    // 2. Check ball intersection (sphere-ray with radius 2R)
    const hitDist = R * 2;
    for (const b of this.balls) {
      if (b.n === 0 || b.potted) continue;
      const ocx = b.x - cue.x;
      const ocy = b.y - cue.y;
      const proj = ocx * dx + ocy * dy;
      if (proj <= 0) continue;
      const perpSq = ocx * ocx + ocy * ocy - proj * proj;
      if (perpSq < hitDist * hitDist) {
        const thc = Math.sqrt(hitDist * hitDist - perpSq);
        const t = proj - thc;
        if (t > 0 && t < bestT) {
          bestT = t;
          hitBall = b;
        }
      }
    }

    const gx = cue.x + dx * bestT;
    const gy = cue.y + dy * bestT;
    let targetLine = null;
    if (hitBall) {
      const nx = hitBall.x - gx;
      const ny = hitBall.y - gy;
      const nlen = Math.hypot(nx, ny) || 1;
      const len = 110 * guideScale;
      targetLine = {
        x1: hitBall.x,
        y1: hitBall.y,
        x2: hitBall.x + (nx / nlen) * len,
        y2: hitBall.y + (ny / nlen) * len
      };
    }

    return { startX: cue.x, startY: cue.y, gx, gy, hitBall, targetLine };
  }

  spawnPocketBurst(x, y, color = '#fde047') {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 110;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: 0.55, maxLife: 0.55 });
    }
  }

  step(dt) {
    const cdt = Math.min(0.033, Math.max(0.001, dt));

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * cdt;
      pt.y += pt.vy * cdt;
      pt.life -= cdt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    if (this.phase === 'AI_THINK') {
      this.aiTimer -= cdt;
      if (this.aiTimer <= 0) {
        this.executeAIShot();
      }
      return;
    }

    if (this.phase !== 'MOVING') return;

    const SUBSTEPS = 8;
    const sdt = cdt / SUBSTEPS;
    const R = TABLE.BALL_R;
    let maxClackThisFrame = 0;
    let maxRailThisFrame = 0;

    for (let step = 0; step < SUBSTEPS; step++) {
      // 1. Move & pocket checks
      for (const b of this.balls) {
        if (b.potted) continue;
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;

        // Cloth rolling friction
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 0.01) {
          const decel = Math.min(spd, (148 + spd * 0.48) * sdt);
          const factor = (spd - decel) / spd;
          b.vx *= factor;
          b.vy *= factor;
        } else {
          b.vx = 0;
          b.vy = 0;
        }

        // Check pocket capture BEFORE rail bounce!
        let pocketed = false;
        for (const pk of TABLE.POCKETS) {
          if (Math.hypot(b.x - pk.x, b.y - pk.y) < TABLE.POCKET_R) {
            b.potted = true;
            b.vx = 0;
            b.vy = 0;
            this.shotPotted.push(b.n);
            this.spawnPocketBurst(pk.x, pk.y, b.n === 0 ? '#fb7185' : '#fde047');
            this.cb.onPocket?.(b.n);
            pocketed = true;
            break;
          }
        }
        if (pocketed) continue;

        // Rail cushion collisions (skip right next to pocket mouths)
        const nearPocket = TABLE.POCKETS.some((pk) => Math.hypot(b.x - pk.x, b.y - pk.y) < TABLE.POCKET_R + 10);
        if (!nearPocket) {
          if (b.x - R < TABLE.LEFT) {
            b.x = TABLE.LEFT + R;
            maxRailThisFrame = Math.max(maxRailThisFrame, Math.abs(b.vx));
            b.vx = Math.abs(b.vx) * 0.82;
            if (b.n === 0 && Math.abs(this.cueSpinX) > 0.1) {
              b.vy += this.cueSpinX * 95;
              this.cueSpinX *= 0.45;
            }
          } else if (b.x + R > TABLE.RIGHT) {
            b.x = TABLE.RIGHT - R;
            maxRailThisFrame = Math.max(maxRailThisFrame, Math.abs(b.vx));
            b.vx = -Math.abs(b.vx) * 0.82;
            if (b.n === 0 && Math.abs(this.cueSpinX) > 0.1) {
              b.vy -= this.cueSpinX * 95;
              this.cueSpinX *= 0.45;
            }
          }
          if (b.y - R < TABLE.TOP) {
            b.y = TABLE.TOP + R;
            maxRailThisFrame = Math.max(maxRailThisFrame, Math.abs(b.vy));
            b.vy = Math.abs(b.vy) * 0.82;
            if (b.n === 0 && Math.abs(this.cueSpinX) > 0.1) {
              b.vx -= this.cueSpinX * 95;
              this.cueSpinX *= 0.45;
            }
          } else if (b.y + R > TABLE.BOTTOM) {
            b.y = TABLE.BOTTOM - R;
            maxRailThisFrame = Math.max(maxRailThisFrame, Math.abs(b.vy));
            b.vy = -Math.abs(b.vy) * 0.82;
            if (b.n === 0 && Math.abs(this.cueSpinX) > 0.1) {
              b.vx += this.cueSpinX * 95;
              this.cueSpinX *= 0.45;
            }
          }
        }
      }

      // 2. Elastic ball-to-ball collisions + Cue Ball Follow/Draw Spin!
      for (let i = 0; i < this.balls.length; i++) {
        const a = this.balls[i];
        if (a.potted) continue;
        for (let j = i + 1; j < this.balls.length; j++) {
          const b = this.balls[j];
          if (b.potted) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = R * 2;
          if (dist < minDist && dist > 0.0001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const rvx = a.vx - b.vx;
            const rvy = a.vy - b.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn > 0) {
              maxClackThisFrame = Math.max(maxClackThisFrame, vn);
              const e = 0.94;
              const jImp = ((1 + e) * vn) / 2;
              a.vx -= jImp * nx;
              a.vy -= jImp * ny;
              b.vx += jImp * nx;
              b.vy += jImp * ny;

              // Apply Topspin (推桿) / Backspin (拉桿) on cue ball's first impact!
              if (!this.cueFirstHit && (a.n === 0 || b.n === 0)) {
                this.cueFirstHit = true;
                const cue = a.n === 0 ? a : b;
                const dirX = a.n === 0 ? nx : -nx;
                const dirY = a.n === 0 ? ny : -ny;
                if (Math.abs(this.cueSpinY) > 0.08) {
                  const spinImpulse = this.cueSpinY * Math.min(260, vn * 0.45);
                  cue.vx += dirX * spinImpulse;
                  cue.vy += dirY * spinImpulse;
                }
              }
            }
          }
        }
      }
    }

    if (maxClackThisFrame > 25) this.cb.onBallClack?.(maxClackThisFrame);
    else if (maxRailThisFrame > 35) this.cb.onRailThud?.(maxRailThisFrame);

    // Check if all balls have come to rest
    const anyMoving = this.balls.some((b) => !b.potted && Math.hypot(b.vx, b.vy) > 6);
    if (!anyMoving) {
      for (const b of this.balls) {
        b.vx = 0;
        b.vy = 0;
      }
      this.resolveTurnAfterShot();
    }
  }

  getSuit(n) {
    if (n >= 1 && n <= 7) return 'solid';
    if (n >= 9 && n <= 15) return 'stripe';
    return null;
  }

  resolveTurnAfterShot() {
    const scratched = this.shotPotted.includes(0);
    const potted8 = this.shotPotted.includes(8);
    const objPotted = this.shotPotted.filter((n) => n !== 0 && n !== 8);

    // --- TRICK SHOT MODE ---
    if (this.mode === 'trick') {
      const remaining = this.balls.filter((b) => b.n !== 0 && !b.potted);
      if (scratched) {
        this.respawnCueBallSafe();
        this.cb.onFoul?.();
        this.lastEventMsg = '⚠️ 洗袋犯規！已自動重置母球！';
      }
      if (remaining.length === 0 && !scratched) {
        this.phase = 'OVER';
        this.cb.onMatchEnd?.({ win: true, mode: 'trick', level: this.trickLevelIdx + 1 });
        return;
      }
      if (this.shotsRemaining <= 0) {
        this.phase = 'OVER';
        this.cb.onMatchEnd?.({ win: false, mode: 'trick', level: this.trickLevelIdx + 1 });
        return;
      }
      this.phase = 'AIM';
      if (remaining.length > 0) {
        const cue = this.getCueBall();
        this.aimAngle = Math.atan2(remaining[0].y - cue.y, remaining[0].x - cue.x);
      }
      this.lastEventMsg = objPotted.length > 0 || potted8 ? `✨ 漂亮進球！還剩 ${remaining.length} 顆目標球` : `剩餘 ${this.shotsRemaining} 桿，穩住清台！`;
      this.cb.onStateChange?.();
      return;
    }

    // --- 8-BALL MODE (AI / PVP) ---
    const cur = this.turn;
    const opp = cur === 1 ? 2 : 1;
    const mySuit = this.playerSuit[cur];

    // Check 8-ball potted
    if (potted8) {
      const myRemaining = mySuit
        ? this.balls.filter((b) => !b.potted && this.getSuit(b.n) === mySuit).length
        : 99;
      const validWin = !scratched && mySuit !== null && myRemaining === 0;
      this.phase = 'OVER';
      const winner = validWin ? cur : opp;
      this.cb.onMatchEnd?.({
        win: winner === 1,
        winner,
        mode: this.mode,
        reason: validWin ? '🎱 完美打進 8 號黑球封王！' : '⚠️ 提前打進 8 號球或洗袋犯規！'
      });
      return;
    }

    // Assign suits if open table and non-scratched object ball potted
    if (!mySuit && !scratched && objPotted.length > 0) {
      const firstSuit = this.getSuit(objPotted[0]);
      if (firstSuit) {
        this.playerSuit[cur] = firstSuit;
        this.playerSuit[opp] = firstSuit === 'solid' ? 'stripe' : 'solid';
      }
    }

    const updatedMySuit = this.playerSuit[cur];
    const pottedOwn = !scratched && objPotted.some((n) => !updatedMySuit || this.getSuit(n) === updatedMySuit);

    if (scratched) {
      this.cb.onFoul?.();
      this.respawnCueBallSafe();
      this.turn = opp;
      this.ballInHand = this.turn === 1 || this.mode === 'pvp';
      this.lastEventMsg = this.ballInHand
        ? `⚠️ 對手洗袋！請點擊球桌任意空位擺放自由球！`
        : '⚠️ 洗袋犯規！輪到 AI 球王出桿！';
    } else if (pottedOwn) {
      this.lastEventMsg = `🔥 ${cur === 1 ? '1P' : this.mode === 'ai' ? 'AI 球王' : '2P'} 漂亮進球！繼續出桿！`;
    } else {
      this.turn = opp;
      this.lastEventMsg = `🔄 換 ${this.turn === 1 ? '1P' : this.mode === 'ai' ? 'AI 球王' : '2P'} 出桿！`;
    }

    if (this.mode === 'ai' && this.turn === 2) {
      this.phase = 'AI_THINK';
      this.aiTimer = 0.85;
    } else {
      this.phase = 'AIM';
    }
    this.cb.onStateChange?.();
  }

  respawnCueBallSafe() {
    const cue = this.getCueBall();
    cue.potted = false;
    cue.vx = 0;
    cue.vy = 0;
    const spots = [
      { x: 212, y: 220 },
      { x: 170, y: 170 },
      { x: 170, y: 270 },
      { x: 260, y: 220 }
    ];
    for (const sp of spots) {
      const clear = this.balls.every((b) => b.n === 0 || b.potted || Math.hypot(b.x - sp.x, b.y - sp.y) > TABLE.BALL_R * 2.3);
      if (clear) {
        cue.x = sp.x;
        cue.y = sp.y;
        return;
      }
    }
    cue.x = 212;
    cue.y = 220;
  }

  executeAIShot() {
    const cue = this.getCueBall();
    if (!cue || cue.potted) this.respawnCueBallSafe();
    const aiSuit = this.playerSuit[2];
    let targets = this.balls.filter((b) => !b.potted && b.n !== 0 && b.n !== 8 && (!aiSuit || this.getSuit(b.n) === aiSuit));
    if (targets.length === 0) {
      targets = this.balls.filter((b) => !b.potted && b.n === 8);
    }

    let bestAngle = 0;
    let bestScore = -9999;
    let bestPower = 0.65;

    for (const t of targets) {
      for (const pk of TABLE.POCKETS) {
        const dx = pk.x - t.x;
        const dy = pk.y - t.y;
        const dP = Math.hypot(dx, dy) || 1;
        // Ghost ball behind target ball aligned with pocket
        const gx = t.x - (dx / dP) * (TABLE.BALL_R * 2);
        const gy = t.y - (dy / dP) * (TABLE.BALL_R * 2);
        const cdx = gx - cue.x;
        const cdy = gy - cue.y;
        const dC = Math.hypot(cdx, cdy) || 1;
        const cutDot = (cdx / dC) * (dx / dP) + (cdy / dC) * (dy / dP);
        if (cutDot > 0.25) {
          const score = cutDot * 120 - (dP + dC) * 0.12;
          if (score > bestScore) {
            bestScore = score;
            bestAngle = Math.atan2(cdy, cdx) + (Math.random() - 0.5) * 0.045;
            bestPower = Math.min(0.88, Math.max(0.45, (dP + dC) / 760));
          }
        }
      }
    }

    if (bestScore < -900 && targets.length > 0) {
      const t = targets[0];
      bestAngle = Math.atan2(t.y - cue.y, t.x - cue.x);
      bestPower = 0.62;
    }

    this.aimAngle = bestAngle;
    this.spinX = 0;
    this.spinY = 0;
    this.phase = 'AIM';
    this.ballInHand = false;
    this.shoot(bestPower);
  }
}
