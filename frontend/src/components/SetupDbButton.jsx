// === FILENAME: src/components/SetupDbButton.jsx ===
// ⚠️ TEMPORAL — Botón para cargar los datos iniciales en la base de producción.
// Llama a POST /api/setup/inicializar del backend, que solo funciona si el servidor
// tiene definida la variable SETUP_KEY y se escribe esa misma clave acá.
// Para sacarlo: borrar este archivo y la línea <SetupDbButton /> de Navbar.jsx.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { FaDatabase, FaTimes } from 'react-icons/fa';
import { STRAPI_URL } from '../services/api';

const Trigger = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px dashed var(--oro);
  color: var(--oro);
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 0.8rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  transition: background 0.2s, color 0.2s;

  &:hover {
    background: var(--oro);
    color: var(--tinta);
  }

  @media (max-width: 520px) {
    span {
      display: none;
    }
  }
`;

const Backdrop = styled(motion.div)`
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(3, 6, 10, 0.75);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  padding: 20px;
`;

const Panel = styled(motion.div)`
  width: min(460px, 100%);
  max-height: calc(100vh - 40px);
  overflow-y: auto;
  border-radius: 18px;
  padding: 26px 24px 22px;
  background: var(--noche-2);
  border: 1px solid var(--linea);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
  color: #fff;
  position: relative;

  h2 {
    font-size: 1.8rem;
    text-transform: uppercase;
    line-height: 1;
  }
  p {
    margin-top: 10px;
    font-size: 0.92rem;
    line-height: 1.5;
    color: var(--texto-suave);
  }
`;

const Close = styled.button`
  position: absolute;
  top: 16px;
  right: 16px;
  color: var(--texto-suave);
  font-size: 1.1rem;
  &:hover {
    color: #fff;
  }
`;

const Kicker = styled.span`
  display: block;
  margin-bottom: 8px;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--oro);
`;

const Counts = styled.div`
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;

  div {
    padding: 10px 4px;
    border-radius: 10px;
    background: var(--noche-3);
    text-align: center;
  }
  b {
    display: block;
    font-family: var(--font-display);
    font-weight: 900;
    font-size: 1.4rem;
  }
  span {
    font-size: 0.66rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--texto-suave);
  }
`;

const Label = styled.label`
  display: block;
  margin-top: 20px;
  font-size: 0.85rem;
  font-weight: 600;
`;

const Input = styled.input`
  display: block;
  width: 100%;
  margin-top: 6px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--linea);
  background: var(--noche-3);
  color: #fff;
  font-family: var(--font-body);
  font-size: 1rem;

  &:focus {
    outline: 2px solid var(--oro);
    outline-offset: 2px;
  }
`;

const Check = styled.label`
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-top: 14px;
  font-size: 0.88rem;
  line-height: 1.4;
  cursor: pointer;

  input {
    margin-top: 3px;
    accent-color: var(--celeste);
  }
  small {
    display: block;
    color: var(--texto-suave);
  }
`;

const Go = styled.button`
  margin-top: 20px;
  width: 100%;
  padding: 14px;
  border-radius: 999px;
  background: var(--celeste);
  color: var(--tinta);
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;

  &:hover:not(:disabled) {
    background: #fff;
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Msg = styled.div`
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 0.9rem;
  line-height: 1.45;
  background: ${({ $ok }) => ($ok ? 'rgba(40, 168, 240, 0.14)' : 'rgba(251, 204, 57, 0.12)')};
  border: 1px solid ${({ $ok }) => ($ok ? 'rgba(40, 168, 240, 0.5)' : 'rgba(251, 204, 57, 0.5)')};
`;

const LABELS = {
  noticias: 'Noticias',
  partidos: 'Partidos',
  eventos: 'Eventos',
  jugadores: 'Jugadores',
  sponsors: 'Sponsors',
};

export default function SetupDbButton() {
  const [open, setOpen] = useState(false);
  const [estado, setEstado] = useState(null);
  const [clave, setClave] = useState('');
  const [purgar, setPurgar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const cargarEstado = async () => {
    try {
      const res = await fetch(`${STRAPI_URL}/api/setup/estado`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error?.message || `Error ${res.status}`);
      setEstado(json);
    } catch (e) {
      setEstado({ error: `No se pudo conectar con el backend (${STRAPI_URL}). ${e.message}` });
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    setMsg(null);
    cargarEstado();
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const inicializar = async (e) => {
    e.preventDefault();
    if (purgar && !window.confirm('Se van a BORRAR todas las noticias, partidos, eventos, jugadores y sponsors actuales. ¿Seguro?')) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`${STRAPI_URL}/api/setup/inicializar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clave, purgar }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error?.message || `Error ${res.status}`);
      const total = Object.entries(json.creados || {})
        .map(([k, v]) => `${v} ${LABELS[k]?.toLowerCase() || k}`)
        .join(', ');
      setMsg({ ok: true, text: `Listo. Se cargaron ${total}. Recargá la página para verlos.` });
      setClave('');
      cargarEstado();
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const conteo = estado?.conteo;
  const hayDatos = conteo && Object.values(conteo).some((n) => n > 0);

  return (
    <>
      <Trigger type="button" onClick={() => setOpen(true)} title="Temporal: cargar datos iniciales">
        <FaDatabase aria-hidden="true" />
        <span>Crear BD</span>
      </Trigger>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <Backdrop
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => e.target === e.currentTarget && setOpen(false)}
              >
                <Panel
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="setup-title"
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 24, opacity: 0 }}
                >
                  <Close type="button" onClick={() => setOpen(false)} aria-label="Cerrar">
                    <FaTimes />
                  </Close>
                  <Kicker>Herramienta temporal</Kicker>
                  <h2 id="setup-title">Inicializar base de datos</h2>
                  <p>
                    Carga en la base de producción las noticias, partidos, eventos, jugadores y sponsors iniciales.
                    Las tablas las crea Strapi solo al arrancar; esto completa el contenido.
                  </p>

                  {estado?.error && <Msg>{estado.error}</Msg>}
                  {estado && !estado.error && !estado.habilitado && (
                    <Msg>
                      El backend tiene esta función apagada. Definí la variable <b>SETUP_KEY</b> en el servidor y reinicialo.
                    </Msg>
                  )}
                  {conteo && (
                    <Counts aria-label="Contenido actual en la base">
                      {Object.entries(LABELS).map(([k, label]) => (
                        <div key={k}>
                          <b>{conteo[k] ?? 0}</b>
                          <span>{label}</span>
                        </div>
                      ))}
                    </Counts>
                  )}

                  <form onSubmit={inicializar}>
                    <Label htmlFor="setup-key">Clave de instalación (SETUP_KEY)</Label>
                    <Input
                      id="setup-key"
                      type="password"
                      autoComplete="off"
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                      required
                    />
                    <Check>
                      <input type="checkbox" checked={purgar} onChange={(e) => setPurgar(e.target.checked)} />
                      <span>
                        Borrar los datos que ya existen antes de cargar
                        {conteo && (
                          <small>{hayDatos ? 'Ya hay datos: sin esta opción no se carga nada para no duplicar.' : 'La base está vacía.'}</small>
                        )}
                      </span>
                    </Check>
                    <Go type="submit" disabled={busy || !clave || (estado && !estado.error && !estado.habilitado)}>
                      {busy ? 'Cargando…' : 'Cargar datos iniciales'}
                    </Go>
                  </form>

                  {msg && <Msg $ok={msg.ok}>{msg.text}</Msg>}
                </Panel>
              </Backdrop>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
