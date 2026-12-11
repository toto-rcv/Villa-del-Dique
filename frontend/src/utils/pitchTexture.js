// === FILENAME: src/utils/pitchTexture.js ===
// Genera en un <canvas> una textura de césped realista (franjas de corte, ruido,
// hojas, zonas gastadas y líneas de cal) con las medidas reglamentarias 105 × 68 m.
// Se genera una sola vez por tamaño y se cachea como dataURL.

export const PITCH = {
  width: 68, // m (eje x)
  length: 105, // m (eje y, el arco propio abajo)
  margin: 3, // m de césped alrededor de las líneas
};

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

export function pitchTexture({ ppm = 14, lines = true, stripes = 18 } = {}) {
  const key = `${ppm}-${lines}-${stripes}`;
  if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return null;

  const rand = mulberry32(19792026);
  const { width, length, margin } = PITCH;
  const W = Math.round((width + margin * 2) * ppm);
  const H = Math.round((length + margin * 2) * ppm);
  const m = (v) => v * ppm;
  const ox = m(margin);
  const oy = m(margin);

  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  // 1) Base
  ctx.fillStyle = 'rgb(44, 108, 46)';
  ctx.fillRect(0, 0, W, H);

  // 2) Franjas de corte (a lo largo del campo)
  const stripeH = (length + margin * 2) / stripes;
  for (let i = 0; i < stripes; i++) {
    const y0 = m(i * stripeH);
    const g = ctx.createLinearGradient(0, y0, 0, y0 + m(stripeH));
    const light = i % 2 === 0;
    const c = light ? 'rgba(150, 210, 110, 0.16)' : 'rgba(0, 30, 0, 0.14)';
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.08, c);
    g.addColorStop(0.92, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, m(stripeH));
  }

  // 3) Manchas de baja frecuencia (variación natural del césped)
  const blot = document.createElement('canvas');
  blot.width = 48;
  blot.height = 72;
  const bctx = blot.getContext('2d');
  const bimg = bctx.createImageData(blot.width, blot.height);
  for (let i = 0; i < bimg.data.length; i += 4) {
    const v = rand();
    bimg.data[i] = v > 0.5 ? 120 : 10;
    bimg.data[i + 1] = v > 0.5 ? 170 : 40;
    bimg.data[i + 2] = v > 0.5 ? 70 : 10;
    bimg.data[i + 3] = Math.round(rand() * 40);
  }
  bctx.putImageData(bimg, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = 'soft-light';
  ctx.drawImage(blot, 0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';

  // 4) Zonas gastadas: área chica, punto penal y círculo central
  const wear = (x, y, rx, ry, a) => {
    ctx.save();
    ctx.translate(m(x) + ox, m(y) + oy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, m(rx));
    g.addColorStop(0, `rgba(122, 112, 62, ${a})`);
    g.addColorStop(0.6, `rgba(110, 120, 60, ${a * 0.45})`);
    g.addColorStop(1, 'rgba(110, 120, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, m(rx), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  wear(width / 2, 3.2, 6, 3.5, 0.55);
  wear(width / 2, length - 3.2, 6, 3.5, 0.55);
  wear(width / 2, 11, 2.4, 2.4, 0.35);
  wear(width / 2, length - 11, 2.4, 2.4, 0.35);
  wear(width / 2, length / 2, 5, 5, 0.18);

  // 5) Ruido fino por píxel
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 26;
    const n2 = (rand() - 0.5) * 10;
    d[i] = Math.max(0, Math.min(255, d[i] + n * 0.6 + n2));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.4));
  }
  ctx.putImageData(img, 0, 0);

  // 6) Hojas de pasto: trazos cortos con leve inclinación
  const blades = Math.round((W * H) / 26);
  ctx.lineCap = 'round';
  for (let i = 0; i < blades; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const len = (1.5 + rand() * 3.5) * (ppm / 14);
    const ang = -Math.PI / 2 + (rand() - 0.5) * 0.9;
    const light = rand();
    ctx.strokeStyle =
      light > 0.55
        ? `rgba(${150 + light * 60}, ${200 + light * 40}, ${110 + light * 30}, ${0.08 + rand() * 0.1})`
        : `rgba(10, ${40 + light * 40}, 12, ${0.1 + rand() * 0.12})`;
    ctx.lineWidth = 0.6 + rand() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 7) Líneas de cal con textura
  if (lines) {
    const lc = document.createElement('canvas');
    lc.width = W;
    lc.height = H;
    const l = lc.getContext('2d');
    l.strokeStyle = 'rgba(245, 248, 240, 0.92)';
    l.fillStyle = 'rgba(245, 248, 240, 0.92)';
    l.lineWidth = Math.max(2, m(0.12));
    const X = (v) => ox + m(v);
    const Y = (v) => oy + m(v);
    const rect = (x, y, w, h) => l.strokeRect(X(x), Y(y), m(w), m(h));
    const spot = (x, y) => {
      l.beginPath();
      l.arc(X(x), Y(y), m(0.22), 0, Math.PI * 2);
      l.fill();
    };

    rect(0, 0, width, length);
    l.beginPath();
    l.moveTo(X(0), Y(length / 2));
    l.lineTo(X(width), Y(length / 2));
    l.stroke();
    l.beginPath();
    l.arc(X(width / 2), Y(length / 2), m(9.15), 0, Math.PI * 2);
    l.stroke();
    spot(width / 2, length / 2);

    const boxW = 40.32;
    const sixW = 18.32;
    // Arco rival (arriba)
    rect((width - boxW) / 2, 0, boxW, 16.5);
    rect((width - sixW) / 2, 0, sixW, 5.5);
    spot(width / 2, 11);
    // Arco propio (abajo)
    rect((width - boxW) / 2, length - 16.5, boxW, 16.5);
    rect((width - sixW) / 2, length - 5.5, sixW, 5.5);
    spot(width / 2, length - 11);

    // Medialunas (solo la parte fuera del área)
    const arcAng = Math.acos(5.5 / 9.15);
    l.beginPath();
    l.arc(X(width / 2), Y(11), m(9.15), Math.PI / 2 - arcAng, Math.PI / 2 + arcAng);
    l.stroke();
    l.beginPath();
    l.arc(X(width / 2), Y(length - 11), m(9.15), -Math.PI / 2 - arcAng, -Math.PI / 2 + arcAng);
    l.stroke();

    // Córners
    [
      [0, 0, 0, Math.PI / 2],
      [width, 0, Math.PI / 2, Math.PI],
      [0, length, -Math.PI / 2, 0],
      [width, length, Math.PI, Math.PI * 1.5],
    ].forEach(([x, y, a0, a1]) => {
      l.beginPath();
      l.arc(X(x), Y(y), m(1), a0, a1);
      l.stroke();
    });

    // Desgaste de la cal
    const limg = l.getImageData(0, 0, W, H);
    const ld = limg.data;
    for (let i = 3; i < ld.length; i += 4) {
      if (ld[i] > 0) ld[i] = ld[i] * (0.55 + rand() * 0.45);
    }
    l.putImageData(limg, 0, 0);
    ctx.drawImage(lc, 0, 0);
  }

  const url = cv.toDataURL('image/jpeg', 0.9);
  const result = { url, W, H };
  cache.set(key, result);
  return result;
}
