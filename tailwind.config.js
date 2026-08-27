/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      // ============ COLOR PALETTE ============
      // Pulled from the reference invitation frame (public/images (8).jpg):
      // a deep vibrant magenta/rose, warm gold, fresh leaf green, and a
      // soft blush/cream backdrop. Every color in the app is one of these
      // tokens (or an opacity variant of one, e.g. `text-wedding-primary/60`)
      // so the whole theme can be re-colored by editing only this file.
      colors: {
        'wedding-primary': '#8E1150',        // deep vibrant magenta - headings, buttons, main text
        'wedding-primary-light': '#B3195F',  // lighter magenta - hover states
        'wedding-accent': '#E0568C',         // vivid rose pink - borders, dividers, small accents
        'wedding-accent-medium': '#D6266F',  // punchier pink - stronger accents, hovers
        'wedding-leaf': '#5B8A3A',           // fresh green - leaf/foliage accents
        'wedding-gold': '#D4A73D',           // warm gold - decorative details
        'wedding-bg': '#FFF8F4',             // page background - warm cream
        'wedding-bg-light': '#FDEDF0',       // soft blush
        'wedding-bg-medium': '#FBDCE3',      // deeper blush
        'wedding-bg-dark': '#F6C6D2',        // deepest blush accent
      },
      // Custom small breakpoint used for the countdown numbers etc. on very
      // narrow phones (e.g. iPhone SE) - merges with Tailwind's defaults
      // (sm/md/lg/xl/2xl), so nothing else changes.
      screens: {
        xs: '380px',
      },
      fontFamily: {
        script: ['var(--font-great-vibes)', 'cursive'],
        serif: ['var(--font-bodoni-moda)', 'serif'],
        sans: ['var(--font-jost)', 'sans-serif'],
        urdu: ['var(--font-noto-nastaliq)', 'serif'],
        // Bride & groom names in the Hero section (public/fonts/Amoresa Regular.otf)
        amoresa: ['var(--font-amoresa)', 'cursive'],
      },
      borderRadius: {
        invitation: '1.75rem',
        'invitation-sm': '1.25rem',
      },
      boxShadow: {
        invitation: '0 10px 40px -10px rgba(142, 17, 80, 0.18)',
        'invitation-hover': '0 16px 50px -10px rgba(142, 17, 80, 0.26)',
      },
      maxWidth: {
        invitation: '48rem',
        narrow: '32rem',
      },
    },
  },
  plugins: [],
};
