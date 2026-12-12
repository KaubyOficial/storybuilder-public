import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // darkMode driven by [data-theme="sepia"] for back-compat with legacy `dark:`
  // utilities; primary theming uses CSS vars on [data-theme].
  darkMode: ['class', '[data-theme="sepia"]'],
  theme: {
    extend: {
      colors: {
        // Surfaces & neutrals
        paper: 'var(--color-paper)',
        surface: 'var(--color-surface)',
        'surface-raised': 'var(--color-surface-raised)',
        'surface-sunken': 'var(--color-surface-sunken)',
        'border-token': 'var(--color-border)',
        'border-strong': 'var(--color-border-strong)',
        divider: 'var(--color-divider)',
        // Ink
        ink: 'var(--color-ink)',
        'ink-muted': 'var(--color-ink-muted)',
        'ink-subtle': 'var(--color-ink-subtle)',
        'ink-faint': 'var(--color-ink-faint)',
        'ink-inverse': 'var(--color-ink-inverse)',
        // Accent
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          pressed: 'var(--color-accent-pressed)',
          subtle: 'var(--color-accent-subtle)',
          ink: 'var(--color-accent-ink)',
        },
        // Semantic
        success: {
          DEFAULT: 'var(--color-success)',
          subtle: 'var(--color-success-subtle)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          subtle: 'var(--color-warning-subtle)',
        },
        danger: {
          DEFAULT: 'var(--color-danger)',
          subtle: 'var(--color-danger-subtle)',
        },
        info: {
          DEFAULT: 'var(--color-info)',
          subtle: 'var(--color-info-subtle)',
        },
        character: {
          '01': 'var(--color-character-01)',
          '02': 'var(--color-character-02)',
          '03': 'var(--color-character-03)',
          '04': 'var(--color-character-04)',
          '05': 'var(--color-character-05)',
          '06': 'var(--color-character-06)',
          '07': 'var(--color-character-07)',
          '08': 'var(--color-character-08)',
          '09': 'var(--color-character-09)',
          '10': 'var(--color-character-10)',
          '11': 'var(--color-character-11)',
          '12': 'var(--color-character-12)',
        },
        tag: {
          grammar: 'var(--color-tag-grammar)',
          fact: 'var(--color-tag-fact)',
          tone: 'var(--color-tag-tone)',
          cut: 'var(--color-tag-cut)',
        },
        // Legacy alias kept so pre-Epic-9 code (e.g. .bg-sepia-bg in themes.css)
        // still resolves until refactored.
        sepia: {
          bg: '#f4ecd8',
          text: '#3c2f1e',
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)'],
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      fontSize: {
        '2xs': 'var(--font-size-2xs)',
      },
      lineHeight: {
        tight: 'var(--leading-tight)',
        snug: 'var(--leading-snug)',
        normal: 'var(--leading-normal)',
        relaxed: 'var(--leading-relaxed)',
        loose: 'var(--leading-loose)',
      },
      letterSpacing: {
        'token-tight': 'var(--tracking-tight)',
        'token-snug': 'var(--tracking-snug)',
        'token-normal': 'var(--tracking-normal)',
        'token-wide': 'var(--tracking-wide)',
        'token-wider': 'var(--tracking-wider)',
      },
      borderRadius: {
        // Override defaults so radius-* match the design system scale.
        none: 'var(--radius-none)',
        xs: 'var(--radius-xs)',
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
        full: 'var(--radius-full)',
      },
      boxShadow: {
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
        '2xl': 'var(--shadow-2xl)',
        focus: 'var(--shadow-focus)',
        inner: 'var(--shadow-inner)',
      },
      zIndex: {
        base: 'var(--z-base)',
        raised: 'var(--z-raised)',
        dropdown: 'var(--z-dropdown)',
        sticky: 'var(--z-sticky)',
        overlay: 'var(--z-overlay)',
        modal: 'var(--z-modal)',
        popover: 'var(--z-popover)',
        toast: 'var(--z-toast)',
        tooltip: 'var(--z-tooltip)',
      },
      transitionDuration: {
        instant: 'var(--duration-instant)',
        fast: 'var(--duration-fast)',
        base: 'var(--duration-base)',
        slow: 'var(--duration-slow)',
        slower: 'var(--duration-slower)',
        pulse: 'var(--duration-pulse)',
      },
      transitionTimingFunction: {
        out: 'var(--ease-out)',
        'in-out': 'var(--ease-in-out)',
        in: 'var(--ease-in)',
        spring: 'var(--ease-spring)',
      },
      minHeight: {
        'target-sm': 'var(--target-sm)',
        'target-md': 'var(--target-md)',
        'target-lg': 'var(--target-lg)',
        'target-xl': 'var(--target-xl)',
      },
      minWidth: {
        'target-sm': 'var(--target-sm)',
        'target-md': 'var(--target-md)',
        'target-lg': 'var(--target-lg)',
        'target-xl': 'var(--target-xl)',
      },
      screens: {
        md: '768px',
        lg: '1024px',
        xl: '1440px',
      },
      maxWidth: {
        prose: '65ch',
      },
      keyframes: {
        'sb-fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'sb-zoom-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'sb-slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'sb-slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'sb-slide-in-bottom': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
      },
      animation: {
        'sb-fade-in': 'sb-fade-in var(--duration-base) var(--ease-out)',
        'sb-zoom-in': 'sb-zoom-in var(--duration-base) var(--ease-out)',
        'sb-slide-in-right': 'sb-slide-in-right var(--duration-base) var(--ease-out)',
        'sb-slide-in-left': 'sb-slide-in-left var(--duration-base) var(--ease-out)',
        'sb-slide-in-bottom': 'sb-slide-in-bottom var(--duration-base) var(--ease-out)',
      },
    },
  },
  plugins: [],
};

export default config;
