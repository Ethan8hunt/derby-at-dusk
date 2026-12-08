// Every tuning number and colour in one place. The pitch is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The pitch rectangle (the grass), inside the stands. */
export const PITCH = { x: 96, y: 96, width: 1088, height: 528 };

/** Goal mouths: centred on each end line. Rovers (amber) attack the right goal. */
export const GOAL = { halfHeight: 78, depth: 26 };

/** A match lasts this long in real seconds; the clock shows it as 0' to 90'. */
export const MATCH_SECONDS = 120;

/** Stamina: sprint drains, walking and standing refill. Speed scales with stamina. */
export const STAMINA = { max: 100, sprintDrain: 26, regen: 11, tiredBelow: 25 };

export const PLAYER = {
  radius: 13,
  walkSpeed: 205,
  sprintSpeed: 305,
  accel: 1500,
  /** How close a player must be to take a loose ball. */
  trapRadius: 24,
  /** Tackle cooldown after a steal attempt, in seconds. */
  tackleCooldown: 0.9,
};

export const BALL = {
  radius: 8,
  /** Rolling friction: velocity kept per second. */
  friction: 0.62,
  /** A pass travels at this speed, plus a little for distance. */
  passSpeed: 430,
  /** A shot's speed; a shot also rises (see z). */
  shotSpeed: 640,
  /** How high a shot rises, in pixels of draw offset. */
  shotHeight: 46,
  /** Lofted passes rise a little too, so the pass visibly travels. */
  passHeight: 16,
  gravity: 260,
};

export const AI = {
  /** An opponent shoots when this close to the goal it attacks. */
  shootRange: 330,
  /** An opponent passes when a defender is this close. */
  pressRadius: 70,
  /** How often (per second) a carrier re-decides pass vs dribble. */
  decideEvery: 0.55,
  /** Goalkeeper: how fast it shuffles along its line, and how fast it dives. */
  keeperShuffle: 150,
  keeperDive: 430,
};

/** The two teams. Names, kits and numbers are original — no real club is named. */
export const TEAMS = {
  home: {
    id: 'home',
    name: 'Harbourside Rovers',
    short: 'ROV',
    shirt: '#f5a623',
    shorts: '#1d3557',
    socks: '#f5a623',
    trim: '#7a4d00',
    attackX: 1, // attacks the right-hand goal
  },
  away: {
    id: 'away',
    name: 'Dockside Blues',
    short: 'DOC',
    shirt: '#3b82f6',
    shorts: '#f8fafc',
    socks: '#3b82f6',
    trim: '#1e3a8a',
    attackX: -1, // attacks the left-hand goal
  },
};

/** Squad: number, name and home-spot (fractions of the pitch, from the team's own goal). */
export const SQUAD = [
  { number: 1, name: 'Marlowe', role: 'keeper', fx: 0.04, fy: 0.5 },
  { number: 4, name: 'Okafor', role: 'defender', fx: 0.26, fy: 0.24 },
  { number: 5, name: 'Lindqvist', role: 'defender', fx: 0.26, fy: 0.76 },
  { number: 8, name: 'Adeyemi', role: 'midfield', fx: 0.52, fy: 0.38 },
  { number: 10, name: 'Ferreira', role: 'striker', fx: 0.62, fy: 0.62 },
];
export const SQUAD_AWAY = [
  { number: 1, name: 'Kowalski', role: 'keeper', fx: 0.04, fy: 0.5 },
  { number: 3, name: 'Novak', role: 'defender', fx: 0.26, fy: 0.24 },
  { number: 6, name: 'Petrov', role: 'defender', fx: 0.26, fy: 0.76 },
  { number: 7, name: 'Diallo', role: 'midfield', fx: 0.52, fy: 0.62 },
  { number: 9, name: 'Moreau', role: 'striker', fx: 0.62, fy: 0.38 },
];

export const PALETTE = {
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: '#eef7ee',
  stand: '#232a38',
  standRoof: '#161c28',
  crowdA: '#e8b4b8',
  crowdB: '#b8c7e8',
  crowdC: '#f2d38a',
  crowdD: '#9fd6a8',
  ball: '#f8fafc',
  ballShadow: 'rgba(0,0,0,0.35)',
  panel: '#101623',
  panelEdge: '#2b3648',
  text: '#eef1f5',
  muted: '#9aa5b5',
  gold: '#f2c94c',
  banner: '#f5a623',
  bannerText: '#1d1300',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'derby-at-dusk.best';
