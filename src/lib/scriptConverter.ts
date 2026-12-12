export type ScriptBlockType = 'scene-heading' | 'character' | 'dialogue' | 'action';

export type ScriptBlock = {
  type: ScriptBlockType;
  text: string;
};

type PMNode = {
  type?: string;
  text?: string;
  attrs?: { blockId?: string } & Record<string, unknown>;
  content?: PMNode[];
};

const SCENE_HEADING_PREFIX_RE = /^(INT\.|EXT\.|I\.\/E\.|\[CENA\])/i;
const CHARACTER_MAX_LENGTH = 30;

export type SceneAnchorInfo = { title: string; index: number };

export type ProseToScriptOptions = {
  /**
   * map of `blockId` → scene metadata. When a top-level
   * block carries a matching blockId, emit a `[CENA N] TITLE` heading instead
   * of running heuristics on its text. Blocks without a mapping fall back to
   * the existing heuristic classifier.
   */
  sceneAnchors?: Map<string, SceneAnchorInfo>;
};

/**
 * Heuristic parser: takes a ProseMirror JSON doc and returns a flat array of
 * screenplay blocks. Each top-level paragraph becomes one block; empty
 * paragraphs reset the "previous block was a character" state so a dialogue
 * line never crosses a blank line.
 *
 * When `options.sceneAnchors` is provided, blocks whose `blockId` matches an
 * anchor become explicit scene headings — letting prosa pura (which the
 * heuristics would miss) still surface as scene boundaries.
 */
export function proseToScript(doc: unknown, options?: ProseToScriptOptions): ScriptBlock[] {
  if (!doc || typeof doc !== 'object') return [];
  const root = doc as PMNode;
  const topLevel = Array.isArray(root.content) ? root.content : [];
  const sceneAnchors = options?.sceneAnchors;

  const blocks: ScriptBlock[] = [];
  let lastWasCharacter = false;

  const classify = (text: string) => {
    if (text === '') {
      lastWasCharacter = false;
      return;
    }
    if (isSceneHeading(text)) {
      blocks.push({ type: 'scene-heading', text });
      lastWasCharacter = false;
      return;
    }
    if (isCharacterLine(text)) {
      blocks.push({ type: 'character', text });
      lastWasCharacter = true;
      return;
    }
    if (lastWasCharacter) {
      blocks.push({ type: 'dialogue', text });
      lastWasCharacter = false;
      return;
    }
    blocks.push({ type: 'action', text });
    lastWasCharacter = false;
  };

  for (const node of topLevel) {
    const blockId = node.attrs?.blockId;
    if (blockId && sceneAnchors?.has(blockId)) {
      const info = sceneAnchors.get(blockId)!;
      blocks.push({
        type: 'scene-heading',
        text: `[CENA ${info.index}] ${info.title.toUpperCase()}`,
      });
      lastWasCharacter = false;
      // We still emit any prose that lives inside the same paragraph after
      // the anchor — without that, anchored blocks would silently lose their
      // content. Run it through the heuristic classifier so character cues
      // continue to work.
      const text = extractText(node).replace(/\s+/g, ' ').trim();
      if (text) classify(text);
      continue;
    }
    // Each list item becomes its own logical line so a `MARIA` bullet still
    // resolves to a character cue and a multi-item bullet doesn't collapse
    // into a single sentence (A2).
    if (node.type === 'bulletList' || node.type === 'orderedList') {
      const items = Array.isArray(node.content) ? node.content : [];
      for (const item of items) {
        const text = extractText(item).replace(/\s+/g, ' ').trim();
        classify(text);
      }
      continue;
    }
    const text = extractText(node).replace(/\s+/g, ' ').trim();
    classify(text);
  }
  return blocks;
}

function extractText(node: PMNode | undefined): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.content)) return '';
  // Lists and list items must yield one logical line per item, otherwise
  // bullet content collapses into a single blob that confuses the heuristics
  // downstream (A2).
  if (node.type === 'bulletList' || node.type === 'orderedList') {
    return node.content.map(extractText).join('\n');
  }
  if (node.type === 'listItem') {
    return node.content.map(extractText).join(' ').replace(/\s+/g, ' ').trim();
  }
  return node.content.map(extractText).join('');
}

/**
 * Flattens a ProseMirror doc to plain text. Top-level blocks are joined by
 * \n; list items inside a block emit one line per item, prefixed with "- ".
 */
export function proseMirrorToPlainText(doc: unknown): string {
  if (!doc || typeof doc !== 'object') return '';
  const root = doc as PMNode;
  const top = Array.isArray(root.content) ? root.content : [];
  return top.map(renderTopLevel).join('\n');
}

function renderTopLevel(node: PMNode | undefined): string {
  if (!node) return '';
  if (node.type === 'bulletList' || node.type === 'orderedList') {
    const items = Array.isArray(node.content) ? node.content : [];
    return items.map((li) => `- ${extractText(li)}`).join('\n');
  }
  return extractText(node);
}

function isSceneHeading(line: string): boolean {
  return SCENE_HEADING_PREFIX_RE.test(line);
}

function isCharacterLine(line: string): boolean {
  if (line.length === 0 || line.length >= CHARACTER_MAX_LENGTH) return false;
  if (!/\p{L}/u.test(line)) return false;
  // Reject the line if any character is a lowercase letter. Doing it this
  // way (rather than `line === line.toUpperCase()`) avoids the German `ß`
  // edge case where toUpperCase returns `SS` and the equality check fails.
  return !/\p{Ll}/u.test(line);
}

/**
 * Renders a sequence of screenplay blocks into Fountain. Fountain is
 * whitespace-sensitive: scene headings, characters and action need a blank
 * line above them, but a character cue must be followed by its dialogue on
 * the very next line.
 */
export function blocksToFountain(blocks: ScriptBlock[]): string {
  const lines: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const prev = blocks[i - 1];
    const rendered = renderBlock(b);
    if (i === 0) {
      lines.push(rendered);
      continue;
    }
    if (prev && prev.type === 'character' && b.type === 'dialogue') {
      lines.push(rendered);
      continue;
    }
    lines.push('');
    lines.push(rendered);
  }
  return lines.join('\n');
}

function renderBlock(b: ScriptBlock): string {
  switch (b.type) {
    case 'scene-heading': {
      const raw = b.text;
      // [CENA] is a project-local cue, not standard Fountain. Convert to a
      // forced scene heading (leading dot) and strip the marker.
      if (/^\[CENA\]/i.test(raw)) {
        const body = raw.replace(/^\[CENA\]\s*/i, '');
        return `.${body.toUpperCase()}`;
      }
      return raw.toUpperCase();
    }
    case 'character':
      return b.text.toUpperCase();
    case 'dialogue':
      return b.text;
    case 'action':
      return b.text;
  }
}

type FountainLineType = ScriptBlockType | 'section';

/**
 * Minimal Fountain → HTML renderer for the in-app preview. Recognizes the
 * four block kinds we emit plus Section headings (`#`); not a full Fountain
 * parser. Output is escaped for direct innerHTML use.
 */
export function fountainToHtml(source: string): string {
  const rawLines = source.split(/\r?\n/);
  const parts: string[] = [];
  let prevType: FountainLineType | 'blank' = 'blank';

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (line.trim() === '') {
      prevType = 'blank';
      continue;
    }
    const type = classifyFountainLine(line, prevType);
    const escaped = escapeHtml(stripForcePrefix(line, type));
    switch (type) {
      case 'section':
        parts.push(`<p class="sb-script-section">${escaped}</p>`);
        break;
      case 'scene-heading':
        parts.push(`<p class="sb-script-scene">${escaped}</p>`);
        break;
      case 'character':
        parts.push(`<p class="sb-script-character">${escaped}</p>`);
        break;
      case 'dialogue':
        parts.push(`<p class="sb-script-dialogue">${escaped}</p>`);
        break;
      case 'action':
      default:
        parts.push(`<p class="sb-script-action">${escaped}</p>`);
        break;
    }
    prevType = type;
  }
  return parts.join('\n');
}

function classifyFountainLine(
  line: string,
  prevType: FountainLineType | 'blank',
): FountainLineType {
  const trimmed = line.trim();
  if (/^#{1,6}\s/.test(trimmed)) return 'section';
  if (trimmed.startsWith('.') && !trimmed.startsWith('..')) return 'scene-heading';
  if (SCENE_HEADING_PREFIX_RE.test(trimmed)) return 'scene-heading';
  if (prevType === 'character') return 'dialogue';
  if (isCharacterLine(trimmed) && prevType === 'blank') return 'character';
  return 'action';
}

function stripForcePrefix(line: string, type: FountainLineType): string {
  const trimmed = line.trim();
  if (type === 'scene-heading' && trimmed.startsWith('.') && !trimmed.startsWith('..')) {
    return trimmed.slice(1);
  }
  if (type === 'section') {
    return trimmed.replace(/^#{1,6}\s+/, '');
  }
  return trimmed;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
