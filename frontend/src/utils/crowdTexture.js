// === FILENAME: src/utils/crowdTexture.js ===
// Dibuja en un <canvas> una tribuna con gente: escalones de cemento y filas de
// hinchas (cabeza + remera) con los colores del club, alguna bandera celeste y
// blanca y flashes de celulares. Las filas corren a lo largo del lateral.
// `side: 'left'` pone la primera fila a la derecha de la textura (pegada a la
// cancha) y las cabezas hacia afuera; `'right'` es el espejo.

const cache = new Map();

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
  ['#28A8F0', 30], // celeste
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

export function crowdTexture({ side = 'left', rows = 14, length = 1400, seed = 7 } = {}) {
  const key = `${side}-${rows}-${length}-${seed}`;
  if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return null;

  const rand = mulberry32(seed + (side === 'left' ? 0 : 991));
  const rowW = 22; // px de cada escalón (profundidad)
  const W = rows * rowW;
  const H = length;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  // Trabajamos siempre con "arriba de la tribuna" = -x y primera fila a la derecha;
  // para el lado derecho espejamos el canvas.
  if (side === 'right') {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }

  // Cemento con escalones
  ctx.fillStyle = '#1a2129';
  ctx.fillRect(0, 0, W, H);
  for (let r = 0; r < rows; r++) {
    const x0 = W - (r + 1) * rowW;
    const g = ctx.createLinearGradient(x0, 0, x0 + rowW, 0);
    g.addColorStop(0, '#11171d');
    g.addColorStop(0.75, '#26303a');
    g.addColorStop(1, '#3a4550');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, rowW, H);
  }

  // Banderas (franjas celestes y blancas a lo largo de varias filas)
  const flags = [];
  for (let i = 0; i < Math.round(H / 260); i++) {
    flags.push({
      y: rand() * (H - 140),
      h: 70 + rand() * 90,
      r0: Math.floor(rand() * (rows - 5)),
      span: 3 + Math.floor(rand() * 3),
    });
  }

  // Hinchas
  for (let r = 0; r < rows; r++) {
    const x0 = W - (r + 1) * rowW;
    let y = rand() * 6;
    const fill = r < 2 ? 0.95 : 0.88 - r * 0.012; // las primeras filas, llenas
    while (y < H) {
      const step = 9 + rand() * 4;
      const inFlag = flags.some((f) => r >= f.r0 && r < f.r0 + f.span && y > f.y && y < f.y + f.h);
      if (!inFlag && rand() < fill) {
        const cx = x0 + rowW * 0.55 + (rand() - 0.5) * 3;
        const cy = y + (rand() - 0.5) * 2;
        const standing = rand() < 0.35;
        const lift = standing ? 4 : 0;
        // remera / torso
        ctx.fillStyle = pick(rand, SHIRTS);
        ctx.beginPath();
        ctx.ellipse(cx + 2 - lift, cy, 6.2, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        // sombra del cuello
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(cx - 3 - lift, cy, 1.6, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // cabeza
        ctx.fillStyle = SKIN[Math.floor(rand() * SKIN.length)];
        ctx.beginPath();
        ctx.arc(cx - 5.5 - lift, cy, 2.9, 0, Math.PI * 2);
        ctx.fill();
        // pelo / gorra
        ctx.fillStyle = rand() < 0.15 ? '#28A8F0' : HAIR[Math.floor(rand() * HAIR.length)];
        ctx.beginPath();
        ctx.arc(cx - 6.6 - lift, cy, 2.4, Math.PI * 0.5, Math.PI * 1.5);
        ctx.fill();
        // brazos arriba (algunos)
        if (standing && rand() < 0.4) {
          ctx.strokeStyle = SKIN[Math.floor(rand() * SKIN.length)];
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx - 2 - lift, cy - 3);
          ctx.lineTo(cx - 11 - lift, cy - 5);
          ctx.moveTo(cx - 2 - lift, cy + 3);
          ctx.lineTo(cx - 11 - lift, cy + 5);
          ctx.stroke();
        }
      }
      y += step;
    }
  }

  // Banderas encima
  flags.forEach((f) => {
    const x1 = W - (f.r0 + f.span) * rowW;
    const w = f.span * rowW;
    const stripe = 12;
    for (let s = 0; s * stripe < f.h; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#28A8F0' : '#FFFFFF';
      ctx.fillRect(x1, f.y + s * stripe, w, Math.min(stripe, f.h - s * stripe));
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let k = 0; k < 4; k++) ctx.fillRect(x1 + (k * w) / 4, f.y, 1.5, f.h);
  });

  // Flashes de celulares
  for (let i = 0; i < H / 40; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 4);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 4, y - 4, 8, 8);
  }

  // Luz: más clara cerca de la cancha, más oscura arriba
  const shade = ctx.createLinearGradient(W, 0, 0, 0);
  shade.addColorStop(0, 'rgba(255,250,230,0.10)');
  shade.addColorStop(0.5, 'rgba(0,0,0,0.10)');
  shade.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  const result = { url: cv.toDataURL('image/jpeg', 0.88), W, H };
  cache.set(key, result);
  return result;
}
