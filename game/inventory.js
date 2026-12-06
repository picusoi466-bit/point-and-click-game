// Luma and the Last Light — the satchel: what Luma carries, and the strip that shows it.
// One clear job: the inventory model and its bottom-bar rendering.

import { drawItemIcon } from './art.js';

/** The objects of the evening. `takeable` items can be picked up; the rest start carried. */
export const ITEMS = {
  lantern: {
    id: 'lantern', name: 'Lantern', takeable: false,
    blurb: 'Your lantern, still burning. Its flame is small — but a flame is a flame.',
  },
  notebook: {
    id: 'notebook', name: 'Notebook', takeable: false,
    blurb: 'Your notebook, full of Bram\u2019s sayings. The latest: \u201COil first, then fire.\u201D',
  },
  key: {
    id: 'key', name: 'Brass Key', takeable: true,
    blurb: 'A heavy brass key, warm from the drawer. It fits the lamp-room door, surely.',
  },
  oilcan: {
    id: 'oilcan', name: 'Oil Can', takeable: true,
    blurb: 'A dented oil can, sloshing full. Lamp oil — the lamp drinks before it burns.',
  },
};

/** What Luma starts the evening carrying: lantern and notebook — two objects in the strip. */
export function startingInventory() {
  return ['lantern', 'notebook'];
}

/** Add an item id to the inventory, unless it is already there. Returns true if added. */
export function addItem(inventory, itemId) {
  if (inventory.includes(itemId)) return false;
  inventory.push(itemId);
  return true;
}

/** Render the satchel strip into #slots, with canvas-painted icons. */
export function renderInventory(inventory, selectedItem, onSelect) {
  const slots = document.getElementById('slots');
  slots.replaceChildren();
  for (const itemId of inventory) {
    const item = ITEMS[itemId];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'slot' + (selectedItem === itemId ? ' selected' : '');
    button.title = item.name;
    button.setAttribute('aria-label', item.name);
    const icon = document.createElement('canvas');
    icon.width = 60;
    icon.height = 60;
    drawItemIcon(icon.getContext('2d'), itemId, 60);
    const label = document.createElement('span');
    label.className = 'slotName';
    label.textContent = item.name;
    button.append(icon, label);
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      onSelect(itemId);
    });
    slots.append(button);
  }
  const hint = document.getElementById('selectedHint');
  if (selectedItem) {
    hint.textContent = `Holding: ${ITEMS[selectedItem].name} — click something in the scene to use it.`;
  } else {
    hint.textContent = 'Click an object, then click where to use it.';
  }
}
