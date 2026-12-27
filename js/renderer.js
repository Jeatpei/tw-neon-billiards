import { TABLE } from './physics.js';
import { BALL_COLORS } from './data.js';

export class BilliardsRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  render(engine, cue, dt, dragPullPower = null) {
    this.time += dt;
    const ctx = this.ctx;
    const W = TABLE.W;
    const H = TABLE.H;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. Polished Mahogany Wood Frame with Brass & Neon Trim
    const wood = ctx.createLinearGradient(0, 0, W, H);
    wood.addColorStop(0, '#5a2d16');
    wood.addColorStop(0.5, '#7c3f1d');
    wood.addColorStop(1, '#3d1c0c');
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 22);
    ctx.fill();

    // Subtle neon outer pinstripe
    ctx.strokeStyle = cue.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(8, 8, W - 16, H - 16, 17);
    ctx.stroke();

    // Diamond sighting inlays along rails
    ctx.fillStyle = '#fde68a';
    const topXs = [132, 215, 298, 462, 545, 628];
    topXs.forEach((dx) => {
      this.drawDiamond(ctx, dx, 24, 4);
      this.drawDiamond(ctx, dx, H - 24, 4);
    });
    [134, 220, 306].forEach((dy) => {
      this.drawDiamond(ctx, 24, dy, 4);
      this.drawDiamond(ctx, W - 24, dy, 4);
    });

    // 2. Deep Emerald Tournament Felt Surface
    const felt = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 420);
    felt.addColorStop(0, '#14845a');
    felt.addColorStop(0.75, '#0d6343');
    felt.addColorStop(1, '#084730');
    ctx.fillStyle = felt;
    ctx.fillRect(TABLE.LEFT - 6, TABLE.TOP - 6, TABLE.RIGHT - TABLE.LEFT + 12, TABLE.BOTTOM - TABLE.TOP + 12);

    // Cushion inner bevel shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.lineWidth = 8;
    ctx.strokeRect(TABLE.LEFT - 3, TABLE.TOP - 3, TABLE.RIGHT - TABLE.LEFT + 6, TABLE.BOTTOM - TABLE.TOP + 6);

    // Subtle Head String (Baulk line) & Foot Spot
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(212, TABLE.TOP);
    ctx.lineTo(212, TABLE.BOTTOM);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(524, 220, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 3. Six Chamfered Brass-Rimmed Pockets
    for (const pk of TABLE.POCKETS) {
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, TABLE.POCKET_R + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#05070e';
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, TABLE.POCKET_R, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Ghost-Ball Aiming Line (only during player AIM!)
    const isHumanAim = engine.phase === 'AIM' && !engine.ballInHand;
    if (isHumanAim) {
      const guide = engine.computeAimGuide(cue.guideBonus);
      if (guide) {
        this.drawAimGuide(ctx, guide, cue);
      }
    }

    // 5. Render All Active Balls
    for (const b of engine.balls) {
      if (b.potted) continue;
      this.drawBall(ctx, b, engine.ballInHand && b.n === 0);
    }

    // 6. Animated Pool Cue Stick
    const cueBall = engine.getCueBall();
    if (isHumanAim && cueBall && !cueBall.potted) {
      const pwr = dragPullPower !== null ? dragPullPower : engine.power;
      this.drawCueStick(ctx, cueBall, engine.aimAngle, pwr, cue);
    }

    // 7. Pocket particles
    for (const pt of engine.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Ball-in-hand overlay hint
    if (engine.ballInHand && engine.phase === 'AIM') {
      ctx.save();
      ctx.fillStyle = 'rgba(11, 17, 30, 0.8)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 140, 62, 280, 32, 999);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '900 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✋ 自由球！點擊球桌空位擺放母球', W / 2, 83);
      ctx.restore();
    }

    ctx.restore();
  }

  drawDiamond(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fill();
  }

  drawAimGuide(ctx, guide, cue) {
    ctx.save();
    // Main dotted aim ray
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(guide.startX, guide.startY);
    ctx.lineTo(guide.gx, guide.gy);
    ctx.stroke();

    // Ghost ball impact circle
    ctx.setLineDash([]);
    ctx.strokeStyle = cue.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(guide.gx, guide.gy, TABLE.BALL_R, 0, Math.PI * 2);
    ctx.stroke();

    // Predicted object ball travel line!
    if (guide.targetLine) {
      ctx.strokeStyle = cue.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(guide.targetLine.x1, guide.targetLine.y1);
      ctx.lineTo(guide.targetLine.x2, guide.targetLine.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBall(ctx, b, pulse = false) {
    const r = TABLE.BALL_R;
    const col = BALL_COLORS[b.n] || '#ffffff';
    const isStripe = b.n >= 9 && b.n <= 15;

    ctx.save();
    ctx.translate(b.x, b.y);

    // Table contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(2.2, 3.2, r * 0.96, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base sphere
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = isStripe ? '#f8fafc' : col;
    ctx.fill();

    // Stripe band clipped inside sphere
    if (isStripe) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = col;
      ctx.fillRect(-r, -r * 0.56, r * 2, r * 1.12);
      ctx.restore();
    }

    // Number circle on object balls
    if (b.n > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.font = '900 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(b.n), 0, 0.5);
    } else if (pulse) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4 + Math.sin(this.time * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3D glossy specular shine
    const shine = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 1, 0, 0, r);
    shine.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
    shine.addColorStop(0.35, 'rgba(255, 255, 255, 0.08)');
    shine.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawCueStick(ctx, cueBall, aimAngle, power, cue) {
    const pullback = 18 + power * 46;
    const len = 185;
    ctx.save();
    ctx.translate(cueBall.x, cueBall.y);
    ctx.rotate(aimAngle + Math.PI); // extends behind cue ball

    // Chalk tip
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(pullback, -2.5, 5, 5);
    // White ferrule
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(pullback + 5, -2.7, 7, 5.4);
    // Tapered shaft
    ctx.fillStyle = cue.shaft;
    ctx.beginPath();
    ctx.moveTo(pullback + 12, -2.7);
    ctx.lineTo(pullback + 102, -4);
    ctx.lineTo(pullback + 102, 4);
    ctx.lineTo(pullback + 12, 2.7);
    ctx.closePath();
    ctx.fill();
    // Accent ring
    ctx.fillStyle = cue.accent;
    ctx.fillRect(pullback + 102, -4.2, 6, 8.4);
    // Butt handle
    ctx.fillStyle = cue.butt;
    ctx.beginPath();
    ctx.moveTo(pullback + 108, -4.2);
    ctx.lineTo(pullback + len, -5.6);
    ctx.lineTo(pullback + len, 5.6);
    ctx.lineTo(pullback + 108, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
