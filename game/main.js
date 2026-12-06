// Luma and the Last Light — main: the evening's conductor.
// Boots the game, walks Luma, runs dialogue, answers clicks, and paints each frame.
// One clear job: wire the pieces together and keep the evening moving.

import { freshState, storyBeat, isWon, elapsedSeconds } from './state.js';
import { drawScene } from './art.js';
import { startingInventory, addItem, renderInventory, ITEMS } from './inventory.js';
import { currentHotspots, resolveHotspotClick, useItemOnSpot, startBramDialogue, hotspotVerb } from './scene.js';
import { examineLine, pickupLine } from './dialogue.js';
import {
  ensureAudio, toggleMuted, isMuted,
  playClick, playPickup as sfxPickup, playCreak as sfxCreak,
  playTalk, playSuccess as sfxSuccess, playNope as sfxNope,
} from './audio.js';

const WALK_SPEED = 560; // stage pixels per second: brisk, never a wait.
const SCENE_NAMES = { cottage: 'The Keeper\u2019s Cottage', lamp: 'The Lamp Room' };

class LumaGame {
  constructor() {
    this.state = freshState();
    this.inventory = startingInventory();
    this.canvas = document.getElementById('scene');
    this.ctx = this.canvas.getContext('2d');
    this.hotspotLayer = document.getElementById('hotspots');
    this.cursorLabel = document.getElementById('cursorLabel');
    this.dialogueBox = document.getElementById('dialogue');
    this.walkTarget = null;
    this.walkDone = null;
    this.instant = new URLSearchParams(location.search).get('instant') === '1';
    this.lastFrame = performance.now();
    this.bindChrome();
    this.buildHotspots();
    this.renderAll();
    requestAnimationFrame((t) => this.frame(t));
    this.stageShot();
  }

  // ---- chrome: title screen, buttons, scaling ----

  bindChrome() {
    document.getElementById('beginBtn').addEventListener('click', () => this.beginEvening());
    document.getElementById('againBtn').addEventListener('click', () => this.restart());
    document.getElementById('restartBtn').addEventListener('click', () => this.restart());
    document.getElementById('soundBtn').addEventListener('click', (event) => {
      ensureAudio();
      const muted = toggleMuted();
      event.currentTarget.classList.toggle('muted', muted);
      event.currentTarget.title = muted ? 'Sound off — click for sound' : 'Sound on — click to mute';
    });
    this.dialogueBox.addEventListener('click', (event) => {
      if (event.target.closest('#choices button')) return;
      this.advanceDialogue();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.state.selectedItem) {
        this.state.selectedItem = null;
        this.renderAll();
      }
      if ((event.key === ' ' || event.key === 'Enter') && this.dialogueOpen()) {
        event.preventDefault();
        this.advanceDialogue();
      }
    });
    const fitStage = () => {
      const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
      document.getElementById('stage').style.transform = `scale(${scale})`;
    };
    window.addEventListener('resize', fitStage);
    fitStage();
  }

  beginEvening() {
    ensureAudio();
    playClick();
    this.state.screen = 'playing';
    this.state.startedAt = Date.now();
    document.getElementById('titleScreen').hidden = true;
    this.say({ speaker: 'Luma', lines: ['Dusk, rain, and a dark lamp. Bram says the mail ship rounds the rocks at midnight — and I am the only pair of legs in this house that still climbs stairs.'], choices: null });
  }

  restart() {
    playClick();
    this.state = freshState();
    this.inventory = startingInventory();
    this.walkTarget = null;
    this.walkDone = null;
    document.getElementById('winScreen').hidden = true;
    document.getElementById('titleScreen').hidden = false;
    this.buildHotspots();
    this.renderAll();
  }

  // ---- hotspots: buttons over the painting ----

  buildHotspots() {
    this.hotspotLayer.replaceChildren();
    for (const spot of currentHotspots(this)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hotspot';
      button.dataset.spot = spot.id;
      button.style.left = `${spot.x}px`;
      button.style.top = `${spot.y}px`;
      button.style.width = `${spot.w}px`;
      button.style.height = `${spot.h}px`;
      button.setAttribute('aria-label', spot.verb);
      button.addEventListener('mouseenter', () => this.showVerb(spot));
      button.addEventListener('mousemove', (event) => this.moveVerb(event));
      button.addEventListener('mouseleave', () => this.hideVerb());
      button.addEventListener('click', () => this.clickHotspot(spot));
      this.hotspotLayer.append(button);
    }
  }

  clickHotspot(spot) {
    if (this.state.screen !== 'playing' || this.dialogueOpen()) return;
    ensureAudio();
    this.state.clicks += 1;
    playClick();
    resolveHotspotClick(this, spot);
    this.renderAll();
  }

  showVerb(spot) {
    if (this.state.screen !== 'playing') return;
    this.cursorLabel.textContent = hotspotVerb(spot, this.state.selectedItem);
    this.cursorLabel.hidden = false;
  }

  moveVerb(event) {
    const stage = document.getElementById('stage').getBoundingClientRect();
    this.cursorLabel.style.left = `${(event.clientX - stage.left) / (stage.width / 1280)}px`;
    this.cursorLabel.style.top = `${(event.clientY - stage.top) / (stage.height / 800)}px`;
  }

  hideVerb() {
    this.cursorLabel.hidden = true;
  }

  // ---- walking: Luma answers at once, then the deed is done ----

  walkTo(targetX, onArrive) {
    const state = this.state;
    if (this.instant || Math.abs(state.lumaX - targetX) < 4) {
      state.lumaX = targetX;
      state.lumaWalking = false;
      onArrive();
      return;
    }
    state.lumaFacing = targetX >= state.lumaX ? 1 : -1;
    state.lumaWalking = true;
    this.walkTarget = targetX;
    this.walkDone = onArrive;
  }

  stepWalk(dtSeconds) {
    if (this.walkTarget === null) return;
    const state = this.state;
    const step = WALK_SPEED * dtSeconds;
    const remaining = this.walkTarget - state.lumaX;
    if (Math.abs(remaining) <= step) {
      state.lumaX = this.walkTarget;
      state.lumaWalking = false;
      const done = this.walkDone;
      this.walkTarget = null;
      this.walkDone = null;
      if (done) done();
      return;
    }
    state.lumaX += Math.sign(remaining) * step;
  }

  // ---- sound effects the scenes ask for by name ----
  // scene.js calls these on the game; they delegate to the synth in audio.js.
  playCreak() { sfxCreak(); }
  playPickup() { sfxPickup(); }
  playSuccess() { sfxSuccess(); }
  playNope() { sfxNope(); }

  // ---- dialogue ----

  dialogueOpen() {
    return this.state.dialogue !== null;
  }

  say(dialogueNode) {
    this.state.dialogue = { node: dialogueNode, line: 0 };
    this.state.dialogue.node.after?.();
    playTalk();
    this.showDialogueLine();
  }

  showDialogueLine() {
    const dialogue = this.state.dialogue;
    if (!dialogue) return;
    const node = dialogue.node;
    document.getElementById('speaker').textContent = node.speaker;
    document.getElementById('dialogueText').textContent = node.lines[dialogue.line];
    const choicesBox = document.getElementById('choices');
    choicesBox.replaceChildren();
    const lastLine = dialogue.line >= node.lines.length - 1;
    document.getElementById('dialogueHint').style.visibility = lastLine && !node.choices ? 'visible' : 'hidden';
    if (lastLine && node.choices) {
      for (const choice of node.choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.label;
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          playClick();
          this.say(choice.next);
        });
        choicesBox.append(button);
      }
    }
    this.dialogueBox.hidden = false;
  }

  advanceDialogue() {
    const dialogue = this.state.dialogue;
    if (!dialogue) return;
    playClick();
    if (dialogue.line < dialogue.node.lines.length - 1) {
      dialogue.line += 1;
      this.showDialogueLine();
      return;
    }
    if (dialogue.node.choices) return; // a choice must be picked.
    this.state.dialogue = null;
    this.dialogueBox.hidden = true;
  }

  // ---- the deeds of the evening ----

  openDrawer() {
    const s = this.state;
    if (!s.drawerOpened) {
      s.drawerOpened = true;
      this.playCreak();
      this.say({ speaker: 'Luma', lines: ['The drawer sticks — then gives, with a groan. Inside, under a stack of old charts… something brass glints.'], choices: null });
      return;
    }
    if (!s.hasKey) {
      s.hasKey = true;
      addItem(this.inventory, 'key');
      this.playPickup();
      this.say(pickupLine('key'));
      this.renderAll();
      return;
    }
    this.say(examineLine('drawer', s));
  }

  takeOilCan() {
    const s = this.state;
    if (s.hasOil) {
      this.say(examineLine('shelf', s));
      return;
    }
    s.hasOil = true;
    addItem(this.inventory, 'oilcan');
    this.playPickup();
    this.say(pickupLine('oilcan'));
    this.renderAll();
  }

  tryDoor() {
    const s = this.state;
    if (s.doorUnlocked) {
      this.goUpstairs();
      return;
    }
    this.playNope();
    this.say(examineLine('door', s));
  }

  goUpstairs() {
    this.playCreak();
    this.state.scene = 'lamp';
    this.state.lumaX = 1130;
    this.state.lumaFacing = -1;
    document.getElementById('sceneName').textContent = SCENE_NAMES.lamp;
    this.buildHotspots();
    this.renderAll();
    this.say({ speaker: 'Luma', lines: ['The lamp room. The great lamp stands cold in the middle of the round room, her glass dark as a winter pond.'], choices: null });
  }

  goDownstairs() {
    this.playCreak();
    this.state.scene = 'cottage';
    this.state.lumaX = 1200;
    this.state.lumaFacing = -1;
    document.getElementById('sceneName').textContent = SCENE_NAMES.cottage;
    this.buildHotspots();
    this.renderAll();
  }

  talkToBram() {
    startBramDialogue(this);
  }

  useLamp() {
    const s = this.state;
    this.say(examineLine('lamp', s));
  }

  useItemOn(itemId, spotId) {
    useItemOnSpot(this, itemId, spotId);
    this.renderAll();
  }

  lightTheLamp() {
    const s = this.state;
    if (!s.lampLit) return;
    s.shipAnswered = true;
    s.finishedAt = Date.now();
    s.screen = 'won';
    document.getElementById('winStats').textContent =
      `The evening took ${elapsedSeconds(s)} seconds and ${s.clicks} clicks. Bram slept through the best part, as usual.`;
    document.getElementById('winScreen').hidden = false;
  }

  // ---- inventory ----

  selectItem(itemId) {
    ensureAudio();
    playClick();
    this.state.selectedItem = this.state.selectedItem === itemId ? null : itemId;
    this.renderAll();
  }

  renderAll() {
    renderInventory(this.inventory, this.state.selectedItem, (itemId) => this.selectItem(itemId));
    document.getElementById('sceneName').textContent = SCENE_NAMES[this.state.scene];
  }

  // ---- frame loop ----

  frame(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.stepWalk(dt);
    const time = now / 1000;
    drawScene(this.ctx, this.state, currentHotspots(this), time);
    requestAnimationFrame((t) => this.frame(t));
  }

  // ---- staged states for screenshots (?shot=cover|lamp|win|cottage) ----
  // The starter kit stages its own screenshots the same way; each state is reached
  // through the game's own flags and dialogue, and the game still plays from there.

  stageShot() {
    const shot = new URLSearchParams(location.search).get('shot');
    if (!shot) return;
    this.instant = true;
    this.state.screen = 'playing';
    this.state.startedAt = Date.now();
    document.getElementById('titleScreen').hidden = true;
    if (shot === 'cover') {
      this.state.lumaX = 450; // open floor by the desk, facing Bram — nothing hidden.
      this.state.lumaFacing = 1;
      this.talkToBram();
    } else if (shot === 'cottage') {
      this.state.talkedBram = true;
      this.state.drawerOpened = true;
      this.state.hasKey = true;
      addItem(this.inventory, 'key');
      this.state.hasOil = true;
      addItem(this.inventory, 'oilcan');
      this.state.lumaX = 1120;
      this.state.lumaFacing = 1;
      this.renderAll();
    } else if (shot === 'lamp') {
      this.state.talkedBram = true;
      this.state.drawerOpened = true;
      this.state.hasKey = true;
      addItem(this.inventory, 'key');
      this.state.hasOil = true;
      addItem(this.inventory, 'oilcan');
      this.state.doorUnlocked = true;
      this.state.scene = 'lamp';
      this.state.lumaX = 480;
      this.state.lumaFacing = 1;
      this.buildHotspots();
      this.renderAll();
      this.say(examineLine('lamp', this.state));
    } else if (shot === 'win') {
      this.state.talkedBram = true;
      this.state.hasKey = true;
      addItem(this.inventory, 'key');
      this.state.hasOil = true;
      addItem(this.inventory, 'oilcan');
      this.state.doorUnlocked = true;
      this.state.lampFilled = true;
      this.state.lampLit = true;
      this.state.scene = 'lamp';
      this.state.lumaX = 560;
      this.state.lumaFacing = 1;
      this.state.clicks = 14;
      this.state.startedAt = Date.now() - 147000; // a real-feeling evening: 2 min 27 s.
      this.buildHotspots();
      this.renderAll();
      this.lightTheLamp();
    }
  }
}

const game = new LumaGame();

// A handle for scripted playthroughs and screenshots: the game itself, nothing else.
window.__luma = game;
