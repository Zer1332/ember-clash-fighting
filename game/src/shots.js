// EMBER CLASH — shots.js
// One job: stage the four screenshot scenes deterministically from the
// game's own state — no fake pixels, no separate drawing. The browser loads
// the game with ?shot=start|play|end|special, this poses the fighters,
// health, timer and particles, freezes the world, and main.js then raises
// window.__shotReady so the screenshot tool knows the frame is final.

import { MOVES } from './config.js';

function beginFight(game, secondsLeft) {
  game.startMatch();
  game.phase = 'fight';
  game.phaseTimer = 0;
  game.announcement = null;
  game.secondsLeft = secondsLeft;
}

export function stageShot(game, name) {
  const { p1, p2, effects } = game;

  if (name === 'start') {
    // Title screen: both fighters idle on the island, embers drifting.
    for (let i = 0; i < 40; i += 1) game.update();
    game.frozen = true;
    return;
  }

  if (name === 'play') {
    beginFight(game, 42);
    p1.roundsWon = 1;
    p1.health = 62;
    p1.meter = 55;
    p2.health = 78;
    p2.meter = 30;
    p1.x = 430;
    p1.facing = 1;
    p2.x = 520;
    p2.facing = -1;
    // P1's jab is mid-swing, P2 is reeling from it.
    p1.state = 'jab';
    p1.stateFrame = 5;
    p1.attackName = 'jab';
    p1.attackHasHit = true;
    p2.state = 'hit';
    p2.stateFrame = 2;
    p2.stunFrames = 11;
    p2.flashFrames = 6;
    const hitX = p2.x - p2.def.width / 2;
    const hitY = p2.y - 115;
    effects.impactSparks(hitX, hitY, p1.def.glow, 14, 1);
    effects.impactRing(hitX, hitY, p1.def.glow);
    effects.damageNumber(p2.x, p2.y - p2.height - 12, '-6', p1.def.glow);
    game.frozen = true;
    return;
  }

  if (name === 'end') {
    beginFight(game, 12);
    p1.roundsWon = 2;
    p2.roundsWon = 1;
    p1.health = 34;
    p1.meter = 20;
    p2.health = 0;
    p2.meter = 65;
    p1.x = 300;
    p1.facing = 1;
    p2.x = 660;
    p2.facing = -1;
    p2.state = 'ko';
    p2.stateFrame = 20;
    p2.vx = 0;
    p1.state = 'win';
    p1.stateFrame = 30;
    game.phase = 'matchEnd';
    game.announcement = { text: 'EMBER WINS', color: p1.def.glow, showRematch: true, age: 12 };
    effects.impactSparks(p2.x, p2.y - 90, '#ffd23f', 10, 0.8);
    game.frozen = true;
    return;
  }

  if (name === 'special') {
    beginFight(game, 51);
    p1.health = 84;
    p1.meter = 20;
    p2.health = 90;
    p2.meter = 65;
    p1.x = 300;
    p1.facing = 1;
    p2.x = 640;
    p2.facing = -1;
    // P1 has just loosed an Ember Burst; P2 is braced behind a block.
    p1.state = 'special';
    p1.stateFrame = 14;
    p1.attackName = 'special';
    p2.state = 'block';
    const proj = {
      x: 480,
      y: p1.y - 108,
      vx: MOVES.special.projectileSpeed,
      owner: p1,
      damage: MOVES.special.damage,
      radius: 14,
      color: p1.def.projectileColor,
      core: p1.def.projectileCore,
    };
    game.projectiles = [proj];
    for (let x = 330; x < 480; x += 18) {
      effects.trail(x, p1.y - 108 + (Math.random() - 0.5) * 8, p1.def.projectileColor, 9);
    }
    effects.impactRing(330, p1.y - 108, p1.def.glow);
    game.frozen = true;
    return;
  }

  // Unknown ?shot=: play the title screen.
  game.frozen = true;
}
