'use strict';

// ⚠️ TEMPORAL — carga los datos iniciales (los mismos de `npm run seed`) usando
// el Document Service de Strapi, sin necesidad de API Token.
// Protegido con la clave SETUP_KEY: si no está definida, la función queda apagada.

const crypto = require('crypto');
const {
  parseSpanishDate,
  noticias,
  partidos,
  eventos,
  jugadores,
  sponsors,
} = require('../../../../scripts/seed-data');

const UIDS = {
  noticias: 'api::noticia.noticia',
  partidos: 'api::partido.partido',
  eventos: 'api::evento.evento',
  jugadores: 'api::jugador.jugador',
  sponsors: 'api::sponsor.sponsor',
};

let enCurso = false;

function claveValida(enviada) {
  const esperada = process.env.SETUP_KEY;
  if (!esperada || typeof enviada !== 'string' || !enviada) return false;
  const a = crypto.createHash('sha256').update(enviada).digest();
  const b = crypto.createHash('sha256').update(esperada).digest();
  return crypto.timingSafeEqual(a, b);
}

async function contar(strapi) {
  const out = {};
  for (const [k, uid] of Object.entries(UIDS)) {
    out[k] = await strapi.documents(uid).count({});
  }
  return out;
}

async function vaciar(strapi, uid) {
  const docs = await strapi.documents(uid).findMany({ fields: ['documentId'], limit: 5000 });
  for (const d of docs) {
    await strapi.documents(uid).delete({ documentId: d.documentId });
  }
}

async function crear(strapi, uid, data) {
  await strapi.documents(uid).create({ data, status: 'published' });
}

module.exports = ({ strapi }) => ({
  async estado(ctx) {
    try {
      ctx.body = {
        habilitado: Boolean(process.env.SETUP_KEY),
        conteo: await contar(strapi),
      };
    } catch (err) {
      strapi.log.error('[setup] estado: ' + err.message);
      ctx.throw(500, 'No se pudo leer la base de datos: ' + err.message);
    }
  },

  async inicializar(ctx) {
    if (!process.env.SETUP_KEY) {
      return ctx.forbidden('La inicialización está deshabilitada (falta SETUP_KEY en el servidor).');
    }
    const { clave, purgar } = ctx.request.body || {};
    if (!claveValida(clave)) {
      strapi.log.warn(`[setup] clave incorrecta desde ${ctx.request.ip}`);
      await new Promise((r) => setTimeout(r, 1500)); // frena intentos por fuerza bruta
      return ctx.unauthorized('Clave incorrecta.');
    }
    if (enCurso) return ctx.badRequest('Ya hay una carga en curso. Esperá unos segundos.');

    enCurso = true;
    try {
      const antes = await contar(strapi);
      const hayDatos = Object.values(antes).some((n) => n > 0);
      if (hayDatos && !purgar) {
        return ctx.badRequest('La base ya tiene datos. Marcá "Borrar los datos que ya existen" para reemplazarlos.');
      }

      if (purgar) {
        for (const uid of Object.values(UIDS)) await vaciar(strapi, uid);
      }

      for (const n of noticias) {
        const f = parseSpanishDate(n.fecha);
        await crear(strapi, UIDS.noticias, {
          titulo: n.titulo,
          slug: n.slug,
          categoria: n.categoria,
          fecha: f ? f.dateOnly : null,
          bajada: n.bajada,
          contenido: n.contenido,
          variante: n.variante,
          destacada: n.destacada,
          autor: n.autor,
        });
      }

      for (const p of partidos) {
        const f = parseSpanishDate(p.fecha, '20:00');
        await crear(strapi, UIDS.partidos, {
          rival: p.rival,
          fecha: f ? f.dateTime : null,
          local: p.local,
          estadio: p.estadio,
          torneo: p.torneo,
          categoria: p.categoria,
          estado: p.estado,
          goles_local: p.goles_local ?? null,
          goles_visitante: p.goles_visitante ?? null,
        });
      }

      for (const e of eventos) {
        const f = parseSpanishDate(e.fecha, '19:00');
        await crear(strapi, UIDS.eventos, {
          titulo: e.titulo,
          descripcion: e.descripcion,
          fecha: f ? f.dateTime : null,
          ubicacion: e.ubicacion,
          categoria: e.categoria,
          destacado: e.destacado,
        });
      }

      for (const j of jugadores) await crear(strapi, UIDS.jugadores, { ...j });
      for (const s of sponsors) await crear(strapi, UIDS.sponsors, { ...s, activo: true });

      strapi.log.info('[setup] datos iniciales cargados');
      ctx.body = {
        ok: true,
        creados: {
          noticias: noticias.length,
          partidos: partidos.length,
          eventos: eventos.length,
          jugadores: jugadores.length,
          sponsors: sponsors.length,
        },
        conteo: await contar(strapi),
      };
    } catch (err) {
      strapi.log.error('[setup] fallo: ' + err.message);
      ctx.throw(500, 'Falló la carga: ' + err.message);
    } finally {
      enCurso = false;
    }
  },
});
