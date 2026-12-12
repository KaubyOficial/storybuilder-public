# Dark Mode Considerations

## TL;DR

**StoryBuilder v1.0 não inclui dark mode tradicional.** Tem **light** + **sépia**. Dark fica como **possível v2** com paleta já especificada aqui para futuro fácil.

---

## 1. Por que sépia em vez de dark

### Decisão de produto

O StoryBuilder é primariamente uma ferramenta de **escrita prolongada e leitura focada**. A pesquisa de UX/legibilidade aponta:

1. **Leitura prolongada de texto longo** funciona melhor com **fundo claro/morno** que com fundo escuro (menor strain visual em sessões > 30min)
2. **Sépia** simula papel envelhecido — referência editorial direta ao livro impresso, coerente com a filosofia de design
3. **Dark mode tradicional** é mais comum em ferramentas dev/produtividade, não em ferramentas de escrita criativa (Scrivener, Ulysses, iA Writer privilegiam light + warm)

### Custo de design dual

Construir três temas (light + sépia + dark) triplica a complexidade de:

- Tokens de cor (paletas semânticas, hovers, focus)
- QA visual em cada componente
- Manutenção de contraste em estados

Sépia atende **o mesmo job** de dark (reduzir fadiga visual à noite) com **metade da complexidade**.

### Quando dark vira prioridade

Adicionar dark mode se:

- Telemetria/feedback mostrar > 30% dos usuários pedindo
- Adicionarmos workflows que demandam fundo escuro (ex: modo cinema pra ler roteiro)
- Houver demanda OS-level forte (auto-switch via `prefers-color-scheme`)

---

## 2. Paleta dark planejada (para v2)

Caso decidamos implementar, segue paleta com mesma filosofia warm/neutral:

### Neutros (warm dark)

| Token                    | Hex       | Uso                                                           |
| ------------------------ | --------- | ------------------------------------------------------------- |
| `--color-paper`          | `#15120E` | Background global (warm near-black)                           |
| `--color-surface`        | `#1F1B16` | Cards, modais                                                 |
| `--color-surface-raised` | `#26211B` | Surfaces elevadas (sem sombra; usa diferença de luminosidade) |
| `--color-surface-sunken` | `#100D0A` | Inputs, áreas sunken                                          |
| `--color-border`         | `#322B22` | Bordas                                                        |
| `--color-border-strong`  | `#473D30` | Hover/focus                                                   |
| `--color-divider`        | `#2A241C` | Divisores                                                     |

### Texto (cream warm)

| Token                 | Hex       | Contraste vs paper |
| --------------------- | --------- | ------------------ |
| `--color-ink`         | `#F0E8D8` | 13.8:1 (AAA)       |
| `--color-ink-muted`   | `#C5BAA4` | 9.1:1 (AAA)        |
| `--color-ink-subtle`  | `#988C76` | 5.4:1 (AA)         |
| `--color-ink-faint`   | `#6B6253` | 3.1:1 (AA Large)   |
| `--color-ink-inverse` | `#15120E` | —                  |

### Acento (champagne mais saturado)

| Token                    | Hex       |
| ------------------------ | --------- |
| `--color-accent`         | `#C9A671` |
| `--color-accent-hover`   | `#D4B585` |
| `--color-accent-pressed` | `#B8945E` |
| `--color-accent-subtle`  | `#322A1B` |
| `--color-accent-ink`     | `#E8C99A` |

### Semânticos

| Token             | Hex       |
| ----------------- | --------- |
| `--color-success` | `#7A9870` |
| `--color-warning` | `#C9A14A` |
| `--color-danger`  | `#C4685A` |
| `--color-info`    | `#6B92AA` |

### Considerações específicas

- **Sombras em dark:** quase não funcionam. Usar **diferença de luminosidade** entre surfaces (paper → surface → raised) em vez de box-shadow. Quando indispensável, `rgba(0, 0, 0, 0.30)` com alpha alto
- **Border-radius:** mantém o mesmo
- **Saturação:** todas cores semânticas e de personagem precisam de **boost de saturação** em dark (15-20%) pra manter percepção
- **Imagens/ilustrações:** com `currentColor` herdam automaticamente o `--color-ink-faint` dark

---

## 3. Arquitetura preparada para dark

A implementação de tokens já está pronta pra suportar dark mode sem refactor:

```css
:root,
:root[data-theme='light'] {
  /* light tokens */
}

:root[data-theme='sepia'] {
  /* sepia tokens */
}

/* Futuro: */
:root[data-theme='dark'] {
  /* dark tokens (paleta acima) */
}
```

E em React:

```ts
type Theme = 'light' | 'sepia'; // | 'dark' (futuro)
```

A adição é **aditiva** — não quebra nada existente.

---

## 4. Auto-switch via `prefers-color-scheme`

**Decisão para v1:** não implementar auto-switch. Tema é escolha **explícita** do usuário, persistida em localStorage.

**Para v2 com dark mode:**

```ts
// Padrão sugerido
function getInitialTheme(): Theme {
  const saved = localStorage.getItem('theme');
  if (saved) return saved as Theme;
  if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  return 'light';
}
```

Settings deve oferecer: **Sistema** | **Claro** | **Sépia** | **Escuro** (futuro).

---

## 5. Testes obrigatórios se/quando implementar dark

- [ ] Contraste de todos os pares texto/bg em dark (AA mínimo)
- [ ] Focus ring visível em todos os interativos
- [ ] Cores de personagem ainda distinguíveis (boost saturação)
- [ ] Anotações coloridas no editor ainda legíveis sem perder identidade da cor
- [ ] Ilustrações em SVG line-art sobrevivem ao invert (não — testar e ajustar a opacity)
- [ ] Crossfade entre temas suave (240ms, ease-in-out)
- [ ] Sombras substituídas por luminosidade nas elevações
- [ ] Inputs com `bg: var(--color-surface-sunken)` mais escuro que paper (diferenciação visual)
- [ ] Modais e drawers com `--color-surface-raised` claramente acima do paper

---

## 6. Resumo de decisão

| Tema          | Status v1                      | Quando ativar                                        |
| ------------- | ------------------------------ | ---------------------------------------------------- |
| Light         | ✅ Default                     | Sempre                                               |
| Sépia         | ✅ Toggle no editor + Settings | Escolha do usuário (modo leitura/escrita prolongada) |
| Dark          | ⏳ Planejado v2                | Após validar demanda real via feedback               |
| Auto (system) | ⏳ Junto com dark              | v2                                                   |

A paleta dark fica documentada **agora** para que a Story 9.1 implemente tokens com estrutura `[data-theme]` pronta — adicionar dark depois é trocar valores, não arquitetura.
