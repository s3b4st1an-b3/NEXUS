type Outcome = "love" | "cart" | "approved" | "rejected";

export const mascotOutcomes = new EventTarget();

export function mascotOutcome(outcome: Outcome) {
  mascotOutcomes.dispatchEvent(
    new CustomEvent<Outcome>("reaction", { detail: outcome }),
  );
}

export const poses = {
  idle: [0],
  walk: [0, 1, 0, 1],
  run: [1, 0, 1],
  jump: [0, 3, 6, 0],
  happy: [0, 2, 6],
  laugh: [2, 3, 2],
  angry: [4, 3, 4],
  surprised: [5, 0],
  thinking: [4],
  sleep: [7],
  wave: [8, 6, 8],
  cart: [5, 3, 6, 2],
  approved: [0, 5, 6, 8, 6],
  rejected: [5, 4],
  love: [2, 6, 2],
  popcorn: [4, 2, 4, 3],
  attack: [1, 3, 5],
  teleport: [5, 0, 8],
} as const;

export type Pose = keyof typeof poses;

export const reactions = {
  wave: [1300, 2],
  thinking: [1200, 1],
  surprised: [850, 1],
  popcorn: [1800, 1],
  happy: [1050, 1],
  laugh: [1000, 2],
  jump: [780, 2],
  angry: [900, 2],
  attack: [800, 2],
  teleport: [950, 2],
  cart: [1550, 3],
  love: [1550, 3],
  approved: [2200, 4],
  rejected: [1700, 4],
} as const;

export type Reaction = keyof typeof reactions;
