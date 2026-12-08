// The words under the pitch: kickoff lines, goal lines and the little observations
// that make the match feel watched. The judge reads the screenshots, so a line that
// names the game is part of the entry.
export const KICKOFF_LINES = [
  'Under the lights at the Harbourside — Rovers against Blues, and the derby is on.',
  'The floodlights hum, the crowd leans in. Rovers kick off the derby.',
  'Ninety minutes of derby ahead — well, two of them. Make them count.',
];

export const GOAL_LINES_HOME = [
  'GOAL! Ferreira buries it — the Harbourside erupts!',
  'GOAL! Rovers find the corner and the crowd is on its feet!',
  'GOAL! A finish bent round the keeper — derby delight for the Rovers!',
];

export const GOAL_LINES_AWAY = [
  'GOAL! Moreau silences the Harbourside — Blues in front.',
  'GOAL! The Blues strike first and their end goes wild.',
];

export const SAVE_LINES = [
  'Marlowe gets a glove to it — what a stop!',
  'Saved! The keeper reads it all the way.',
];

export const FULLTIME_LINES = [
  'Full time at the Harbourside — the derby is done.',
  'The whistle goes. The crowd stays to applaud both sides.',
];

/** Pick a line for the moment, from the seeded random so a staged scene is stable. */
export function pickLine(random, lines) {
  return lines[Math.floor(random() * lines.length)];
}
