// === FILENAME: src/styles/GlobalStyle.js ===
// Paleta tomada del escudo: celeste, blanco, tinta (negro) y oro de las estrellas.
import { createGlobalStyle } from 'styled-components';

const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,500;0,600;0,700;0,800;0,900;1,800&family=Barlow:wght@400;500;600;700;800&display=swap');

  *, *::before, *::after {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  :root {
    /* ── Colores del escudo ── */
    --celeste: #28A8F0;
    --celeste-600: #1784C9;
    --celeste-800: #0B4F7D;
    --celeste-200: #A9DBFA;
    --oro: #FBCC39;
    --tinta: #0B0F14;
    --blanco: #FFFFFF;

    /* ── Superficies (noche de partido) ── */
    --noche: #05080D;
    --noche-2: #0C131B;
    --noche-3: #15202C;
    --linea: rgba(255, 255, 255, 0.12);
    --texto-suave: #A3B3C2;
    --cesped: #1E6B34;

    /* ── Alias heredados (los usan los componentes existentes) ── */
    --blue: var(--celeste);
    --blue-transparent: rgba(40, 168, 240, 0.92);
    --white: #FFFFFF;
    --black: #000000;
    --dark-blue: var(--celeste-600);
    --light-blue: var(--celeste-200);
    --gradient-1: linear-gradient(135deg, #28A8F0, #1784C9);
    --gradient-2: linear-gradient(180deg, #05080D 0%, #0A1520 100%);
    --overlay: rgba(0, 0, 0, 0.55);
    --card-bg: #0C131B;
    --font-display: 'Barlow Condensed', 'Arial Narrow', sans-serif;
    --font-body: 'Barlow', system-ui, sans-serif;
    --fem-accent: #C084FC;
    --bocha-accent: #10B981;

    /* ── Movimiento ── */
    --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
    --ease-snap: cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  html {
    scroll-behavior: smooth;
  }

  body {
    background-color: var(--noche);
    color: #FFFFFF;
    font-family: var(--font-body);
    overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  body.intro-activa {
    overflow: hidden;
  }

  h1, h2, h3, h4 {
    font-family: var(--font-display);
    font-weight: 800;
    letter-spacing: 0.01em;
  }

  a {
    color: inherit;
    text-decoration: none;
  }

  button {
    cursor: pointer;
    border: none;
    background: none;
    font-family: var(--font-body);
  }

  img {
    max-width: 100%;
    display: block;
  }

  :focus-visible {
    outline: 2px solid var(--oro);
    outline-offset: 3px;
  }

  ::selection {
    background: var(--celeste);
    color: var(--tinta);
  }

  ::-webkit-scrollbar {
    width: 8px;
  }

  ::-webkit-scrollbar-track {
    background: var(--noche);
  }

  ::-webkit-scrollbar-thumb {
    background: var(--celeste);
    border-radius: 4px;
  }

  ::-webkit-scrollbar-thumb:hover {
    background: var(--celeste-600);
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
`;

export default GlobalStyle;
