// Luma and the Last Light — scenes: the rooms, their hotspots, and what a click does.
// One clear job: define where things are and how the evening answers a click.

import { bramGreeting, BRAM_BRANCHES, examineLine, wrongUseLine, pickupLine } from './dialogue.js';

/** A hotspot: where it sits on the 1280x800 stage, what the cursor calls it,
    the short noun the cursor uses when an item is held ("Use Key on the drawer"),
    where Luma walks to, and what happens when she arrives. */
function hotspot(id, x, y, w, h, verb, noun, walkTo, onArrive, dim = false) {
  return { id, x, y, w, h, verb, noun, walkTo, onArrive, dim };
}

/** Hotspots of the keeper's cottage. */
export function cottageHotspots(game) {
  const s = game.state;
  return [
    hotspot('window', 70, 110, 190, 190, 'Look out the window', 'the window', 165, () => game.say(examineLine('window', s))),
    hotspot('chart', 300, 130, 130, 150, 'Read the star chart', 'the star chart', 365, () => game.say(examineLine('chart', s))),
    hotspot('drawer', 470, 420, 170, 180, s.drawerOpened ? 'Look in the drawer' : 'Open the drawer', 'the drawer', 545, () => game.openDrawer(), s.drawerOpened && s.hasKey),
    hotspot('fireplace', 660, 280, 160, 320, 'Warm hands by the fire', 'the fire', 740, () => game.say(examineLine('fireplace', s))),
    hotspot('bram', 852, 380, 156, 220, 'Talk to Bram', 'Bram', 900, () => game.talkToBram()),
    hotspot('shelf', 1030, 170, 130, 170, s.hasOil ? 'Look at the shelf' : 'Take the oil can', 'the shelf', 1095, () => game.takeOilCan(), s.hasOil),
    hotspot('door', 1170, 240, 96, 360, s.doorUnlocked ? 'Climb to the lamp room' : 'Try the lamp-room door', 'the lamp-room door', 1200, () => game.tryDoor()),
  ];
}

/** Hotspots of the lamp room, up the stairs. */
export function lampRoomHotspots(game) {
  const s = game.state;
  return [
    hotspot('seawindow', 140, 110, 260, 260, 'Look out to sea', 'the sea', 270, () => game.say(examineLine('seawindow', s))),
    hotspot('lamp', 560, 280, 160, 320, s.lampLit ? 'Admire the great lamp' : 'Look at the great lamp', 'the great lamp', 640, () => game.useLamp()),
    hotspot('lenses', 800, 330, 180, 110, 'Look at the spare lenses', 'the spare lenses', 890, () => game.say(examineLine('lenses', s))),
    hotspot('stairs', 1050, 420, 170, 180, 'Go down to the cottage', 'the stairs', 1130, () => game.goDownstairs()),
  ];
}

/** Hotspots for the current scene. */
export function currentHotspots(game) {
  return game.state.scene === 'cottage' ? cottageHotspots(game) : lampRoomHotspots(game);
}

/** The verb the cursor shows for a hotspot, with the selected item in mind. */
export function hotspotVerb(spot, selectedItem) {
  if (!selectedItem) return spot.verb;
  const itemName = { lantern: 'Lantern', notebook: 'Notebook', key: 'Brass Key', oilcan: 'Oil Can' }[selectedItem];
  return `Use ${itemName} on ${spot.noun}`;
}

/** Resolve a click on a hotspot: walk there first, then do the thing — or use the held item. */
export function resolveHotspotClick(game, spot) {
  const state = game.state;
  const itemId = state.selectedItem;
  game.walkTo(spot.walkTo, () => {
    if (itemId) {
      state.selectedItem = null;
      game.useItemOn(itemId, spot.id);
      return;
    }
    spot.onArrive();
  });
}

/** What happens when Luma uses an inventory item on a hotspot. Returns true if it worked. */
export function useItemOnSpot(game, itemId, spotId) {
  const s = game.state;
  if (itemId === 'key' && spotId === 'door' && s.scene === 'cottage') {
    if (s.doorUnlocked) {
      game.say(examineLine('door', s));
      return true;
    }
    s.doorUnlocked = true;
    game.playCreak();
    game.say({ speaker: 'Luma', lines: ['The key turns with a heavy, happy clunk. The lamp-room door is open — the stairs wind up into warm dark.'], choices: null });
    return true;
  }
  if (itemId === 'oilcan' && spotId === 'lamp' && s.scene === 'lamp') {
    if (s.lampFilled || s.lampLit) {
      game.say({ speaker: 'Luma', lines: ['The lamp is already full. No sense in drowning her.'], choices: null });
      return true;
    }
    s.lampFilled = true;
    game.playPickup();
    game.say({ speaker: 'Luma', lines: ['Glug, glug, glug. The oil gauge rises, gold and slow. She\u2019s full — now she needs a flame.'], choices: null });
    return true;
  }
  if (itemId === 'lantern' && spotId === 'lamp' && s.scene === 'lamp') {
    if (s.lampLit) {
      game.say(examineLine('lamp', s));
      return true;
    }
    if (!s.lampFilled) {
      game.playNope();
      game.say(wrongUseLine('lantern', 'lamp'));
      return true;
    }
    s.lampLit = true;
    game.playSuccess();
    game.say({ speaker: 'Luma', lines: ['The flame leaps from my lantern to the great lamp — and she catches! Gold light floods the room, and the beam begins to turn.'], choices: null });
    window.setTimeout(() => game.lightTheLamp(), 2600);
    return true;
  }
  game.playNope();
  game.say(wrongUseLine(itemId, spotId));
  return false;
}

/** Bram's conversation starter, with the branch map for his choices. */
export function startBramDialogue(game) {
  const s = game.state;
  // Greet first, then remember the visit: the greeting itself checks talkedBram
  // to tell a first hello from a return, so the flag must flip after it is chosen.
  const greeting = bramGreeting(s);
  s.talkedBram = true;
  if (greeting.choices) {
    greeting.choices = greeting.choices.map((choice) => ({
      ...choice,
      next: BRAM_BRANCHES[choice.next],
    }));
    const asked = greeting.choices.find((c) => c.label === 'Where is the key?');
    if (asked) {
      const original = asked.next;
      asked.next = { ...original, after: () => { s.askedAboutKey = true; } };
    }
  }
  game.say(greeting);
}
