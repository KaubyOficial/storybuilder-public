import { db } from '@/db/schema';
import type { Character, McGuffin, Project, WorldPage } from '@/types';

export type StoryBibleData = {
  project: Project;
  characters: Character[];
  mcguffins: McGuffin[];
  worldPages: WorldPage[];
};

const ROLE_LABEL: Record<Character['role'], string> = {
  protagonist: 'Protagonista',
  antagonist: 'Antagonista',
  supporting: 'Suporte',
  minor: 'Menor',
};

export async function loadStoryBible(projectId: string): Promise<StoryBibleData> {
  const project = await db.projects.get(projectId);
  if (!project) throw new Error(`Project not found: ${projectId}`);

  const [characters, mcguffins, worldPages] = await Promise.all([
    db.characters.where('projectId').equals(projectId).toArray(),
    db.mcguffins.where('projectId').equals(projectId).toArray(),
    db.worldPages.where('projectId').equals(projectId).toArray(),
  ]);

  worldPages.sort((a, b) => a.order - b.order);
  characters.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  mcguffins.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return { project, characters, mcguffins, worldPages };
}

export async function exportStoryBibleMarkdown(
  projectId: string,
): Promise<{ markdown: string; project: Project }> {
  const data = await loadStoryBible(projectId);
  return { markdown: buildMarkdown(data), project: data.project };
}

export function buildMarkdown(data: StoryBibleData): string {
  const { project, characters, mcguffins, worldPages } = data;
  const lines: string[] = [];

  lines.push(`# ${project.title}`);
  lines.push('');
  lines.push(`> Story Bible — gerada em ${new Date().toLocaleString('pt-BR')}`);
  lines.push('');

  lines.push('## Premissa');
  lines.push('');
  lines.push(project.metadata.premise || '_Sem premissa._');
  lines.push('');

  lines.push('## Sinopse');
  lines.push('');
  lines.push(project.metadata.synopsis || '_Sem sinopse._');
  lines.push('');

  lines.push('## Gênero & Temas');
  lines.push('');
  lines.push(`- **Gênero:** ${project.metadata.genre || '_não definido_'}`);
  if (project.metadata.themes.length > 0) {
    lines.push(`- **Temas:** ${project.metadata.themes.join(', ')}`);
  } else {
    lines.push('- **Temas:** _nenhum_');
  }
  lines.push('');

  lines.push('## Personagens');
  lines.push('');
  if (characters.length === 0) {
    lines.push('_Nenhum personagem cadastrado._');
  } else {
    for (const c of characters) {
      lines.push(`### ${c.name || '(sem nome)'}`);
      lines.push('');
      lines.push(`- **Papel:** ${ROLE_LABEL[c.role]}`);
      if (c.color) lines.push(`- **Cor:** \`${c.color}\``);
      if (c.description) {
        lines.push('');
        lines.push('**Descrição**');
        lines.push('');
        lines.push(c.description);
      }
      if (c.arc) {
        lines.push('');
        lines.push('**Arco**');
        lines.push('');
        lines.push(c.arc);
      }
      lines.push('');
    }
  }

  lines.push('## McGuffins');
  lines.push('');
  if (mcguffins.length === 0) {
    lines.push('_Nenhum McGuffin cadastrado._');
  } else {
    for (const m of mcguffins) {
      lines.push(`### ${m.name || '(sem nome)'}`);
      lines.push('');
      if (m.description) {
        lines.push('**Descrição**');
        lines.push('');
        lines.push(m.description);
        lines.push('');
      }
      if (m.significance) {
        lines.push('**Significado narrativo**');
        lines.push('');
        lines.push(m.significance);
        lines.push('');
      }
    }
  }

  lines.push('## World');
  lines.push('');
  if (worldPages.length === 0) {
    lines.push('_Nenhuma página de world-building._');
  } else {
    for (const page of worldPages) {
      lines.push(`### ${page.title}`);
      lines.push('');
      lines.push(proseMirrorToMarkdown(page.content));
      lines.push('');
    }
  }

  return lines.join('\n');
}

type Node = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: Node[];
  text?: string;
  marks?: Array<{ type: string }>;
};

export function proseMirrorToMarkdown(doc: unknown): string {
  if (!doc || typeof doc !== 'object') return '';
  const root = doc as Node;
  return (root.content ?? []).map(renderBlock).join('\n').trim();
}

function renderBlock(node: Node): string {
  switch (node.type) {
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)));
      return `${'#'.repeat(level)} ${renderInline(node.content ?? [])}\n`;
    }
    case 'paragraph':
      return `${renderInline(node.content ?? [])}\n`;
    case 'bulletList':
      return (node.content ?? []).map((li) => `- ${renderListItem(li)}`).join('\n') + '\n';
    case 'orderedList':
      return (
        (node.content ?? []).map((li, i) => `${i + 1}. ${renderListItem(li)}`).join('\n') + '\n'
      );
    case 'blockquote':
      return (node.content ?? []).map((c) => `> ${renderBlock(c).trim()}`).join('\n') + '\n';
    case 'codeBlock':
      return '```\n' + (node.content ?? []).map((c) => c.text ?? '').join('') + '\n```\n';
    case 'horizontalRule':
      return '---\n';
    case 'hardBreak':
      return '  \n';
    default:
      return renderInline(node.content ?? []);
  }
}

function renderListItem(li: Node): string {
  return (li.content ?? [])
    .map((c) => (c.type === 'paragraph' ? renderInline(c.content ?? []) : renderBlock(c).trim()))
    .join(' ');
}

function renderInline(nodes: Node[]): string {
  return nodes.map(renderInlineNode).join('');
}

function renderInlineNode(node: Node): string {
  if (node.type === 'text') {
    let text = node.text ?? '';
    const marks = node.marks ?? [];
    for (const mark of marks) {
      if (mark.type === 'bold') text = `**${text}**`;
      else if (mark.type === 'italic') text = `*${text}*`;
      else if (mark.type === 'code') text = `\`${text}\``;
      else if (mark.type === 'strike') text = `~~${text}~~`;
    }
    return text;
  }
  if (node.type === 'hardBreak') return '  \n';
  return renderInline(node.content ?? []);
}

export function downloadText(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
