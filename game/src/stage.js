// EMBER CLASH — stage.js
// One job: the ember-island arena behind the fighters — dusk sky, a low sun,
// parallax mountain ridges, the floating island with its rocky underside,
// and two torches whose flames flicker. Pure backdrop; it never touches
// gameplay state, only the frame number for its flicker.

import { ARENA } from './config.js';

function ridge(ctx, baseY, color, peaks, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.height);
  ctx.lineTo(0, baseY);
  let x = 0;
  let s = seed;
  for (let i = 0; i < peaks; i += 1) {
    s = (s * 16807) % 2147483647;
    const w = ARENA.width / peaks;
    const h = 40 + (s % 90);
    ctx.lineTo(x + w / 2, baseY - h);
    ctx.lineTo(x + w, baseY - (s % 30));
    x += w;
  }
  ctx.lineTo(ARENA.width, ARENA.height);
  ctx.closePath();
  ctx.fill();
}

export class Stage {
  constructor() {
    this.torches = [
      { x: 92, flamePhase: 0 },
      { x: ARENA.width - 92, flamePhase: 2.1 },
    ];
  }

  draw(ctx, frame) {
    const { width, height, groundY } = ARENA;

    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#1d1440');
    sky.addColorStop(0.45, '#5b2a63');
    sky.addColorStop(0.8, '#c65a3c');
    sky.addColorStop(1, '#e08a4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, groundY + 40);

    // Low sun, half-sunk behind the far ridge.
    const sunX = width * 0.5;
    const sunY = groundY - 118;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    sunGlow.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
    sunGlow.addColorStop(0.35, 'rgba(255, 150, 70, 0.45)');
    sunGlow.addColorStop(1, 'rgba(255, 150, 70, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = '#ffd678';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
    ctx.fill();

    // Two parallax ridges, far then near.
    ridge(ctx, groundY - 78, '#3a2358', 7, 12345);
    ridge(ctx, groundY - 34, '#2a1a44', 5, 777);

    // The floating island: grassy top, rocky body, tapering underside.
    const islandTop = groundY;
    ctx.fillStyle = '#3d6b35';
    ctx.beginPath();
    ctx.moveTo(0, islandTop);
    ctx.lineTo(width, islandTop);
    ctx.lineTo(width, islandTop + 14);
    ctx.lineTo(0, islandTop + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4030';
    ctx.beginPath();
    ctx.moveTo(0, islandTop + 14);
    ctx.lineTo(width, islandTop + 14);
    ctx.lineTo(width - 60, islandTop + 66);
    ctx.lineTo(width * 0.62, islandTop + 96);
    ctx.lineTo(width * 0.5, islandTop + 78);
    ctx.lineTo(width * 0.34, islandTop + 92);
    ctx.lineTo(70, islandTop + 60);
    ctx.closePath();
    ctx.fill();
    // Rock shading.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(width * 0.2, islandTop + 20);
    ctx.lineTo(width * 0.3, islandTop + 62);
    ctx.moveTo(width * 0.75, islandTop + 18);
    ctx.lineTo(width * 0.68, islandTop + 70);
    ctx.stroke();

    // Torches at both ends of the island.
    for (const torch of this.torches) {
      const flicker = Math.sin(frame * 0.16 + torch.flamePhase) * 3
        + Math.sin(frame * 0.31 + torch.flamePhase * 2) * 1.5;
      const fx = torch.x;
      const fy = islandTop - 52;
      // Post.
      ctx.fillStyle = '#4a2c17';
      ctx.fillRect(fx - 3, fy, 6, 52);
      // Bowl.
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy);
      ctx.lineTo(fx + 10, fy);
      ctx.lineTo(fx + 5, fy + 10);
      ctx.lineTo(fx - 5, fy + 10);
      ctx.closePath();
      ctx.fill();
      // Flame: two teardrops, outer then inner, swaying with the flicker.
      const glow = ctx.createRadialGradient(fx, fy - 14, 2, fx, fy - 14, 34);
      glow.addColorStop(0, 'rgba(255, 190, 60, 0.55)');
      glow.addColorStop(1, 'rgba(255, 120, 20, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - 36, fy - 50, 72, 72);
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(fx, fy - 34 + flicker);
      ctx.quadraticCurveTo(fx + 11, fy - 18, fx + 4 + flicker, fy - 4);
      ctx.quadraticCurveTo(fx, fy + 2, fx - 4 + flicker, fy - 4);
      ctx.quadraticCurveTo(fx - 11, fy - 18, fx, fy - 34 + flicker);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(fx, fy - 22 + flicker);
      ctx.quadraticCurveTo(fx + 6, fy - 12, fx + 2, fy - 4);
      ctx.quadraticCurveTo(fx - 2, fy - 4, fx - 6, fy - 12);
      ctx.quadraticCurveTo(fx - 4, fy - 18, fx, fy - 22 + flicker);
      ctx.fill();
    }

    // Ground line the fighters stand on.
    ctx.fillStyle = 'rgba(255, 220, 150, 0.35)';
    ctx.fillRect(0, groundY, width, 2);
  }
}
