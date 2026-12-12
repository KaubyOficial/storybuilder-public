# Motion

## Filosofia

Movimento serve a **clareza de causa-efeito** — nunca decoração. Toda animação responde a uma ação do usuário ou comunica mudança de estado. Sem bounce, sem efeitos cinéticos. **Easings desaceleram com elegância**, como um livro que se fecha sozinho.

---

## 1. Durations

| Token                | Valor | Uso                                               |
| -------------------- | ----- | ------------------------------------------------- |
| `--duration-instant` | 50ms  | Mudança imediata percebida (toggle de checkbox)   |
| `--duration-fast`    | 120ms | Hover de botão, fade de tooltip                   |
| `--duration-base`    | 180ms | **Default**: drawer, modal, dropdown              |
| `--duration-slow`    | 240ms | Tema toggle, crossfade de painel                  |
| `--duration-slower`  | 320ms | Transições de página (raro)                       |
| `--duration-pulse`   | 500ms | Highlight pulsante (chegada de scroll a um bloco) |

**Regra:** se uma animação tem que durar > 320ms para parecer suave, ela está errada — repense a transição.

---

## 2. Easings

```css
--ease-linear: linear;
--ease-out: cubic-bezier(0.16, 1, 0.3, 1); /* "expo out" suavizado — default */
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1); /* suave nos dois extremos */
--ease-in: cubic-bezier(0.7, 0, 0.84, 0); /* aceleração — raro, só para saídas */
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1); /* leve overshoot (USAR COM PARCIMÔNIA) */
```

### Quando usar cada um

- **`--ease-out` (default):** chegada de algo na tela (drawer abrindo, modal aparecendo, hover state)
- **`--ease-in`:** saída de algo da tela (modal fechando) — combinado com fade
- **`--ease-in-out`:** mudanças de estado contínuas (slider, progress)
- **`--ease-spring`:** **APENAS** em interações deliberadas (drag-and-drop drop confirmation). Nunca em hover ou rotina.

---

## 3. Padrões de transição (recipes)

### Hover de botão

```css
.button {
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}
```

### Click feedback (todos os interativos)

```css
.interactive:active {
  transform: scale(0.98);
  transition: transform 80ms var(--ease-out);
}
```

### Drawer slide-in (left edge)

```css
.drawer {
  transform: translateX(-100%);
  transition: transform var(--duration-base) var(--ease-out);
}
.drawer[data-state='open'] {
  transform: translateX(0);
}
```

### Modal entrada

```css
.modal {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
  transition:
    opacity var(--duration-base) var(--ease-out),
    transform var(--duration-base) var(--ease-out);
}
.modal[data-state='open'] {
  opacity: 1;
  transform: translateY(0) scale(1);
}
```

### Backdrop

```css
.backdrop {
  opacity: 0;
  background: rgba(26, 23, 20, 0.4); /* warm dark */
  transition: opacity var(--duration-base) var(--ease-out);
  backdrop-filter: blur(4px);
}
.backdrop[data-state='open'] {
  opacity: 1;
}
```

### Toggle de tema (crossfade)

```css
html {
  transition:
    background-color var(--duration-slow) var(--ease-in-out),
    color var(--duration-slow) var(--ease-in-out);
}
/* Aplicar também em surfaces e borders */
.surface,
.card,
.input {
  transition:
    background-color var(--duration-slow) var(--ease-in-out),
    border-color var(--duration-slow) var(--ease-in-out);
}
```

### Card hover (elevação)

```css
.card {
  transition:
    box-shadow var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}
.card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--color-border-strong);
}
/* SEM transform — sem movimento físico, apenas elevação visual */
```

### Highlight pulsante (chegada de scroll a bloco)

```css
@keyframes pulse-highlight {
  0% {
    background-color: var(--color-accent-subtle);
  }
  100% {
    background-color: transparent;
  }
}
.pulse-target {
  animation: pulse-highlight var(--duration-pulse) var(--ease-out) 2;
  /* 2 pulsos = ~1s total */
}
```

### Skeleton shimmer (loading)

```css
@keyframes skeleton-shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}
.skeleton {
  background: linear-gradient(
    90deg,
    var(--color-surface-sunken) 0%,
    var(--color-divider) 50%,
    var(--color-surface-sunken) 100%
  );
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.6s var(--ease-in-out) infinite;
}
```

### Drag-and-drop

- Ghost preview: opacity 0.6, scale 1.02, cursor grab
- Drop zone: border dashed `--color-accent`, background `--color-accent-subtle`
- Drop confirmation: scale 1 → 1.04 → 1 (250ms, `--ease-spring`)

### Toast (entrada/saída)

```css
.toast {
  opacity: 0;
  transform: translateY(16px);
  transition:
    opacity var(--duration-base) var(--ease-out),
    transform var(--duration-base) var(--ease-out);
}
.toast[data-state='open'] {
  opacity: 1;
  transform: translateY(0);
}
/* Saída: usar var(--ease-in), levar 120ms */
```

---

## 4. Reduced motion

**Obrigatório:** respeitar `prefers-reduced-motion: reduce`.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Para **mudanças essenciais** (drawer abrindo) ainda manter feedback visual via opacity crossfade rápido (50ms). Para **decorativas** (skeleton shimmer, hover elevation), eliminar.

---

## 5. Casos especiais — editor

**No editor, o silêncio é a regra.** Sem animações cosméticas no editor TipTap. As únicas transições permitidas:

- Toolbar flutuante aparece/some em seleção (fade `--duration-fast`)
- Apply de anotação colorida: fade de background `--duration-base`
- Click em item do painel de cores → scroll + pulse highlight no bloco

---

## 6. Performance

- Animar apenas `opacity` e `transform` (composited properties) sempre que possível
- `width`, `height`, `top`, `left` apenas quando inevitável (drawers usam transform)
- `will-change: transform` em elementos que serão animados (drawer, modal) — adicionar via JS antes da animação, remover depois
- Evitar `box-shadow` animada em listas grandes — usar pseudo-element opacity trick
- Limit: **nunca animar > 5 elementos simultaneamente** na mesma frame

---

## 7. Checklist por componente

| Componente | Hover                | Click                    | Open/Close               | Reduced motion        |
| ---------- | -------------------- | ------------------------ | ------------------------ | --------------------- |
| Button     | bg + shadow fast     | scale 0.98               | —                        | Manter                |
| Card       | shadow + border fast | scale 0.98 (se clicável) | —                        | Eliminar shadow       |
| Input      | border fast          | —                        | —                        | Manter                |
| Modal      | —                    | —                        | base, ease-out           | Reduzir a 50ms fade   |
| Drawer     | —                    | —                        | base, ease-out           | Reduzir a 50ms fade   |
| Dropdown   | —                    | —                        | fast, ease-out           | Reduzir a 50ms fade   |
| Tooltip    | fast fade-in         | —                        | —                        | Manter (fade simples) |
| Toast      | —                    | —                        | base, ease-out / ease-in | Reduzir               |
| Tabs       | underline slide fast | —                        | —                        | Eliminar slide, snap  |
