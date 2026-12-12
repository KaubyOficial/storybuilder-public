import type { ReactNode } from 'react';
import type { StoryBibleData } from '@/lib/storyBibleExport';

const ROLE_LABEL = {
  protagonist: 'Protagonista',
  antagonist: 'Antagonista',
  supporting: 'Suporte',
  minor: 'Menor',
} as const;

type Node = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: Node[];
  text?: string;
  marks?: Array<{ type: string }>;
};

export function PrintableBible({ data }: { data: StoryBibleData }) {
  const { project, characters, mcguffins, worldPages } = data;
  return (
    <div className="print-bible">
      <h1>{project.title}</h1>
      <p>
        <em>Story Bible — gerada em {new Date().toLocaleString('pt-BR')}</em>
      </p>

      <h2>Premissa</h2>
      <p>{project.metadata.premise || <em>Sem premissa.</em>}</p>

      <h2>Sinopse</h2>
      {(project.metadata.synopsis || '')
        .split(/\n+/)
        .map((par, i) => (par.trim() ? <p key={i}>{par}</p> : null))}

      <h2>Gênero & Temas</h2>
      <p>
        <strong>Gênero:</strong> {project.metadata.genre || <em>não definido</em>}
      </p>
      <p>
        <strong>Temas:</strong>{' '}
        {project.metadata.themes.length > 0 ? project.metadata.themes.join(', ') : <em>nenhum</em>}
      </p>

      <h2>Personagens</h2>
      {characters.length === 0 ? (
        <p>
          <em>Nenhum personagem cadastrado.</em>
        </p>
      ) : (
        characters.map((c) => (
          <div key={c.id}>
            <h3>
              <span
                style={{
                  display: 'inline-block',
                  width: '10pt',
                  height: '10pt',
                  borderRadius: '5pt',
                  background: c.color,
                  marginRight: '6pt',
                  verticalAlign: 'middle',
                }}
              />
              {c.name || '(sem nome)'} — <small>{ROLE_LABEL[c.role]}</small>
            </h3>
            {c.description ? (
              <>
                <p>
                  <strong>Descrição</strong>
                </p>
                <p>{c.description}</p>
              </>
            ) : null}
            {c.arc ? (
              <>
                <p>
                  <strong>Arco</strong>
                </p>
                <p>{c.arc}</p>
              </>
            ) : null}
          </div>
        ))
      )}

      <h2>McGuffins</h2>
      {mcguffins.length === 0 ? (
        <p>
          <em>Nenhum McGuffin cadastrado.</em>
        </p>
      ) : (
        mcguffins.map((m) => (
          <div key={m.id}>
            <h3>{m.name || '(sem nome)'}</h3>
            {m.description ? (
              <>
                <p>
                  <strong>Descrição</strong>
                </p>
                <p>{m.description}</p>
              </>
            ) : null}
            {m.significance ? (
              <>
                <p>
                  <strong>Significado narrativo</strong>
                </p>
                <p>{m.significance}</p>
              </>
            ) : null}
          </div>
        ))
      )}

      <h2>World</h2>
      {worldPages.length === 0 ? (
        <p>
          <em>Nenhuma página de world-building.</em>
        </p>
      ) : (
        worldPages.map((page) => (
          <div key={page.id}>
            <h3>{page.title}</h3>
            {renderDoc(page.content)}
          </div>
        ))
      )}
    </div>
  );
}

function renderDoc(doc: unknown) {
  if (!doc || typeof doc !== 'object') return null;
  const root = doc as Node;
  return (root.content ?? []).map((node, i) => renderBlock(node, i));
}

function renderBlock(node: Node, key: number): ReactNode {
  switch (node.type) {
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)));
      const Tag = `h${level + 2 > 6 ? 6 : level + 2}` as 'h3' | 'h4' | 'h5' | 'h6';
      return <Tag key={key}>{renderInline(node.content ?? [])}</Tag>;
    }
    case 'paragraph':
      return <p key={key}>{renderInline(node.content ?? [])}</p>;
    case 'bulletList':
      return <ul key={key}>{(node.content ?? []).map((li, i) => renderListItem(li, i))}</ul>;
    case 'orderedList':
      return <ol key={key}>{(node.content ?? []).map((li, i) => renderListItem(li, i))}</ol>;
    case 'blockquote':
      return (
        <blockquote key={key}>{(node.content ?? []).map((c, i) => renderBlock(c, i))}</blockquote>
      );
    case 'horizontalRule':
      return <hr key={key} />;
    default:
      return <>{renderInline(node.content ?? [])}</>;
  }
}

function renderListItem(li: Node, key: number) {
  return <li key={key}>{(li.content ?? []).map((c, i) => renderBlock(c, i))}</li>;
}

function renderInline(nodes: Node[]): ReactNode {
  return nodes.map((node, i) => renderInlineNode(node, i));
}

function renderInlineNode(node: Node, key: number): ReactNode {
  if (node.type === 'text') {
    let el: ReactNode = node.text;
    const marks = node.marks ?? [];
    for (const mark of marks) {
      if (mark.type === 'bold') el = <strong>{el}</strong>;
      else if (mark.type === 'italic') el = <em>{el}</em>;
      else if (mark.type === 'code') el = <code>{el}</code>;
      else if (mark.type === 'strike') el = <s>{el}</s>;
    }
    return <span key={key}>{el}</span>;
  }
  if (node.type === 'hardBreak') return <br key={key} />;
  return <span key={key}>{renderInline(node.content ?? [])}</span>;
}
