// === FILENAME: src/components/Escudo.jsx ===
// Escudo ORIGINAL del club (public/LogoClub.png), sin modificar su diseño.
// Con `animated` entra con un giro en 3D y un brillo que lo recorre
// (el brillo usa el mismo escudo como máscara, así no se sale de su forma).
import styled from 'styled-components';
import { motion } from 'framer-motion';

const LOGO = '/LogoClub.png';
const ease = [0.16, 1, 0.3, 1];

const Wrap = styled(motion.div)`
  position: relative;
  display: inline-block;
  transform-style: preserve-3d;
`;

const Img = styled.img`
  display: block;
  width: 100%;
  height: auto;
  user-select: none;
  -webkit-user-drag: none;
`;

const Shine = styled(motion.span)`
  position: absolute;
  inset: 0;
  pointer-events: none;
  -webkit-mask-image: url(${LOGO});
  mask-image: url(${LOGO});
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  background: linear-gradient(115deg, transparent 35%, rgba(255, 255, 255, 0.75) 50%, transparent 65%);
  background-size: 300% 100%;
  mix-blend-mode: screen;
`;

export default function Escudo({ size = 120, animated = false, delay = 0, className, style, alt = 'Escudo del Club Deportivo y Biblioteca Villa del Dique' }) {
  return (
    <Wrap
      className={className}
      style={{ width: size, ...style }}
      initial={animated ? { opacity: 0, scale: 0.55, rotateY: -100 } : false}
      animate={animated ? { opacity: 1, scale: 1, rotateY: 0 } : undefined}
      transition={{ delay, duration: 1.3, ease }}
    >
      <Img src={LOGO} alt={alt} width={size} height={size} />
      {animated && (
        <Shine
          initial={{ backgroundPosition: '150% 0' }}
          animate={{ backgroundPosition: '-50% 0' }}
          transition={{ delay: delay + 1.2, duration: 1.2, ease: 'easeInOut' }}
        />
      )}
    </Wrap>
  );
}
