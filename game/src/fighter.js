// EMBER CLASH — fighter.js
// One job: one fighter's body — its state machine, physics, attacks and
// hurtbox. It knows nothing about rounds, the timer or the other fighter's
// input; the game hands it an opponent and a snapshot of its player's input
// each frame and reads back what happened.

import { ARENA, MOVES } from './config.js';

const GRAVITY = 0.75;

// States that let the fighter turn to face the opponent.
const TURNABLE = new Set(['idle', 'walk', 'crouch', 'block']);
// States from which a new attack may start.
const ATTACKABLE = new Set(['idle', 'walk', 'crouch', 'block']);

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.homeX = x;
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.facing = facing;
    this.state = 'idle';
    this.stateFrame = 0;
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.attackName = null;
    this.attackHasHit = false;
    this.specialFired = false;
    this.walkPhase = 0;
    this.flashFrames = 0;
  }

  resetForRound(x, facing) {
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.facing = facing;
    this.state = 'idle';
    this.stateFrame = 0;
    this.health = 100;
    this.meter = 0;
    this.attackName = null;
    this.attackHasHit = false;
    this.specialFired = false;
    this.flashFrames = 0;
  }

  isBusy() {
    return this.state === 'jab' || this.state === 'kick' || this.state === 'special'
      || this.state === 'hit' || this.state === 'ko';
  }

  isDown() {
    return this.state === 'ko';
  }

  get height() {
    if (this.state === 'crouch' || this.state === 'ko') return this.def.crouchHeight;
    return this.def.height;
  }

  // The body box other attacks test against. Crouching shrinks it.
  hurtbox() {
    const h = this.height;
    return {
      x: this.x - this.def.width / 2,
      y: this.y - h,
      w: this.def.width,
      h,
    };
  }

  // The strike box, only while an attack is in its active frames.
  attackBox() {
    if (!this.attackName) return null;
    const move = MOVES[this.attackName];
    const inWindow = this.stateFrame >= move.startup
      && this.stateFrame < move.startup + (move.active ?? 0);
    if (!inWindow || this.attackName === 'special') return null;
    const range = this.attackName === 'jab' ? this.def.jabRange : this.def.kickRange;
    const front = this.x + this.facing * (this.def.width / 2);
    const reach = range;
    const top = this.attackName === 'kick' ? this.y - 95 : this.y - 125;
    const boxH = this.attackName === 'kick' ? 42 : 34;
    return {
      x: this.facing > 0 ? front : front - reach,
      y: top,
      w: reach,
      h: boxH,
    };
  }

  _startAttack(name) {
    this.attackName = name;
    this.state = name;
    this.stateFrame = 0;
    this.attackHasHit = false;
    this.specialFired = false;
    this.vx = 0;
  }

  _endAttack() {
    this.attackName = null;
    this.state = 'idle';
    this.stateFrame = 0;
  }

  gainMeter(amount) {
    this.meter = Math.min(100, this.meter + amount);
  }

  // Called by the game when a strike or projectile connects.
  takeHit(move, attacker, effects, sounds) {
    const blocked = this.state === 'block' && this.onGround;
    if (blocked) {
      const chip = Math.max(1, Math.round(move.damage * 0.1));
      this.health = Math.max(0, this.health - chip);
      this.state = 'hit';
      this.stateFrame = 0;
      this.attackName = null;
      this.vx = attacker.facing * 1.2;
      this.flashFrames = 4;
      effects.impactSparks(this.x - attacker.facing * this.def.width / 2, this.y - 110, '#9fd8ff', 6, 0.7);
      effects.damageNumber(this.x, this.y - this.height - 12, `BLOCK ${chip}`, '#9fd8ff');
      sounds.block();
      return { blocked: true, ko: this.health <= 0, stun: move.blockstun };
    }
    this.health = Math.max(0, this.health - move.damage);
    this.state = 'hit';
    this.stateFrame = 0;
    this.attackName = null;
    this.vx = attacker.facing * move.push;
    this.flashFrames = 6;
    this.gainMeter(4);
    attacker.gainMeter(move.meterGain ?? 8);
    const hx = this.x - attacker.facing * this.def.width / 2;
    const hy = this.y - 115;
    effects.impactSparks(hx, hy, attacker.def.glow, 12, 1);
    effects.impactRing(hx, hy, attacker.def.glow);
    effects.damageNumber(this.x, this.y - this.height - 12, `-${move.damage}`, attacker.def.glow);
    effects.hitstop(move.hitstop);
    effects.shake(move.shake);
    sounds.hit(move.damage / 16);
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.vx = attacker.facing * 4;
      effects.flash(10);
      sounds.ko();
      return { blocked: false, ko: true, stun: move.hitstun };
    }
    return { blocked: false, ko: false, stun: move.hitstun };
  }

  // One frame of the fighter. `input` is its player's Input state object,
  // `foe` the other fighter. Returns 'landed' on the frame it touches down.
  update(input, foe, effects, sounds) {
    if (this.flashFrames > 0) this.flashFrames -= 1;

    if (TURNABLE.has(this.state)) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }
    // Read held directions after the turn, so "away" is always away.
    const awayHeld = this.facing > 0 ? input.held.left : input.held.right;
    const towardHeld = this.facing > 0 ? input.held.right : input.held.left;

    switch (this.state) {
      case 'ko':
      case 'win':
        this.stateFrame += 1;
        break;

      case 'hit': {
        this.stateFrame += 1;
        const stun = this._lastStun ?? 12;
        if (this.stateFrame >= stun && this.health > 0) {
          this.state = 'idle';
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;
      }

      case 'jab':
      case 'kick':
      case 'special': {
        this.stateFrame += 1;
        const move = MOVES[this.attackName];
        const total = move.startup + (move.active ?? 0) + move.recover;
        if (this.attackName === 'special' && this.stateFrame === move.startup && !this.specialFired) {
          this.specialFired = true;
          this._specialReady = true;
        }
        if (this.stateFrame >= total) this._endAttack();
        break;
      }

      default: {
        // Idle / walk / crouch / block / jump.
        if (!this.onGround) {
          this.state = 'jump';
        } else if (awayHeld) {
          this.state = 'block';
        } else if (input.held.crouch) {
          this.state = 'crouch';
        } else if (towardHeld) {
          this.state = 'walk';
        } else {
          this.state = 'idle';
        }

        // Horizontal movement.
        if (this.onGround && !this.isBusy()) {
          if (this.state === 'walk') {
            const dir = towardHeld ? this.facing : -this.facing;
            this.vx = dir * this.def.speed;
            this.walkPhase += 0.22;
          } else {
            this.vx = 0;
          }
        }

        // Jump, only from the ground and not while blocking.
        if (input.pressed.jump && this.onGround && this.state !== 'block') {
          this.vy = this.def.jumpVelocity;
          this.onGround = false;
          this.state = 'jump';
          sounds.jump();
        }

        // Attacks, from any attackable ground state. Buffered input counts.
        if (this.onGround && ATTACKABLE.has(this.state)) {
          const buffered = input.buffer;
          if (buffered === 'jab' || input.pressed.jab) {
            this._startAttack('jab');
            input.buffer = null;
            sounds.whiff();
          } else if (buffered === 'kick' || input.pressed.kick) {
            this._startAttack('kick');
            input.buffer = null;
            sounds.whiff();
          } else if ((buffered === 'special' || input.pressed.special) && this.meter >= MOVES.special.cost) {
            this._startAttack('special');
            input.buffer = null;
            this.meter -= MOVES.special.cost;
            sounds.special();
          } else if (buffered === 'special' || input.pressed.special) {
            // Not enough meter: a dull click, no attack.
            input.buffer = null;
            sounds.block();
          }
        }
        break;
      }
    }

    // Physics: gravity, ground, walls.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= ARENA.groundY) {
        this.y = ARENA.groundY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.state = 'idle';
        effects.dust(this.x, this.y, 5);
      }
    }
    this.x += this.vx;
    if (this.state === 'hit' || this.state === 'ko') {
      // Knockback slides and decays.
      this.vx *= 0.82;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }
    const half = this.def.width / 2;
    if (this.x < ARENA.leftWall + half) this.x = ARENA.leftWall + half;
    if (this.x > ARENA.rightWall - half) this.x = ARENA.rightWall - half;
    return null;
  }

  // True once, on the frame the special's projectile should leave the hands.
  takeSpecialReady() {
    if (!this._specialReady) return false;
    this._specialReady = false;
    return true;
  }

  // The game stores the stun length on the fighter so hitstun survives the
  // frame it was applied in.
  set stunFrames(n) { this._lastStun = n; }
  get stunFrames() { return this._lastStun ?? 12; }
}
