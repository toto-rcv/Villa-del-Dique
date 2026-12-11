// === FILENAME: src/components/FootballField.jsx ===
// Cancha en 3D con cámara fija: césped generado proceduralmente, tribunas con
// hinchas animados a los costados y detrás del arco (con un trapo del escudo en la
// izquierda), torres de luz, arcos con red, carteles LED y los jugadores parados
// sobre el campo. Click en un jugador → ficha.
import { useEffect, useMemo, useRef, useState } from 'react';
import styled, { keyframes, css } from 'styled-components';
import { pitchTexture, PITCH } from '../utils/pitchTexture';
import { createCrowd } from '../utils/crowdCanvas';

// ── Hooks ──────────────────────────────────────────────────────────────────────

function useElementWidth(ref) {
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

// ── Estilos ────────────────────────────────────────────────────────────────────

const scroll = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
`;

const drop = keyframes`
  0% { translate: 0 -140px; opacity: 0; }
  55% { opacity: 1; }
  80% { translate: 0 6px; }
  100% { translate: 0 0; opacity: 1; }
`;

const pulse = keyframes`
  0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.85; }
  50% { transform: translate(-50%, -50%) scale(1.35); opacity: 0.25; }
`;

const Stadium = styled.div`
  position: relative;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  border-radius: 24px;
  overflow: hidden;
  background:
    radial-gradient(ellipse 70% 40% at 50% 0%, rgba(255, 255, 255, 0.10), transparent 70%),
    radial-gradient(ellipse 90% 60% at 50% 100%, rgba(40, 168, 240, 0.10), transparent 70%),
    linear-gradient(180deg, #03060a 0%, #07101a 55%, #04080c 100%);
  box-shadow: 0 40px 120px rgba(0, 0, 0, 0.6), inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  user-select: none;
`;

const Sky = styled.div`
  position: absolute;
  inset: 0 0 auto 0;
  height: 45%;
  pointer-events: none;
  background:
    radial-gradient(ellipse 50% 70% at 50% 0%, rgba(160, 205, 255, 0.10), transparent 70%),
    linear-gradient(180deg, #02050a 0%, rgba(6, 18, 34, 0.6) 100%);
`;

const flicker = keyframes`
  0%, 100% { opacity: 0.9; }
  50% { opacity: 1; }
`;

const Tower = styled.div`
  position: absolute;
  top: 18px;
  width: 74px;
  height: 30px;
  border-radius: 5px;
  background: radial-gradient(circle, #fffef5 0 2.5px, transparent 3.5px) 2px 2px / 12px 9px, #1a222c;
  box-shadow: 0 0 34px 14px rgba(255, 250, 225, 0.32), 0 0 110px 50px rgba(255, 250, 225, 0.10);
  pointer-events: none;
  z-index: 1;
  animation: ${flicker} 4s ease-in-out infinite;
  ${({ $side }) => ($side === 'left' ? 'left: 19%; transform: rotate(-8deg);' : 'right: 19%; transform: rotate(8deg);')}

  @media (max-width: 640px) {
    width: 46px;
    height: 20px;
    top: 14px;
    background-size: 8px 6px;
  }

  &::after {
    content: '';
    position: absolute;
    top: 24px;
    ${({ $side }) => ($side === 'left' ? 'left: -10px; transform: rotate(-32deg);' : 'right: -10px; transform: rotate(32deg);')}
    width: 160px;
    height: 520px;
    transform-origin: top center;
    background: linear-gradient(180deg, rgba(255, 250, 225, 0.16), transparent 70%);
    filter: blur(14px);
  }
`;

const Viewport = styled.div`
  position: relative;
  width: 100%;
  perspective: ${({ $persp }) => $persp}px;
  perspective-origin: 50% 0%;
  display: flex;
  justify-content: center;
`;

const Plane = styled.div`
  position: relative;
  transform-style: preserve-3d;
  transform-origin: 50% 50%;
  background-color: #2c6c2e;
  background-size: 100% 100%;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.4), 0 60px 80px rgba(0, 0, 0, 0.6);
  will-change: transform;
`;

// Capa plana para los efectos de mezcla: si los blend-modes quedaran como hijos
// directos del plano 3D, el navegador lo "aplanaría" y los jugadores no se pararían.
const Surface = styled.div`
  position: absolute;
  inset: 0;
  isolation: isolate;
  pointer-events: none;
`;

const Light = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 55% 35% at 0% 0%, rgba(255, 252, 235, 0.28), transparent 70%),
    radial-gradient(ellipse 55% 35% at 100% 0%, rgba(255, 252, 235, 0.28), transparent 70%),
    radial-gradient(ellipse 55% 35% at 0% 100%, rgba(255, 252, 235, 0.22), transparent 70%),
    radial-gradient(ellipse 55% 35% at 100% 100%, rgba(255, 252, 235, 0.22), transparent 70%),
    radial-gradient(ellipse 70% 60% at 50% 50%, transparent 40%, rgba(0, 10, 0, 0.45) 100%);
  mix-blend-mode: soft-light;
`;

const Board = styled.div`
  position: absolute;
  overflow: hidden;
  background: #02060b;
  box-shadow: inset 0 0 0 1px rgba(40, 168, 240, 0.35);
  transform-origin: bottom center;

  span {
    display: inline-flex;
    white-space: nowrap;
    height: 100%;
    align-items: center;
    font-family: var(--font-display);
    font-weight: 900;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--celeste);
    text-shadow: 0 0 8px rgba(40, 168, 240, 0.9);
    animation: ${scroll} 18s linear infinite;
  }
  em {
    font-style: normal;
    color: var(--oro);
    margin: 0 1.2em;
    text-shadow: 0 0 8px rgba(251, 204, 57, 0.8);
  }
`;

const Stand = styled.div`
  position: absolute;
  background-color: #1a2129;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.5);

  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

const StandWall = styled.div`
  position: absolute;
  top: 0;
  background: linear-gradient(90deg, #0b1118, #16202a);
  box-shadow: inset 0 0 0 1px rgba(40, 168, 240, 0.35), 0 0 10px rgba(40, 168, 240, 0.25);
`;

const Goal = styled.div`
  position: absolute;
  transform-origin: bottom center;
  transform-style: preserve-3d;
  border: 3px solid #f4f6f8;
  border-bottom: none;
  border-radius: 2px 2px 0 0;
  background:
    repeating-linear-gradient(0deg, rgba(255,255,255,0.35) 0 1px, transparent 1px 7px),
    repeating-linear-gradient(90deg, rgba(255,255,255,0.35) 0 1px, transparent 1px 7px);
  box-shadow: 0 0 12px rgba(255, 255, 255, 0.25);
`;

const Ball = styled.div`
  position: absolute;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff 0 30%, #d9dde2 60%, #8d949c 100%);
  transform-origin: bottom center;
  &::after {
    content: '';
    position: absolute;
    inset: 4px;
    background: #111;
    clip-path: polygon(50% 0, 100% 38%, 82% 100%, 18% 100%, 0 38%);
    transform: scale(0.6);
  }
`;

const Spot = styled.span`
  display: block;
  position: absolute;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
  padding: 0;
  border: 0;
  background: none;
`;

const Shadow = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  width: ${({ $s }) => $s * 1.1}px;
  height: ${({ $s }) => $s * 0.5}px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(0, 0, 0, 0.55), transparent 70%);
  pointer-events: none;
`;

const Ring = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  width: ${({ $s }) => $s * 1.25}px;
  height: ${({ $s }) => $s * 1.25}px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 2px solid var(--celeste);
  box-shadow: 0 0 18px var(--celeste), inset 0 0 12px rgba(40, 168, 240, 0.6);
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  transition: opacity 0.25s;
  pointer-events: none;
  ${({ $captain }) =>
    $captain &&
    css`
      border-color: var(--oro);
      box-shadow: 0 0 18px var(--oro);
    `}
`;

const Halo = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  width: ${({ $s }) => $s * 0.9}px;
  height: ${({ $s }) => $s * 0.9}px;
  border-radius: 50%;
  border: 2px solid rgba(40, 168, 240, 0.8);
  animation: ${pulse} 2.6s ease-in-out infinite;
  pointer-events: none;
`;

// Capa 2D sobre la escena: los jugadores se proyectan con la misma cámara que el
// césped (cálculo de perspectiva en JS), así se ven parados y nunca "se hunden".
const Overlay = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
`;

const Projected = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  display: block;
  pointer-events: none;
  will-change: transform;
  transform-origin: 0 0;
`;

const Standee = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  display: block;
  transform-origin: 50% 100%;
  pointer-events: none;
`;

const Token = styled.span`
  display: block;
  position: relative;
  padding: 0;
  border: 0;
  cursor: pointer;
  width: ${({ $s }) => $s}px;
  height: ${({ $s }) => $s * 1.32}px;
  margin-left: ${({ $s }) => -$s / 2}px;
  margin-top: ${({ $s }) => -$s * 1.32}px;
  border-radius: ${({ $s }) => $s * 0.16}px;
  overflow: hidden;
  background:
    linear-gradient(135deg, transparent 0 34%, #fff 34% 58%, transparent 58%),
    linear-gradient(160deg, #46b8f5 0%, #28A8F0 45%, #1784C9 100%);
  box-shadow:
    0 0 0 2px #0B0F14,
    0 0 0 3.5px rgba(255, 255, 255, 0.9),
    0 10px 18px rgba(0, 0, 0, 0.55);
  transition: transform 0.35s var(--ease-snap), box-shadow 0.3s;
  pointer-events: auto;
  animation: ${drop} 0.9s var(--ease-out) both;
  animation-delay: ${({ $i }) => 0.25 + $i * 0.06}s;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.45) 45%, transparent 60%);
    transform: translateX(-120%);
    transition: transform 0.6s var(--ease-out);
  }

  &:hover,
  &:focus-visible {
    transform: translateY(-14%) scale(1.12);
    box-shadow:
      0 0 0 2px #0B0F14,
      0 0 0 3.5px #fff,
      0 0 26px rgba(40, 168, 240, 0.9),
      0 18px 26px rgba(0, 0, 0, 0.5);
    &::after {
      transform: translateX(120%);
    }
  }

  b {
    position: absolute;
    top: 10%;
    left: 0;
    right: 0;
    text-align: center;
    font-family: var(--font-display);
    font-weight: 900;
    font-size: ${({ $s }) => $s * 0.56}px;
    line-height: 1;
    color: #0B0F14;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.4);
  }
  i {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 3px 2px;
    font-style: normal;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: ${({ $s }) => Math.max(8, $s * 0.2)}px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    text-align: center;
    color: #fff;
    background: #0B0F14;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const Captain = styled.em`
  position: absolute;
  top: 3px;
  right: 3px;
  z-index: 2;
  font-style: normal;
  font-family: var(--font-display);
  font-weight: 900;
  font-size: 10px;
  line-height: 1;
  padding: 2px 3px;
  border-radius: 3px;
  background: var(--oro);
  color: #0B0F14;
`;

const Hud = styled.div`
  position: absolute;
  top: 16px;
  left: 16px;
  right: 16px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  pointer-events: none;
  z-index: 5;
`;

const Chip = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(5, 8, 13, 0.7);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-family: var(--font-display);
  font-weight: 800;
  letter-spacing: 0.18em;
  font-size: 0.85rem;
  text-transform: uppercase;
  color: #fff;

  small {
    color: var(--texto-suave);
    font-weight: 600;
    letter-spacing: 0.12em;
  }
`;

const Live = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--celeste);
  box-shadow: 0 0 10px var(--celeste);
`;

// ── Componente ─────────────────────────────────────────────────────────────────

const BOARD_TEXT = (
  <>
    Club y Biblioteca Villa del Dique<em>★</em>Pasión celeste<em>★</em>Club y Biblioteca Villa del Dique<em>★</em>Pasión celeste<em>★</em>
  </>
);

export default function FootballField({ players = [], formation = '4-3-3', onPlayerClick }) {
  const outerRef = useRef(null);
  const planeRef = useRef(null);
  const viewportRef = useRef(null);
  const tokenRefs = useRef([]);
  const playersRef = useRef([]);
  const [hover, setHover] = useState(null);
  const width = useElementWidth(outerRef);
  const [tex, setTex] = useState(null);
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const backRef = useRef(null);

  // Generar la textura sin bloquear el primer render
  useEffect(() => {
    const id = setTimeout(() => {
      setTex(pitchTexture({ ppm: 14 }));
    }, 30);
    return () => clearTimeout(id);
  }, []);

  const narrow = width > 0 && width < 640;
  const tilt = narrow ? 44 : 56;
  const fullW = PITCH.width + PITCH.margin * 2;
  const fullL = PITCH.length + PITCH.margin * 2;
  // Profundidad de cada tribuna (m) e inclinación
  const standD = narrow ? 11 : 17;
  const standAngle = 33;
  const backD = narrow ? 8 : 13;
  const standRun = standD * Math.cos((standAngle * Math.PI) / 180);
  // px por metro: que césped + tribunas entren en el contenedor
  const ppm = Math.min((width * (narrow ? 0.94 : 0.86)) / (fullW + standRun * 2 * 1.25), 640 / fullW);
  const planeW = ppm * fullW;
  const planeH = ppm * fullL;
  const projectedH = planeH * Math.cos((tilt * Math.PI) / 180);
  const tokenSize = Math.max(39, Math.min(71, ppm * 6.2)); // +15%

  // Cámara fija: proyectamos cada jugador con la misma perspectiva que el césped
  useEffect(() => {
    const plane = planeRef.current;
    const vp = viewportRef.current;
    if (!plane || !vp) return undefined;
    const project = () => {
      const P = vp._persp || 1500;
      const a = (tilt * Math.PI) / 180;
      const cx = plane.offsetLeft + plane.offsetWidth / 2;
      const cy = plane.offsetTop + plane.offsetHeight / 2;
      const ox = vp.clientWidth / 2;
      playersRef.current.forEach((p, k) => {
        const el = tokenRefs.current[k];
        if (!el) return;
        const lx = p._px - plane.offsetWidth / 2;
        const ly = p._py - plane.offsetHeight / 2;
        const z = ly * Math.sin(a);
        const sc = P / (P - z);
        const X = ox + (cx + lx - ox) * sc;
        const Y = (cy + ly * Math.cos(a)) * sc;
        el.style.transform = `translate3d(${X}px, ${Y}px, 0) scale(${sc.toFixed(4)})`;
        el.style.zIndex = String(Math.round(Y));
      });
    };
    const raf = requestAnimationFrame(project);
    return () => cancelAnimationFrame(raf);
  }, [tilt, width, players]);

  // Hinchas animados (se pausan fuera de pantalla y con "reducir movimiento")
  useEffect(() => {
    if (!width) return undefined;
    const cppm = narrow ? 11 : 15;
    const crowds = [];
    if (leftRef.current)
      crowds.push(createCrowd(leftRef.current, { orientation: 'left', depth: standD, length: fullL, cppm, seed: 11, logoFlag: true }));
    if (rightRef.current)
      crowds.push(createCrowd(rightRef.current, { orientation: 'right', depth: standD, length: fullL, cppm, seed: 23 }));
    if (backRef.current)
      crowds.push(createCrowd(backRef.current, { orientation: 'top', depth: backD, length: fullW, cppm, seed: 37 }));

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frameMs = narrow ? 50 : 33;
    let raf = 0;
    let last = 0;
    let visible = true;
    const t0 = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < frameMs) return;
      last = now;
      const t = (now - t0) / 1000;
      crowds.forEach((c) => c.draw(t));
    };
    crowds.forEach((c) => c.draw(0));
    if (!reducedMotion) raf = requestAnimationFrame(loop);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    if (outerRef.current) io.observe(outerRef.current);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [width, narrow, standD, backD, fullL, fullW]);

  const pos = useMemo(
    () => (p) => ({
      left: (PITCH.margin + (p.x / 100) * PITCH.width) * ppm,
      top: (PITCH.margin + (p.y / 100) * PITCH.length) * ppm,
    }),
    [ppm]
  );

  playersRef.current = players.map((p) => {
    const q = pos(p);
    return { _px: q.left, _py: q.top };
  });

  const goalW = 7.32 * ppm;
  const goalH = Math.max(12, 2.44 * ppm);
  const boardH = Math.max(10, 0.9 * ppm);
  const stand = `rotateX(${-tilt}deg)`;
  const standW = standD * ppm;
  const backW = backD * ppm;
  const wallH = Math.max(8, 1.1 * ppm);

  return (
    <Stadium ref={outerRef} style={{ height: width ? projectedH * (narrow ? 1.22 : 1.36) + (narrow ? 106 : 224) : 560 }}>
      <Sky />
      <Tower $side="left" />
      <Tower $side="right" />
      <Hud>
        <Chip>
          <Live /> Formación <small>{formation}</small>
        </Chip>
      </Hud>

      {width > 0 && (
        <Viewport
          ref={(el) => {
            viewportRef.current = el;
            if (el) el._persp = narrow ? 900 : 1500;
          }}
          $persp={narrow ? 900 : 1500}
          style={{ paddingTop: narrow ? 96 : 150 }}
        >
          <Plane
            ref={planeRef}
            style={{
              width: planeW,
              height: planeH,
              transform: `rotateX(${tilt}deg)`,
              '--tilt': `${tilt}deg`,
              marginTop: -(planeH - projectedH) / 2,
              backgroundImage: tex ? `url(${tex.url})` : undefined,
            }}
          >
            <Surface>
              <Light />
            </Surface>

            {/* Tribunas con hinchas a los dos costados */}
            <Stand
              style={{
                top: 0,
                left: -standW,
                width: standW,
                height: planeH,
                transformOrigin: 'right center',
                transform: `rotateY(${standAngle}deg)`,
              }}
            >
              <canvas ref={leftRef} aria-hidden="true" />
            </Stand>
            <Stand
              style={{
                top: 0,
                left: planeW,
                width: standW,
                height: planeH,
                transformOrigin: 'left center',
                transform: `rotateY(${-standAngle}deg)`,
              }}
            >
              <canvas ref={rightRef} aria-hidden="true" />
            </Stand>
            {/* Cabecera detrás del arco del fondo */}
            <Stand
              style={{
                top: -backW,
                left: 0,
                width: planeW,
                height: backW,
                transformOrigin: 'center bottom',
                transform: `rotateX(${-standAngle}deg)`,
              }}
            >
              <canvas ref={backRef} aria-hidden="true" />
            </Stand>
            {/* Paredones bajos entre la cancha y las tribunas */}
            <StandWall
              style={{ left: -wallH, width: wallH, height: planeH, transformOrigin: 'right center', transform: 'rotateY(90deg)' }}
            />
            <StandWall
              style={{ left: planeW, width: wallH, height: planeH, transformOrigin: 'left center', transform: 'rotateY(-90deg)' }}
            />

            {/* Carteles LED (fondo y laterales) */}
            <Board
              style={{
                left: PITCH.margin * ppm,
                width: PITCH.width * ppm,
                top: 0.4 * ppm - boardH,
                height: boardH,
                transform: 'rotateX(-90deg)',
                fontSize: boardH * 0.62,
              }}
            >
              <span>
                {BOARD_TEXT}
                {BOARD_TEXT}
              </span>
            </Board>

            {/* Arcos */}
            <Goal
              style={{
                left: (PITCH.margin + PITCH.width / 2) * ppm - goalW / 2,
                top: PITCH.margin * ppm - goalH,
                width: goalW,
                height: goalH,
                transform: 'rotateX(-90deg)',
              }}
            />
            <Goal
              style={{
                left: (PITCH.margin + PITCH.width / 2) * ppm - goalW / 2,
                top: (PITCH.margin + PITCH.length) * ppm - goalH,
                width: goalW,
                height: goalH,
                transform: 'rotateX(-90deg)',
                opacity: 0.85,
              }}
            />

            {/* Pelota en el punto central */}
            <Spot
              style={{ left: (PITCH.margin + PITCH.width / 2) * ppm, top: (PITCH.margin + PITCH.length / 2) * ppm, cursor: 'default' }}
            >
              <Shadow $s={14} />
              <Standee style={{ transform: stand }}>
                <Ball style={{ marginLeft: -7, marginTop: -14 }} />
              </Standee>
            </Spot>

            {/* Marcas en el césped bajo cada jugador */}
            {players.map((p, i) => {
              const { left, top } = pos(p);
              return (
                <Spot key={p.id} style={{ left, top }} aria-hidden="true">
                  <Shadow $s={tokenSize} />
                  <Halo $s={tokenSize} style={{ animationDelay: `${i * 0.2}s` }} />
                  <Ring $s={tokenSize} $captain={p.capitan} $on={hover === p.id} />
                </Spot>
              );
            })}
          </Plane>

          <Overlay>
            {players.map((p, i) => (
              <Projected key={p.id} ref={(el) => (tokenRefs.current[i] = el)}>
                <Token
                  as="button"
                  type="button"
                  $s={tokenSize}
                  $i={i}
                  onClick={() => onPlayerClick?.(p)}
                  onMouseEnter={() => setHover(p.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(p.id)}
                  onBlur={() => setHover(null)}
                  aria-label={`${p.number} — ${p.firstName} ${p.lastName}, ${p.position}`}
                >
                  {p.photo && <img src={p.photo} alt="" />}
                  {p.capitan && <Captain>C</Captain>}
                  <b>{p.number}</b>
                  <i>{p.lastName}</i>
                </Token>
              </Projected>
            ))}
          </Overlay>
        </Viewport>
      )}
    </Stadium>
  );
}
