# Components

Spec dos componentes base (atoms + molecules) do StoryBuilder. Cada um lista: anatomia, variantes, tamanhos, estados, anatomia HTML/A11y, tokens consumidos.

Todos os componentes ficam em `src/components/ui/` na implementação (Story 9.3).

---

## 1. Button

### Anatomia

```
┌─────────────────────────────┐
│  [icon-left] Label [icon-right] │
└─────────────────────────────┘
```

### Variantes

| Variant     | Background        | Text                  | Border                                | Uso                            |
| ----------- | ----------------- | --------------------- | ------------------------------------- | ------------------------------ |
| `primary`   | `--color-accent`  | `--color-ink-inverse` | none                                  | CTA principal (1 por contexto) |
| `secondary` | `--color-surface` | `--color-ink`         | `1px --color-border`                  | Ação secundária                |
| `ghost`     | transparent       | `--color-ink`         | none (hover: `--color-accent-subtle`) | Ações terciárias, ícones       |
| `danger`    | `--color-danger`  | `--color-ink-inverse` | none                                  | Deletar, ações destrutivas     |
| `link`      | transparent       | `--color-accent`      | none, underline on hover              | Links inline em formulários    |

### Tamanhos

| Size           | Height | Padding-x      | Font             | Icon |
| -------------- | ------ | -------------- | ---------------- | ---- |
| `sm`           | 32px   | `space-3` (12) | `text-sm` (14)   | 16px |
| `md` (default) | 40px   | `space-4` (16) | `text-base` (16) | 18px |
| `lg`           | 48px   | `space-6` (24) | `text-base` (16) | 20px |

### Estados

- **default:** baseline
- **hover:** background mais escuro (variant) + transition fast
- **active/pressed:** scale 0.98 (80ms), background `--color-accent-pressed` se primary
- **focus-visible:** `outline: 2px var(--color-accent); outline-offset: 2px`
- **disabled:** opacity 0.4, cursor not-allowed, sem hover
- **loading:** spinner substitui label (label some); width preserva via `min-width`

### Props (React)

```ts
type ButtonProps = {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
  size?: 'sm' | 'md' | 'lg';
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
  disabled?: boolean;
  asChild?: boolean; // pra usar como Link do react-router
} & ButtonHTMLAttributes<HTMLButtonElement>;
```

### A11y

- Sempre tem label visível ou `aria-label` (ícone-only)
- `role="button"` implícito
- Keyboard: Enter/Space ativa
- Loading state: `aria-busy="true"`

---

## 2. Icon Button

Variação específica de Button para casos icon-only. **Anatomia:** quadrado, ícone centralizado, mesma altura que Button equivalente.

### Sizes

- `sm`: 32×32, ícone 16
- `md`: 40×40, ícone 20
- `lg`: 48×48, ícone 24

### Obrigatório

- `aria-label` sempre
- Tooltip aparece em hover (delay 600ms)

---

## 3. Input (text)

### Anatomia

```
┌─────────────────────────────┐
│ Label (opcional, acima)     │
│ ┌─────────────────────────┐ │
│ │ [icon] placeholder      │ │
│ └─────────────────────────┘ │
│ Hint / Erro (abaixo)        │
└─────────────────────────────┘
```

### Tamanhos

| Size           | Height | Padding             | Font        |
| -------------- | ------ | ------------------- | ----------- |
| `sm`           | 32px   | `space-2 space-3`   | `text-sm`   |
| `md` (default) | 40px   | `space-2.5 space-3` | `text-base` |
| `lg`           | 48px   | `space-3 space-4`   | `text-base` |

### Estados

- **default:** `border: 1px var(--color-border)`, `bg: var(--color-surface)`
- **hover:** `border: 1px var(--color-border-strong)`
- **focus:** `border: 1px var(--color-accent)` + `box-shadow: var(--shadow-focus)`
- **error:** `border: 1px var(--color-danger)`, mensagem de erro abaixo em `--color-danger`, `text-xs`
- **disabled:** `bg: var(--color-surface-sunken)`, `color: var(--color-ink-faint)`, cursor not-allowed
- **readonly:** sem border, `bg: transparent`, cursor default

### Variantes

- `default` — bordered
- `filled` — `bg: var(--color-surface-sunken)`, border invisible default, focus mostra border bottom
- `unstyled` — sem borda, sem bg — usado em edição inline (rename de capítulo)

### Props

```ts
type InputProps = {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'filled' | 'unstyled';
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  label?: string;
  hint?: string;
  error?: string;
} & InputHTMLAttributes<HTMLInputElement>;
```

### A11y

- `<label htmlFor>` obrigatório (gerar id automático se não fornecido)
- Erro vincula via `aria-describedby` e `aria-invalid="true"`

---

## 4. Textarea

Mesma API do Input, com `autoresize` opcional (cresce até max-height). Min-height baseado em `rows` prop (default 3).

---

## 5. Select

### Anatomia (controlled custom — usa Radix Select)

```
┌─────────────────────────────┐
│ Selecionado          [▾]    │
└─────────────────────────────┘
  ▼ (popover)
  ┌────────────────────────┐
  │ ✓ Opção 1              │
  │   Opção 2              │
  │   Opção 3              │
  └────────────────────────┘
```

### Variantes

- `default` — combobox visual idêntico ao Input
- `inline` — sem border, apenas label + chevron (uso em filtros leves)

### Sizes

Iguais ao Input.

### Estados

Iguais ao Input + popover aberto: trigger ganha border `--color-accent`.

### Popover (menu)

- `bg: var(--color-surface)`, `border: 1px var(--color-border)`
- `radius: --radius-lg` (12)
- `shadow: var(--shadow-md)`
- Item: `padding: space-2 space-3`, hover `bg: var(--color-accent-subtle)`
- Item selecionado: ícone check à esquerda, `color: var(--color-accent-ink)`

### Props

```ts
type SelectProps<T> = {
  options: Array<{ value: T; label: string; icon?: ReactNode; disabled?: boolean }>;
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'inline';
  placeholder?: string;
  searchable?: boolean; // ativa input de busca no popover
};
```

---

## 6. Modal

### Anatomia

```
┌────────────────────────────────────┐
│ Title                          [×] │
│ ────────────────────────────────── │
│                                    │
│ Body content                       │
│                                    │
│ ────────────────────────────────── │
│              [Cancelar] [Confirmar]│
└────────────────────────────────────┘
```

### Sizes

| Size           | Max-width |
| -------------- | --------- |
| `sm`           | 400px     |
| `md` (default) | 560px     |
| `lg`           | 720px     |
| `xl`           | 920px     |

### Estrutura

- Backdrop: `rgba(26, 23, 20, 0.40)` + `backdrop-filter: blur(4px)`
- Modal: `bg: var(--color-surface)`, `radius: var(--radius-xl)` (16), `shadow: var(--shadow-xl)`
- Header: `padding: space-6`, divisor inferior
- Body: `padding: space-6`, scroll vertical se ultrapassar
- Footer: `padding: space-6`, divisor superior, ações à direita, gap `space-2`

### Variantes especiais

- **`confirmation`** — modal `sm` com mensagem + 2 botões (Cancelar + Confirmar). Para destrutivos, botão confirm é `variant="danger"`
- **`destructive`** — modal `sm` exigindo digitar texto pra confirmar (delete project)

### A11y

- `role="dialog"`, `aria-modal="true"`, `aria-labelledby` no título
- Focus trap (Radix Dialog cobre)
- Esc fecha
- Click no backdrop fecha (configurável; destructive não fecha por click)
- Focus inicial: primeiro input ou primeiro botão não-destrutivo

### Animação

Ver `motion.md` §3 "Modal entrada".

---

## 7. Drawer

### Anatomia

Painel lateral que desliza da borda. Usado em: editar cena, editar personagem, editar McGuffin.

```
┌─┬──────────────────────────┐
│ │ Title              [×]   │
│ │ ──────────────────────── │
│ │                          │
│ │ Body content             │
│ │                          │
│ │                          │
│ │ ──────────────────────── │
│ │ [Salvar]                 │
└─┴──────────────────────────┘
   ↑ borda à esquerda (right drawer)
```

### Direções

- `right` (default) — usado pra edição contextual
- `left` — raro, apenas se for nav alternativa
- `bottom` — mobile only

### Sizes (width / height)

| Size           | Right/Left width             | Bottom height |
| -------------- | ---------------------------- | ------------- |
| `sm`           | 360px                        | 50vh          |
| `md` (default) | 480px                        | 65vh          |
| `lg`           | 640px                        | 85vh          |
| `full`         | 100vw mobile / 720px desktop | 100vh         |

### Visual

- `bg: var(--color-surface)`
- `radius: 0 var(--radius-xl) var(--radius-xl) 0` (right drawer) — apenas cantos opostos à borda
- `shadow: var(--shadow-lg)`
- Header, body, footer com mesma estrutura do Modal

### Backdrop

Mesmo do Modal. Em telas largas (≥ 1440px), opcional usar **side-by-side** (sem backdrop, editor permanece visível) — flag `modal={false}` no Drawer.

### A11y

Igual ao Modal.

---

## 8. Card

### Anatomia

```
┌──────────────────────────┐
│ [Header opcional]        │
│ ──────────────────────── │
│                          │
│ Body (slot)              │
│                          │
│ ──────────────────────── │
│ [Footer opcional]        │
└──────────────────────────┘
```

### Variantes

- `flat` — `bg: var(--color-surface)`, `border: 1px var(--color-border)`, sem shadow
- `raised` (default) — flat + `shadow: var(--shadow-sm)`
- `interactive` — raised + hover (shadow-md + border-strong) + cursor pointer + click feedback

### Padding interno

- `compact` — `space-3` (12)
- `default` — `space-4` (16)
- `comfortable` — `space-6` (24)
- `generous` — `space-8` (32)

### Border-radius

`--radius-lg` (12px) sempre.

### Props

```ts
type CardProps = {
  variant?: 'flat' | 'raised' | 'interactive';
  padding?: 'compact' | 'default' | 'comfortable' | 'generous';
  as?: 'div' | 'article' | 'section' | 'a' | 'button';
} & HTMLAttributes;
```

### Usos específicos

- **Project card (home):** `interactive` + `comfortable` padding + título h3 + meta `text-xs` + actions menu absolute top-right
- **Character card:** `flat` + `compact` + avatar + nome + papel chip
- **Scene card (board view):** `raised` + `compact` + título + avatares mini

---

## 9. Badge

### Anatomia

Pequeno indicador inline. Pode ter dot, ícone ou texto.

### Variantes (color/intent)

| Variant             | Background               | Text                 |
| ------------------- | ------------------------ | -------------------- |
| `neutral` (default) | `--color-surface-sunken` | `--color-ink-muted`  |
| `accent`            | `--color-accent-subtle`  | `--color-accent-ink` |
| `success`           | `--color-success-subtle` | `--color-success`    |
| `warning`           | `--color-warning-subtle` | `--color-warning`    |
| `danger`            | `--color-danger-subtle`  | `--color-danger`     |
| `info`              | `--color-info-subtle`    | `--color-info`       |

### Sizes

| Size           | Height | Padding-x   | Font            |
| -------------- | ------ | ----------- | --------------- |
| `sm`           | 20px   | `space-2`   | `text-2xs` (10) |
| `md` (default) | 24px   | `space-2.5` | `text-xs` (12)  |
| `lg`           | 28px   | `space-3`   | `text-sm` (14)  |

### Shape

- `pill` (default) — `radius: --radius-full`
- `square` — `radius: --radius-md`

### Variante "dot only"

Círculo `8×8px`, sem texto. Indicador de status (online, salvando, etc.).

---

## 10. Chip

Diferente de Badge: Chip é **interativo** (pode ter close button, pode ser removível). Usado para: temas (Guide), personagens presentes em cena, filtros aplicados.

### Anatomia

```
┌─────────────────────────┐
│ [avatar/icon] Label [×] │
└─────────────────────────┘
```

### Variantes

- `default` — outline `1px var(--color-border)`, `bg: var(--color-surface)`
- `filled` — `bg: var(--color-surface-sunken)`, no border
- `colored` — usado pra chips de personagem; `bg` é cor do personagem com alpha 0.15, `color: ink` (não a cor pura)

### Sizes

| Size           | Height |
| -------------- | ------ |
| `sm`           | 24px   |
| `md` (default) | 28px   |
| `lg`           | 32px   |

### Estados

- hover: `bg` levemente mais escuro, ou `border-strong`
- selected: `bg: --color-accent-subtle`, `border: 1px --color-accent`
- com botão close: ícone × à direita, hit-area 20×20

### A11y

- Chip removível: botão close tem `aria-label="Remover {label}"`
- Chip selecionável: `role="button"` + `aria-pressed`

---

## 11. Avatar

### Sizes

| Size           | Dimension | Font (initials) |
| -------------- | --------- | --------------- |
| `xs`           | 20×20     | `text-2xs`      |
| `sm`           | 24×24     | `text-xs`       |
| `md` (default) | 32×32     | `text-sm`       |
| `lg`           | 40×40     | `text-base`     |
| `xl`           | 56×56     | `text-xl`       |
| `2xl`          | 80×80     | `text-3xl`      |

### Conteúdo (prioridade)

1. Imagem (se fornecida)
2. Iniciais (1 ou 2 letras, do nome do personagem)
3. Ícone genérico (fallback final)

### Visual

- Forma: `radius: --radius-full` (sempre circular)
- Background: cor do personagem (se houver) com alpha 0.15, **OU** `--color-surface-sunken`
- Texto: cor do personagem (full sat) **OU** `--color-ink-muted`
- Border opcional: `2px var(--color-surface)` quando empilhado em stack

### Stack (avatares empilhados)

```
[A][B][C] +2
```

- Overlap: 30% do tamanho
- Cada um tem border `2px --color-surface`
- "+N" para indicar excedente

### Props

```ts
type AvatarProps = {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  src?: string;
  name?: string; // pra gerar iniciais
  color?: string; // hex do personagem
  fallback?: ReactNode;
};
```

---

## 12. Tabs

### Anatomia

```
┌────────────────────────────────┐
│ Tab 1 | Tab 2 | Tab 3          │
│ ──────                         │  ← indicator
└────────────────────────────────┘
[ Painel da tab ativa ]
```

### Variantes

- `underline` (default) — indicador sublinhado sob a tab ativa, tabs com `padding: space-2 space-4`
- `pills` — tab ativa tem background `--color-accent-subtle` + radius full, sem underline
- `bordered` — tabs como botões com border, ativo tem `bg: var(--color-surface)`

### Sizes

| Size           | Height | Font        |
| -------------- | ------ | ----------- |
| `sm`           | 32px   | `text-sm`   |
| `md` (default) | 40px   | `text-base` |
| `lg`           | 48px   | `text-base` |

### Estados

- **inactive:** `color: var(--color-ink-muted)`, sem indicator
- **hover:** `color: var(--color-ink)`
- **active:** `color: var(--color-ink)`, `font-weight: 600`, indicator `--color-accent`
- **disabled:** `color: var(--color-ink-faint)`, sem hover

### Indicator (underline)

- Height: 2px
- Bottom: -1px (cobre divisor)
- Color: `--color-accent`
- Animação: slide entre tabs `--duration-fast var(--ease-out)`

### A11y

- `role="tablist"`, cada tab `role="tab"`, painel `role="tabpanel"`
- Arrow keys navegam entre tabs
- Tab key foca o painel ativo

---

## 13. Tooltip

### Visual

- `bg: var(--color-ink)` (dark surface)
- `color: var(--color-ink-inverse)`
- `padding: space-1.5 space-2.5`
- `radius: var(--radius-md)`
- `font: text-xs / weight-medium`
- `shadow: var(--shadow-md)`
- Seta opcional (8px triangle)

### Delay

- Show: 600ms
- Hide: 100ms

### Posicionamento

Auto (Radix Tooltip): top default, ajusta se sair da viewport.

### A11y

- `role="tooltip"`
- Aparece em hover **e** focus
- ID vinculado via `aria-describedby` ao elemento

---

## 14. Toast

### Anatomia

```
┌──────────────────────────────────┐
│ [icon] Mensagem            [×]   │
│ Descrição opcional               │
└──────────────────────────────────┘
```

### Posição

Bottom-right, `space-6` do canto, stack vertical com gap `space-2`.

### Variantes

| Variant          | Border-left                | Icon           |
| ---------------- | -------------------------- | -------------- |
| `info` (default) | `4px var(--color-info)`    | info           |
| `success`        | `4px var(--color-success)` | check          |
| `warning`        | `4px var(--color-warning)` | alert-triangle |
| `danger`         | `4px var(--color-danger)`  | x-circle       |

### Visual

- `bg: var(--color-surface)`
- `border-left: 4px solid` (variant color)
- Outras bordas: `1px var(--color-border)`
- `radius: var(--radius-lg)`
- `shadow: var(--shadow-lg)`
- `padding: space-3 space-4`
- Width: 360px (max), full em mobile

### Comportamento

- Auto-dismiss: 5s default (configurável)
- Hover pausa o timer
- Botão close manual
- Max 3 visíveis simultaneamente

---

## 15. Divider

### Variantes

- `horizontal` (default): `height: 1px`, `bg: var(--color-divider)`
- `vertical`: `width: 1px`, `height: 100%`
- `with-label`: linha + label centralizado/início, label `text-xs uppercase --color-ink-subtle`

---

## 16. Switch

### Anatomia

```
[ ○────── ]   off
[ ──────○ ]   on
```

### Sizes

| Size           | Width | Height | Thumb |
| -------------- | ----- | ------ | ----- |
| `sm`           | 32    | 18     | 14    |
| `md` (default) | 40    | 22     | 18    |
| `lg`           | 48    | 28     | 24    |

### Visual

- Track off: `bg: var(--color-surface-sunken)`, `border: 1px var(--color-border)`
- Track on: `bg: var(--color-accent)`, no border
- Thumb: `bg: var(--color-surface)`, `shadow: var(--shadow-sm)`, slide `--duration-fast var(--ease-out)`

### A11y

- `role="switch"`, `aria-checked`
- Click + Space togglam

---

## 17. Checkbox & Radio

### Checkbox

- 16×16 (default), 20×20 (lg)
- Off: `border: 1px var(--color-border-strong)`, `bg: var(--color-surface)`
- On: `bg: var(--color-accent)`, ícone check branco
- Indeterminate: barra horizontal branca
- `radius: var(--radius-xs)` (2px — sutil)

### Radio

- Mesmo size
- Circular (`--radius-full`)
- On: anel externo `--color-accent` + dot interno `--color-accent` (gap branco entre)

---

## 18. Menu (dropdown / context menu)

### Visual

- Mesmo container do Select popover
- Items: ícone left (16px) + label + atalho à direita (`text-xs --color-ink-subtle`)
- Separator: divisor 1px com `space-1` vertical
- Submenu: ícone chevron-right + abre lateralmente

### Item tipos

- `default` — clickable
- `destructive` — `color: var(--color-danger)`, hover `bg: var(--color-danger-subtle)`
- `checkable` — checkbox/radio à esquerda

---

## 19. Empty State

Padrão para listas vazias e zero-data.

### Anatomia

```
       [ilustração simples 120-160px]

              Título h3

       Descrição em 1-2 linhas

         [ CTA primário ]
```

### Tamanhos

- `inline` — pra listas dentro de drawers (padding `space-8`)
- `page` — pra rotas vazias (padding `space-16` vertical)

---

## 20. Loading states

### Spinner

- Sizes: 16, 20, 24, 32, 48
- Stroke: 2px, color `currentColor` (herda)
- Animação: rotate 800ms linear infinite

### Skeleton

- Ver `motion.md` §3 (shimmer)
- Usar em vez de spinner para listas e cards conhecidos

### Progress bar (linear, determinate)

- Height: 4px
- `bg: var(--color-surface-sunken)`, fill `var(--color-accent)`
- `radius: var(--radius-full)`
- Animação suave de fill via `--duration-base var(--ease-out)`

---

## 21. Composição (molecules importantes)

### FormField (Input + Label + Hint)

Já documentado no Input. Compor com `<label>`, `<input>`, `<p class="hint">`, `<p class="error">`.

### ColorTag pill (editor)

Usado para tags de cor de revisão.

- Pill (`--radius-full`)
- Bolinha colorida 8×8 à esquerda
- Label + atalho à direita
- Click aplica/remove a tag no texto selecionado
- Estados: default, hover, active (com indicador de aplicação)

### Toolbar flutuante do editor (TipTap)

- Container: `bg: var(--color-ink)`, `color: var(--color-ink-inverse)`, `radius: var(--radius-lg)`, `shadow: var(--shadow-lg)`
- Botões: icon-only, 32×32, hover `bg: rgba(255,255,255,0.10)`
- Aparece apenas em seleção, posicionado acima da seleção

### Command palette (Ctrl+K — Story 8.4)

- Modal `lg` com input de busca no topo
- Resultados agrupados, atalhos visíveis à direita
- ↑↓ navega, Enter executa
- Categorias: Capítulos, Cenas, Personagens, Anotações
