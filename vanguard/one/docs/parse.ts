// The documentation's articles are Markdown we write ourselves (docs/user/<lang>/…), read into blocks here and drawn by
// render.tsx: no HTML ever, only what is listed below. The comments' Markdown (one/markdown.tsx) stays the stricter one.
//
//   # Title                         the article's title (the first line)
//   ## Section / ### Sub-section
//   a paragraph, its lines joined
//   - an item  /  1. a step         a step's indented lines are its body (a picture, a note, a sub-list…)
//   ![What it shows](shot:<id>)     a screenshot, alone on its line: docs/user/shots/<lang>/<id>.webp
//   > [!tip] Good to know           a note (note, tip, warn); its lines start with ">"
//   | a | b |  then  |---|---|      a table
//   ---                             a rule
// Inline: **bold**, *italic*, `code`, [[Ctrl+K]] (a key), [text](doc:<part>/<slug>), [text](app:<room>/<tab>),
// [text](https://…).

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'b' | 'i'; c: Inline[] }
  | { t: 'code' | 'kbd'; v: string }
  | { t: 'link'; kind: 'doc' | 'app' | 'web'; href: string; c: Inline[] };

export type NoteKind = 'note' | 'tip' | 'warn';

export type Block =
  | { t: 'h'; level: 2 | 3; text: Inline[] }
  | { t: 'p'; text: Inline[] }
  | { t: 'list'; ordered: boolean; items: { text: Inline[]; body: Block[] }[] }
  | { t: 'shot'; id: string; alt: string }
  | { t: 'note'; kind: NoteKind; title: Inline[]; body: Block[] }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { t: 'hr' };

export interface Doc { title: string; blocks: Block[] }

const INLINE = /\*\*(.+?)\*\*|\*([^*\s](?:[^*]*?[^*\s])?)\*|`([^`]+)`|\[\[([^\]]+)\]\]|\[([^\]]+)\]\(([^)\s]+)\)/;

function link(text: string, href: string): Inline {
  const c = inline(text);
  if (/^doc:[a-z0-9-]+\/[a-z0-9-]+$/.test(href)) return { t: 'link', kind: 'doc', href: href.slice(4), c };
  if (/^app:[a-z]+(\/[^\s]*)?$/.test(href)) return { t: 'link', kind: 'app', href: href.slice(4), c };
  if (/^https:\/\/[^\s]+$/.test(href)) return { t: 'link', kind: 'web', href, c };
  return { t: 'text', v: text }; // anything else is its words only
}

export function inline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    const m = INLINE.exec(rest);
    if (!m) { out.push({ t: 'text', v: rest }); break; }
    if (m.index) out.push({ t: 'text', v: rest.slice(0, m.index) });
    if (m[1] !== undefined) out.push({ t: 'b', c: inline(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 'i', c: inline(m[2]) });
    else if (m[3] !== undefined) out.push({ t: 'code', v: m[3] });
    else if (m[4] !== undefined) out.push({ t: 'kbd', v: m[4] });
    else out.push(link(m[5], m[6]));
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}

const HEADING = /^(#{1,3})\s+(.*)$/;
const ITEM = /^([-*]|\d+[.)])\s+(.*)$/;
const SHOT = /^!\[([^\]]*)\]\(shot:([a-z0-9-]+)\)\s*$/;
const NOTE = /^\[!(note|tip|warn)\]\s*(.*)$/;
const RULE = /^-{3,}\s*$/;
const ROW = /^\|.*\|\s*$/;
const SEPARATOR = /^\|(\s*:?-{3,}:?\s*\|)+\s*$/;

const indent = (line: string) => line.length - line.trimStart().length;
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
const starts = (line: string, next: string | undefined) =>
  HEADING.test(line) || ITEM.test(line) || SHOT.test(line.trim()) || line.startsWith('>') || RULE.test(line) || (ROW.test(line) && next !== undefined && SEPARATOR.test(next));

function blocks(lines: string[]): Block[] {
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = HEADING.exec(line);
    if (h) {
      out.push({ t: 'h', level: h[1].length <= 2 ? 2 : 3, text: inline(h[2].trim()) });
      i++;
      continue;
    }
    const shot = SHOT.exec(line.trim());
    if (shot) {
      out.push({ t: 'shot', alt: shot[1], id: shot[2] });
      i++;
      continue;
    }
    if (RULE.test(line)) { out.push({ t: 'hr' }); i++; continue; }
    if (line.startsWith('>')) {
      const quoted: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) quoted.push(lines[i++].replace(/^>\s?/, ''));
      const head = NOTE.exec(quoted[0] ?? '');
      out.push({ t: 'note', kind: (head?.[1] as NoteKind) ?? 'note', title: head ? inline(head[2]) : [], body: blocks(head ? quoted.slice(1) : quoted) });
      continue;
    }
    if (ROW.test(line) && SEPARATOR.test(lines[i + 1] ?? '')) {
      const head = cells(line);
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && ROW.test(lines[i])) rows.push(cells(lines[i++]));
      out.push({ t: 'table', head, rows });
      continue;
    }
    const item = ITEM.exec(line);
    if (item) {
      const ordered = /\d/.test(item[1]);
      const items: { text: Inline[]; body: Block[] }[] = [];
      while (i < lines.length) {
        const m = ITEM.exec(lines[i]);
        if (!m || /\d/.test(m[1]) !== ordered) break;
        let text = m[2];
        i++;
        // its lazy lines (not indented, right under it) continue its text
        while (i < lines.length && lines[i].trim() && indent(lines[i]) === 0 && !starts(lines[i], lines[i + 1])) text += ` ${lines[i++].trim()}`;
        // then its body: the indented lines and the blank ones between them
        const body: string[] = [];
        while (i < lines.length && (!lines[i].trim() || indent(lines[i]) >= 2)) {
          if (!lines[i].trim()) {
            let j = i;
            while (j < lines.length && !lines[j].trim()) j++;
            if (j >= lines.length || indent(lines[j]) < 2) break;
          }
          body.push(lines[i++]);
        }
        const cut = Math.min(...body.filter((l) => l.trim()).map(indent), Infinity);
        items.push({ text: inline(text.trim()), body: blocks(body.map((l) => l.slice(Number.isFinite(cut) ? cut : 0))) });
        // a blank line between two items keeps the list going
        let j = i;
        while (j < lines.length && !lines[j].trim()) j++;
        const next = j < lines.length ? ITEM.exec(lines[j]) : null;
        if (!next || /\d/.test(next[1]) !== ordered) break;
        i = j;
      }
      out.push({ t: 'list', ordered, items });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && (para.length === 0 || !starts(lines[i], lines[i + 1]))) para.push(lines[i++].trim());
    out.push({ t: 'p', text: inline(para.join(' ')) });
  }
  return out;
}

/** An article: its title (the first "# " line) and its blocks. */
export function parseDoc(source: string): Doc {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const first = lines.findIndex((l) => l.trim());
  const title = first >= 0 && /^#\s/.test(lines[first]) ? lines[first].replace(/^#\s+/, '').trim() : '';
  return { title, blocks: blocks(title ? lines.slice(first + 1) : lines) };
}

/** The words of an article, for the search. */
export function plainText(source: string): string {
  return source.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[#>*`|[\]]/g, ' ').replace(/\s+/g, ' ');
}

/** The pictures an article uses (its shots must exist: docs.test.ts). */
export function shotsOf(source: string): string[] {
  return [...source.matchAll(/!\[[^\]]*\]\(shot:([a-z0-9-]+)\)/g)].map((m) => m[1]);
}

/** The articles it links to. */
export function docLinksOf(source: string): string[] {
  return [...source.matchAll(/\]\(doc:([a-z0-9-]+\/[a-z0-9-]+)\)/g)].map((m) => m[1]);
}
