# Typography

## Filosofia

Duas famílias, duas funções claras:

- **Serif transitional** para o conteúdo criativo (editor, sinopse, story bible) → sensação editorial de livro impresso
- **Sans neo-grotesque** para a UI utilitária (botões, labels, menus, metadados) → clareza funcional sem competir com o conteúdo

Sem display fonts decorativas — o luxo vem do uso impecável do espaço, peso e escala, não de tipografias dramáticas.

---

## 1. Famílias

### Editor / Conteúdo: **Source Serif 4**

- Open-source (SIL OFL)
- Self-host via `@fontsource/source-serif-4`
- Excelente legibilidade em corpo grande, formas calorosas, contraste moderado
- **Fallback stack:** `'Source Serif 4', 'Source Serif Pro', Charter, Georgia, 'Times New Roman', serif`

```css
--font-serif: 'Source Serif 4', 'Source Serif Pro', Charter, Georgia, 'Times New Roman', serif;
```

### UI: **Inter**

- Open-source (SIL OFL)
- Self-host via `@fontsource-variable/inter`
- Variable font (peso 100-900) — usar pesos 400, 500, 600, 700
- Otimizada pra interfaces, x-height generoso
- **Fallback stack:** `'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif`

```css
--font-sans: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
```

### Mono (técnico, IDs, código): **JetBrains Mono**

- Apenas em telas técnicas (Settings → atalhos, export preview de Fountain)
- Self-host via `@fontsource/jetbrains-mono`

```css
--font-mono: 'JetBrains Mono', 'SF Mono', 'Cascadia Code', Consolas, monospace;
```

---

## 2. Escala modular (ratio 1.250 — _Major Third_)

Base: **16px** (1rem)

| Token              | Valor    | px  | Uso típico                                    |
| ------------------ | -------- | --- | --------------------------------------------- |
| `--font-size-2xs`  | 0.625rem | 10  | Hint micro (badge counter)                    |
| `--font-size-xs`   | 0.75rem  | 12  | Caption, meta, label de input                 |
| `--font-size-sm`   | 0.875rem | 14  | Texto secundário, breadcrumb, tooltip         |
| `--font-size-base` | 1rem     | 16  | UI body padrão (botão, menu, parágrafo curto) |
| `--font-size-lg`   | 1.125rem | 18  | **Editor body** (leitura confortável)         |
| `--font-size-xl`   | 1.25rem  | 20  | Subtítulo de seção                            |
| `--font-size-2xl`  | 1.5rem   | 24  | H3, título de card grande                     |
| `--font-size-3xl`  | 1.875rem | 30  | H2, título de drawer                          |
| `--font-size-4xl`  | 2.25rem  | 36  | H1 de rota                                    |
| `--font-size-5xl`  | 3rem     | 48  | Display da home/empty state                   |
| `--font-size-6xl`  | 3.75rem  | 60  | Hero (apenas tela inicial vazia)              |

---

## 3. Pesos

| Token                    | Valor |
| ------------------------ | ----- |
| `--font-weight-regular`  | 400   |
| `--font-weight-medium`   | 500   |
| `--font-weight-semibold` | 600   |
| `--font-weight-bold`     | 700   |

**Regra:** UI usa 400/500 (default), 600 para botões e títulos curtos, 700 raramente (só em headings de alto nível). Editor body sempre 400.

---

## 4. Line-height (leading)

| Token               | Valor | Uso                                       |
| ------------------- | ----- | ----------------------------------------- |
| `--leading-tight`   | 1.15  | Headings grandes (3xl+)                   |
| `--leading-snug`    | 1.3   | Headings médios (xl-2xl)                  |
| `--leading-normal`  | 1.5   | UI body, texto curto                      |
| `--leading-relaxed` | 1.6   | **Editor body** (essencial para conforto) |
| `--leading-loose`   | 1.8   | Sinopse, textos longos em cards           |

---

## 5. Letter-spacing (tracking)

| Token               | Valor   | Uso                        |
| ------------------- | ------- | -------------------------- |
| `--tracking-tight`  | -0.02em | Display sizes (4xl+)       |
| `--tracking-snug`   | -0.01em | Headings (2xl-3xl)         |
| `--tracking-normal` | 0       | Default                    |
| `--tracking-wide`   | 0.02em  | UPPERCASE labels, badges   |
| `--tracking-wider`  | 0.06em  | Botões em uppercase (raro) |

---

## 6. Aplicação por contexto

### Editor (rota `/write`)

```css
font-family: var(--font-serif);
font-size: var(--font-size-lg); /* 18px */
font-weight: var(--font-weight-regular);
line-height: var(--leading-relaxed); /* 1.6 */
letter-spacing: 0;
color: var(--color-ink);
max-inline-size: 65ch; /* line-length ideal */
```

### UI body (botões, menus, formulários)

```css
font-family: var(--font-sans);
font-size: var(--font-size-base); /* 16px */
font-weight: var(--font-weight-medium); /* 500 */
line-height: var(--leading-normal);
```

### Headings — escala

```css
.h1 {
  font: 700 var(--font-size-4xl)/var(--leading-tight) var(--font-sans);
  letter-spacing: var(--tracking-snug);
}
.h2 {
  font: 600 var(--font-size-3xl)/var(--leading-tight) var(--font-sans);
  letter-spacing: var(--tracking-snug);
}
.h3 {
  font: 600 var(--font-size-2xl)/var(--leading-snug) var(--font-sans);
}
.h4 {
  font: 600 var(--font-size-xl)/var(--leading-snug) var(--font-sans);
}
.h5 {
  font: 600 var(--font-size-lg)/var(--leading-normal) var(--font-sans);
}
.h6 {
  font: 600 var(--font-size-base)/var(--leading-normal) var(--font-sans);
  letter-spacing: var(--tracking-wide);
  text-transform: uppercase;
}
```

### Editor — headings dentro de capítulos (TipTap)

Headings dentro do conteúdo do livro usam **serif** com peso 600, sem uppercase, sem tracking ajustado — é texto do livro, não UI.

```css
.editor h1 {
  font: 600 var(--font-size-3xl)/var(--leading-tight) var(--font-serif);
}
.editor h2 {
  font: 600 var(--font-size-2xl)/var(--leading-tight) var(--font-serif);
}
.editor h3 {
  font: 600 var(--font-size-xl)/var(--leading-snug) var(--font-serif);
}
```

### Caption / meta / label

```css
font-family: var(--font-sans);
font-size: var(--font-size-xs); /* 12px */
font-weight: var(--font-weight-medium);
line-height: var(--leading-normal);
color: var(--color-ink-subtle);
text-transform: uppercase; /* opcional pra labels */
letter-spacing: var(--tracking-wide);
```

---

## 7. Padrões editoriais (toques luxuosos)

### Drop cap no editor (opcional, configurável)

Primeira letra do capítulo em tamanho 4x, float left:

```css
.editor .chapter-start::first-letter {
  font-size: 4em;
  line-height: 0.85;
  float: left;
  padding-right: 0.08em;
  font-weight: 600;
  color: var(--color-accent);
}
```

### Espaço fino antes de pontuação dupla (opcional, FR style)

Não obrigatório no português; deixar como toggle pra futuras localizações.

### Aspas tipográficas

TipTap deve substituir `"` por `“ ”` e `'` por `‘ ’` automaticamente (extension `Typography` cobre).

### Travessão para diálogo (português)

Editor renderiza `—` (em-dash) com indentação especial no início de parágrafo:

```css
.editor p[data-dialog='true'] {
  text-indent: 0;
  padding-left: 1.5em;
  text-indent: -1.5em;
}
```

---

## 8. Performance

- Self-host todas as fontes (sem Google Fonts CDN)
- Subset latin + latin-ext apenas (não precisa cyrillic/CJK)
- `font-display: swap` em todos os `@font-face`
- Preload de Inter 400/500/600 e Source Serif 4 400/600

```html
<link rel="preload" href="/fonts/inter-variable.woff2" as="font" type="font/woff2" crossorigin />
<link
  rel="preload"
  href="/fonts/source-serif-4-regular.woff2"
  as="font"
  type="font/woff2"
  crossorigin
/>
```

---

## 9. Acessibilidade

- Tamanho mínimo de UI body: 14px (`--font-size-sm`). Nada abaixo exceto badges/contadores
- Editor body deve ser configurável pelo usuário (Story 10.4 — slider 16/18/20/22px em Settings) — armazenar em `useUIStore.editorFontSize`
- Line-height nunca abaixo de 1.5 em textos longos
- `prefers-reduced-data` pode trocar para fontes do sistema (futuro)
