// === FILENAME: src/components/Intro.jsx ===
// Entrada del sitio: el escudo original gira y brilla sobre fondo de estadio de noche, aparece el
// nombre del club y tres paños diagonales (celeste, blanco, tinta) barren la pantalla
// para revelar la página. Se muestra una vez por sesión y respeta "reducir movimiento".
import { useEffect, useState, useCallback } from 'react';
import styled, { keyframes } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import Escudo from './Escudo';

const STORAGE_KEY = 'cdbvd-intro-vista';
const ease = [0.16, 1, 0.3, 1];

function shouldShow() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (sessionStorage.getItem(STORAGE_KEY)) return false;
  } catch (e) {
    /* almacenamiento no disponible: mostrar igual */
  }
  return true;
}

const flicker = keyframes`
  0%, 100% { opacity: 0.85; }
  45% { opacity: 1; }
  50% { opacity: 0.7; }
  55% { opacity: 1; }
`;

const Overlay = styled(motion.div)`
  position: fixed;
  inset: 0;
  z-index: 5000;
  pointer-events: auto;
  overflow: hidden;
`;

const Stage = styled(motion.div)`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(ellipse 60% 50% at 50% 42%, rgba(40, 168, 240, 0.28) 0%, transparent 70%),
    radial-gradient(ellipse 120% 60% at 50% 120%, rgba(30, 107, 52, 0.55) 0%, transparent 60%),
    #05080D;
`;

const Floodlight = styled.div`
  position: absolute;
  top: -20%;
  width: 46vw;
  height: 140%;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0) 70%);
  filter: blur(18px);
  animation: ${flicker} 2.4s ease-in-out infinite;
  pointer-events: none;
  ${({ $side }) =>
    $side === 'left'
      ? 'left: -14vw; transform: rotate(-24deg); transform-origin: top left;'
      : 'right: -14vw; transform: rotate(24deg); transform-origin: top right;'}
`;

const Grain = styled.div`
  position: absolute;
  inset: 0;
  opacity: 0.08;
  pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
`;

const CrestGlow = styled(motion.div)`
  position: relative;
  filter: drop-shadow(0 18px 40px rgba(0, 0, 0, 0.6)) drop-shadow(0 0 60px rgba(40, 168, 240, 0.35));
`;

const Kicker = styled(motion.p)`
  margin-top: 28px;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: clamp(0.85rem, 1.6vw, 1.1rem);
  letter-spacing: 0.5em;
  text-transform: uppercase;
  color: var(--celeste);
  padding-left: 0.5em;
`;

const Name = styled.h1`
  margin-top: 6px;
  display: flex;
  gap: 0.02em;
  font-family: var(--font-display);
  font-weight: 900;
  font-size: clamp(2.6rem, 9vw, 7.5rem);
  line-height: 0.92;
  text-transform: uppercase;
  color: #fff;
  overflow: hidden;
  padding: 0 0.1em 0.06em;
`;

const Letter = styled(motion.span)`
  display: inline-block;
  white-space: pre;
`;

const GoldRule = styled(motion.span)`
  display: block;
  width: min(320px, 60vw);
  height: 3px;
  margin-top: 18px;
  background: linear-gradient(90deg, transparent, var(--oro), transparent);
  transform-origin: center;
`;

const Skip = styled(motion.button)`
  position: absolute;
  right: 24px;
  bottom: 24px;
  z-index: 3;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.85rem;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.75);
  padding: 10px 16px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  transition: color 0.2s, border-color 0.2s;

  &:hover {
    color: #fff;
    border-color: var(--celeste);
  }
`;

const Panel = styled(motion.div)`
  position: absolute;
  top: -20vh;
  left: 0;
  width: 160vw;
  height: 140vh;
  transform-origin: center;
  z-index: 2;
`;

const NAME = 'VILLA DEL DIQUE';

export default function Intro() {
  const [phase, setPhase] = useState(() => (shouldShow() ? 'show' : 'done'));

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, '1');
    } catch (e) {
      /* nada */
    }
    setPhase('done');
  }, []);

  useEffect(() => {
    if (phase === 'done') {
      document.body.classList.remove('intro-activa');
      return undefined;
    }
    document.body.classList.add('intro-activa');
    if (phase === 'show') {
      const t = setTimeout(() => setPhase('wipe'), 3300);
      return () => clearTimeout(t);
    }
    if (phase === 'wipe') {
      const t = setTimeout(finish, 1350);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [phase, finish]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && phase !== 'done') setPhase('wipe');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <Overlay key="intro" exit={{ opacity: 0, transition: { duration: 0.2 } }} aria-label="Bienvenida al Club Villa del Dique">
          <Stage
            animate={phase === 'wipe' ? { opacity: 0 } : { opacity: 1 }}
            transition={phase === 'wipe' ? { delay: 0.45, duration: 0.01 } : { duration: 0 }}
          >
            <Floodlight $side="left" />
            <Floodlight $side="right" />
            <Grain />

            <CrestGlow
              initial={{ scale: 0.7, opacity: 0 }}
              animate={phase === 'wipe' ? { scale: 1.25, opacity: 1 } : { scale: 1, opacity: 1 }}
              transition={{ duration: phase === 'wipe' ? 0.5 : 0.9, ease }}
            >
              <Escudo size={170} animated delay={0.15} />
            </CrestGlow>

            <Kicker initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 0.6, ease }}>
              Club y Biblioteca
            </Kicker>

            <Name aria-label={NAME}>
              {NAME.split('').map((ch, i) => (
                <Letter
                  key={i}
                  aria-hidden="true"
                  initial={{ y: '110%' }}
                  animate={{ y: '0%' }}
                  transition={{ delay: 1.8 + i * 0.035, duration: 0.7, ease }}
                >
                  {ch}
                </Letter>
              ))}
            </Name>

            <GoldRule initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 2.5, duration: 0.8, ease }} />
          </Stage>

          {phase === 'wipe' &&
            ['#28A8F0', '#FFFFFF', '#0B0F14'].map((color, i) => (
              <Panel
                key={color}
                style={{ background: color }}
                initial={{ x: '-170vw', skewX: -24 }}
                animate={{ x: '120vw', skewX: -24 }}
                transition={{ delay: i * 0.09, duration: 1.05, ease: [0.76, 0, 0.24, 1] }}
              />
            ))}

          {phase === 'show' && (
            <Skip initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} onClick={() => setPhase('wipe')}>
              Saltar intro
            </Skip>
          )}
        </Overlay>
      )}
    </AnimatePresence>
  );
}
