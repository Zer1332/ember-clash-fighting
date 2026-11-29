// EMBER CLASH — input.js
// One job: read the keyboard and mouse and turn them into per-frame,
// edge-triggered actions for both players. The game never touches
// `keydown` directly; it asks this module what each player did this frame.

const KEYMAP_P1 = {
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'jump',
  KeyS: 'crouch',
  KeyF: 'jab',
  KeyG: 'kick',
  KeyH: 'special',
};

const KEYMAP_P2 = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'jump',
  ArrowDown: 'crouch',
  Comma: 'jab',
  Period: 'kick',
  Slash: 'special',
};

// An attack pressed up to this many frames ago still comes out, so a tap
// landing just before recovery ends — or during hitstop, when the fighters
// do not update — is not swallowed. 12 frames is about 200 ms.
const INPUT_BUFFER_FRAMES = 12;

function emptyPlayerState() {
  return {
    held: { left: false, right: false, jump: false, crouch: false },
    // pressedThisFrame is set by the key handler, consumed by the game.
    pressed: { jump: false, jab: false, kick: false, special: false },
    // buffered attack name + age in frames, or null.
    buffer: null,
    bufferAge: 0,
  };
}

export class Input {
  constructor(canvas) {
    this.p1 = emptyPlayerState();
    this.p2 = emptyPlayerState();
    this.anyKeyPressed = false;
    this.enterPressed = false;
    this.rematchPressed = false;
    // Last mouse click in canvas CSS pixels, consumed by the game.
    this.click = null;
    this._canvas = canvas;
    this._onKeyDown = (event) => this._handleKey(event, true);
    this._onKeyUp = (event) => this._handleKey(event, false);
    this._onClick = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousedown', this._onClick);
  }

  _handleKey(event, down) {
    // Arrow keys and space scroll the page; the game owns them.
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    this.anyKeyPressed = true;
    if (event.code === 'Enter' && down) this.enterPressed = true;
    if (event.code === 'KeyR' && down) this.rematchPressed = true;
    const p1Action = KEYMAP_P1[event.code];
    const p2Action = KEYMAP_P2[event.code];
    if (p1Action) this._apply(this.p1, p1Action, down);
    if (p2Action) this._apply(this.p2, p2Action, down);
  }

  _apply(player, action, down) {
    if (action in player.held) {
      player.held[action] = down;
      if (action === 'jump' && down) player.pressed.jump = true;
      return;
    }
    // Attack keys: only the press edge matters; buffer it.
    if (down && (action === 'jab' || action === 'kick' || action === 'special')) {
      player.pressed[action] = true;
      player.buffer = action;
      player.bufferAge = 0;
    }
  }

  // Called once per frame by the game loop, after the game has read the
  // pressed flags: ages the input buffers and clears the edge flags.
  endFrame() {
    for (const player of [this.p1, this.p2]) {
      player.pressed.jump = false;
      player.pressed.jab = false;
      player.pressed.kick = false;
      player.pressed.special = false;
      if (player.buffer !== null) {
        player.bufferAge += 1;
        if (player.bufferAge > INPUT_BUFFER_FRAMES) player.buffer = null;
      }
    }
    this.anyKeyPressed = false;
    this.enterPressed = false;
    this.rematchPressed = false;
    this.click = null;
  }
}
