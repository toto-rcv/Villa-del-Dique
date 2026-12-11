// === FILENAME: src/components/HomeSquad.jsx ===
// Sección de inicio: la Primera en cartas 3D, en una fila que se desliza.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { FaArrowRight, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import PlayerCard3D from './PlayerCard3D';
import PlayerDrawer from './PlayerDrawer';
import { starters as staticStarters } from '../data/teamData';
import { getJugadores } from '../services/api';

const Section = styled.section`
  position: relative;
  padding: 110px 0 90px;
  overflow: hidden;
  background:
    linear-gradient(135deg, transparent 0 58%, rgba(255, 255, 255, 0.03) 58% 72%, transparent 72%),
    radial-gradient(ellipse 60% 50% at 80% 30%, rgba(40, 168, 240, 0.14), transparent 70%),
    var(--noche);
`;

const Head = styled.div`
  max-width: 1320px;
  margin: 0 auto 40px;
  padding: 0 5%;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
`;

const Title = styled.h2`
  font-size: clamp(2.4rem, 6vw, 4.6rem);
  line-height: 0.9;
  text-transform: uppercase;
  span {
    display: block;
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.35em;
    color: var(--celeste);
    margin-bottom: 10px;
  }
`;

const Right = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
`;

const Arrow = styled.button`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.25);
  transition: background 0.2s, color 0.2s, border-color 0.2s;
  &:hover {
    background: var(--celeste);
    color: #0B0F14;
    border-color: var(--celeste);
  }
`;

const All = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 22px;
  border-radius: 999px;
  background: var(--celeste);
  color: #0B0F14;
  font-family: var(--font-display);
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  &:hover {
    background: #fff;
  }
`;

const Row = styled.div`
  display: flex;
  gap: 28px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding: 30px 5% 40px;
  scroll-padding-inline: 5%;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
  > * {
    scroll-snap-align: start;
  }
`;

export default function HomeSquad() {
  const navigate = useNavigate();
  const rowRef = useRef(null);
  const [players, setPlayers] = useState(staticStarters);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getJugadores({ tipo: 'futbol', estado: 'titular', limit: 30 })
      .then((data) => {
        if (cancelled || !data || data.length === 0) return;
        setPlayers(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const scrollBy = (dir) => rowRef.current?.scrollBy({ left: dir * 560, behavior: 'smooth' });

  return (
    <Section>
      <Head>
        <Title>
          <span>Primera división</span>
          Los de celeste
        </Title>
        <Right>
          <Arrow onClick={() => scrollBy(-1)} aria-label="Anteriores">
            <FaChevronLeft />
          </Arrow>
          <Arrow onClick={() => scrollBy(1)} aria-label="Siguientes">
            <FaChevronRight />
          </Arrow>
          <All onClick={() => navigate('/equipos')}>
            Ver en la cancha <FaArrowRight />
          </All>
        </Right>
      </Head>
      <Row ref={rowRef}>
        {players.map((p, i) => (
          <PlayerCard3D key={p.id} player={p} index={i} onOpen={setSelected} />
        ))}
      </Row>
      <PlayerDrawer player={selected} open={!!selected} onClose={() => setSelected(null)} accentColor="var(--blue)" />
    </Section>
  );
}
