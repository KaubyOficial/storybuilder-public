# Icons & Illustrations

## 1. Sistema de ícones — Lucide

### Por quê Lucide

- Open-source (ISC), 1.500+ ícones
- Stroke consistente, design geométrico discreto
- Tree-shakeable (importa só os usados)
- Compatível com `lucide-react` (import direto como componente)

### Configuração padrão

| Atributo     | Valor                                  |
| ------------ | -------------------------------------- |
| Stroke width | **1.5** (mais luxuoso que o default 2) |
| Line cap     | round                                  |
| Line join    | round                                  |
| Color        | `currentColor` (herda do parent)       |
| Default size | 20px                                   |

### Sizes

| Token      | Valor | Uso                                       |
| ---------- | ----- | ----------------------------------------- |
| `icon-xs`  | 12px  | Inline em texto pequeno (chip, badge)     |
| `icon-sm`  | 16px  | Em buttons sm, inputs, listas densas      |
| `icon-md`  | 20px  | **Default** — buttons md, sidebar nav     |
| `icon-lg`  | 24px  | Headers, ações importantes, drawer header |
| `icon-xl`  | 32px  | Empty states, cards grandes               |
| `icon-2xl` | 48px  | Display em onboarding                     |

### Implementação React

```tsx
import { BookOpen } from 'lucide-react';

// Em componente
<BookOpen size={20} strokeWidth={1.5} className="text-ink-muted" />;
```

### Componente wrapper sugerido

```tsx
// src/components/ui/Icon.tsx
import { LucideIcon } from 'lucide-react';

type IconProps = {
  icon: LucideIcon;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
};
const sizes = { xs: 12, sm: 16, md: 20, lg: 24, xl: 32, '2xl': 48 };

export function Icon({ icon: I, size = 'md', className }: IconProps) {
  return <I size={sizes[size]} strokeWidth={1.5} className={className} />;
}
```

---

## 2. Mapeamento semântico — ícones por contexto

Sempre usar os mesmos ícones para os mesmos significados (consistência > criatividade):

### Navegação principal (SideNav)

| Rota     | Ícone          | Nome no Lucide |
| -------- | -------------- | -------------- |
| Home     | `house`        | Home           |
| Guide    | `book-open`    | BookOpen       |
| Scenes   | `clapperboard` | Clapperboard   |
| Arc      | `git-graph`    | GitGraph       |
| Write    | `pen-line`     | PenLine        |
| Script   | `film`         | Film           |
| Settings | `settings`     | Settings       |

### Ações comuns

| Ação            | Ícone                                               |
| --------------- | --------------------------------------------------- |
| Adicionar/criar | `plus`                                              |
| Editar          | `pencil`                                            |
| Deletar         | `trash-2`                                           |
| Duplicar        | `copy`                                              |
| Salvar          | `check`                                             |
| Cancelar        | `x`                                                 |
| Fechar          | `x`                                                 |
| Voltar          | `arrow-left`                                        |
| Avançar         | `arrow-right`                                       |
| Expandir        | `chevron-down`                                      |
| Mais opções     | `more-horizontal` (lista) ou `more-vertical` (card) |
| Buscar          | `search`                                            |
| Filtrar         | `sliders-horizontal`                                |
| Ordenar         | `arrow-up-down`                                     |
| Importar        | `download`                                          |
| Exportar        | `upload`                                            |
| Compartilhar    | `share-2`                                           |
| Settings/config | `settings`                                          |

### Editor / escrita

| Ação             | Ícone                                              |
| ---------------- | -------------------------------------------------- |
| Bold             | `bold`                                             |
| Italic           | `italic`                                           |
| Heading 1        | `heading-1`                                        |
| Heading 2        | `heading-2`                                        |
| Lista            | `list`                                             |
| Citação          | `quote`                                            |
| Link             | `link-2`                                           |
| Linkar a cena    | `link`                                             |
| Modo foco        | `focus` ou `maximize-2`                            |
| Tema sépia       | `sun` (toggle pra `moon` ou ícone custom de papel) |
| Próxima anotação | `arrow-down-circle`                                |
| Histórico        | `history`                                          |

### Estados / feedback

| Estado              | Ícone                                           |
| ------------------- | ----------------------------------------------- |
| Success             | `check-circle-2`                                |
| Warning             | `alert-triangle`                                |
| Error / Danger      | `alert-circle`                                  |
| Info                | `info`                                          |
| Loading             | `loader-2` (com animação spin)                  |
| Salvando            | `cloud-upload` (sem cloud — usar `save` apenas) |
| Salvo               | `check`                                         |
| Conectado/vinculado | `link`                                          |
| Quebrado            | `unlink` ou `link-2-off`                        |

### Personagens / conteúdo

| Tipo         | Ícone           |
| ------------ | --------------- |
| Personagem   | `user`          |
| Protagonista | `crown`         |
| Antagonista  | `swords`        |
| Cena         | `clapperboard`  |
| Capítulo     | `bookmark`      |
| McGuffin     | `gem`           |
| Arco         | `git-graph`     |
| Open loop    | `circle-dashed` |
| Subtrama     | `route`         |

---

## 3. Cores de ícones (semânticas)

| Contexto                  | Cor                   |
| ------------------------- | --------------------- |
| Default UI                | `--color-ink-muted`   |
| Hover/ativo               | `--color-ink`         |
| Em botão primary          | `--color-ink-inverse` |
| Indicando ação destrutiva | `--color-danger`      |
| Indicando sucesso         | `--color-success`     |
| Vinculado/accent          | `--color-accent`      |
| Disabled                  | `--color-ink-faint`   |

Nunca usar cor pra ícone "decorativo" — apenas quando comunica significado.

---

## 4. Ilustrações

### Filosofia

Ilustrações são **raras** e estritamente editoriais. Não usar ilustrações decoradas, mascotes ou cartoon. Apenas:

- Empty states (3-4 ilustrações totais no app)
- Onboarding (futuro)
- Erro 404

### Estilo visual

- **Line-art monoline**, stroke 1-1.5px, mesma família visual dos ícones
- Cor: `--color-ink-faint` (cinza warm, ~30% opacity contra paper)
- Acento: apenas 1 elemento na ilustração pode ter `--color-accent` (foco visual)
- Tamanho: 120-160px (inline empty), 200-240px (page empty)
- Sem sombras, sem gradientes, sem texturas
- Composição centralizada, simétrica ou levemente assimétrica

### Ilustrações necessárias (criar/contratar)

1. **`empty-projects.svg`** — caderno aberto com pena → tela home vazia
2. **`empty-scenes.svg`** — ardósia de teatro vazia → rota /scenes sem cenas
3. **`empty-characters.svg`** — silhueta neutra → guide sem personagens
4. **`empty-annotations.svg`** — marcador de página → painel de cores vazio
5. **`error-404.svg`** — livro perdido / mapa → rota inválida
6. **`empty-arc.svg`** — linha do tempo vazia → /arc sem arcos

Formato: **SVG inline** em `src/assets/illustrations/`, exportadas com `currentColor` no stroke para herdar `--color-ink-faint`.

### Exemplo de uso em componente

```tsx
<EmptyState
  illustration={<EmptyProjectsIllustration />}
  title="Sua biblioteca está vazia"
  description="Crie seu primeiro projeto para começar a escrever."
  cta={
    <Button variant="primary" iconLeft={<Plus />}>
      Criar projeto
    </Button>
  }
/>
```

---

## 5. Logo / brandmark

### StoryBuilder wordmark

- Tipo: **Source Serif 4 Semibold**, tamanho 20px
- Cor: `--color-ink`
- Letterspacing: `--tracking-tight`
- "Story" em regular, "Builder" em semibold — diferenciação tipográfica sem ícone
  - Variação alternativa: ambos semibold mas com hairline divider entre

```
Story | Builder
```

### Marca pequena (favicon, app icon)

- 32×32 e 64×64
- Letra "S" em Source Serif 4 Semibold, fundo `--color-paper`, letra `--color-accent`
- Border-radius: `--radius-md` (8px) para app icon

### Tamanhos

- **Topbar:** wordmark inteiro, 20px
- **Mobile compacto:** "SB" monograma
- **Favicon:** monograma "S"

### Não fazer

- ❌ Ilustração de livro/pena/caneta como logo
- ❌ Gradientes
- ❌ Slogan

---

## 6. Padrões visuais (asas / decorações)

Para criar sensação editorial sem ruído:

### Page header ornament (opcional, raro)

Em empty states ou seções de destaque, divisor decorativo:

```
   ─────── ◆ ───────
```

Diamante 6px `--color-accent`, linhas 1px `--color-divider`, padding `space-4` horizontal.

### Quote marks no editor

Aspas iniciais maiores e leves:

```css
.editor blockquote::before {
  content: '"';
  font-family: var(--font-serif);
  font-size: 3em;
  line-height: 0.5;
  color: var(--color-accent);
  margin-right: 0.2em;
  vertical-align: -0.3em;
}
```

### Chapter break

Entre capítulos no preview de exportação:

```
        * * *
```

3 asteriscos, `--color-ink-subtle`, `space-8` margin top/bottom, centralizado.

---

## 7. Performance

- SVGs inline (sem `<img>`) para herdar `currentColor` e evitar HTTP requests
- Lucide tree-shake: `import { Plus } from 'lucide-react'` (NÃO `import * as Icons`)
- Otimizar SVGs com SVGO (remover metadata, simplificar paths)
