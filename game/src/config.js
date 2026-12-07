// Harbor Cup — shared constants: the pitch, the two teams, the match clock and
// the physics numbers every other module reads. One place, no magic numbers
// scattered through the game.
export const VIEW = { width: 1280, height: 720 };

// The pitch lives inside the canvas with room around it for the crowd stands
// (top and bottom) and the scoreboard bar (very top).
export const PITCH = { x: 70, y: 96, width: 1140, height: 540 };
export const GOAL = { mouth: 150, depth: 26 };
export const HUD = { height: 56 };

// A real two minutes stands in for a full ninety: the clock runs 0' to 90'.
export const MATCH_SECONDS = 120;
export const HALF_SECONDS = 60;
export const GOAL_CELEBRATION_SECONDS = 3.2;
export const KICKOFF_SECONDS = 1.4;

// Player and ball numbers, tuned by playing the game, not by guessing.
export const PLAYER = {
  radius: 13,
  walkSpeed: 235,
  sprintSpeed: 315,
  accel: 2400,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 15,
  tackleTime: 0.35,
  tackleCooldown: 0.9,
};
export const BALL = {
  radius: 8,
  friction: 1.15,
  stopSpeed: 12,
  passSpeed: 440,
  shootSpeed: 660,
  maxLooseSpeed: 900,
  controlRadius: 24,
  dribbleGap: 20,
};

// The two original clubs of the Harbor Cup. The Gulls attack to the right.
export const TEAMS = [
  {
    id: 0,
    name: 'Harbor Gulls',
    short: 'GUL',
    attackDir: 1,
    kit: '#2fa8e0',
    kitDark: '#1668a0',
    trim: '#ffffff',
    skin: ['#f2c89b', '#c98d5f', '#8a5a3b', '#f2c89b', '#c98d5f'],
  },
  {
    id: 1,
    name: 'Ember Foxes',
    short: 'FOX',
    attackDir: -1,
    kit: '#e4572e',
    kitDark: '#9c2f14',
    trim: '#ffd23f',
    skin: ['#f2c89b', '#8a5a3b', '#c98d5f', '#f2c89b', '#8a5a3b'],
  },
];

// Five a side: keeper, two defenders, two forwards. Spots are pitch fractions
// (0..1 across, 0..1 down) so the same table serves both halves.
export const FORMATION = [
  { role: 'gk', name: 'Maro', x: 0.045, y: 0.5 },
  { role: 'df', name: 'Pip', x: 0.22, y: 0.26 },
  { role: 'df', name: 'Sable', x: 0.22, y: 0.74 },
  { role: 'fw', name: 'Wren', x: 0.40, y: 0.32 },
  { role: 'fw', name: 'Kip', x: 0.40, y: 0.68 },
];
export const FOX_NAMES = ['Ash', 'Bram', 'Cinder', 'Dusk', 'Rowan'];

// What the crowd shouts when a goal goes in, one per scorer.
export const GOAL_LINES = [
  'TOP BINS!',
  'WHAT A STRIKE!',
  'THE CROWD ERUPTS!',
  'A HARBOR CUP CLASSIC!',
];
