// EMBER CLASH — game.js
// One job: the match itself — phases (title, round call, fight, KO, round
// end, match end), the 60-second timer, best-of-3 rounds, projectiles, and
// strike collision. Fighters, rendering and effects live in their own files;
// this one wires them together.

import { ARENA, MATCH, MOVES, FIGHTERS } from './config.js';
import { Fighter } from './fighter.js';
import { Stage } from './stage.js';
import { Effects } from './effects.js';
import { SoundBank } from './audio.js';

const P1_HOME = 300;
const P2_HOME = 660;

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Game {
  constructor(input) {
    this.input = input;
    this.stage = new Stage();
    this.effects = new Effects();
    this.sounds = new SoundBank();
    this.p1 = new Fighter(FIGHTERS.ember, P1_HOME, 1);
    this.p2 = new Fighter(FIGHTERS.tide, P2_HOME, -1);
    this.projectiles = [];
    this.phase = 'title';
    this.round = 1;
    this.secondsLeft = MATCH.roundTimeSeconds;
    this.announcement = null;
    this.phaseTimer = 0;
    this.frame = 0;
    // Set by shots.js: the world renders but never advances.
    this.frozen = false;
  }

  _announce(text, color = '#ffffff', showRematch = false) {
    this.announcement = { text, color, showRematch, age: 0 };
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this._startRound();
  }

  _startRound() {
    this.p1.resetForRound(P1_HOME, 1);
    this.p2.resetForRound(P2_HOME, -1);
    this.projectiles = [];
    this.secondsLeft = MATCH.roundTimeSeconds;
    this.phase = 'intro';
    this.phaseTimer = 0;
    this._announce(`ROUND ${this.round}`);
    this.sounds.bell();
  }

  _startFight() {
    this.phase = 'fight';
    this.phaseTimer = 0;
    this._announce('FIGHT!', '#ffd23f');
  }

  _awardRound(winner, loser, byTimeout) {
    winner.roundsWon += 1;
    winner.state = 'win';
    winner.stateFrame = 0;
    if (byTimeout) this._announce('TIME UP');
    if (winner.roundsWon >= MATCH.roundsToWin) {
      this.phase = 'matchEnd';
      this.phaseTimer = 0;
      this._announce(`${winner.def.name} WINS`, winner.def.glow, true);
    } else {
      this.phase = 'roundEnd';
      this.phaseTimer = 0;
      this._announce(`${winner.def.name} TAKES ROUND ${this.round}`, winner.def.glow, false);
    }
  }

  _beginKo(loser, winner) {
    this.phase = 'ko';
    this.phaseTimer = 0;
    this._announce('K.O.!');
    winner.state = 'win';
    winner.stateFrame = 0;
    void loser;
  }

  _fireSpecial(fighter) {
    const move = MOVES.special;
    const startX = fighter.x + fighter.facing * (fighter.def.width / 2 + 10);
    this.projectiles.push({
      x: startX,
      y: fighter.y - 108,
      vx: fighter.facing * move.projectileSpeed,
      owner: fighter,
      damage: move.damage,
      radius: 14,
      color: fighter.def.projectileColor,
      core: fighter.def.projectileCore,
      hitstun: move.hitstun,
      blockstun: move.blockstun,
      push: move.push,
      hitstop: move.hitstop,
      shake: move.shake,
    });
    this.effects.impactRing(startX, fighter.y - 108, fighter.def.glow);
  }

  _resolveStrike(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || attacker.attackHasHit) return;
    if (!boxesOverlap(box, defender.hurtbox())) return;
    attacker.attackHasHit = true;
    const move = MOVES[attacker.attackName];
    const result = defender.takeHit(move, attacker, this.effects, this.sounds);
    defender.stunFrames = result.stun;
    if (result.ko) this._beginKo(defender, attacker);
  }

  _resolveProjectiles() {
    for (const p of this.projectiles) {
      p.x += p.vx;
      this.effects.trail(p.x, p.y, p.color, p.radius * 0.8);
      const foe = p.owner === this.p1 ? this.p2 : this.p1;
      if (foe.isDown()) continue;
      const box = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
      if (boxesOverlap(box, foe.hurtbox())) {
        const result = foe.takeHit(
          { damage: p.damage, hitstun: p.hitstun, blockstun: p.blockstun, push: p.push, hitstop: p.hitstop, shake: p.shake },
          p.owner, this.effects, this.sounds,
        );
        foe.stunFrames = result.stun;
        p.spent = true;
        if (result.ko) this._beginKo(foe, p.owner);
      }
    }
    this.projectiles = this.projectiles.filter(
      (p) => !p.spent && p.x > -40 && p.x < ARENA.width + 40,
    );
  }

  // Keep the fighters from standing inside each other.
  _separateFighters() {
    const a = this.p1;
    const b = this.p2;
    if (!a.onGround || !b.onGround || a.isDown() || b.isDown()) return;
    const minGap = (a.def.width + b.def.width) / 2 - 6;
    const gap = b.x - a.x;
    if (Math.abs(gap) < minGap) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
      const halfA = a.def.width / 2;
      const halfB = b.def.width / 2;
      a.x = Math.max(ARENA.leftWall + halfA, Math.min(ARENA.rightWall - halfA, a.x));
      b.x = Math.max(ARENA.leftWall + halfB, Math.min(ARENA.rightWall - halfB, b.x));
    }
  }

  _clickInside(rect) {
    const c = this.input.click;
    return !!rect && !!c && c.x >= rect.x && c.x <= rect.x + rect.w
      && c.y >= rect.y && c.y <= rect.y + rect.h;
  }

  update() {
    this.frame += 1;
    if (this.announcement) this.announcement.age += 1;
    if (this.frozen) return;

    // Mouse and keys on the title screen start the match.
    if (this.phase === 'title') {
      if (this.input.enterPressed || this.input.anyKeyPressed) {
        this.sounds.unlock();
        this.startMatch();
      } else if (this.input.click) {
        this.sounds.unlock();
        this.startMatch();
      }
      this.effects.update(ARENA.width, ARENA.groundY);
      return;
    }

    if (this.phase === 'matchEnd') {
      this.effects.update(ARENA.width, ARENA.groundY);
      if (this.input.rematchPressed || this.input.enterPressed || this.input.click) {
        this.startMatch();
      }
      return;
    }

    if (this.input.anyKeyPressed) this.sounds.unlock();

    switch (this.phase) {
      case 'intro': {
        this.phaseTimer += 1;
        if (this.phaseTimer === 1) this.sounds.bell();
        if (this.phaseTimer >= MATCH.roundCallFrames) this._startFight();
        break;
      }

      case 'fight': {
        this.secondsLeft -= 1 / 60;
        if (this.secondsLeft <= 0) {
          this.secondsLeft = 0;
          if (this.p1.health === this.p2.health) {
            // A drawn round is replayed, no pip for anyone.
            this._announce('DRAW — ROUND REPLAYED');
            this.phase = 'roundEnd';
            this.phaseTimer = 0;
            this._drawReplay = true;
          } else if (this.p1.health > this.p2.health) {
            this._awardRound(this.p1, this.p2, true);
          } else {
            this._awardRound(this.p2, this.p1, true);
          }
          break;
        }
        if (!this.effects.isFrozen()) {
          this.p1.update(this.input.p1, this.p2, this.effects, this.sounds);
          this.p2.update(this.input.p2, this.p1, this.effects, this.sounds);
          if (this.p1.takeSpecialReady()) this._fireSpecial(this.p1);
          if (this.p2.takeSpecialReady()) this._fireSpecial(this.p2);
          this._resolveStrike(this.p1, this.p2);
          this._resolveStrike(this.p2, this.p1);
          this._resolveProjectiles();
          this._separateFighters();
        }
        break;
      }

      case 'ko': {
        this.phaseTimer += 1;
        if (!this.effects.isFrozen()) {
          this.p1.update(this.input.p1, this.p2, this.effects, this.sounds);
          this.p2.update(this.input.p2, this.p1, this.effects, this.sounds);
        }
        if (this.phaseTimer >= MATCH.koFreezeFrames) {
          const winner = this.p1.isDown() ? this.p2 : this.p1;
          this._awardRound(winner, winner === this.p1 ? this.p2 : this.p1, false);
        }
        break;
      }

      case 'roundEnd': {
        this.phaseTimer += 1;
        if (this.phaseTimer >= MATCH.roundEndFrames) {
          if (this._drawReplay) {
            this._drawReplay = false;
            this._startRound();
          } else {
            this.round += 1;
            this._startRound();
          }
        }
        break;
      }

      default:
        break;
    }

    this.effects.update(ARENA.width, ARENA.groundY);
  }
}
