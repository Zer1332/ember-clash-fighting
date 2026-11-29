// EMBER CLASH — main.js
// One job: boot the game — size the canvas to the window, run the frame
// loop, translate mouse clicks into arena coordinates, and stage screenshot
// scenes when the page loads with ?shot=. The game itself lives in game.js.

import { ARENA } from './config.js';
import { Input } from './input.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const game = new Game(input);
const renderer = new Renderer();

// Exposed for play-testing and the screenshot tool; not part of the game.
window.__game = game;

let view = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  canvas.width = Math.floor(cssW * dpr);
  canvas.height = Math.floor(cssH * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const scale = Math.min(cssW / ARENA.width, cssH / ARENA.height);
  view = {
    scale,
    offsetX: (cssW - ARENA.width * scale) / 2,
    offsetY: (cssH - ARENA.height * scale) / 2,
    dpr,
  };
}

window.addEventListener('resize', resize);
resize();

// The ?shot= query stages one deterministic scene for screenshots.
const shotName = new URLSearchParams(window.location.search).get('shot');
let shotReadyRaised = false;
if (shotName) {
  stageShot(game, shotName);
  // The ghost health bars start at the staged health, so the first frame
  // already shows the scene as staged.
  renderer.displayedHealth = { ember: game.p1.health, tide: game.p2.health };
}

function toArenaCoords(click) {
  return {
    x: (click.x - view.offsetX) / view.scale,
    y: (click.y - view.offsetY) / view.scale,
  };
}

function frame() {
  // Convert the raw click into arena coordinates before the game reads it.
  if (input.click) input.click = toArenaCoords(input.click);
  game.update();
  input.endFrame();

  // Letterbox the 960x540 arena inside the window.
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = '#0d0819';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.translate(view.offsetX, view.offsetY);
  ctx.scale(view.scale, view.scale);
  renderer.draw(ctx, game, game.frame);

  if (shotName && !shotReadyRaised) {
    shotReadyRaised = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
