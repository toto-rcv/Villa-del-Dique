// === FILENAME: src/components/Hero.jsx ===
// Portada a pantalla completa (estilo sitio de club grande): foto aérea del club
// con zoom lento, escudo flotando y un carrusel de noticias destacadas con barra
// de progreso. Si una noticia trae foto propia, se muestra esa mientras está activa.
import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { keyframes } from 'styled-components';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { FaChevronDown, FaArrowRight, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import Escudo from './Escudo';
import { getNews, formatDateAR } from '../services/api';
import { newsData } from '../data/newsData';

const SLIDE_MS = 7000;
const ease = [0.16, 1, 0.3, 1];

// ── Animaciones ────────────────────────────────────────────────────────────────

const kenburns = keyframes`
  from { transform: scale(1.08) translate3d(0, 0, 0); }
  to { transform: scale(1.18) translate3d(-2%, -1%, 0); }
`;

// ── Estilos ────────────────────────────────────────────────────────────────────

const HeroWrapper = styled.section`
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 640px;
  overflow: hidden;
  background: #03060a;
  isolation: isolate;
`;

const Sky = styled.div`
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 80% 55% at 50% 62%, rgba(40, 168, 240, 0.22), transparent 70%),
    linear-gradient(180deg, #02040a 0%, #061224 45%, #0a1f17 75%, #03060a 100%);
`;

const ClubPhoto = styled(motion.div)`
  position: absolute;
  inset: -2%;
  background-image: url('/club-villa-del-dique.jpg');
  background-size: cover;
  background-position: 50% 40%;
  animation: ${kenburns} 26s ease-in-out infinite alternate;
  will-change: transform;

  @media (max-width: 900px) {
    background-image: url('/club-villa-del-dique-mobile.jpg');
    background-position: 42% 40%;
  }
`;

// Tono de la foto: un poco más oscura y fría para que conviva con el sitio
const PhotoGrade = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(5, 8, 13, 0.55) 0%, rgba(5, 8, 13, 0.15) 35%, rgba(5, 8, 13, 0.35) 70%, rgba(5, 8, 13, 0.9) 100%),
    linear-gradient(0deg, rgba(11, 79, 125, 0.28), rgba(11, 79, 125, 0.28));
`;

const Cover = styled.div`
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  animation: ${kenburns} ${SLIDE_MS + 1500}ms linear both;
`;

const Shade = styled.div`
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(3, 6, 10, 0.88) 0%, rgba(3, 6, 10, 0.6) 40%, rgba(3, 6, 10, 0.05) 75%),
    linear-gradient(0deg, rgba(3, 6, 10, 0.95) 0%, transparent 35%);
  pointer-events: none;
`;

const Band = styled(motion.div)`
  position: absolute;
  top: -20%;
  right: -10%;
  width: 46vw;
  height: 160%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.05) 20%, rgba(255, 255, 255, 0.05) 80%, transparent);
  border-left: 1px solid rgba(251, 204, 57, 0.18);
  border-right: 1px solid rgba(251, 204, 57, 0.18);
  pointer-events: none;
`;

const CrestFloat = styled(motion.div)`
  position: absolute;
  right: 8%;
  top: 50%;
  margin-top: -160px;
  z-index: 2;
  filter: drop-shadow(0 40px 60px rgba(0, 0, 0, 0.65)) drop-shadow(0 0 80px rgba(40, 168, 240, 0.35));

  @media (max-width: 900px) {
    right: 50%;
    margin-right: -70px;
    top: 120px;
    margin-top: 0;
  }
`;

const Content = styled.div`
  position: relative;
  z-index: 3;
  height: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 5%;
  display: flex;
  flex-direction: column;
  justify-content: center;

  @media (max-width: 900px) {
    justify-content: flex-end;
    padding-bottom: 150px;
  }
`;

const Kicker = styled(motion.div)`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
  font-family: var(--font-display);
  font-weight: 800;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  font-size: 0.85rem;
`;

const Cat = styled.span`
  padding: 6px 12px;
  border-radius: 4px;
  background: var(--celeste);
  color: #0B0F14;
`;

const When = styled.span`
  color: var(--texto-suave);
`;

const Headline = styled.h1`
  max-width: min(1000px, 64vw);
  font-size: clamp(2.4rem, 5.2vw, 5.4rem);
  line-height: 0.95;
  font-weight: 900;
  text-transform: uppercase;
  color: #fff;
  text-wrap: balance;
  text-shadow: 0 4px 30px rgba(0, 0, 0, 0.45);

  @media (max-width: 900px) {
    max-width: 100%;
  }
`;

// Cada palabra entra desde abajo con máscara; el navegador decide dónde cortar la línea
const Word = styled.span`
  display: inline-block;
  overflow: hidden;
  vertical-align: top;
  padding-bottom: 0.04em;
  margin-bottom: -0.04em;
`;

const WordInner = styled(motion.span)`
  display: inline-block;
`;

const Excerpt = styled(motion.p)`
  max-width: 560px;
  margin-top: 22px;
  font-size: clamp(1rem, 1.4vw, 1.15rem);
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.8);
`;

const Actions = styled(motion.div)`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 32px;
`;

const Primary = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 16px 26px;
  border-radius: 999px;
  background: var(--celeste);
  color: #0B0F14;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  box-shadow: 0 10px 30px rgba(40, 168, 240, 0.35);
  transition: transform 0.3s var(--ease-snap), background 0.2s;

  svg {
    transition: transform 0.3s var(--ease-snap);
  }
  &:hover {
    background: #fff;
    transform: translateY(-2px);
    svg {
      transform: translateX(4px);
    }
  }
`;

const Ghost = styled(Primary)`
  background: transparent;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: none;
  &:hover {
    background: rgba(255, 255, 255, 0.08);
    border-color: #fff;
  }
`;

const Controls = styled.div`
  position: absolute;
  z-index: 4;
  left: 0;
  right: 0;
  bottom: 34px;
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 5%;
  display: flex;
  align-items: center;
  gap: 18px;
`;

const Bars = styled.div`
  flex: 1;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 10px;
  max-width: 760px;
  min-width: 0;
`;

const Bar = styled.button`
  text-align: left;
  padding: 10px 0 0;
  color: ${({ $on }) => ($on ? '#fff' : 'rgba(255,255,255,0.5)')};
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  position: relative;
  transition: color 0.3s;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.18);
  }
  span.fill {
    position: absolute;
    top: 0;
    left: 0;
    height: 3px;
    border-radius: 2px;
    background: var(--celeste);
    box-shadow: 0 0 10px var(--celeste);
  }
  em {
    display: block;
    font-style: normal;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  b {
    color: var(--oro);
    margin-right: 6px;
  }
  &:hover {
    color: #fff;
  }

  @media (max-width: 700px) {
    em {
      display: none;
    }
  }
`;

const Arrow = styled.button`
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.25);
  transition: background 0.2s, border-color 0.2s, color 0.2s;
  &:hover {
    background: var(--celeste);
    border-color: var(--celeste);
    color: #0B0F14;
  }
`;

const ScrollIndicator = styled(motion.button)`
  position: absolute;
  right: 5%;
  bottom: 40px;
  z-index: 4;
  color: var(--celeste);
  font-size: 1.4rem;
  @media (max-width: 700px) {
    display: none;
  }
`;

// ── Datos ──────────────────────────────────────────────────────────────────────

const fallback = newsData.slice(0, 4).map((n) => ({
  id: n.id,
  title: n.title,
  excerpt: n.excerpt,
  date: n.date,
  category: n.category,
  cover: n.cover || null,
}));

// ── Componente ─────────────────────────────────────────────────────────────────

export default function Hero() {
  const navigate = useNavigate();
  const wrapRef = useRef(null);
  const [slides, setSlides] = useState(fallback);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const progress = useMotionValue(0);

  // Parallax con el mouse
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const crestX = useTransform(sx, (v) => v * -30);
  const crestY = useTransform(sy, (v) => v * -24);
  const crestRY = useTransform(sx, (v) => v * 18);
  const crestRX = useTransform(sy, (v) => v * -12);

  useEffect(() => {
    let cancelled = false;
    getNews({ categoriaNot: 'Bochas', limit: 4 })
      .then((data) => {
        if (cancelled || !data || data.length === 0) return;
        setSlides(
          data.map((n) => ({
            id: n.documentId || n.id,
            title: n.title,
            excerpt: n.excerpt,
            date: formatDateAR(n.date),
            category: n.category || 'General',
            cover: n.cover,
          }))
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const go = useCallback(
    (n) => {
      progress.set(0);
      setI((n + slides.length) % slides.length);
    },
    [slides.length, progress]
  );

  // Avance automático con barra de progreso
  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    let raf;
    let start = performance.now() - progress.get() * SLIDE_MS;
    const tick = (t) => {
      const p = (t - start) / SLIDE_MS;
      if (p >= 1) {
        go(i + 1);
        return;
      }
      progress.set(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, slides.length, go, progress]);

  const fillWidth = useTransform(progress, (p) => `${p * 100}%`);

  const onMove = (e) => {
    const r = wrapRef.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const s = slides[i] || slides[0];
  const words = s.title.split(' ');

  return (
    <HeroWrapper
      ref={wrapRef}
      onPointerMove={onMove}
      onMouseEnter={() => setPaused(false)}
      aria-roledescription="carrusel"
      aria-label="Noticias destacadas"
    >
      <Sky />
      <ClubPhoto initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6, ease }} aria-hidden="true" />
      <PhotoGrade />

      <AnimatePresence>
        {s.cover && (
          <motion.div
            key={`cover-${s.id}`}
            style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
          >
            <Cover style={{ backgroundImage: `url(${s.cover})` }} />
          </motion.div>
        )}
      </AnimatePresence>
      <Shade />
      <Band style={{ rotate: 35 }} initial={{ x: 200, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 1.4, ease, delay: 0.2 }} />

      <CrestFloat style={{ x: crestX, y: crestY, rotateY: crestRY, rotateX: crestRX, transformPerspective: 900 }}>
        <motion.div animate={{ y: [0, -14, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
          <Escudo size={typeof window !== 'undefined' && window.innerWidth < 900 ? 130 : 260} animated delay={0.3} />
        </motion.div>
      </CrestFloat>

      <Content>
        <AnimatePresence mode="wait">
          <motion.div key={s.id} exit={{ opacity: 0, y: -20, transition: { duration: 0.35 } }}>
            <Kicker initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease }}>
              <Cat>{s.category}</Cat>
              {s.date && <When>{s.date}</When>}
            </Kicker>
            <Headline aria-live="polite">
              {words.map((w, k) => (
                <span key={k}>
                  <Word>
                    <WordInner initial={{ y: '105%' }} animate={{ y: '0%' }} transition={{ duration: 0.8, ease, delay: 0.06 + k * 0.045 }}>
                      {w}
                    </WordInner>
                  </Word>{' '}
                </span>
              ))}
            </Headline>
            {s.excerpt && (
              <Excerpt initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.35, ease }}>
                {s.excerpt}
              </Excerpt>
            )}
            <Actions initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.5, ease }}>
              <Primary onClick={() => navigate(`/noticias/${s.id}`)}>
                Leer nota <FaArrowRight />
              </Primary>
              <Ghost onClick={() => navigate('/equipos')}>Conocé el plantel</Ghost>
            </Actions>
          </motion.div>
        </AnimatePresence>
      </Content>

      <Controls onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <Arrow onClick={() => go(i - 1)} aria-label="Noticia anterior">
          <FaChevronLeft />
        </Arrow>
        <Bars>
          {slides.map((sl, k) => (
            <Bar key={sl.id} $on={k === i} onClick={() => go(k)} aria-label={`Ir a: ${sl.title}`} aria-current={k === i}>
              <motion.span className="fill" style={{ width: k === i ? fillWidth : k < i ? '100%' : '0%' }} />
              <em>
                <b>{String(k + 1).padStart(2, '0')}</b>
                {sl.title}
              </em>
            </Bar>
          ))}
        </Bars>
        <Arrow onClick={() => go(i + 1)} aria-label="Noticia siguiente">
          <FaChevronRight />
        </Arrow>
      </Controls>

      <ScrollIndicator
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
        onClick={() => window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })}
        aria-label="Bajar"
      >
        <FaChevronDown />
      </ScrollIndicator>
    </HeroWrapper>
  );
}
