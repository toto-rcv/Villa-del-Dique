'use strict';

// ⚠️ TEMPORAL — rutas para inicializar los datos desde el sitio (botón "Crear BD").
// Solo funcionan si la variable de entorno SETUP_KEY está definida.
// Para sacarlas: borrar la carpeta src/api/setup y quitar SETUP_KEY del .env.

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/setup/estado',
      handler: 'setup.estado',
      config: { auth: false, policies: [] },
    },
    {
      method: 'POST',
      path: '/setup/inicializar',
      handler: 'setup.inicializar',
      config: { auth: false, policies: [] },
    },
  ],
};
