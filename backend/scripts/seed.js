/**
 * Seed script — Club Deportivo Villa del Dique
 *
 * Poblado inicial de Strapi con datos de ejemplo.
 *
 * USO:
 *   1. Iniciar Strapi:  npm run develop  (y crear admin)
 *   2. En el admin, crear un API Token "Full access" y copiarlo
 *   3. Guardarlo en backend/.env como:
 *        SEED_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
 *        STRAPI_URL=http://localhost:1337
 *   4. Ejecutar:  npm run seed
 */

require('dotenv').config();

const STRAPI_URL = process.env.STRAPI_URL || 'http://localhost:1337';
const TOKEN = process.env.SEED_TOKEN;

if (!TOKEN) {
  console.error('\n[seed] ERROR: falta SEED_TOKEN en .env');
  console.error('       Creá un API Token "Full access" en el admin de Strapi y guardalo en .env como SEED_TOKEN.');
  process.exit(1);
}

// ──────────────────────────────────────────────────────────────────────────────
// Data
// ──────────────────────────────────────────────────────────────────────────────

const { parseSpanishDate, noticias, partidos, eventos, jugadores, sponsors } = require('./seed-data');

// ──────────────────────────────────────────────────────────────────────────────
// HTTP helper (native fetch, Node >= 18)
// ──────────────────────────────────────────────────────────────────────────────

async function post(endpoint, data) {
  const res = await fetch(`${STRAPI_URL}/api/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify({ data }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`POST /${endpoint} -> ${res.status}: ${body}`);
  }
  return res.json();
}

async function purge(endpoint) {
  const res = await fetch(`${STRAPI_URL}/api/${endpoint}?pagination[pageSize]=100`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  if (!res.ok) return;
  const json = await res.json();
  for (const item of json.data || []) {
    const id = item.documentId || item.id;
    await fetch(`${STRAPI_URL}/api/${endpoint}/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Main
// ──────────────────────────────────────────────────────────────────────────────

async function seed() {
  console.log(`[seed] apuntando a ${STRAPI_URL}`);

  const args = process.argv.slice(2);
  const shouldPurge = args.includes('--purge');

  if (shouldPurge) {
    console.log('[seed] purgando colecciones previas…');
    for (const col of ['noticias', 'partidos', 'eventos', 'jugadores', 'sponsors']) {
      try { await purge(col); } catch (e) { console.warn(`  purge ${col}: ${e.message}`); }
    }
  }

  console.log('[seed] Noticias…');
  for (const n of noticias) {
    const parsed = parseSpanishDate(n.fecha);
    await post('noticias', {
      titulo: n.titulo,
      slug: n.slug,
      categoria: n.categoria,
      fecha: parsed ? parsed.dateOnly : null,
      bajada: n.bajada,
      contenido: n.contenido,
      variante: n.variante,
      destacada: n.destacada,
      autor: n.autor,
      publishedAt: new Date().toISOString(),
    });
  }
  console.log(`  ✓ ${noticias.length} noticias`);

  console.log('[seed] Partidos…');
  for (const p of partidos) {
    const parsed = parseSpanishDate(p.fecha, '20:00');
    await post('partidos', {
      rival: p.rival,
      fecha: parsed ? parsed.dateTime : null,
      local: p.local,
      estadio: p.estadio,
      torneo: p.torneo,
      categoria: p.categoria,
      estado: p.estado,
      goles_local: p.goles_local ?? null,
      goles_visitante: p.goles_visitante ?? null,
      publishedAt: new Date().toISOString(),
    });
  }
  console.log(`  ✓ ${partidos.length} partidos`);

  console.log('[seed] Eventos…');
  for (const e of eventos) {
    const parsed = parseSpanishDate(e.fecha, '19:00');
    await post('eventos', {
      titulo: e.titulo,
      descripcion: e.descripcion,
      fecha: parsed ? parsed.dateTime : null,
      ubicacion: e.ubicacion,
      categoria: e.categoria,
      destacado: e.destacado,
      publishedAt: new Date().toISOString(),
    });
  }
  console.log(`  ✓ ${eventos.length} eventos`);

  console.log('[seed] Jugadores…');
  for (const j of jugadores) {
    await post('jugadores', {
      ...j,
      publishedAt: new Date().toISOString(),
    });
  }
  console.log(`  ✓ ${jugadores.length} jugadores`);

  console.log('[seed] Sponsors…');
  for (const s of sponsors) {
    await post('sponsors', {
      ...s,
      activo: true,
      publishedAt: new Date().toISOString(),
    });
  }
  console.log(`  ✓ ${sponsors.length} sponsors`);

  console.log('\n[seed] Listo ✓');
}

seed().catch((err) => {
  console.error('[seed] fallo:', err.message);
  process.exit(1);
});
