import { Fragment, type ReactNode } from 'react';
import type { Block, Inline } from './parse';
import { shotUrl } from './index';

// Draws an article's blocks (parse.ts) as React elements: no HTML is ever read from the text. A picture opens larger on
// a click; a doc: link opens the article, an app: link the page it names, a web link a new tab.

export interface DocLinks {
  lang: 'fr' | 'en';
  openDoc: (id: string) => void;
  openApp: (room: string, tab: string | null) => void;
  zoom: (src: string, alt: string) => void;
}

function Text({ parts, links }: { parts: Inline[]; links: DocLinks }) {
  return (
    <>
      {parts.map((p, i) => {
        switch (p.t) {
          case 'text': return <Fragment key={i}>{p.v}</Fragment>;
          case 'b': return <strong key={i}><Text parts={p.c} links={links} /></strong>;
          case 'i': return <em key={i}><Text parts={p.c} links={links} /></em>;
          case 'code': return <code key={i}>{p.v}</code>;
          case 'kbd': return <kbd key={i}>{p.v}</kbd>;
          case 'link': {
            const inner = <Text parts={p.c} links={links} />;
            if (p.kind === 'web') return <a key={i} href={p.href} target="_blank" rel="noopener noreferrer">{inner}</a>;
            const go = () => {
              if (p.kind === 'doc') links.openDoc(p.href);
              else {
                const [room, ...tab] = p.href.split('/');
                links.openApp(room, tab.length ? decodeURIComponent(tab.join('/')) : null);
              }
            };
            return <button key={i} type="button" className="doc-link" onClick={go}>{inner}</button>;
          }
        }
      })}
    </>
  );
}

export function DocBlocks({ blocks, links }: { blocks: Block[]; links: DocLinks }): ReactNode {
  return blocks.map((b, i) => {
    switch (b.t) {
      case 'h': return b.level === 2 ? <h2 key={i}><Text parts={b.text} links={links} /></h2> : <h3 key={i}><Text parts={b.text} links={links} /></h3>;
      case 'p': return <p key={i}><Text parts={b.text} links={links} /></p>;
      case 'hr': return <hr key={i} />;
      case 'shot': {
        const src = shotUrl(links.lang, b.id);
        return (
          <figure key={i} className={/(^|-)phone(-|$)/.test(b.id) ? 'doc-shot narrow' : 'doc-shot'}>{/* a phone's screen, at a phone's width */}
            <button type="button" onClick={() => links.zoom(src, b.alt)} aria-label={b.alt}>
              {/* eslint-disable-next-line @next/next/no-img-element -- our signed-in route's picture (next/image would fetch it without the cookie) */}
              <img src={src} alt={b.alt} loading="lazy" decoding="async" />
            </button>
            {b.alt && <figcaption>{b.alt}</figcaption>}
          </figure>
        );
      }
      case 'note':
        return (
          <aside key={i} className={`doc-note ${b.kind}`}>
            {b.title.length > 0 && <div className="doc-note-h"><Text parts={b.title} links={links} /></div>}
            <DocBlocks blocks={b.body} links={links} />
          </aside>
        );
      case 'table':
        return (
          <div key={i} className="doc-table">
            <table>
              <thead><tr>{b.head.map((c, j) => <th key={j}><Text parts={c} links={links} /></th>)}</tr></thead>
              <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}><Text parts={c} links={links} /></td>)}</tr>)}</tbody>
            </table>
          </div>
        );
      case 'list': {
        const items = b.items.map((it, j) => (
          <li key={j}>
            <div className="doc-li"><Text parts={it.text} links={links} /></div>
            {it.body.length > 0 && <DocBlocks blocks={it.body} links={links} />}
          </li>
        ));
        return b.ordered ? <ol key={i} className="doc-steps">{items}</ol> : <ul key={i}>{items}</ul>;
      }
    }
  });
}
