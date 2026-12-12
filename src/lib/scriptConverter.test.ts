import { describe, expect, it } from 'vitest';
import {
  blocksToFountain,
  escapeHtml,
  fountainToHtml,
  proseMirrorToPlainText,
  proseToScript,
  type SceneAnchorInfo,
  type ScriptBlock,
} from './scriptConverter';

function doc(...paragraphs: Array<string | null>) {
  return {
    type: 'doc',
    content: paragraphs.map((p) =>
      p === null
        ? { type: 'paragraph' }
        : { type: 'paragraph', content: [{ type: 'text', text: p }] },
    ),
  };
}

function docWithIds(...paragraphs: Array<{ text: string | null; blockId?: string }>) {
  return {
    type: 'doc',
    content: paragraphs.map(({ text, blockId }) => {
      const attrs = blockId ? { blockId } : undefined;
      if (text === null) return { type: 'paragraph', attrs };
      return {
        type: 'paragraph',
        attrs,
        content: [{ type: 'text', text }],
      };
    }),
  };
}

describe('proseToScript', () => {
  it('returns empty for non-object input', () => {
    expect(proseToScript(null)).toEqual([]);
    expect(proseToScript(undefined)).toEqual([]);
    expect(proseToScript('nope')).toEqual([]);
  });

  it('returns empty for doc with no content', () => {
    expect(proseToScript({ type: 'doc' })).toEqual([]);
    expect(proseToScript({ type: 'doc', content: [] })).toEqual([]);
  });

  it('classifies INT./EXT. as scene-heading', () => {
    const blocks = proseToScript(
      doc('INT. CASA - DIA', 'EXT. RUA DESERTA - NOITE', 'Ext. parque - tarde'),
    );
    expect(blocks).toEqual<ScriptBlock[]>([
      { type: 'scene-heading', text: 'INT. CASA - DIA' },
      { type: 'scene-heading', text: 'EXT. RUA DESERTA - NOITE' },
      { type: 'scene-heading', text: 'Ext. parque - tarde' },
    ]);
  });

  it('classifies [CENA] as scene-heading', () => {
    const blocks = proseToScript(doc('[CENA] Encontro no porto'));
    expect(blocks[0]).toEqual({ type: 'scene-heading', text: '[CENA] Encontro no porto' });
  });

  it('classifies short ALL-CAPS line as character', () => {
    const blocks = proseToScript(doc('MARIA'));
    expect(blocks).toEqual([{ type: 'character', text: 'MARIA' }]);
  });

  it('treats long CAPS line as action (>= 30 chars)', () => {
    const longCaps = 'ESTA LINHA TODA EM CAPS TEM MAIS DE TRINTA CHARS';
    const blocks = proseToScript(doc(longCaps));
    expect(blocks).toEqual([{ type: 'action', text: longCaps }]);
  });

  it('treats line without letters as action even if "uppercase"', () => {
    const blocks = proseToScript(doc('12345 !!!'));
    expect(blocks).toEqual([{ type: 'action', text: '12345 !!!' }]);
  });

  it('treats line with one lowercase letter as action', () => {
    const blocks = proseToScript(doc('MARiA'));
    expect(blocks).toEqual([{ type: 'action', text: 'MARiA' }]);
  });

  it('classifies line right after character as dialogue', () => {
    const blocks = proseToScript(doc('MARIA', 'Onde está a chave?'));
    expect(blocks).toEqual([
      { type: 'character', text: 'MARIA' },
      { type: 'dialogue', text: 'Onde está a chave?' },
    ]);
  });

  it('only the first non-blank line after character is dialogue', () => {
    const blocks = proseToScript(doc('MARIA', 'Onde está a chave?', 'Ela procura na gaveta.'));
    expect(blocks).toEqual([
      { type: 'character', text: 'MARIA' },
      { type: 'dialogue', text: 'Onde está a chave?' },
      { type: 'action', text: 'Ela procura na gaveta.' },
    ]);
  });

  it('blank line between character and dialogue cancels dialogue rule', () => {
    const blocks = proseToScript(doc('MARIA', null, 'Onde está a chave?'));
    expect(blocks).toEqual([
      { type: 'character', text: 'MARIA' },
      { type: 'action', text: 'Onde está a chave?' },
    ]);
  });

  it('default is action', () => {
    const blocks = proseToScript(doc('O sol nasce sobre a colina.'));
    expect(blocks).toEqual([{ type: 'action', text: 'O sol nasce sobre a colina.' }]);
  });

  it('extracts text from nested marks', () => {
    const json = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'MARIA', marks: [{ type: 'bold' }] }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Cuidado' },
            { type: 'text', text: ' com ' },
            { type: 'text', text: 'a porta.' },
          ],
        },
      ],
    };
    const blocks = proseToScript(json);
    expect(blocks).toEqual([
      { type: 'character', text: 'MARIA' },
      { type: 'dialogue', text: 'Cuidado com a porta.' },
    ]);
  });

  it('handles full mini-scene end-to-end', () => {
    const blocks = proseToScript(
      doc(
        'INT. ESCRITÓRIO - NOITE',
        'João abre a gaveta com cuidado.',
        'JOÃO',
        'Cadê a maldita chave?',
        null,
        'Ele bate a gaveta com força.',
      ),
    );
    expect(blocks).toEqual<ScriptBlock[]>([
      { type: 'scene-heading', text: 'INT. ESCRITÓRIO - NOITE' },
      { type: 'action', text: 'João abre a gaveta com cuidado.' },
      { type: 'character', text: 'JOÃO' },
      { type: 'dialogue', text: 'Cadê a maldita chave?' },
      { type: 'action', text: 'Ele bate a gaveta com força.' },
    ]);
  });
});

describe('proseToScript — sceneAnchors', () => {
  it('emits explicit scene heading for anchored block', () => {
    const anchors = new Map<string, SceneAnchorInfo>([
      ['blk-1', { title: 'Encontro no porto', index: 1 }],
    ]);
    const blocks = proseToScript(
      docWithIds(
        { text: 'A névoa cobria o cais quando ela chegou.', blockId: 'blk-1' },
        { text: 'O barco esperava em silêncio.' },
      ),
      { sceneAnchors: anchors },
    );
    expect(blocks[0]).toEqual({
      type: 'scene-heading',
      text: '[CENA 1] ENCONTRO NO PORTO',
    });
    // Action body of the anchored block + the next paragraph survive as action.
    expect(blocks[1]).toEqual({
      type: 'action',
      text: 'A névoa cobria o cais quando ela chegou.',
    });
    expect(blocks[2]).toEqual({
      type: 'action',
      text: 'O barco esperava em silêncio.',
    });
  });

  it('without sceneAnchors falls back to heuristic classification', () => {
    const blocks = proseToScript(
      docWithIds(
        { text: 'A névoa cobria o cais.', blockId: 'blk-1' },
        { text: 'INT. CAIS - NOITE' },
      ),
    );
    // Pure prose stays as action; INT./EXT. still gets detected.
    expect(blocks[0]).toEqual({ type: 'action', text: 'A névoa cobria o cais.' });
    expect(blocks[1]).toEqual({ type: 'scene-heading', text: 'INT. CAIS - NOITE' });
  });

  it('mix of anchored and unanchored blocks emits headings only at anchors', () => {
    const anchors = new Map<string, SceneAnchorInfo>([
      ['blk-a', { title: 'Cena A', index: 1 }],
      ['blk-c', { title: 'Cena C', index: 2 }],
    ]);
    const blocks = proseToScript(
      docWithIds(
        { text: 'Linha de A.', blockId: 'blk-a' },
        { text: 'Linha entre cenas.', blockId: 'blk-b' },
        { text: 'Linha de C.', blockId: 'blk-c' },
      ),
      { sceneAnchors: anchors },
    );
    expect(blocks).toEqual<ScriptBlock[]>([
      { type: 'scene-heading', text: '[CENA 1] CENA A' },
      { type: 'action', text: 'Linha de A.' },
      { type: 'action', text: 'Linha entre cenas.' },
      { type: 'scene-heading', text: '[CENA 2] CENA C' },
      { type: 'action', text: 'Linha de C.' },
    ]);
  });
});

describe('blocksToFountain', () => {
  it('emits scene heading uppercased', () => {
    const out = blocksToFountain([{ type: 'scene-heading', text: 'int. casa - dia' }]);
    expect(out).toBe('INT. CASA - DIA');
  });

  it('forces [CENA] heading with leading dot', () => {
    const out = blocksToFountain([{ type: 'scene-heading', text: '[CENA] Encontro' }]);
    expect(out).toBe('.ENCONTRO');
  });

  it('keeps no blank line between character and dialogue', () => {
    const out = blocksToFountain([
      { type: 'character', text: 'MARIA' },
      { type: 'dialogue', text: 'Onde está a chave?' },
    ]);
    expect(out).toBe('MARIA\nOnde está a chave?');
  });

  it('puts blank line between scene heading and action', () => {
    const out = blocksToFountain([
      { type: 'scene-heading', text: 'INT. CASA - DIA' },
      { type: 'action', text: 'João entra.' },
    ]);
    expect(out).toBe('INT. CASA - DIA\n\nJoão entra.');
  });

  it('full reference scene matches expected Fountain', () => {
    const blocks: ScriptBlock[] = [
      { type: 'scene-heading', text: 'INT. ESCRITÓRIO - NOITE' },
      { type: 'action', text: 'João abre a gaveta com cuidado.' },
      { type: 'character', text: 'JOÃO' },
      { type: 'dialogue', text: 'Cadê a maldita chave?' },
      { type: 'action', text: 'Ele bate a gaveta com força.' },
    ];
    expect(blocksToFountain(blocks)).toBe(
      [
        'INT. ESCRITÓRIO - NOITE',
        '',
        'João abre a gaveta com cuidado.',
        '',
        'JOÃO',
        'Cadê a maldita chave?',
        '',
        'Ele bate a gaveta com força.',
      ].join('\n'),
    );
  });

  it('empty input returns empty string', () => {
    expect(blocksToFountain([])).toBe('');
  });

  it('uppercases character cues', () => {
    const out = blocksToFountain([{ type: 'character', text: 'maria' }]);
    expect(out).toBe('MARIA');
  });
});

describe('fountainToHtml', () => {
  it('renders scene heading, action, character and dialogue with class hooks', () => {
    const html = fountainToHtml(
      ['INT. CASA - DIA', '', 'João entra.', '', 'MARIA', 'Olá.'].join('\n'),
    );
    expect(html).toContain('<p class="sb-script-scene">INT. CASA - DIA</p>');
    expect(html).toContain('<p class="sb-script-action">João entra.</p>');
    expect(html).toContain('<p class="sb-script-character">MARIA</p>');
    expect(html).toContain('<p class="sb-script-dialogue">Olá.</p>');
  });

  it('strips force-scene leading dot', () => {
    const html = fountainToHtml('.ENCONTRO');
    expect(html).toBe('<p class="sb-script-scene">ENCONTRO</p>');
  });

  it('escapes HTML special characters', () => {
    const html = fountainToHtml('<script>alert("x")</script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('renders "# Capítulo" as section heading and strips the prefix', () => {
    const html = fountainToHtml('# Capítulo 1');
    expect(html).toBe('<p class="sb-script-section">Capítulo 1</p>');
  });
});

describe('proseToScript — list handling', () => {
  it('splits bulletList items into one block per item', () => {
    const json = {
      type: 'doc',
      content: [
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Item A' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Item B' }] }],
            },
          ],
        },
      ],
    };
    const blocks = proseToScript(json);
    expect(blocks).toEqual<ScriptBlock[]>([
      { type: 'action', text: 'Item A' },
      { type: 'action', text: 'Item B' },
    ]);
  });

  it('treats CAPS list items as character cues (one per item)', () => {
    const json = {
      type: 'doc',
      content: [
        {
          type: 'orderedList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'MARIA' }] }],
            },
          ],
        },
      ],
    };
    const blocks = proseToScript(json);
    expect(blocks).toEqual<ScriptBlock[]>([{ type: 'character', text: 'MARIA' }]);
  });
});

describe('proseMirrorToPlainText', () => {
  it('emits one dash-prefixed line per list item', () => {
    const json = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Intro:' }] },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'A' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'B' }] }],
            },
          ],
        },
      ],
    };
    expect(proseMirrorToPlainText(json)).toBe('Intro:\n- A\n- B');
  });

  it('returns empty for non-object input', () => {
    expect(proseMirrorToPlainText(null)).toBe('');
    expect(proseMirrorToPlainText(undefined)).toBe('');
  });
});

describe('escapeHtml (exported)', () => {
  it('escapes &, <, >, ", and \'', () => {
    expect(escapeHtml(`a & b < c > "d" 'e'`)).toBe(
      'a &amp; b &lt; c &gt; &quot;d&quot; &#39;e&#39;',
    );
  });
});
