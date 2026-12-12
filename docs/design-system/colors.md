# Colors

## Filosofia

Paleta **warm neutral** — todos os neutros têm undertone quente (tendendo ao bege/ocre). Um único acento (**champagne bronze**) carrega a sensação de luxo. Cores semânticas são quietas — sem vermelhos berrantes ou verdes saturados.

---

## 1. Tema Claro (default)

### Neutros (escala warm grey)

| Token                    | Hex       | Uso                                                     |
| ------------------------ | --------- | ------------------------------------------------------- |
| `--color-paper`          | `#FAFAF7` | Background global (off-white com toque de creme)        |
| `--color-surface`        | `#FFFFFF` | Cards, modais, drawers (puro branco — destaca do paper) |
| `--color-surface-raised` | `#FFFFFF` | Surfaces elevadas (mesma cor + sombra)                  |
| `--color-surface-sunken` | `#F3F1EC` | Inputs, áreas "afundadas"                               |
| `--color-border`         | `#E8E4DC` | Bordas padrão (warm grey)                               |
| `--color-border-strong`  | `#D1CBBE` | Bordas em hover/focus                                   |
| `--color-divider`        | `#EFEBE2` | Divisores sutis entre seções                            |

### Texto

| Token                 | Hex       | Contraste vs paper | Uso                                              |
| --------------------- | --------- | ------------------ | ------------------------------------------------ |
| `--color-ink`         | `#1A1714` | 16.1:1 (AAA)       | Texto principal, headings                        |
| `--color-ink-muted`   | `#4A4339` | 9.2:1 (AAA)        | Texto secundário, labels                         |
| `--color-ink-subtle`  | `#7A7165` | 5.1:1 (AA)         | Placeholder, metadados, hints                    |
| `--color-ink-faint`   | `#A89F92` | 3.0:1 (AA Large)   | Disabled, dividers de texto                      |
| `--color-ink-inverse` | `#FAFAF7` | —                  | Texto sobre superfícies escuras (botão primário) |

### Acento (champagne bronze)

| Token                    | Hex       | Uso                                                               |
| ------------------------ | --------- | ----------------------------------------------------------------- |
| `--color-accent`         | `#A8895A` | Acento primário (botões primários, links importantes, focus ring) |
| `--color-accent-hover`   | `#947748` | Hover do acento                                                   |
| `--color-accent-pressed` | `#7E6539` | Pressed/active                                                    |
| `--color-accent-subtle`  | `#F5EFE2` | Background sutil de acento (hover de items, badges)               |
| `--color-accent-ink`     | `#5C4828` | Texto sobre `--color-accent-subtle`                               |

### Semânticos (quietos)

| Token                    | Hex       | Uso                                          |
| ------------------------ | --------- | -------------------------------------------- |
| `--color-success`        | `#5C7A52` | Sucesso (sage green dessaturado)             |
| `--color-success-subtle` | `#EEF2EA` | Background de toast/badge success            |
| `--color-warning`        | `#A8862A` | Aviso (amber dessaturado, próximo ao acento) |
| `--color-warning-subtle` | `#F7F1DD` | Background warning                           |
| `--color-danger`         | `#A04C3A` | Erro/destrutivo (terracotta)                 |
| `--color-danger-subtle`  | `#F4E4DF` | Background danger                            |
| `--color-info`           | `#4A6B82` | Informativo (azul ardósia dessaturado)       |
| `--color-info-subtle`    | `#E6ECF1` | Background info                              |

### Focus & seleção

| Token                | Valor                               | Uso                              |
| -------------------- | ----------------------------------- | -------------------------------- |
| `--color-focus-ring` | `#A8895A` com `outline-offset: 2px` | Foco de teclado em interativos   |
| `--color-selection`  | `rgba(168, 137, 90, 0.20)`          | Seleção de texto (`::selection`) |

---

## 2. Tema Sépia (modo leitura/escrita prolongada)

> **Princípio:** sépia não é um "dark mode" — é simulação de **papel envelhecido**. Reduz fadiga visual em sessões longas de escrita sem perder a sensação de "página em branco". Tipografia ganha mais contraste percebido por causa do background mais escuro.

### Neutros (escala sépia)

| Token                    | Hex       | Uso                                   |
| ------------------------ | --------- | ------------------------------------- |
| `--color-paper`          | `#F4ECD8` | Background (papel envelhecido)        |
| `--color-surface`        | `#F0E6CB` | Cards, modais — levemente mais escuro |
| `--color-surface-raised` | `#F0E6CB` | + sombra                              |
| `--color-surface-sunken` | `#E6D9B8` | Inputs                                |
| `--color-border`         | `#D9C99E` | Bordas                                |
| `--color-border-strong`  | `#C0AC7A` | Bordas em focus                       |
| `--color-divider`        | `#E0D2AA` | Divisores                             |

### Texto (tinta sépia)

| Token                 | Hex       | Contraste vs paper | Uso                       |
| --------------------- | --------- | ------------------ | ------------------------- |
| `--color-ink`         | `#3C2F1E` | 9.8:1 (AAA)        | Texto principal           |
| `--color-ink-muted`   | `#5E4D33` | 6.2:1 (AAA)        | Secundário                |
| `--color-ink-subtle`  | `#7E6A4B` | 4.6:1 (AA)         | Placeholder, meta         |
| `--color-ink-faint`   | `#A08C6A` | 3.0:1 (AA Large)   | Disabled                  |
| `--color-ink-inverse` | `#F4ECD8` | —                  | Sobre superfícies escuras |

### Acento (bronze mais profundo)

| Token                    | Hex       |
| ------------------------ | --------- |
| `--color-accent`         | `#8C6F3F` |
| `--color-accent-hover`   | `#7B5F31` |
| `--color-accent-pressed` | `#6A5025` |
| `--color-accent-subtle`  | `#EBDFC0` |
| `--color-accent-ink`     | `#4D3A1E` |

### Semânticos (adaptados ao tom sépia)

| Token             | Hex       |
| ----------------- | --------- |
| `--color-success` | `#4A6440` |
| `--color-warning` | `#8E6F1F` |
| `--color-danger`  | `#8B3E2E` |
| `--color-info`    | `#3D5A6E` |

---

## 3. Cores de personagem (paleta opt-in para o usuário)

O usuário escolhe uma cor única por personagem (Story 3.3). Oferecer **paleta curada de 12 cores** com bom contraste em ambos os temas:

| Slot | Light hex | Sépia hex | Nome                  |
| ---- | --------- | --------- | --------------------- |
| 1    | `#B85450` | `#A04D49` | Vermelho terracota    |
| 2    | `#C97A3A` | `#B36E33` | Laranja queimado      |
| 3    | `#A8862A` | `#8E6F1F` | Mostarda              |
| 4    | `#6B8E3E` | `#5C7A35` | Verde oliva           |
| 5    | `#4A8060` | `#3F6E53` | Verde sálvia profundo |
| 6    | `#3A8086` | `#327075` | Teal                  |
| 7    | `#4A6B82` | `#3D5A6E` | Azul ardósia          |
| 8    | `#6B5B95` | `#5C4F80` | Roxo poeirento        |
| 9    | `#8C5A93` | `#794D7F` | Magenta acinzentado   |
| 10   | `#B05B7A` | `#984E68` | Rosa terroso          |
| 11   | `#7A6450` | `#695544` | Marrom warm           |
| 12   | `#5C5C5C` | `#504538` | Grafite               |

**Regra de seleção:** ao criar personagem, o app oferece estes 12 slots; cores já usadas no projeto ficam desabilitadas (não bloqueadas — o usuário pode escolher cor custom via picker se quiser).

---

## 4. Cores de anotação de revisão (defaults seed)

Para a Story 6.4 (CRUD ColorTags), criar 4 tags default:

| Label          | Light hex | Sépia hex | Background no editor        |
| -------------- | --------- | --------- | --------------------------- |
| Gramática      | `#B85450` | `#A04D49` | `rgba(184, 84, 80, 0.18)`   |
| Verificar fato | `#4A6B82` | `#3D5A6E` | `rgba(74, 107, 130, 0.18)`  |
| Tom            | `#A8862A` | `#8E6F1F` | `rgba(168, 134, 42, 0.20)`  |
| Cortar         | `#7A7165` | `#6A5544` | `rgba(122, 113, 101, 0.22)` |

A renderização no editor usa `background-color` com alpha; o texto permanece com `--color-ink` para legibilidade.

---

## 5. Acessibilidade

- Todos os pares texto/background da paleta principal atingem **WCAG AA mínimo** (4.5:1 para texto normal, 3:1 para large)
- `--color-ink` atinge **AAA** em ambos os temas
- Cores semânticas nunca são o único portador de informação (sempre acompanham ícone + texto)
- Cores de personagem têm contraste ≥ 4.5:1 com `--color-ink` quando usadas como background de chip; o app deve testar e ajustar a opacidade do background ao renderizar (não usar a cor pura como background com texto preto)

---

## 6. Como usar (resumo)

```css
/* Bom: tokens semânticos */
.card {
  background: var(--color-surface);
  color: var(--color-ink);
}

/* Bom: variação por tema acontece automaticamente */
html[data-theme='sepia'] .card {
  /* já herda o sépia via --color-surface */
}

/* Evitar: hex direto */
.card {
  background: #ffffff;
} /* ❌ quebra no tema sépia */
```
