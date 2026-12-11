// === FILENAME: src/components/PlayerCard3D.jsx ===
// Carta de jugador en 3D: se inclina siguiendo el puntero, tiene capas con
// profundidad (número, escudo, nombre), lámina holográfica, reflejo de luz y se
// da vuelta al hacer click para mostrar estadísticas y biografía.
import { useRef, useState } from 'react';
import styled, { css } from 'styled-components';
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate } from 'framer-motion';

const W = 250;
const H = 360;

const Scene = styled(motion.div)`
  width: ${W}px;
  height: ${H}px;
  perspective: 1100px;
  flex-shrink: 0;
`;

const Tilt = styled(motion.div)`
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  cursor: pointer;
  outline: none;
  border-radius: 18px;

  &:focus-visible {
    box-shadow: 0 0 0 3px var(--oro);
  }
`;

const Flipper = styled(motion.div)`
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
`;

const Face = styled.div`
  position: absolute;
  inset: 0;
  border-radius: 18px;
  overflow: hidden;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transform-style: preserve-3d;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.14),
    0 30px 60px -12px rgba(0, 0, 0, 0.75),
    0 18px 36px -18px rgba(40, 168, 240, 0.45);
  ${({ $captain }) =>
    $captain &&
    css`
      box-shadow:
        0 0 0 2px var(--oro),
        0 30px 60px -12px rgba(0, 0, 0, 0.75),
        0 18px 40px -16px rgba(251, 204, 57, 0.5);
    `}
`;

const Front = styled(Face)`
  background:
    linear-gradient(135deg, transparent 0 30%, rgba(255, 255, 255, 0.95) 30% 47%, transparent 47%),
    radial-gradient(ellipse 90% 60% at 50% 30%, #3cb4f5 0%, #28A8F0 35%, #1784C9 70%, #0B4F7D 100%);
`;

const Back = styled(Face)`
  transform: rotateY(180deg);
  background:
    radial-gradient(ellipse 120% 70% at 50% 0%, rgba(40, 168, 240, 0.35), transparent 60%),
    linear-gradient(180deg, #0C131B, #05080D);
  padding: 22px 20px;
  display: flex;
  flex-direction: column;
`;

const Layer = styled.div`
  position: absolute;
  transform-style: preserve-3d;
`;

const JerseyNum = styled(Layer)`
  top: 14px;
  left: 16px;
  font-family: var(--font-display);
  font-weight: 900;
  font-size: 92px;
  line-height: 0.85;
  color: #0B0F14;
  transform: translateZ(50px);
  text-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
`;

const Pos = styled(Layer)`
  top: 100px;
  left: 18px;
  transform: translateZ(40px);
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 15px;
  letter-spacing: 0.18em;
  color: #0B0F14;
`;

const Crest = styled(Layer)`
  top: 14px;
  right: 14px;
  width: 50px;
  transform: translateZ(45px);
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.35));
  img {
    width: 100%;
  }
`;

const Figure = styled(Layer)`
  left: 50%;
  bottom: 96px;
  width: 210px;
  height: 230px;
  margin-left: -80px;
  transform: translateZ(26px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
    -webkit-mask-image: linear-gradient(180deg, #000 70%, transparent);
    mask-image: linear-gradient(180deg, #000 70%, transparent);
  }
  svg {
    width: 82%;
    height: auto;
    filter: drop-shadow(0 12px 18px rgba(0, 0, 0, 0.4));
  }
`;

const Plate = styled(Layer)`
  left: 0;
  right: 0;
  bottom: 0;
  height: 108px;
  padding: 14px 18px 0;
  background: linear-gradient(180deg, rgba(11, 15, 20, 0.0) 0%, rgba(11, 15, 20, 0.92) 26%, #0B0F14 100%);
  transform: translateZ(34px);

  small {
    display: block;
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 15px;
    letter-spacing: 0.08em;
    color: var(--celeste-200);
    margin-top: 10px;
  }
  strong {
    display: block;
    font-family: var(--font-display);
    font-weight: 900;
    font-size: 34px;
    line-height: 0.95;
    text-transform: uppercase;
    color: #fff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const MiniStats = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 8px;
  white-space: nowrap;
  font-family: var(--font-display);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--texto-suave);
  b {
    color: var(--oro);
    font-size: 16px;
    margin-right: 4px;
  }
`;

const Holo = styled(motion.div)`
  position: absolute;
  inset: 0;
  pointer-events: none;
  mix-blend-mode: color-dodge;
  background:
    repeating-linear-gradient(115deg,
      rgba(255, 90, 90, 0.0) 0%, rgba(255, 220, 120, 0.35) 6%, rgba(120, 255, 210, 0.3) 12%,
      rgba(90, 170, 255, 0.35) 18%, rgba(220, 130, 255, 0.3) 24%, rgba(255, 90, 90, 0.0) 30%);
  background-size: 260% 260%;
  transform: translateZ(1px);
`;

const Glare = styled(motion.div)`
  position: absolute;
  inset: 0;
  pointer-events: none;
  mix-blend-mode: soft-light;
  transform: translateZ(60px);
`;

const Tag = styled.span`
  position: absolute;
  top: 76px;
  right: 14px;
  transform: translateZ(40px);
  padding: 3px 8px;
  border-radius: 4px;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  background: ${({ $gold }) => ($gold ? 'var(--oro)' : '#0B0F14')};
  color: ${({ $gold }) => ($gold ? '#0B0F14' : '#fff')};
`;

const BackHead = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  img {
    width: 40px;
  }
  div {
    font-family: var(--font-display);
    font-weight: 900;
    font-size: 26px;
    line-height: 0.95;
    text-transform: uppercase;
  }
  span {
    display: block;
    font-weight: 700;
    font-size: 13px;
    letter-spacing: 0.16em;
    color: var(--celeste);
  }
`;

const StatGrid = styled.div`
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
`;

const Stat = styled.div`
  padding: 10px 6px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  text-align: center;
  b {
    display: block;
    font-family: var(--font-display);
    font-weight: 900;
    font-size: 26px;
    color: #fff;
  }
  span {
    font-size: 10px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--texto-suave);
  }
`;

const Facts = styled.dl`
  margin-top: 14px;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  font-size: 13px;
  dt {
    color: var(--texto-suave);
  }
  dd {
    color: #fff;
    font-weight: 600;
  }
`;

const Bio = styled.p`
  margin-top: 12px;
  font-size: 13px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.8);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const More = styled.button`
  margin-top: auto;
  padding: 11px 14px;
  border-radius: 10px;
  background: var(--celeste);
  color: #0B0F14;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 14px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  transition: background 0.2s;
  &:hover {
    background: #fff;
  }
`;

// Silueta genérica para jugadores sin foto
function Silhouette() {
  return (
    <svg viewBox="0 0 200 220" aria-hidden="true">
      <defs>
        <linearGradient id="sil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B4F7D" />
          <stop offset="1" stopColor="#0B0F14" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="58" r="34" fill="url(#sil)" />
      <path d="M30 220 C34 150 58 112 100 108 C142 112 166 150 170 220 Z" fill="url(#sil)" />
    </svg>
  );
}

const statLabel = (k) =>
  ({
    partidos: 'Partidos',
    goles: 'Goles',
    asistencias: 'Asist.',
    vallasInvictas: 'V. invictas',
    atajadas: 'Atajadas',
    despejes: 'Despejes',
    torneos: 'Torneos',
    titulos: 'Títulos',
    promedio: 'Promedio',
  }[k] || k);

export default function PlayerCard3D({ player, onOpen, index = 0, substitute = false }) {
  const ref = useRef(null);
  const [flipped, setFlipped] = useState(false);

  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const cfg = { stiffness: 180, damping: 18, mass: 0.6 };
  const rx = useSpring(useTransform(my, [0, 1], [14, -14]), cfg);
  const ry = useSpring(useTransform(mx, [0, 1], [-16, 16]), cfg);
  const gx = useTransform(mx, [0, 1], ['0%', '100%']);
  const gy = useTransform(my, [0, 1], ['0%', '100%']);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.15) 28%, transparent 55%)`;
  const holoPos = useMotionTemplate`${gx} ${gy}`;
  const holoOpacity = useSpring(0, { stiffness: 120, damping: 20 });

  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
    holoOpacity.set(0.55);
  };
  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
    holoOpacity.set(0);
  };

  const stats = Object.entries(player.stats || {}).slice(0, 3);
  const pos = player.positionShort || (player.position || player.role || '').slice(0, 3).toUpperCase();
  const toggle = () => setFlipped((f) => !f);

  return (
    <Scene
      initial={{ opacity: 0, y: 60, rotateX: 25 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, delay: (index % 6) * 0.07, ease: [0.16, 1, 0.3, 1] }}
    >
      <Tilt
        ref={ref}
        style={{ rotateX: rx, rotateY: ry }}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        }}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={`${player.firstName} ${player.lastName}, ${player.position || player.role}. ${flipped ? 'Mostrar frente' : 'Ver estadísticas'}`}
      >
        <Flipper animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.8, ease: [0.65, 0, 0.35, 1] }}>
          <Front $captain={player.capitan}>
            <Holo style={{ opacity: holoOpacity, backgroundPosition: holoPos }} />
            {player.number != null && <JerseyNum>{player.number}</JerseyNum>}
            <Pos>{pos}</Pos>
            <Crest>
              <img src="/LogoClub.png" alt="" />
            </Crest>
            {player.capitan && <Tag $gold>Capitán</Tag>}
            {!player.capitan && substitute && <Tag>Suplente</Tag>}
            <Figure>{player.photo ? <img src={player.photo} alt="" /> : <Silhouette />}</Figure>
            <Plate>
              <small>{player.firstName}</small>
              <strong>{player.lastName}</strong>
              {stats.length > 0 && (
                <MiniStats>
                  {stats.map(([k, v]) => (
                    <span key={k}>
                      <b>{v}</b>
                      {statLabel(k)}
                    </span>
                  ))}
                </MiniStats>
              )}
            </Plate>
            <Glare style={{ background: glare }} />
          </Front>

          <Back $captain={player.capitan}>
            <BackHead>
              <img src="/LogoClub.png" alt="" />
              <div>
                {player.lastName}
                <span>{player.position || player.role}</span>
              </div>
            </BackHead>
            {stats.length > 0 && (
              <StatGrid>
                {stats.map(([k, v]) => (
                  <Stat key={k}>
                    <b>{v}</b>
                    <span>{statLabel(k)}</span>
                  </Stat>
                ))}
              </StatGrid>
            )}
            <Facts>
              {player.age != null && (
                <>
                  <dt>Edad</dt>
                  <dd>{player.age} años</dd>
                </>
              )}
              {player.height && (
                <>
                  <dt>Altura</dt>
                  <dd>{player.height}</dd>
                </>
              )}
              {player.since && (
                <>
                  <dt>En el club</dt>
                  <dd>Desde {player.since}</dd>
                </>
              )}
            </Facts>
            {player.bio && <Bio>{player.bio}</Bio>}
            {onOpen && (
              <More
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(player);
                }}
              >
                Ver ficha completa
              </More>
            )}
          </Back>
        </Flipper>
      </Tilt>
    </Scene>
  );
}

export const CARD_SIZE = { W, H };
