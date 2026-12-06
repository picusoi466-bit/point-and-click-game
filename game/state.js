// Luma and the Last Light — game state: flags, scene, inventory and progress.
// One clear job: hold the truth about the evening, and nothing else.

export const SCENES = {
  cottage: 'cottage',
  lamp: 'lamp',
};

/** Fresh state for a new evening. */
export function freshState() {
  return {
    screen: 'title', // 'title' | 'playing' | 'won'
    scene: SCENES.cottage,
    lumaX: 250, // Luma's feet, in stage coordinates
    lumaFacing: 1, // 1 = right, -1 = left
    lumaWalking: false,
    // Story flags — Bram remembers each of these.
    talkedBram: false,
    askedAboutKey: false,
    drawerOpened: false,
    hasKey: false,
    hasOil: false,
    doorUnlocked: false,
    lampFilled: false,
    lampLit: false,
    shipAnswered: false,
    // Run statistics, shown on the win screen.
    clicks: 0,
    startedAt: 0,
    finishedAt: 0,
    // Dialogue the player is in the middle of, or null.
    dialogue: null,
    // Inventory selection: the id of the item held up for use, or null.
    selectedItem: null,
  };
}

/** The three beats of the evening, in order. Used for hints and the win check. */
export function storyBeat(state) {
  if (state.lampLit) return 'lit';
  if (state.doorUnlocked) return 'upstairs';
  if (state.hasKey) return 'key';
  if (state.talkedBram) return 'asked';
  return 'start';
}

/** True once the lamp is lit and the ship has answered: the evening is won. */
export function isWon(state) {
  return state.lampLit && state.shipAnswered;
}

/** Seconds since the evening began, for the win screen. */
export function elapsedSeconds(state) {
  const end = state.finishedAt || Date.now();
  return Math.max(1, Math.round((end - state.startedAt) / 1000));
}
