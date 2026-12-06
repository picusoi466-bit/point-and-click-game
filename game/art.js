// Luma and the Last Light — art: every pixel of the game is painted here in code.
// Canvas-drawn backgrounds, characters and item icons. No image files, no fonts to fetch.
// One clear job: turn the state of the evening into a painted scene.

const FLOOR_Y = 600;

/** Tiny deterministic wobble so flames and rain shimmer without randomness. */
function wobble(seed, time, speed = 1) {
  return Math.sin(time * speed + seed * 1.7) * 0.5 + Math.sin(time * speed * 2.3 + seed) * 0.5;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

/** A painted wooden floor and a warm wall wash, shared by both scenes. */
function paintRoomShell(ctx, wallTop, wallBottom) {
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, wallTop);
  wall.addColorStop(1, wallBottom);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 1280, FLOOR_Y);
  // Plank seams on the wall.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let y = 60; y < FLOOR_Y; y += 74) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y);
    ctx.stroke();
  }
  // Floorboards.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, 800);
  floor.addColorStop(0, '#5a3d24');
  floor.addColorStop(1, '#33220f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, 1280, 200);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (let x = 40; x < 1280; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x - 24, 800);
    ctx.stroke();
  }
  // A braided rug, the cottage's warm heart.
  ctx.fillStyle = '#7a2e2e';
  ellipse(ctx, 640, 690, 330, 52);
  ctx.fill();
  ctx.fillStyle = '#a34a2e';
  ellipse(ctx, 640, 690, 250, 38);
  ctx.fill();
  ctx.fillStyle = '#c98a4b';
  ellipse(ctx, 640, 690, 160, 24);
  ctx.fill();
}

/** The storm window: rain, a far ship's light, and the night sea beyond. */
function paintStormWindow(ctx, x, y, w, h, time) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#0a1030');
  sky.addColorStop(0.7, '#1d2c55');
  sky.addColorStop(1, '#0c1428');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // Stars, faint through cloud.
  ctx.fillStyle = 'rgba(255,255,220,0.8)';
  for (let i = 0; i < 14; i++) {
    const sx = x + ((i * 53 + 11) % w);
    const sy = y + ((i * 37 + 7) % (h * 0.55));
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(wobble(i, time, 0.4));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // The sea, and the mail ship's answering light, blinking slow.
  ctx.fillStyle = '#0a1a33';
  ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  ctx.strokeStyle = 'rgba(140,180,230,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wy = y + h * (0.78 + i * 0.07);
    ctx.beginPath();
    ctx.moveTo(x + 8, wy);
    ctx.quadraticCurveTo(x + w * 0.5, wy + wobble(i, time, 1.2) * 4, x + w - 8, wy);
    ctx.stroke();
  }
  const blink = Math.sin(time * 1.6) > 0 ? 1 : 0.15;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(x + w * 0.62, y + h * 0.66, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Rain streaks, slanting down.
  ctx.strokeStyle = 'rgba(180,200,240,0.45)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) {
    const rx = x + ((i * 47 + time * 90) % (w + 40)) - 20;
    const ry = y + ((i * 61 + time * 160) % (h + 30)) - 15;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 18);
    ctx.stroke();
  }
  ctx.restore();
  // Window frame and crossbars.
  ctx.strokeStyle = '#3a2413';
  ctx.lineWidth = 10;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
}

/** A licking fire: three layered flames that never sit still. */
function paintFire(ctx, cx, baseY, size, time) {
  const layers = [
    { color: '#e8641c', s: 1.0, speed: 3.1 },
    { color: '#f5a623', s: 0.68, speed: 4.2 },
    { color: '#ffe9a8', s: 0.38, speed: 5.3 },
  ];
  for (const layer of layers) {
    const h = size * layer.s * (1 + 0.12 * wobble(3, time, layer.speed));
    const w = size * 0.42 * layer.s;
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(cx - w, baseY);
    ctx.quadraticCurveTo(cx - w * 1.15, baseY - h * 0.6, cx + wobble(5, time, layer.speed) * 4, baseY - h);
    ctx.quadraticCurveTo(cx + w * 1.15, baseY - h * 0.6, cx + w, baseY);
    ctx.closePath();
    ctx.fill();
  }
  // Warm glow spilling onto the floor.
  const glow = ctx.createRadialGradient(cx, baseY, 10, cx, baseY, 220);
  glow.addColorStop(0, 'rgba(255,170,60,0.28)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 220, baseY - 220, 440, 280);
}

/** Bram, the old keeper: white beard, shawl, pipe smoke, asleep-ish in his chair. */
export function drawBram(ctx, time) {
  const cx = 930;
  // Armchair.
  ctx.fillStyle = '#4a2c1c';
  roundRect(ctx, cx - 78, 430, 156, 150, 18);
  ctx.fill();
  ctx.fillStyle = '#5d3a24';
  roundRect(ctx, cx - 78, 430, 156, 60, 18);
  ctx.fill();
  ctx.fillStyle = '#6b4530';
  roundRect(ctx, cx - 86, 500, 22, 70, 10);
  ctx.fill();
  roundRect(ctx, cx + 64, 500, 22, 70, 10);
  ctx.fill();
  // Bram, hunched, wrapped in a shawl.
  ctx.fillStyle = '#3d4a6b';
  ctx.beginPath();
  ctx.moveTo(cx - 42, 560);
  ctx.quadraticCurveTo(cx - 52, 460, cx - 18, 442);
  ctx.quadraticCurveTo(cx + 22, 430, cx + 40, 452);
  ctx.quadraticCurveTo(cx + 52, 500, cx + 44, 560);
  ctx.closePath();
  ctx.fill();
  // Shawl stripes.
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 44, 500);
  ctx.quadraticCurveTo(cx, 516, cx + 44, 500);
  ctx.stroke();
  // Head and white beard.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(cx + 2, 420, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2f2ea';
  ctx.beginPath();
  ctx.moveTo(cx - 20, 424);
  ctx.quadraticCurveTo(cx - 26, 470, cx + 2, 478);
  ctx.quadraticCurveTo(cx + 28, 470, cx + 24, 424);
  ctx.quadraticCurveTo(cx + 2, 438, cx - 20, 424);
  ctx.closePath();
  ctx.fill();
  // Bushy brows, closed contented eyes.
  ctx.strokeStyle = '#f2f2ea';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 14, 412);
  ctx.lineTo(cx - 2, 414);
  ctx.moveTo(cx + 8, 414);
  ctx.lineTo(cx + 18, 412);
  ctx.stroke();
  // Pipe smoke, curling up.
  ctx.strokeStyle = 'rgba(220,220,220,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const sway = wobble(7, time, 0.9) * 8;
  ctx.moveTo(cx + 30, 440);
  ctx.quadraticCurveTo(cx + 40 + sway, 410, cx + 30 + sway, 380);
  ctx.quadraticCurveTo(cx + 22 + sway, 350, cx + 34 + sway, 322);
  ctx.stroke();
}

/** Luma, the apprentice: a red cloak and hood that read at a glance, lantern in hand. */
export function drawLuma(ctx, x, facing, walking, time) {
  const bob = walking ? Math.abs(Math.sin(time * 9)) * 5 : Math.sin(time * 1.4) * 1.5;
  const feetY = FLOOR_Y - bob;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.scale(facing, 1);
  // Cloak: a deep red bell, the game's clearest silhouette.
  ctx.fillStyle = '#a52a2a';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-40, -90, -16, -128);
  ctx.quadraticCurveTo(0, -138, 16, -128);
  ctx.quadraticCurveTo(40, -90, 34, 0);
  ctx.closePath();
  ctx.fill();
  // Cloak shading and gold hem.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.moveTo(10, -132);
  ctx.quadraticCurveTo(34, -90, 30, 0);
  ctx.lineTo(12, 0);
  ctx.quadraticCurveTo(18, -70, 10, -132);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-32, -6);
  ctx.quadraticCurveTo(0, 4, 32, -6);
  ctx.stroke();
  // Hood and face in warm shadow.
  ctx.fillStyle = '#8e2222';
  ctx.beginPath();
  ctx.arc(0, -138, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(4, -136, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c1a10';
  ctx.beginPath();
  ctx.arc(8, -138, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Her lantern, swinging as she walks.
  const swing = walking ? Math.sin(time * 9) * 0.35 : Math.sin(time * 1.4) * 0.06;
  ctx.save();
  ctx.translate(38, -72);
  ctx.rotate(swing);
  ctx.strokeStyle = '#3a2413';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, -22);
  ctx.stroke();
  ctx.fillStyle = '#2c2c34';
  roundRect(ctx, -9, -14, 18, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  roundRect(ctx, -5, -10, 10, 18, 3);
  ctx.fill();
  // Lantern glow.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 70);
  glow.addColorStop(0, 'rgba(255,210,110,0.5)');
  glow.addColorStop(1, 'rgba(255,210,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** The cottage: fireplace focal point, desk, chart, shelf, Bram, and the locked door. */
function drawCottage(ctx, state, time) {
  paintRoomShell(ctx, '#2c3350', '#1a2038');
  // Storm window (left).
  paintStormWindow(ctx, 70, 110, 190, 190, time);
  // Star chart on the wall.
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, 300, 130, 130, 150, 6);
  ctx.fill();
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 4;
  ctx.strokeRect(300, 130, 130, 150);
  ctx.strokeStyle = '#3a5a8a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(312, 200);
  ctx.lineTo(350, 168);
  ctx.lineTo(392, 210);
  ctx.lineTo(418, 158);
  ctx.stroke();
  ctx.fillStyle = '#3a5a8a';
  for (const [sx, sy] of [[312, 200], [350, 168], [392, 210], [418, 158], [365, 240]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6b4a2a';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('the mail ship\u2019s course', 306, 268);
  // Desk with the drawer.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(470, 430, 170, 16);
  ctx.fillStyle = '#5d3a1c';
  ctx.fillRect(478, 446, 14, 154);
  ctx.fillRect(618, 446, 14, 154);
  ctx.fillStyle = state.drawerOpened ? '#3a2410' : '#6b4530';
  roundRect(ctx, 492, 452, 126, 58, 5);
  ctx.fill();
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath();
  ctx.arc(555, 481, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('charts & letters', 500, 540);
  // A brass key glints in the open drawer.
  if (state.drawerOpened && !state.hasKey) {
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(540, 470, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(540, 468, 16, 4);
  }
  // Fireplace: the room's warm focal point.
  ctx.fillStyle = '#4a3630';
  ctx.fillRect(660, 280, 160, 320);
  ctx.fillStyle = '#5d463c';
  ctx.fillRect(648, 264, 184, 22);
  ctx.fillStyle = '#171019';
  roundRect(ctx, 688, 420, 104, 180, 10);
  ctx.fill();
  paintFire(ctx, 740, 596, 62, time);
  // Mantel: a clock and a candle.
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath();
  ctx.arc(690, 250, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2413';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(690, 250);
  ctx.lineTo(690, 240);
  ctx.moveTo(690, 250);
  ctx.lineTo(698, 254);
  ctx.stroke();
  ctx.fillStyle = '#f3e9d2';
  ctx.fillRect(788, 232, 8, 30);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(792, 228, 4 + wobble(2, time, 6) * 1.2, 0, Math.PI * 2);
  ctx.fill();
  // Bram in his chair.
  drawBram(ctx, time);
  // Shelf with the oil can.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(1030, 300, 130, 12);
  ctx.fillStyle = '#3a2413';
  ctx.fillRect(1036, 312, 8, 40);
  ctx.fillRect(1146, 312, 8, 40);
  if (!state.hasOil) drawOilCan(ctx, 1095, 296, 1);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('lamp oil', 1052, 340);
  // The lamp-room door, arched and heavy.
  ctx.fillStyle = state.doorUnlocked ? '#3a2413' : '#2c1a0c';
  ctx.beginPath();
  ctx.moveTo(1170, 600);
  ctx.lineTo(1170, 300);
  ctx.quadraticCurveTo(1218, 240, 1266, 300);
  ctx.lineTo(1266, 600);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (!state.doorUnlocked) {
    ctx.fillStyle = '#c9a24d';
    ctx.beginPath();
    ctx.arc(1252, 460, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(1249, 466, 6, 14);
  } else {
    // Warm light spills from the lamp room beyond.
    ctx.fillStyle = 'rgba(255,200,90,0.35)';
    ctx.beginPath();
    ctx.moveTo(1170, 600);
    ctx.lineTo(1170, 300);
    ctx.quadraticCurveTo(1218, 240, 1266, 300);
    ctx.lineTo(1266, 600);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('lamp room ↑', 1180, 220);
}

/** The oil can, drawn at (x, y) as its base, scaled by `scale`. */
function drawOilCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7a7f8a';
  roundRect(ctx, -16, -26, 32, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#5d626e';
  ctx.beginPath();
  ctx.moveTo(14, -20);
  ctx.lineTo(26, -34);
  ctx.lineTo(30, -28);
  ctx.lineTo(16, -12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a3d46';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -28, 10, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#c9a24d';
  ctx.beginPath();
  ctx.arc(26, -32, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The lamp room: the great lamp is the focal point; the sea waits beyond the glass. */
function drawLampRoom(ctx, state, time) {
  paintRoomShell(ctx, '#1c2438', '#12172a');
  // Round sea window (left).
  ctx.save();
  ctx.beginPath();
  ctx.arc(270, 240, 130, 0, Math.PI * 2);
  ctx.clip();
  paintStormWindow(ctx, 140, 110, 260, 260, time);
  ctx.restore();
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(270, 240, 130, 0, Math.PI * 2);
  ctx.stroke();
  // Lens shelf.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(800, 400, 180, 12);
  ctx.fillStyle = 'rgba(180,220,255,0.5)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(830 + i * 55, 382, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('spare lenses', 838, 440);
  // The great lamp.
  const lx = 640;
  ctx.fillStyle = '#3a2c14';
  roundRect(ctx, lx - 70, 540, 140, 60, 10);
  ctx.fill();
  ctx.fillStyle = '#8a6a2a';
  ctx.fillRect(lx - 46, 500, 92, 44);
  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(lx - 52, 494, 104, 10);
  // The glass: dark and cold, or burning gold.
  const glass = ctx.createLinearGradient(lx - 60, 300, lx + 60, 500);
  if (state.lampLit) {
    glass.addColorStop(0, '#fff3c4');
    glass.addColorStop(0.5, '#ffd97a');
    glass.addColorStop(1, '#e8a83c');
  } else {
    glass.addColorStop(0, '#2c3a55');
    glass.addColorStop(1, '#141a2e');
  }
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(lx - 58, 494);
  ctx.quadraticCurveTo(lx - 66, 340, lx, 300);
  ctx.quadraticCurveTo(lx + 66, 340, lx + 58, 494);
  ctx.closePath();
  ctx.fill();
  // A cold lamp still catches a rim of firelight from below.
  if (!state.lampLit) {
    ctx.strokeStyle = 'rgba(255,180,80,0.4)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Brass ribs over the glass.
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 5;
  for (const dx of [-30, 0, 30]) {
    ctx.beginPath();
    ctx.moveTo(lx + dx, 300);
    ctx.quadraticCurveTo(lx + dx * 1.2, 400, lx + dx * 0.9, 494);
    ctx.stroke();
  }
  // Oil gauge on the lamp's side.
  ctx.fillStyle = '#1c1505';
  roundRect(ctx, lx + 78, 440, 18, 60, 6);
  ctx.fill();
  ctx.fillStyle = state.lampFilled || state.lampLit ? '#e8a83c' : '#3a2c14';
  const gaugeH = state.lampFilled || state.lampLit ? 52 : 4;
  ctx.fillRect(lx + 81, 497 - gaugeH, 12, gaugeH);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('oil', lx + 74, 522);
  // The flame and the sweeping beam, once lit.
  if (state.lampLit) {
    paintFire(ctx, lx, 494, 54, time);
    const angle = time * 0.35;
    ctx.save();
    ctx.translate(lx, 400);
    ctx.rotate(Math.sin(angle) * 0.5);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(255,220,130,0.55)');
    beam.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(560, -90);
    ctx.lineTo(560, 90);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const glow = ctx.createRadialGradient(lx, 400, 10, lx, 400, 260);
    glow.addColorStop(0, 'rgba(255,210,110,0.35)');
    glow.addColorStop(1, 'rgba(255,210,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 260, 140, 520, 520);
  }
  // Stairs down, back to the cottage: a stringer beam under the treads.
  ctx.fillStyle = '#2c1a0c';
  ctx.beginPath();
  ctx.moveTo(1048, 556);
  ctx.lineTo(1224, 470);
  ctx.lineTo(1224, 496);
  ctx.lineTo(1048, 582);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a2c14';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(1060 + i * 38, 540 - i * 22, 44, 14);
  }
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('down to the cottage ↓', 1050, 590);
}

/** Golden pulse rings that mark what can be clicked — hotspots must look usable. */
export function drawHotspotMarkers(ctx, hotspots, time) {
  for (const spot of hotspots) {
    const cx = spot.x + spot.w / 2;
    const cy = spot.y + spot.h / 2;
    const pulse = 0.55 + 0.45 * Math.sin(time * 2.4 + cx * 0.01);
    ctx.globalAlpha = spot.dim ? 0.18 : 0.35 + 0.4 * pulse;
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 20 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = spot.dim ? 0.25 : 0.7 + 0.3 * pulse;
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Item icons for the satchel strip, painted on small canvases. */
export function drawItemIcon(ctx, itemId, size) {
  const s = size / 60;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2 + 4);
  ctx.scale(s, s);
  if (itemId === 'lantern') {
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -12, 9, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#2c2c34';
    roundRect(ctx, -11, -12, 22, 30, 4);
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    roundRect(ctx, -6, -8, 12, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#c9a24d';
    ctx.fillRect(-13, 18, 26, 4);
  } else if (itemId === 'notebook') {
    ctx.fillStyle = '#7a5a2e';
    roundRect(ctx, -14, -18, 28, 36, 3);
    ctx.fill();
    ctx.fillStyle = '#f3e9d2';
    roundRect(ctx, -11, -15, 22, 30, 2);
    ctx.fill();
    ctx.strokeStyle = '#3a5a8a';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-7, -8 + i * 6);
      ctx.lineTo(7, -8 + i * 6);
      ctx.stroke();
    }
  } else if (itemId === 'key') {
    ctx.strokeStyle = '#c9a24d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-8, -6, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(18, -6);
    ctx.moveTo(13, -6);
    ctx.lineTo(13, 2);
    ctx.moveTo(18, -6);
    ctx.lineTo(18, 2);
    ctx.stroke();
  } else if (itemId === 'oilcan') {
    drawOilCan(ctx, 0, 8, 1.1);
  }
  ctx.restore();
}

/** Paint the whole scene for this frame. */
export function drawScene(ctx, state, hotspots, time) {
  ctx.clearRect(0, 0, 1280, 800);
  if (state.scene === 'cottage') drawCottage(ctx, state, time);
  else drawLampRoom(ctx, state, time);
  drawLuma(ctx, state.lumaX, state.lumaFacing, state.lumaWalking, time);
  drawHotspotMarkers(ctx, hotspots, time);
}
