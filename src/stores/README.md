# Stores

Zustand store padrão por slice de domínio (`architecture.md` §4).

## Convenções

- **Um arquivo por slice**: `use<Domain>Store.ts`.
- **State + actions na mesma store**. Actions são async quando interagem com `repos/`.
- **Persistência via repo**, nunca direto no Dexie. A store mantém o cache em memória; o repo é a fonte de verdade.
- **Devtools** ligado em dev via `devtools(...)`.
- **persist** apenas para preferências de UI (tema). Dados de domínio vivem no IndexedDB.
- **Selectors** com `useStore((s) => s.field)` para evitar re-renders.

## Stores existentes (Epic 1)

| Store              | Responsabilidade                                          |
| ------------------ | --------------------------------------------------------- |
| `useUIStore`       | `theme`, `sidebarCollapsed`, `focusMode`                  |
| `useProjectsStore` | lista de projetos, projeto ativo, CRUD via `projectsRepo` |

## Stores futuras

`useCharactersStore`, `useScenesStore`, `useArcsStore`, `useChaptersStore`, `useDocumentStore`,
`useAnnotationsStore`, `useColorTagsStore` — todas seguem o mesmo padrão: carregam do repo na entrada do projeto, descartam ao sair.
