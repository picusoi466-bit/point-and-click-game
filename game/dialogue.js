// Luma and the Last Light — dialogue: what Bram says, and what Luma thinks.
// Bram remembers what you did: his lines change with the story flags.
// One clear job: the words of the evening.

/** A dialogue node: a speaker, lines to read in order, then optional choices. */
function node(speaker, lines, choices = null) {
  return { speaker, lines, choices };
}

/** Bram's greeting, chosen by what he remembers of the evening so far. */
export function bramGreeting(state) {
  if (state.lampLit) {
    return node('Bram', [
      'I can hear her singing from here, child. The lamp, I mean. She sings when she burns.',
      'You did it, Luma. The mail ship will see us tonight — and so will every sailor for ten miles.',
      'Now sit a while. The fire is warm, and you have earned the warmest chair.',
    ]);
  }
  if (state.doorUnlocked) {
    return node('Bram', [
      'Up you go, Luma — and mind the third step, it creaks like a gossip.',
      'Oil first, then fire. The lamp drinks before she burns. I taught you that, didn\u2019t I?',
    ]);
  }
  if (state.hasKey) {
    return node('Bram', [
      'You found it! That drawer eats keys like biscuits.',
      'The lamp room is through the door, up the stairs. Go on — the ship won\u2019t wait for my knee.',
    ]);
  }
  if (state.askedAboutKey) {
    return node('Bram', [
      'The key? In the desk drawer, where I always lose things. Take it, love — it\u2019s yours to carry now.',
    ]);
  }
  if (state.talkedBram) {
    return node('Bram', [
      'Still here, love? The lamp won\u2019t light itself, and my knee won\u2019t climb those stairs.',
      'Ask me about the key, or just go and find it. The desk drawer is where I always lose things.',
    ], [
      { label: 'Where is the key?', next: 'key' },
      { label: 'Why is the lamp dark?', next: 'dark' },
      { label: 'I\u2019ll fix it.', next: 'go' },
    ]);
  }
  return node('Bram', [
    'Luma, love. You felt it too, didn\u2019t you? The lamp went dark at dusk, and the mail ship rounds the rocks at midnight.',
    'My knee won\u2019t climb those stairs tonight. But yours will.',
  ], [
    { label: 'Why is the lamp dark?', next: 'dark' },
    { label: 'Where is the key?', next: 'key' },
    { label: 'I\u2019ll fix it.', next: 'go' },
  ]);
}

/** The branches of Bram's first conversation. */
export const BRAM_BRANCHES = {
  dark: node('Bram', [
    'The oil ran dry, that\u2019s all. A lamp is a thirsty thing — she drinks her oil before she\u2019ll take a flame.',
    'There\u2019s a can on the shelf, full as a sailor\u2019s promise. Take it with you when you go up.',
  ]),
  key: node('Bram', [
    'The lamp-room key? In the desk drawer, where I always lose things.',
    'Take it, love. A key is only useful in a young hand.',
  ]),
  go: node('Bram', [
    'That\u2019s my girl. Oil first, then fire — and mind the third step.',
  ]),
};

/** Luma's thoughts when she looks at things, by hotspot id and story state. */
export function examineLine(spotId, state) {
  switch (spotId) {
    case 'fireplace':
      return node('Luma', [
        'The fire hums low and steady. Bram\u2019s chair is warm from his nap — he pretends he never sleeps in it.',
      ]);
    case 'chart':
      return node('Luma', [
        'The chart shows the mail ship\u2019s course in Bram\u2019s careful ink. It rounds the rocks at midnight — and the rocks do not forgive a dark lamp.',
      ]);
    case 'window':
      return node('Luma', [
        'Rain lashes the glass. Somewhere out there in the black, the mail ship is coming — and it is looking for our light.',
      ]);
    case 'shelf':
      return state.hasOil
        ? node('Luma', ['The shelf is bare now, except for dust and a cobweb wearing a hat.'])
        : node('Luma', ['A dented oil can sits on the shelf. Lamp oil — the lamp drinks before it burns.']);
    case 'drawer':
      if (!state.drawerOpened) return node('Luma', ['The desk drawer. Bram keeps his charts here — and, by his own account, loses everything else here too.']);
      return state.hasKey
        ? node('Luma', ['Empty now, except dust and one bent nail.'])
        : node('Luma', ['Something brass glints inside the drawer.']);
    case 'door':
      return state.doorUnlocked
        ? node('Luma', ['The lamp-room door stands open. Warm light spills down the stairs.'])
        : node('Luma', ['Locked. The lamp room is up there, and the key is… somewhere. Bram would know. Bram always knows.']);
    case 'lamp':
      if (state.lampLit) return node('Luma', ['The great lamp turns and burns, gold and steady. She sings, just like Bram said.']);
      if (state.lampFilled) return node('Luma', ['The lamp is full of oil, her glass warm and waiting. Now she needs a flame — my lantern will do.']);
      return node('Luma', ['The great lamp is cold and dry. She needs oil before she\u2019ll drink fire — Bram\u2019s rule.']);
    case 'seawindow':
      return node('Luma', [
        state.lampLit
          ? 'Far out at sea, the mail ship answers with three flashes. Three flashes: we see you. We are safe.'
          : 'The sea is black glass tonight. Somewhere out there the mail ship searches the dark for a light that isn\u2019t there — yet.',
      ]);
    case 'lenses':
      return node('Luma', ['Spare lenses, polished bright as moons. Bram cleans one every Sunday, whether it needs it or not.']);
    case 'stairs':
      return node('Luma', ['The stairs wind down to the cottage, where the fire is warm and Bram is pretending not to nap.']);
    default:
      return node('Luma', ['Nothing more to see here.']);
  }
}

/** What Luma says when she tries to use the wrong thing in the wrong place. */
export function wrongUseLine(itemId, spotId) {
  if (itemId === 'lantern' && spotId === 'lamp') {
    return node('Luma', ['The lamp is dry as bone. Oil first, then fire — Bram would scold me.']);
  }
  if (itemId === 'lantern' && spotId === 'fireplace') {
    return node('Luma', ['My lantern is already lit. No need to borrow the fire\u2019s flame.']);
  }
  if (itemId === 'oilcan' && spotId === 'fireplace') {
    return node('Luma', ['Pour lamp oil on Bram\u2019s fire? He would have my head — and my supper.']);
  }
  if (itemId === 'notebook' && spotId === 'bram') {
    return node('Bram', ['Your notebook, eh? Better than my memory, that\u2019s sure. Write this down: oil first, then fire.']);
  }
  if (itemId === 'key') {
    return node('Luma', ['The key doesn\u2019t fit there. It only ever fit one lock — the lamp-room door.']);
  }
  return node('Luma', ['That doesn\u2019t work here.']);
}

/** The line when Luma picks something up. */
export function pickupLine(itemId) {
  if (itemId === 'key') {
    return node('Luma', ['The brass key! Heavy, warm from the drawer. The lamp-room door won\u2019t keep me out now.']);
  }
  if (itemId === 'oilcan') {
    return node('Luma', ['The oil can — full and sloshing. The lamp will drink well tonight.']);
  }
  return node('Luma', ['Taken.']);
}
