/**
 * StoryBuilder — Tailwind config snippet
 * Copia para o root do projeto como tailwind.config.ts
 *
 * Consome as CSS variables definidas em src/styles/tokens.css
 * Permite trocar de tema via [data-theme] sem precisar regenerar classes.
 */
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'], // preparado para v2
  theme: {
    extend: {
      colors: {
        // Surfaces & neutrals
        paper: 'var(--color-paper)',
        surface: 'var(--color-surface)',
        'surface-raised': 'var(--color-surface-raised)',
        'surface-sunken': 'var(--color-surface-sunken)',
        border: 'var(--color-border)',
        'border-strong': 'var(--color-border-strong)',
        divider: 'var(--color-divider)',
        // Ink (text)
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
        // Character palette (use como bg-character-01 etc)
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
        // Annotation seed tags
        tag: {
          grammar: 'var(--color-tag-grammar)',
          fact: 'var(--color-tag-fact)',
          tone: 'var(--color-tag-tone)',
          cut: 'var(--color-tag-cut)',
        },
      },
      fontFamily: {
        serif: 'var(--font-serif)',
        sans: 'var(--font-sans)',
        mono: 'var(--font-mono)',
      },
      fontSize: {
        '2xs': 'var(--font-size-2xs)',
        xs: ['var(--font-size-xs)', { lineHeight: 'var(--leading-normal)' }],
        sm: ['var(--font-size-sm)', { lineHeight: 'var(--leading-normal)' }],
        base: ['var(--font-size-base)', { lineHeight: 'var(--leading-normal)' }],
        lg: ['var(--font-size-lg)', { lineHeight: 'var(--leading-relaxed)' }],
        xl: ['var(--font-size-xl)', { lineHeight: 'var(--leading-snug)' }],
        '2xl': ['var(--font-size-2xl)', { lineHeight: 'var(--leading-snug)' }],
        '3xl': ['var(--font-size-3xl)', { lineHeight: 'var(--leading-tight)' }],
        '4xl': ['var(--font-size-4xl)', { lineHeight: 'var(--leading-tight)' }],
        '5xl': ['var(--font-size-5xl)', { lineHeight: 'var(--leading-tight)' }],
        '6xl': ['var(--font-size-6xl)', { lineHeight: 'var(--leading-tight)' }],
      },
      fontWeight: {
        regular: 'var(--font-weight-regular)',
        medium: 'var(--font-weight-medium)',
        semibold: 'var(--font-weight-semibold)',
        bold: 'var(--font-weight-bold)',
      },
      lineHeight: {
        tight: 'var(--leading-tight)',
        snug: 'var(--leading-snug)',
        normal: 'var(--leading-normal)',
        relaxed: 'var(--leading-relaxed)',
        loose: 'var(--leading-loose)',
      },
      letterSpacing: {
        tight: 'var(--tracking-tight)',
        snug: 'var(--tracking-snug)',
        normal: 'var(--tracking-normal)',
        wide: 'var(--tracking-wide)',
        wider: 'var(--tracking-wider)',
      },
      spacing: {
        px: 'var(--space-px)',
        0.5: 'var(--space-0_5)',
        1: 'var(--space-1)',
        1.5: 'var(--space-1_5)',
        2: 'var(--space-2)',
        3: 'var(--space-3)',
        4: 'var(--space-4)',
        5: 'var(--space-5)',
        6: 'var(--space-6)',
        8: 'var(--space-8)',
        10: 'var(--space-10)',
        12: 'var(--space-12)',
        16: 'var(--space-16)',
        20: 'var(--space-20)',
        24: 'var(--space-24)',
      },
      borderRadius: {
        none: 'var(--radius-none)',
        xs: 'var(--radius-xs)',
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
        full: 'var(--radius-full)',
      },
      borderWidth: {
        0: 'var(--border-width-0)',
        hairline: 'var(--border-width-hairline)',
        DEFAULT: 'var(--border-width-hairline)',
        2: 'var(--border-width-2)',
      },
      boxShadow: {
        none: 'var(--shadow-none)',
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
        prose: '65ch', // editor body
      },
      keyframes: {
        'pulse-highlight': {
          '0%': { backgroundColor: 'var(--color-accent-subtle)' },
          '100%': { backgroundColor: 'transparent' },
        },
        'skeleton-shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'pulse-highlight': 'pulse-highlight var(--duration-pulse) var(--ease-out) 2',
        'skeleton-shimmer': 'skeleton-shimmer 1.6s var(--ease-in-out) infinite',
        'spin-slow': 'spin 800ms linear infinite',
      },
    },
  },
  plugins: [
    // Sugestões — instalar conforme necessário:
    // require('@tailwindcss/typography'),  // utilitários prose para editor
    // require('@tailwindcss/forms')({ strategy: 'class' }),
  ],
};

export default config;
