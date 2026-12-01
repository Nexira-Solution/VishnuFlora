/** @type {import('tailwindcss').Config} */
// Vishnu Flora palette (LIGHT theme, colourful, flower-inspired).
// If your logo uses slightly different shades, change ONLY these hex values
// (and the matching CSS variables in app/globals.css).
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        flora: {
          cream: '#FFF9F4',     // page background
          petal: '#FFEEF3',     // soft pink wash
          blush: '#FAD1DE',     // borders, soft fills
          rose: '#D6336C',      // primary (CTA, prices, links)
          rosedark: '#B02458',  // primary hover
          leaf: '#2E8B57',      // fresh green accent
          leafdark: '#1F6B41',
          mint: '#E3F5EA',      // soft green wash
          marigold: '#FFB627',  // highlight / badges
          sun: '#FFF2CC',       // soft yellow wash
          lavender: '#A78BFA',
          lilac: '#F0EAFF',
          peach: '#FF8A65',
          ink: '#2A1620',       // text
          mute: '#7B6470'       // secondary text
        },
        // Legacy names used by older components: they now resolve to the new palette
        brand: {
          purple: '#D6336C', purpledark: '#B02458', gold: '#FFB627', golddark: '#E39A0A',
          ivory: '#FFF9F4', lavender: '#FAD1DE', ink: '#2A1620',
          teal: '#D6336C', tealdark: '#B02458', cream: '#FFF9F4', sand: '#FAD1DE',
          magenta: '#D6336C', rose: '#D6336C', pink: '#FFB627', green: '#2E8B57', deepgreen: '#1F6B41'
        }
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        body: ['var(--font-body)', 'Arial', 'sans-serif']
      },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(214,51,108,0.25)',
        lift: '0 24px 60px -20px rgba(42,22,32,0.28)'
      },
      borderRadius: { xl2: '1.25rem', arch: '999px 999px 1.5rem 1.5rem' },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0%)' }, '100%': { transform: 'translateX(-50%)' } },
        floaty: { '0%,100%': { transform: 'translateY(0) rotate(0deg)' }, '50%': { transform: 'translateY(-14px) rotate(6deg)' } },
        drift: { '0%': { transform: 'translate3d(0,-10%,0) rotate(0deg)', opacity: '0' }, '10%': { opacity: '.9' }, '100%': { transform: 'translate3d(40px,110vh,0) rotate(360deg)', opacity: '0' } },
        kenburns: { '0%': { transform: 'scale(1.02)' }, '100%': { transform: 'scale(1.14)' } },
        bloom: { '0%': { transform: 'scale(.6) rotate(-20deg)', opacity: '0' }, '100%': { transform: 'scale(1) rotate(0)', opacity: '1' } }
      },
      animation: {
        marquee: 'marquee 32s linear infinite',
        floaty: 'floaty 6s ease-in-out infinite',
        drift: 'drift 14s linear infinite',
        kenburns: 'kenburns 9s ease-out forwards',
        bloom: 'bloom .9s cubic-bezier(.2,.8,.2,1) both'
      }
    }
  },
  plugins: []
};
