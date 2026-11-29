// EMBER CLASH — effects.js
// One job: everything that makes a hit feel like a hit — impact sparks,
// drifting embers, dust, floating damage numbers, screen shake and hitstop.
// No gameplay logic here, only juice the game triggers.

export class Effects {
  constructor() {
    this.particles = [];
    this.floaters = [];
    this.shakeMagnitude = 0;
    this.hitstopFrames = 0;
    this.flashFrames = 0;
    this._emberTimer = 0;
  }

  // Freeze the action for a few frames after a hit lands.
  hitstop(frames) {
    this.hitstopFrames = Math.max(this.hitstopFrames, frames);
  }

  shake(magnitude) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  flash(frames) {
    this.flashFrames = Math.max(this.flashFrames, frames);
  }

  isFrozen() {
    return this.hitstopFrames > 0;
  }

  // Star-burst of sparks at the point of impact.
  impactSparks(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (1.5 + Math.random() * 3.5) * power;
      this.particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: 14 + Math.floor(Math.random() * 10),
        maxLife: 24,
        size: 2 + Math.random() * 3,
        color,
      });
    }
  }

  // A small ring that expands from the impact point.
  impactRing(x, y, color) {
    this.particles.push({
      kind: 'ring', x, y, vx: 0, vy: 0,
      life: 12, maxLife: 12, size: 6, color,
    });
  }

  dust(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 30,
        y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -0.4 - Math.random() * 0.8,
        life: 18 + Math.floor(Math.random() * 10),
        maxLife: 28,
        size: 3 + Math.random() * 4,
        color: '#c9a37e',
      });
    }
  }

  // A fireball / water-bolt leaves a glowing trail behind it.
  trail(x, y, color, size) {
    this.particles.push({
      kind: 'trail', x, y, vx: 0, vy: 0,
      life: 12, maxLife: 12, size, color,
    });
  }

  damageNumber(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 45, maxLife: 45 });
  }

  // Ambient embers drift up from the island, forever.
  _spawnEmber(arenaWidth, groundY) {
    this.particles.push({
      kind: 'ember',
      x: Math.random() * arenaWidth,
      y: groundY + Math.random() * 30,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.3 - Math.random() * 0.7,
      life: 200 + Math.floor(Math.random() * 120),
      maxLife: 320,
      size: 1.5 + Math.random() * 2.5,
      color: Math.random() < 0.7 ? '#ff9a1f' : '#ffd23f',
    });
  }

  update(arenaWidth, groundY) {
    if (this.hitstopFrames > 0) this.hitstopFrames -= 1;
    if (this.flashFrames > 0) this.flashFrames -= 1;
    this.shakeMagnitude *= 0.86;
    if (this.shakeMagnitude < 0.2) this.shakeMagnitude = 0;

    this._emberTimer += 1;
    if (this._emberTimer >= 6) {
      this._emberTimer = 0;
      this._spawnEmber(arenaWidth, groundY);
    }

    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.18;
      if (p.kind === 'ember') p.x += Math.sin(p.life * 0.05) * 0.2;
      p.life -= 1;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.y -= 0.7;
      f.life -= 1;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  // Current shake offset, applied by the renderer before drawing the world.
  shakeOffset() {
    if (this.shakeMagnitude <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * 2 * this.shakeMagnitude,
      y: (Math.random() - 0.5) * 2 * this.shakeMagnitude,
    };
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        const progress = 1 - p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + progress * 46, 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }
      ctx.globalAlpha = p.kind === 'ember' ? alpha * 0.8 : alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        // Four-point star spark.
        const s = p.size * (0.6 + alpha * 0.6);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s * 2);
        ctx.lineTo(p.x + s * 0.5, p.y - s * 0.5);
        ctx.lineTo(p.x + s * 2, p.y);
        ctx.lineTo(p.x + s * 0.5, p.y + s * 0.5);
        ctx.lineTo(p.x, p.y + s * 2);
        ctx.lineTo(p.x - s * 0.5, p.y + s * 0.5);
        ctx.lineTo(p.x - s * 2, p.y);
        ctx.lineTo(p.x - s * 0.5, p.y - s * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'trail') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.min(1, f.life / 20);
      ctx.font = 'bold 20px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}
