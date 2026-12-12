# Spacing, Radii & Elevation

## 1. Espaçamento — escala 4px

Base: **4px**. Múltiplos de 4 até 16, depois saltos de 8/16. Favorecer 8 (`space-2`) e 16 (`space-4`) como ritmo dominante.

| Token         | Valor    | px  | Uso típico                                      |
| ------------- | -------- | --- | ----------------------------------------------- |
| `--space-0`   | 0        | 0   | —                                               |
| `--space-px`  | 1px      | 1   | Bordas hairline                                 |
| `--space-0_5` | 0.125rem | 2   | Ajuste micro                                    |
| `--space-1`   | 0.25rem  | 4   | Gap entre ícone e texto inline                  |
| `--space-1_5` | 0.375rem | 6   | Padding vertical de chip                        |
| `--space-2`   | 0.5rem   | 8   | **Spacing base** (gap entre elementos próximos) |
| `--space-3`   | 0.75rem  | 12  | Padding interno de input                        |
| `--space-4`   | 1rem     | 16  | **Padding padrão de card / button**             |
| `--space-5`   | 1.25rem  | 20  | Gap entre seções relacionadas                   |
| `--space-6`   | 1.5rem   | 24  | Padding interno de modal                        |
| `--space-8`   | 2rem     | 32  | Gap entre seções distintas                      |
| `--space-10`  | 2.5rem   | 40  | Margem entre blocos                             |
| `--space-12`  | 3rem     | 48  | Padding de página (laterais)                    |
| `--space-16`  | 4rem     | 64  | Espaço grande, separação editorial              |
| `--space-20`  | 5rem     | 80  | Padding vertical de hero                        |
| `--space-24`  | 6rem     | 96  | Padding generoso de empty state                 |

### Regras de uso

- **Dentro do componente:** múltiplos de 4 (`space-1` a `space-4`)
- **Entre componentes:** múltiplos de 8 (`space-2`, `space-4`, `space-6`, `space-8`)
- **Entre seções/regiões:** múltiplos de 16 (`space-8`, `space-12`, `space-16`)
- **Padding de página:** `space-8` mobile, `space-12` tablet, `space-16` desktop

---

## 2. Raios (border-radius)

Filosofia: bordas sempre **suaves**, nunca quadradas (exceto inputs em layouts densos). Pill apenas em chips, avatars e badges circulares.

| Token           | Valor  | px  | Uso                               |
| --------------- | ------ | --- | --------------------------------- |
| `--radius-none` | 0      | 0   | Tabela, divisor                   |
| `--radius-xs`   | 2px    | 2   | Marcadores micro                  |
| `--radius-sm`   | 4px    | 4   | Inputs pequenos                   |
| `--radius-md`   | 8px    | 8   | **Default**: button, input, badge |
| `--radius-lg`   | 12px   | 12  | Card, dropdown menu               |
| `--radius-xl`   | 16px   | 16  | Modal, drawer (cantos visíveis)   |
| `--radius-2xl`  | 20px   | 20  | Hero cards (raro)                 |
| `--radius-full` | 9999px | —   | Chip, avatar, switch, badge dot   |

### Combinações típicas

- **Button:** `--radius-md` (8px)
- **Input:** `--radius-md`
- **Card:** `--radius-lg` (12px)
- **Modal:** `--radius-xl` (16px) — sensação luxuosa
- **Drawer:** apenas cantos do lado oposto à borda (`border-radius: 0 16px 16px 0` para drawer left)
- **Chip / Avatar / Badge:** `--radius-full`

---

## 3. Bordas (border-width)

| Token                     | Valor | Uso                                    |
| ------------------------- | ----- | -------------------------------------- |
| `--border-width-0`        | 0     | —                                      |
| `--border-width-hairline` | 1px   | **Default** — cards, inputs, divisores |
| `--border-width-2`        | 2px   | Focus ring, estado ativo (raro)        |

**Bordas devem ser sempre `--color-border`** (warm grey sutil). Bordas mais fortes só em hover/focus com `--color-border-strong` ou `--color-accent`.

---

## 4. Elevação (sombras)

Filosofia: sombras quase **invisíveis** — sentidas, não vistas. Sempre `rgba` warm com alpha baixo.

Tema **claro** usa `rgba(58, 47, 30, alpha)` (sombra warm grey).
Tema **sépia** usa `rgba(58, 47, 30, alpha)` (mesma — funciona porque o paper é mais escuro).

| Token            | Valor                                                                             | Uso                                 |
| ---------------- | --------------------------------------------------------------------------------- | ----------------------------------- |
| `--shadow-none`  | none                                                                              | Default                             |
| `--shadow-xs`    | `0 1px 2px 0 rgba(58, 47, 30, 0.04)`                                              | Botões em hover, inputs em focus    |
| `--shadow-sm`    | `0 1px 3px 0 rgba(58, 47, 30, 0.06), 0 1px 2px -1px rgba(58, 47, 30, 0.04)`       | **Cards**                           |
| `--shadow-md`    | `0 4px 8px -2px rgba(58, 47, 30, 0.08), 0 2px 4px -2px rgba(58, 47, 30, 0.04)`    | Dropdowns, popovers, cards em hover |
| `--shadow-lg`    | `0 12px 20px -4px rgba(58, 47, 30, 0.10), 0 4px 8px -4px rgba(58, 47, 30, 0.06)`  | Drawers, menus flutuantes           |
| `--shadow-xl`    | `0 20px 32px -8px rgba(58, 47, 30, 0.12), 0 8px 16px -8px rgba(58, 47, 30, 0.08)` | Modais                              |
| `--shadow-2xl`   | `0 32px 48px -12px rgba(58, 47, 30, 0.16)`                                        | Overlay máximo (raro)               |
| `--shadow-focus` | `0 0 0 3px rgba(168, 137, 90, 0.30)`                                              | Focus ring (accent com alpha)       |
| `--shadow-inner` | `inset 0 2px 4px 0 rgba(58, 47, 30, 0.04)`                                        | Inputs "afundados", áreas sunken    |

### Padrão de elevação por superfície

| Superfície         | Elevação        | Border                           |
| ------------------ | --------------- | -------------------------------- |
| Card flat          | `--shadow-none` | `1px var(--color-border)`        |
| Card padrão        | `--shadow-sm`   | `1px var(--color-border)`        |
| Card hover         | `--shadow-md`   | `1px var(--color-border-strong)` |
| Dropdown / Popover | `--shadow-md`   | `1px var(--color-border)`        |
| Drawer             | `--shadow-lg`   | nenhuma (encosta na borda)       |
| Modal              | `--shadow-xl`   | nenhuma                          |

---

## 5. Z-index (camadas)

| Token          | Valor | Uso                                        |
| -------------- | ----- | ------------------------------------------ |
| `--z-base`     | 0     | Conteúdo padrão                            |
| `--z-raised`   | 10    | Elementos elevados in-flow (header sticky) |
| `--z-dropdown` | 100   | Dropdowns, popovers                        |
| `--z-sticky`   | 200   | Top bar fixa                               |
| `--z-overlay`  | 1000  | Backdrops de modal/drawer                  |
| `--z-modal`    | 1010  | Modais                                     |
| `--z-popover`  | 1020  | Popovers acima de modal (raro)             |
| `--z-toast`    | 1100  | Toast notifications                        |
| `--z-tooltip`  | 1200  | Tooltips (sempre no topo)                  |

---

## 6. Breakpoints

Apenas 3 — simplicidade:

| Token     | Min-width | Uso                                            |
| --------- | --------- | ---------------------------------------------- |
| `--bp-md` | 768px     | Tablet — sidebar colapsa por padrão            |
| `--bp-lg` | 1024px    | Desktop — sidebar fixa                         |
| `--bp-xl` | 1440px    | Wide desktop — editor centraliza, mais respiro |

Mobile-first: estilos default para < 768px, breakpoints adicionam progressivamente.

---

## 7. Tamanhos de toque (acessibilidade)

| Token         | Valor | Uso                                          |
| ------------- | ----- | -------------------------------------------- |
| `--target-sm` | 32px  | Ícones em densidade alta (sidebar collapsed) |
| `--target-md` | 40px  | **Default** — botões, inputs                 |
| `--target-lg` | 48px  | Botões primários CTAs                        |
| `--target-xl` | 56px  | FABs (se usado)                              |

Mínimo absoluto: **32×32px** com padding generoso (target real ≥ 44px somando hit-area invisível).
