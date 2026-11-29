// EMBER CLASH — config.js
// One job: every tunable number of the game lives here, so balance is edited
// in one place. No logic, no drawing, just data.

export const ARENA = {
  width: 960,
  height: 540,
  groundY: 462,
  leftWall: 30,
  rightWall: 930,
};

export const MATCH = {
  maxHealth: 100,
  maxMeter: 100,
  roundTimeSeconds: 60,
  roundsToWin: 2,
  // Frames (at 60 fps) each announcement stays on screen.
  roundCallFrames: 75,
  fightCallFrames: 40,
  koFreezeFrames: 55,
  roundEndFrames: 130,
};

// Attack data. range is the reach of the strike in pixels from the fighter's
// front edge; damage is health lost on a clean hit; hitstun/blockstun are the
// frames the defender is locked after the hit; push is knockback in pixels.
export const MOVES = {
  jab: {
    startup: 4, active: 4, recover: 9,
    range: 62, damage: 6, hitstun: 11, blockstun: 7, push: 2.5,
    hitstop: 4, shake: 2, meterGain: 6,
  },
  kick: {
    startup: 8, active: 5, recover: 15,
    range: 86, damage: 10, hitstun: 15, blockstun: 9, push: 5,
    hitstop: 7, shake: 5, meterGain: 9,
  },
  special: {
    startup: 12, recover: 24, cost: 50,
    damage: 16, hitstun: 18, blockstun: 10, push: 7,
    hitstop: 10, shake: 7, projectileSpeed: 7.5,
  },
};

// The two fighters. Everything that makes Ember and Tide different:
// silhouette, colours, reach, speed and their special projectile.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'Fire-Sprite Brawler',
    body: '#ff7a1a',
    bodyDark: '#c73e00',
    glow: '#ffd23f',
    accent: '#ff3b1f',
    hair: '#ffc21a',
    skin: '#ffb37a',
    speed: 3.6,
    jumpVelocity: -13.5,
    width: 56,
    height: 148,
    crouchHeight: 102,
    jabRange: 62,
    kickRange: 86,
    specialName: 'EMBER BURST',
    projectileColor: '#ff9a1f',
    projectileCore: '#ffe066',
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'Water-Wisp Duelist',
    body: '#1fb6c9',
    bodyDark: '#0b6e8a',
    glow: '#7fe7f2',
    accent: '#2f7bff',
    hair: '#8ef0ff',
    skin: '#bfe9ff',
    speed: 3.1,
    jumpVelocity: -13.0,
    width: 54,
    height: 158,
    crouchHeight: 106,
    jabRange: 70,
    kickRange: 100,
    specialName: 'TIDE SURGE',
    projectileColor: '#2fa8ff',
    projectileCore: '#bfefff',
  },
};

export const CONTROLS = {
  p1: [
    { keys: 'A / D', action: 'Move' },
    { keys: 'W', action: 'Jump' },
    { keys: 'S', action: 'Crouch' },
    { keys: 'Hold ← away', action: 'Block' },
    { keys: 'F', action: 'Jab' },
    { keys: 'G', action: 'Kick' },
    { keys: 'H', action: 'Special' },
  ],
  p2: [
    { keys: '← / →', action: 'Move' },
    { keys: '↑', action: 'Jump' },
    { keys: '↓', action: 'Crouch' },
    { keys: 'Hold ← away', action: 'Block' },
    { keys: ',', action: 'Jab' },
    { keys: '.', action: 'Kick' },
    { keys: '/', action: 'Special' },
  ],
};
