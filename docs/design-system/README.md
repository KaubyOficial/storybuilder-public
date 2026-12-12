# StoryBuilder — Design System

> **Versão:** 1.0.0 · **Filosofia:** Minimalismo editorial luxuoso
> **Tema:** Duplo (claro + sépia) · **Stack:** React + TS + Vite + Tailwind

Este design system foi desenhado para um app de escrita criativa onde **o texto é o protagonista**. Cada decisão visual responde a duas perguntas:

1. _Esse elemento ajuda o autor a escrever ou compete com o texto?_
2. _Em modo de revisão, esse elemento sustenta foco prolongado?_

## Índice

| Doc                                                          | Descrição                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| [`colors.md`](./colors.md)                                   | Paleta completa: claro, sépia, semânticos, personagens, anotações              |
| [`typography.md`](./typography.md)                           | Famílias, escala modular, line-heights, uso por contexto                       |
| [`spacing-and-radii.md`](./spacing-and-radii.md)             | Escala 4px, raios, sombras, elevação                                           |
| [`components.md`](./components.md)                           | Specs de Button, Input, Select, Modal, Drawer, Card, Badge, Chip, Avatar, Tabs |
| [`icons-and-illustrations.md`](./icons-and-illustrations.md) | Lucide stroke 1.5, padrões ilustrativos editoriais                             |
| [`motion.md`](./motion.md)                                   | Durations, easings, padrões de transição, `prefers-reduced-motion`             |
| [`dark-considerations.md`](./dark-considerations.md)         | Decisões sobre dark mode e por que sépia é prioridade sobre dark               |
| [`tokens.css`](./tokens.css)                                 | Variáveis CSS prontas pra importar (`:root` + `[data-theme="sepia"]`)          |
| [`tokens.json`](./tokens.json)                               | Tokens machine-readable (formato compatível com Style Dictionary / DTCG)       |
| [`tailwind.config.ts`](./tailwind.config.ts)                 | Config Tailwind consumindo as tokens via CSS vars                              |

## Princípios fundamentais

### 1. Tipografia primeiro

Toda hierarquia visual vem da tipografia (família, peso, tamanho, leading). Cor é o último recurso pra criar hierarquia.

### 2. Cor restrita, gesto luxuoso

Paleta neutra warm (sem cinzas frios) + um único acento bronze/champagne. Cores semânticas (success/warn/danger) usadas com parcimônia. Cores de personagem e anotação são opt-in pelo usuário.

### 3. Espaço generoso

Escala de 4px, mas favorecendo múltiplos de 8 e 16. Padding interno de componentes é maior do que o "padrão" Material/Bootstrap — sensação de respiro editorial.

### 4. Bordas suaves, sombras quase invisíveis

Raios entre 8-12px (nunca pill exceto chips e avatars). Sombras com `rgba` warm e alpha baixíssimo (0.04-0.08) — elevação sentida, não vista.

### 5. Movimento discreto

Tudo entre 120-240ms. Easing `cubic-bezier(0.16, 1, 0.3, 1)` — desacelera com elegância. Sem bounce. Respeita `prefers-reduced-motion`.

### 6. Editor é território sagrado

No editor (rota `/write`):

- Toolbar só aparece em seleção
- Largura máxima 65ch (line-length ideal de leitura)
- Tipografia serif aumentada
- Tema sépia ativável a 1 clique

## Como aplicar

### Setup mínimo (Story 9.1 do PRD)

```bash
# 1. Copiar tokens.css para src/styles/
cp docs/design-system/tokens.css src/styles/tokens.css

# 2. Importar em src/main.tsx
# import './styles/tokens.css'

# 3. Copiar conteúdo de tailwind.config.ts pro projeto

# 4. Instalar fontes (ver typography.md §3)
```

### Trocar tema

```html
<!-- light (default) -->
<html data-theme="light">
  <!-- sépia (reading mode) -->
  <html data-theme="sepia"></html>
</html>
```

```ts
// React (via useUIStore)
document.documentElement.dataset.theme = theme; // 'light' | 'sepia'
```

## Próximos passos (após implementar)

- Story 9.2: aplicar tipografia & espaçamento em todos os componentes
- Story 9.3: implementar componentes base em `src/components/ui/`
- Story 9.6: a11y audit (contraste, foco, keyboard nav)

— Uma, desenhando com empatia 💝
