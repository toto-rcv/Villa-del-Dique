// === FILENAME: src/components/SquadGrid.jsx ===
// Plantel completo en cartas 3D, con filtro por línea.
import { useMemo, useState } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import PlayerCard3D from './PlayerCard3D';

const Wrapper = styled.section`
  width: 100%;
  max-width: 1240px;
  margin: 90px auto 0;
  padding: 0 5%;
`;

const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 36px;
`;

const Title = styled.h2`
  font-size: clamp(2rem, 5vw, 3.4rem);
  line-height: 0.95;
  text-transform: uppercase;
  span {
    display: block;
    font-size: 0.9rem;
    font-weight: 700;
    letter-spacing: 0.35em;
    color: var(--celeste);
    margin-bottom: 8px;
  }
`;

const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Filter = styled.button`
  position: relative;
  padding: 10px 18px;
  border-radius: 999px;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 0.9rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: ${({ $on }) => ($on ? '#0B0F14' : 'rgba(255,255,255,0.75)')};
  border: 1px solid ${({ $on }) => ($on ? 'transparent' : 'rgba(255,255,255,0.15)')};
  transition: color 0.25s;
  z-index: 0;
  &:hover {
    color: ${({ $on }) => ($on ? '#0B0F14' : '#fff')};
  }
`;

const FilterBg = styled(motion.span)`
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: var(--celeste);
  z-index: -1;
`;

const Grid = styled(motion.div)`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  justify-items: center;
  gap: 40px 24px;
`;

const Hint = styled.p`
  margin-top: 28px;
  text-align: center;
  font-size: 0.85rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--texto-suave);
`;

const LINES = [
  { id: 'todos', label: 'Todos' },
  { id: 'arq', label: 'Arqueros' },
  { id: 'def', label: 'Defensores' },
  { id: 'med', label: 'Mediocampistas' },
  { id: 'del', label: 'Delanteros' },
];

export function lineOf(position = '') {
  const p = position.toLowerCase();
  if (p.includes('arquer') || p.includes('portero')) return 'arq';
  if (p.includes('lateral') || p.includes('defens') || p.includes('central') || p.includes('zaguer') || p.includes('líbero')) return 'def';
  if (p.includes('medio') || p.includes('volante') || p.includes('interior') || p.includes('enganche') || p.includes('pivote')) return 'med';
  if (p.includes('delanter') || p.includes('extremo') || p.includes('punta') || p.includes('centrodelantero') || p.includes('atacante')) return 'del';
  return 'med';
}

export default function SquadGrid({ starters = [], substitutes = [], onOpen }) {
  const [line, setLine] = useState('todos');

  const all = useMemo(
    () => [
      ...starters.map((p) => ({ ...p, _sub: false })),
      ...substitutes.map((p) => ({ ...p, _sub: true })),
    ],
    [starters, substitutes]
  );
  const shown = line === 'todos' ? all : all.filter((p) => lineOf(p.position) === line);

  if (all.length === 0) return null;

  return (
    <Wrapper>
      <Head>
        <Title>
          <span>Temporada {new Date().getFullYear()}</span>
          El plantel
        </Title>
        <Filters role="tablist" aria-label="Filtrar por línea">
          {LINES.map((l) => (
            <Filter key={l.id} $on={line === l.id} onClick={() => setLine(l.id)} role="tab" aria-selected={line === l.id}>
              {line === l.id && <FilterBg layoutId="squad-filter" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              {l.label}
            </Filter>
          ))}
        </Filters>
      </Head>

      <Grid layout>
        <AnimatePresence mode="popLayout">
          {shown.map((p, i) => (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.35 }}
            >
              <PlayerCard3D player={p} index={i} substitute={p._sub} onOpen={onOpen} />
            </motion.div>
          ))}
        </AnimatePresence>
      </Grid>
      <Hint>Pasá el mouse para inclinar la carta · click para darla vuelta</Hint>
    </Wrapper>
  );
}
