// === FILENAME: src/utils/crowdCanvas.js ===
// Tribuna animada dibujada en un <canvas>: escalones, hinchas que saltan por
// sectores, se balancean y hacen "la ola", banderas que flamean, flashes de
// celulares y (opcional) un trapo grande con el escudo del club.
//
// Se trabaja en coordenadas "lógicas": x = profundidad de la tribuna (la primera
// fila, pegada a la cancha, a la derecha; "arriba" de la tribuna hacia -x) e
// y = a lo largo de la tribuna. La orientación final se resuelve con una matriz:
//   left  → tal cual
//   right → espejo horizontal
//   top   → tribuna de cabecera (x e y intercambiados, primera fila abajo)

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHIRTS = [
  ['#28A8F0', 30],
  ['#FFFFFF', 18],
  ['#1784C9', 10],
  ['#0B0F14', 12],
  ['#A9DBFA', 8],
  ['#2a3542', 8],
  ['#FBCC39', 3],
  ['#c8463c', 3],
  ['#6d7b52', 4],
  ['#8a6a4a', 4],
];
const SKIN = ['#f1c9a5', '#e0ac7e', '#c68e5e', '#a9714a', '#7d4f32', '#f6d7bd'];
const HAIR = ['#1b130d', '#2e1f14', '#5a3b22', '#8c6a43', '#c9b28a', '#3a3a3a'];

function pick(rand, list) {
  const total = list.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [c, w] of list) {
    if ((r -= w) <= 0) return c;
  }
  return list[0][0];
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function createCrowd(canvas, { orientation = 'left', depth = 17, length = 111, cppm = 16, seed = 7, logoFlag = false, logoSrc = '/LogoClub.png' } = {}) {
  const rand = mulberry32(seed);
  const LW = Math.round(depth * cppm); // eje x lógico
  const LH = Math.round(length * cppm); // eje y lógico
  const top = orientation === 'top';
  canvas.width = top ? LH : LW;
  canvas.height = top ? LW : LH;
  const ctx = canvas.getContext('2d');
  const matrix =
    orientation === 'right' ? [-1, 0, 0, 1, LW, 0] : top ? [0, 1, 1, 0, 0, 0] : [1, 0, 0, 1, 0, 0];

  const nRows = Math.max(6, Math.floor(depth / 1.0));
  const rowW = LW / nRows;
  const s = rowW / 22; // escala de los dibujos

  // ── Fondo estático: cemento y escalones ──────────────────────────────────────
  const bg = makeCanvas(LW, LH);
  const b = bg.getContext('2d');
  b.fillStyle = '#1a2129';
  b.fillRect(0, 0, LW, LH);
  for (let r = 0; r < nRows; r++) {
    const x0 = LW - (r + 1) * rowW;
    const g = b.createLinearGradient(x0, 0, x0 + rowW, 0);
    g.addColorStop(0, '#10161c');
    g.addColorStop(0.75, '#232d37');
    g.addColorStop(1, '#3a4550');
    b.fillStyle = g;
    b.fillRect(x0, 0, rowW, LH);
  }

  // ── Sprites de hinchas (arriba = -x) ─────────────────────────────────────────
  const SPR_W = Math.ceil(26 * s);
  const SPR_H = Math.ceil(16 * s);
  const OX = Math.round(16 * s); // origen del sprite (centro del torso) dentro del canvas
  const OY = Math.round(SPR_H / 2);
  const sprites = [];
  for (let i = 0; i < 48; i++) {
    const c = makeCanvas(SPR_W, SPR_H);
    const k = c.getContext('2d');
    k.translate(OX, OY);
    k.scale(s, s);
    const skin = SKIN[Math.floor(rand() * SKIN.length)];
    const armsUp = i % 3 === 0;
    if (armsUp) {
      k.strokeStyle = skin;
      k.lineWidth = 1.5;
      k.lineCap = 'round';
      k.beginPath();
      k.moveTo(-2, -3.5);
      k.lineTo(-12, -6);
      k.moveTo(-2, 3.5);
      k.lineTo(-12, 6);
      k.stroke();
    }
    k.fillStyle = pick(rand, SHIRTS);
    k.beginPath();
    k.ellipse(2, 0, 6.2, 4.4, 0, 0, Math.PI * 2);
    k.fill();
    k.fillStyle = 'rgba(0,0,0,0.25)';
    k.beginPath();
    k.ellipse(-3, 0, 1.6, 2.2, 0, 0, Math.PI * 2);
    k.fill();
    k.fillStyle = skin;
    k.beginPath();
    k.arc(-5.5, 0, 2.9, 0, Math.PI * 2);
    k.fill();
    k.fillStyle = rand() < 0.15 ? '#28A8F0' : HAIR[Math.floor(rand() * HAIR.length)];
    k.beginPath();
    k.arc(-6.6, 0, 2.4, Math.PI * 0.5, Math.PI * 1.5);
    k.fill();
    sprites.push(c);
  }

  // ── Banderas a franjas y trapo con escudo ────────────────────────────────────
  const flags = [];
  const nFlags = Math.round(length / 22);
  for (let i = 0; i < nFlags; i++) {
    const span = 3 + Math.floor(rand() * 3);
    flags.push({
      x: LW - (Math.floor(rand() * (nRows - span)) + span) * rowW,
      w: span * rowW,
      y: rand() * (LH - 6 * cppm),
      h: (3.5 + rand() * 4) * cppm,
      phase: rand() * 10,
      kind: 'stripes',
    });
  }

  let bigFlag = null;
  if (logoFlag) {
    const span = Math.max(5, nRows - 3);
    bigFlag = {
      x: LW - (span + 1) * rowW,
      w: span * rowW,
      y: LH * 0.36,
      h: Math.min(LH * 0.24, span * rowW * 1.6),
      phase: 0,
      kind: 'logo',
      tex: null,
    };
    // Sacamos las banderas chicas que se superpongan con el trapo
    for (let i = flags.length - 1; i >= 0; i--) {
      const f = flags[i];
      if (f.y < bigFlag.y + bigFlag.h + cppm && f.y + f.h > bigFlag.y - cppm) flags.splice(i, 1);
    }
  }

  const stripeTex = (f) => {
    const c = makeCanvas(f.w, f.h);
    const k = c.getContext('2d');
    const stripe = Math.max(6, 0.8 * cppm);
    for (let i = 0; i * stripe < f.h; i++) {
      k.fillStyle = i % 2 === 0 ? '#28A8F0' : '#FFFFFF';
      k.fillRect(0, i * stripe, f.w, stripe);
    }
    return c;
  };
  flags.forEach((f) => (f.tex = stripeTex(f)));

  const buildLogoFlag = (img) => {
    const f = bigFlag;
    const c = makeCanvas(f.w, f.h);
    const k = c.getContext('2d');
    // Tres bandas: celeste / blanco / celeste (horizontales para quien mira)
    const band = f.h / 3;
    k.fillStyle = '#28A8F0';
    k.fillRect(0, 0, f.w, f.h);
    k.fillStyle = '#FFFFFF';
    k.fillRect(0, band, f.w, band);
    // Bordes
    k.strokeStyle = '#0B0F14';
    k.lineWidth = Math.max(2, cppm * 0.15);
    k.strokeRect(1, 1, f.w - 2, f.h - 2);
    if (img) {
      // El escudo original, centrado; un poco más ancho para compensar la inclinación de la tribuna
      // La tribuna se ve inclinada y en perspectiva: lo ensanchamos y lo giramos
      // un poco al revés para que desde la cámara se lea derecho.
      const wStretch = 1.2;
      const size = Math.min(f.h * 0.68, (f.w * 0.68) / wStretch);
      k.save();
      k.translate(f.w / 2, f.h / 2);
      k.rotate((-108 * Math.PI) / 180); // escudo de costado: la punta de abajo apunta a la cancha
      k.shadowColor = 'rgba(0,0,0,0.35)';
      k.shadowBlur = cppm * 0.6;
      k.drawImage(img, (-size * wStretch) / 2, -size / 2, size * wStretch, size);
      k.restore();
    }
    f.tex = c;
  };
  if (bigFlag) {
    buildLogoFlag(null);
    const img = new Image();
    img.onload = () => buildLogoFlag(img);
    img.src = logoSrc;
  }
  const allFlags = bigFlag ? [...flags, bigFlag] : flags;
  const inFlag = (x, y) => allFlags.some((f) => x > f.x - 2 && x < f.x + f.w + 2 && y > f.y - 2 && y < f.y + f.h + 2);

  // ── Hinchas ───────────────────────────────────────────────────────────────
  const sectionLen = 7 * cppm;
  const sections = [];
  for (let i = 0; i * sectionLen < LH; i++) {
    const r = rand();
    sections.push(r < 0.35 ? 'salta' : r < 0.55 ? 'aplaude' : 'tranqui');
  }
  const people = [];
  for (let r = 0; r < nRows; r++) {
    const x = LW - (r + 0.45) * rowW;
    let y = rand() * 4;
    const fill = r < 2 ? 0.96 : 0.9 - r * 0.012;
    while (y < LH) {
      if (!inFlag(x, y) && rand() < fill) {
        const sec = sections[Math.floor(y / sectionLen)] || 'tranqui';
        people.push({
          x: x + (rand() - 0.5) * 3 * s,
          y: y + (rand() - 0.5) * 2 * s,
          spr: sprites[Math.floor(rand() * sprites.length)],
          ph: rand() * Math.PI * 2,
          sec,
          amp: sec === 'salta' ? (2.6 + rand() * 1.6) * s : sec === 'aplaude' ? 1.1 * s : 0.5 * s,
          freq: sec === 'salta' ? 2.1 + rand() * 0.15 : sec === 'aplaude' ? 3.2 : 0.8 + rand() * 0.6,
          sync: sec === 'salta' ? 0.85 : 0.2,
        });
      }
      y += (8.5 + rand() * 3.5) * s;
    }
  }
  // De atrás para adelante (los de adelante tapan a los de atrás)
  people.sort((p, q) => p.x - q.x);

  const flashes = [];
  for (let i = 0; i < LH / 30; i++) flashes.push({ x: rand() * LW, y: rand() * LH, ph: rand() * 20, per: 3 + rand() * 6 });

  // ── Luz final ─────────────────────────────────────────────────────────────
  const shade = makeCanvas(LW, LH);
  const sk = shade.getContext('2d');
  const sg = sk.createLinearGradient(LW, 0, 0, 0);
  sg.addColorStop(0, 'rgba(255,250,230,0.10)');
  sg.addColorStop(0.5, 'rgba(0,0,0,0.10)');
  sg.addColorStop(1, 'rgba(0,0,0,0.5)');
  sk.fillStyle = sg;
  sk.fillRect(0, 0, LW, LH);

  const wavePeriod = 14; // s

  function drawFlag(f, t) {
    if (!f.tex) return;
    const slice = Math.max(3, Math.round(cppm * 0.25));
    const amp = (f.kind === 'logo' ? 0.35 : 0.5) * cppm;
    for (let yy = 0; yy < f.h; yy += slice) {
      const h = Math.min(slice, f.h - yy);
      const w = Math.sin(yy * 0.045 + t * 2.6 + f.phase);
      ctx.drawImage(f.tex, 0, yy, f.w, h, f.x + w * amp * 0.5, f.y + yy, f.w, h);
      ctx.fillStyle = w > 0 ? `rgba(255,255,255,${0.08 * w})` : `rgba(0,0,0,${-0.22 * w})`;
      ctx.fillRect(f.x + w * amp * 0.5, f.y + yy, f.w, h);
    }
  }

  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.setTransform(...matrix);
    ctx.drawImage(bg, 0, 0);

    const waveY = ((t % wavePeriod) / wavePeriod) * (LH + 40 * cppm) - 20 * cppm;
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      const local = Math.sin(t * p.freq * Math.PI * 2 * 0.5 + p.ph * (1 - p.sync));
      let lift = p.sec === 'salta' ? Math.abs(local) * p.amp : local * p.amp;
      const d = (p.y - waveY) / (3 * cppm);
      if (d > -1.5 && d < 1.5) lift += Math.cos((d * Math.PI) / 3) ** 2 * 5 * s;
      ctx.drawImage(p.spr, p.x - OX - lift, p.y - OY);
    }

    for (let i = 0; i < flags.length; i++) drawFlag(flags[i], t);
    if (bigFlag) drawFlag(bigFlag, t);

    for (let i = 0; i < flashes.length; i++) {
      const f = flashes[i];
      const on = ((t + f.ph) % f.per) < 0.12;
      if (!on) continue;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 5 * s);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(f.x - 5 * s, f.y - 5 * s, 10 * s, 10 * s);
    }
    ctx.drawImage(shade, 0, 0);
  }

  return { draw };
}
