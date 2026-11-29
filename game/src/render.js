// EMBER CLASH — render.js
// One job: everything the eye sees — the two fighters drawn from code
// (no image assets), the health bars, timer, round pips and meters, the
// announcements, and the title / winner screens. It reads game state and
// draws; it never changes it.

import { ARENA, FIGHTERS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor() {
    this.startButton = null;
    this.rematchButton = null;
    this.displayedHealth = { ember: 100, tide: 100 };
  }

  // ---- fighters ---------------------------------------------------------

  _drawFighter(ctx, f, frame) {
    const def = f.def;
    const flash = f.flashFrames > 0;
    ctx.save();
    // Shadow on the ground, shrinking while airborne.
    const airH = Math.max(0, ARENA.groundY - f.y);
    const shadowScale = Math.max(0.4, 1 - airH / 400);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, ARENA.groundY + 6, 34 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(f.x, f.y);
    if (f.state === 'ko') {
      // Lying flat on the island, head away from the winner.
      ctx.rotate(-f.facing * Math.PI * 0.48);
      ctx.translate(0, -6);
    } else if (f.state === 'hit') {
      ctx.rotate(-f.facing * 0.1);
    }
    ctx.scale(f.facing, 1);
    // From here, +x is always "toward the opponent".

    const crouch = f.state === 'crouch';
    const hipY = crouch ? -44 : -58;
    const torsoTop = crouch ? -96 : -118;
    const headY = crouch ? -112 : -132;
    const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 12 : 0;
    const airborne = !f.onGround;

    // Back leg.
    ctx.fillStyle = def.bodyDark;
    const backFootX = airborne ? -8 : -10 - walkSwing * 0.5;
    ctx.beginPath();
    ctx.moveTo(-6, hipY);
    ctx.lineTo(backFootX - 6, -2);
    ctx.lineTo(backFootX + 6, -2);
    ctx.lineTo(6, hipY);
    ctx.closePath();
    ctx.fill();

    // Front leg. Extended straight out on a kick.
    ctx.fillStyle = def.body;
    if (f.state === 'kick' && f.stateFrame >= 8 && f.stateFrame < 13) {
      ctx.beginPath();
      ctx.moveTo(0, hipY);
      ctx.lineTo(58, -72);
      ctx.lineTo(58, -60);
      ctx.lineTo(0, hipY + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.fillRect(56, -78, 12, 16);
    } else {
      const frontFootX = airborne ? 10 : 12 + walkSwing * 0.5;
      const footY = airborne ? -14 : -2;
      ctx.beginPath();
      ctx.moveTo(-4, hipY);
      ctx.lineTo(frontFootX - 6, footY);
      ctx.lineTo(frontFootX + 6, footY);
      ctx.lineTo(8, hipY);
      ctx.closePath();
      ctx.fill();
    }

    // Torso.
    const torsoGrad = ctx.createLinearGradient(0, torsoTop, 0, hipY);
    torsoGrad.addColorStop(0, def.body);
    torsoGrad.addColorStop(1, def.bodyDark);
    ctx.fillStyle = torsoGrad;
    roundRect(ctx, -21, torsoTop, 42, hipY - torsoTop + 6, 12);
    ctx.fill();
    // Belt.
    ctx.fillStyle = def.accent;
    ctx.fillRect(-21, hipY - 4, 42, 8);
    ctx.fillStyle = def.glow;
    ctx.fillRect(-4, hipY - 4, 8, 8);

    // Back arm.
    ctx.strokeStyle = def.bodyDark;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, torsoTop + 14);
    ctx.lineTo(-20, torsoTop + 42);
    ctx.stroke();

    // Front arm: jab extends it, special raises both, block crosses it.
    ctx.strokeStyle = def.body;
    ctx.lineWidth = 10;
    if (f.state === 'jab' && f.stateFrame >= 4 && f.stateFrame < 8) {
      ctx.beginPath();
      ctx.moveTo(10, torsoTop + 14);
      ctx.lineTo(46, torsoTop + 18);
      ctx.stroke();
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(50, torsoTop + 18, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.state === 'special') {
      const glowPulse = 0.6 + Math.sin(frame * 0.4) * 0.4;
      ctx.beginPath();
      ctx.moveTo(10, torsoTop + 14);
      ctx.lineTo(42, torsoTop + 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, torsoTop + 26);
      ctx.lineTo(40, torsoTop + 26);
      ctx.stroke();
      ctx.fillStyle = def.glow;
      ctx.globalAlpha = glowPulse;
      ctx.beginPath();
      ctx.arc(48, torsoTop + 16, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (f.state === 'block') {
      ctx.beginPath();
      ctx.moveTo(10, torsoTop + 14);
      ctx.lineTo(28, torsoTop + 34);
      ctx.stroke();
      // Block shimmer.
      ctx.strokeStyle = 'rgba(160, 220, 255, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(30, torsoTop + 26, 22, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
    } else if (f.state === 'win') {
      const bounce = Math.sin(frame * 0.2) * 3;
      ctx.beginPath();
      ctx.moveTo(10, torsoTop + 14);
      ctx.lineTo(22, torsoTop - 22 + bounce);
      ctx.stroke();
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(23, torsoTop - 26 + bounce, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(10, torsoTop + 14);
      ctx.lineTo(20, torsoTop + 44);
      ctx.stroke();
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(21, torsoTop + 46, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head.
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(4, headY, 21, 0, Math.PI * 2);
    ctx.fill();
    // Eyes, looking at the opponent.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(12, headY - 2, 5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(14, headY - 2, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Hair: Ember's flame, Tide's wave crest.
    if (def.id === 'ember') {
      const flick = Math.sin(frame * 0.25 + f.x * 0.01) * 3;
      ctx.fillStyle = def.hair;
      ctx.beginPath();
      ctx.moveTo(-14, headY - 12);
      ctx.quadraticCurveTo(-18, headY - 34 + flick, -6, headY - 26);
      ctx.quadraticCurveTo(-4, headY - 42 + flick, 4, headY - 28);
      ctx.quadraticCurveTo(10, headY - 40 + flick, 14, headY - 24);
      ctx.quadraticCurveTo(20, headY - 30, 18, headY - 10);
      ctx.quadraticCurveTo(4, headY - 20, -14, headY - 12);
      ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.moveTo(-2, headY - 24);
      ctx.quadraticCurveTo(0, headY - 36 + flick, 6, headY - 26);
      ctx.quadraticCurveTo(2, headY - 28, -2, headY - 24);
      ctx.fill();
    } else {
      ctx.fillStyle = def.hair;
      ctx.beginPath();
      ctx.moveTo(-16, headY - 10);
      ctx.quadraticCurveTo(-20, headY - 26, -8, headY - 24);
      ctx.quadraticCurveTo(-2, headY - 34, 8, headY - 26);
      ctx.quadraticCurveTo(16, headY - 30, 18, headY - 12);
      ctx.quadraticCurveTo(6, headY - 20, -16, headY - 10);
      ctx.fill();
      // Flowing ponytail behind.
      const wave = Math.sin(frame * 0.18 + f.x * 0.02) * 4;
      ctx.strokeStyle = def.hair;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-14, headY - 8);
      ctx.quadraticCurveTo(-30, headY + 2 + wave, -26, headY + 18);
      ctx.stroke();
    }

    // Hit flash: a white wash over the sprite.
    if (flash) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, -21, torsoTop, 42, hipY - torsoTop + 6, 12);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(4, headY, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _drawProjectile(ctx, p) {
    const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.radius + 10);
    grad.addColorStop(0, p.core);
    grad.addColorStop(0.5, p.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.core;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- HUD --------------------------------------------------------------

  _healthBar(ctx, x, y, w, h, health, displayed, flip, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, x, y, w, h, 5);
    ctx.fill();
    // Ghost of recent damage, catching up slowly.
    const ghostW = (displayed / 100) * w;
    const fillW = (health / 100) * w;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    if (flip) ctx.fillRect(x + w - ghostW, y + 2, ghostW, h - 4);
    else ctx.fillRect(x, y + 2, ghostW, h - 4);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (health > 50) { grad.addColorStop(0, '#ffe14d'); grad.addColorStop(1, '#f5a623'); }
    else if (health > 25) { grad.addColorStop(0, '#ffb14d'); grad.addColorStop(1, '#f57223'); }
    else { grad.addColorStop(0, '#ff6a5e'); grad.addColorStop(1, '#d21f13'); }
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - fillW, y + 2, fillW, h - 4);
    else ctx.fillRect(x, y + 2, fillW, h - 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 5);
    ctx.stroke();
    void color;
  }

  _pips(ctx, cx, y, won, color) {
    for (let i = 0; i < 2; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + i * 20 - 10, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < won ? color : 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  _meterBar(ctx, x, y, w, meter, flip, color, ready) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, 9, 4);
    ctx.fill();
    const fillW = (meter / 100) * w;
    ctx.fillStyle = ready ? color : 'rgba(255,255,255,0.35)';
    if (flip) ctx.fillRect(x + w - fillW, y + 1.5, fillW, 6);
    else ctx.fillRect(x, y + 1.5, fillW, 6);
  }

  drawHud(ctx, game, frame) {
    const p1 = game.p1;
    const p2 = game.p2;
    // Ghost health catches up to real health.
    for (const [key, f] of [['ember', p1], ['tide', p2]]) {
      const shown = this.displayedHealth[key];
      if (shown > f.health) this.displayedHealth[key] = Math.max(f.health, shown - 0.6);
      else this.displayedHealth[key] = f.health;
    }
    const barW = 380;
    const barH = 22;
    const top = 18;

    this._healthBar(ctx, 24, top, barW, barH, p1.health, this.displayedHealth.ember, false);
    this._healthBar(ctx, ARENA.width - 24 - barW, top, barW, barH, p2.health, this.displayedHealth.tide, true);

    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('P1  EMBER', 26, top + 42);
    ctx.textAlign = 'right';
    ctx.fillText('TIDE  P2', ARENA.width - 26, top + 42);

    this._pips(ctx, 150, top + 58, p1.roundsWon, FIGHTERS.ember.glow);
    this._pips(ctx, ARENA.width - 150, top + 58, p2.roundsWon, FIGHTERS.tide.glow);

    this._meterBar(ctx, 24, top + 68, 180, p1.meter, false, FIGHTERS.ember.glow, p1.meter >= 50);
    this._meterBar(ctx, ARENA.width - 24 - 180, top + 68, 180, p2.meter, true, FIGHTERS.tide.glow, p2.meter >= 50);
    if (p1.meter >= 50 && Math.floor(frame / 20) % 2 === 0) {
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = FIGHTERS.ember.glow;
      ctx.fillText('SPECIAL READY — H', 210, top + 76);
    }
    if (p2.meter >= 50 && Math.floor(frame / 20) % 2 === 0) {
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = FIGHTERS.tide.glow;
      ctx.fillText('SPECIAL READY — /', ARENA.width - 210, top + 76);
    }

    // Timer in the middle.
    const cx = ARENA.width / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.arc(cx, top + 22, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.font = 'bold 26px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = game.secondsLeft <= 10 ? '#ff5a4d' : '#ffffff';
    ctx.fillText(String(Math.max(0, Math.ceil(game.secondsLeft))), cx, top + 31);

    // Controls hint along the bottom.
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'left';
    ctx.fillText('P1: A/D move · W jump · S crouch · hold back to block · F jab · G kick · H special', 24, ARENA.height - 14);
    ctx.textAlign = 'right';
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ crouch · , jab · . kick · / special', ARENA.width - 24, ARENA.height - 14);
  }

  // ---- announcements ------------------------------------------------------

  _bigText(ctx, text, y, size, color, scale) {
    ctx.save();
    ctx.translate(ARENA.width / 2, y);
    ctx.scale(scale, scale);
    ctx.font = `bold ${size}px Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  drawAnnouncement(ctx, game) {
    const a = game.announcement;
    if (!a) return;
    const age = a.age;
    const scale = age < 8 ? 0.6 + (age / 8) * 0.5 : 1.1 - Math.min(0.1, (age - 8) * 0.004);
    if (a.text === 'K.O.!') {
      this._bigText(ctx, a.text, 210, 92, '#ff3b1f', scale);
    } else if (a.text === 'FIGHT!') {
      this._bigText(ctx, a.text, 210, 84, '#ffd23f', scale);
    } else if (a.text === 'TIME UP' || a.text.startsWith('DRAW')) {
      this._bigText(ctx, a.text, 210, 72, '#ffffff', scale);
    } else if (a.showRematch) {
      // Match winner: the banner plus the rematch button.
      this._bigText(ctx, a.text, 210, 88, a.color, scale);
      ctx.font = 'bold 20px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 5;
      ctx.strokeText('Press R or click for a rematch', ARENA.width / 2, 258);
      ctx.fillText('Press R or click for a rematch', ARENA.width / 2, 258);
      this.rematchButton = {
        x: ARENA.width / 2 - 130, y: 285, w: 260, h: 46,
      };
      ctx.fillStyle = 'rgba(255,210,63,0.9)';
      roundRect(ctx, this.rematchButton.x, this.rematchButton.y, 260, 46, 8);
      ctx.fill();
      ctx.fillStyle = '#2a1608';
      ctx.font = 'bold 18px Verdana, sans-serif';
      ctx.fillText('REMATCH', ARENA.width / 2, 314);
    } else {
      this._bigText(ctx, a.text, 210, 72, a.color || '#ffffff', scale);
    }
  }

  // ---- title screen ---------------------------------------------------------

  drawTitle(ctx, game, frame) {
    ctx.fillStyle = 'rgba(12, 8, 32, 0.72)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);

    const pulse = 0.75 + Math.sin(frame * 0.08) * 0.25;
    ctx.font = 'bold 74px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText('EMBER CLASH', ARENA.width / 2, 118);
    const titleGrad = ctx.createLinearGradient(0, 60, 0, 120);
    titleGrad.addColorStop(0, '#ffd23f');
    titleGrad.addColorStop(0.5, '#ff7a1a');
    titleGrad.addColorStop(1, '#7fe7f2');
    ctx.fillStyle = titleGrad;
    ctx.fillText('EMBER CLASH', ARENA.width / 2, 118);

    ctx.font = 'bold 19px Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('A duel on a floating ember-island at dusk', ARENA.width / 2, 150);
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('Best of 3 rounds · 60 seconds a round · First to 2 round wins', ARENA.width / 2, 176);

    // Versus line-up.
    ctx.font = 'bold 26px Verdana, sans-serif';
    ctx.fillStyle = FIGHTERS.ember.glow;
    ctx.textAlign = 'right';
    ctx.fillText('EMBER', ARENA.width / 2 - 60, 232);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('VS', ARENA.width / 2, 232);
    ctx.fillStyle = FIGHTERS.tide.glow;
    ctx.textAlign = 'left';
    ctx.fillText('TIDE', ARENA.width / 2 + 60, 232);
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'right';
    ctx.fillText('Fire-sprite brawler — fast jabs', ARENA.width / 2 - 60, 254);
    ctx.textAlign = 'left';
    ctx.fillText('Water-wisp duelist — longer reach', ARENA.width / 2 + 60, 254);

    // Controls, two columns.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = FIGHTERS.ember.glow;
    ctx.fillText('PLAYER 1', 200, 300);
    ctx.fillStyle = FIGHTERS.tide.glow;
    ctx.fillText('PLAYER 2', 560, 300);
    ctx.font = '14px Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    const p1Lines = ['A / D — move', 'W — jump', 'S — crouch', 'Hold back — block', 'F — jab · G — kick · H — special'];
    const p2Lines = ['← / → — move', '↑ — jump', '↓ — crouch', 'Hold back — block', ', — jab · . — kick · / — special'];
    p1Lines.forEach((line, i) => ctx.fillText(line, 200, 326 + i * 22));
    p2Lines.forEach((line, i) => ctx.fillText(line, 560, 326 + i * 22));

    // Start button.
    this.startButton = { x: ARENA.width / 2 - 150, y: 428, w: 300, h: 52 };
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd23f';
    roundRect(ctx, this.startButton.x, this.startButton.y, 300, 52, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2a1608';
    ctx.font = 'bold 21px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLICK OR PRESS ENTER', ARENA.width / 2, 462);
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('One keyboard, two players — share it and fight', ARENA.width / 2, 506);
  }

  // ---- one full frame -------------------------------------------------------

  draw(ctx, game, frame) {
    ctx.clearRect(0, 0, ARENA.width, ARENA.height);
    game.stage.draw(ctx, frame);

    const shake = game.effects.shakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);
    for (const p of game.projectiles) this._drawProjectile(ctx, p);
    this._drawFighter(ctx, game.p1, frame);
    this._drawFighter(ctx, game.p2, frame);
    game.effects.draw(ctx);
    ctx.restore();

    // KO flash washes the whole screen white for a few frames.
    if (game.effects.flashFrames > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, game.effects.flashFrames / 12)})`;
      ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    }

    if (game.phase === 'title') {
      this.drawTitle(ctx, game, frame);
      return;
    }
    this.drawHud(ctx, game, frame);
    this.drawAnnouncement(ctx, game);
  }
}
