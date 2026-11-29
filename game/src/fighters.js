// Duel Bangau vs Komodo — fighter definitions. 100% original characters
// (a white heron and a Komodo dragon), original names and move names.
// Nothing here copies any commercial fighting game.
//
// Each fighter has 3 moves with DIFFERENT reach / recovery / damage:
//   jab     — fast, short, low damage
//   kick    — medium reach, medium recovery, medium damage
//   special — slow startup, long reach, big damage, long cooldown
// Move frame counts are in 60 Hz frames. y0/y1 are the attack box height
// band as fractions of the fighter's own height above the ground.
export const FIGHTERS = {
  bangau: {
    id: 'bangau',
    name: 'BANGAU',
    title: 'Bangau Putih',
    color: '#ece7d8', // pale heron white
    dark: '#8f8a7a',
    accent: '#d43d2a', // red crest
    beak: '#e8a13c',
    width: 58,
    height: 196,
    walkSpeed: 3.6,
    jumpVel: -13.5,
    hp: 100,
    armor: 0, // no damage soak, but faster + longer jab
    moves: {
      jab: {
        name: 'Patuk', startup: 4, active: 3, recovery: 8,
        reach: 66, damage: 5, hitstop: 3, knock: 2, y0: 0.62, y1: 0.92,
      },
      kick: {
        name: 'Tendang Sayap', startup: 8, active: 4, recovery: 14,
        reach: 104, damage: 9, hitstop: 4, knock: 4, y0: 0.08, y1: 0.45,
      },
      special: {
        name: 'Sayap Senja', startup: 16, active: 5, recovery: 24,
        reach: 168, damage: 16, hitstop: 5, knock: 9, cooldown: 180,
        y0: 0.35, y1: 0.95, lunge: 2.2,
      },
    },
  },
  komodo: {
    id: 'komodo',
    name: 'KOMODO',
    title: 'Komodo Raksasa',
    color: '#5d6b3a', // dark moss green
    dark: '#39411f',
    accent: '#c98a2e', // amber belly / eye
    beak: '#e6d8b0', // teeth
    width: 96,
    height: 158,
    walkSpeed: 2.6,
    jumpVel: -11.5,
    hp: 100,
    armor: 4, // thick hide: 4 fewer hitstun frames, min 6
    moves: {
      jab: {
        name: 'Tanduk Kepala', startup: 6, active: 3, recovery: 12,
        reach: 58, damage: 7, hitstop: 3, knock: 3, y0: 0.5, y1: 0.85,
      },
      kick: {
        name: 'Hentak Kaki', startup: 10, active: 4, recovery: 18,
        reach: 88, damage: 12, hitstop: 4, knock: 6, y0: 0.05, y1: 0.4,
      },
      special: {
        name: 'Ekor Badai', startup: 20, active: 6, recovery: 28,
        reach: 178, damage: 20, hitstop: 5, knock: 11, cooldown: 210,
        y0: 0.1, y1: 0.75, lunge: 1.2,
      },
    },
  },
};

export const FIGHTER_IDS = Object.keys(FIGHTERS);
