# Atalhos de teclado — StoryBuilder

Lista oficial dos atalhos. Atalhos globais funcionam em qualquer página, exceto
quando o foco está em um campo de texto (`input`, `textarea` ou
`contenteditable`) — nesse caso atalhos do editor (TipTap) têm prioridade.

> Em macOS, use `⌘` no lugar de `Ctrl`.

## Navegação

| Atalho   | Ação                                                              |
| -------- | ----------------------------------------------------------------- |
| `Ctrl+B` | Mostrar/esconder a barra lateral                                  |
| `Ctrl+K` | Abrir paleta de comandos (busca global) — só dentro de um projeto |
| `?`      | Abrir a tela de ajuda com a lista completa de atalhos             |
| `Alt+1`  | Ir para Guia (Story Bible)                                        |
| `Alt+2`  | Ir para Cenas                                                     |
| `Alt+3`  | Ir para Arco                                                      |
| `Alt+4`  | Ir para Escrita                                                   |
| `Alt+5`  | Ir para Roteiro                                                   |
| `Alt+6`  | Ir para Configurações                                             |

> Os atalhos `Alt+1..6` só ativam quando há projeto aberto (`/p/:id/...`).

## Aparência

| Atalho         | Ação                                                     |
| -------------- | -------------------------------------------------------- |
| `Ctrl+Shift+T` | Alternar tema (claro ↔ sépia)                            |
| `Ctrl+.`       | Alternar modo foco (oculta TopBar/SideNav, só em /write) |

## Editor (Escrita) — TipTap

| Atalho         | Ação                                           |
| -------------- | ---------------------------------------------- |
| `Ctrl+B`       | Negrito                                        |
| `Ctrl+I`       | Itálico                                        |
| `Ctrl+U`       | Sublinhado                                     |
| `Ctrl+S`       | Salvar (no-op visual — autosave já é contínuo) |
| `Ctrl+Enter`   | Confirmar e salvar em modais inline            |
| `Ctrl+Shift+L` | Vincular seleção a cena/arco/loop              |
| `Ctrl+Shift+→` | Próxima anotação                               |
| `Ctrl+Shift+←` | Anotação anterior                              |

## Cenas

| Atalho | Ação                                   |
| ------ | -------------------------------------- |
| `N`    | Criar nova cena (só em `/scenes/list`) |

## Tags coloridas

Cada tag colorida configurada em Configurações → Cores de revisão pode ter um
atalho próprio (ex.: `Ctrl+Alt+1`). Configurável por tag.

---

## Diretrizes técnicas

- Atalhos globais ignoram eventos quando o `target` está dentro de `input`,
  `textarea` ou um elemento `[contenteditable="true"]`. Adicione esse guard
  ao registrar novos atalhos globais em `useGlobalShortcuts.ts`.
- O modo foco é exclusivo da rota `/p/:id/write` (reseta no cleanup do
  `WriteLayout`).
- O atalho `Ctrl+S` é deliberadamente um no-op visual (exibe toast "Já
  salvo") — o autosave debounced de 500 ms persiste tudo automaticamente.
