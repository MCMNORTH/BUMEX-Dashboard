import { useEffect, useMemo, useRef, useState } from 'react';
import { canOpenRoom, canUseModule } from '@bumex/domain';
import { ROOM_KEYS, type Room } from '../i18n';
import { MODULE_ONLY, useStore } from '../store';
import { Icon } from '../ui/common';
import { useBackLayer } from './back';
import { useModal } from './modal';
import { useSay } from './say';
import { Loading, SkLines } from './skeleton';
import { ARTICLES, PARTS, articleOfTab, articleUrl, docTab, fold, mayRead, type DocArticle } from './docs/index';
import { parseDoc, plainText } from './docs/parse';
import { DocBlocks, type DocLinks } from './docs/render';

// [bumex-one] Documentation (asked on 2026-11-28), at the bottom of the rail beside the settings: the user guide, in the
// person's language, each article with its screenshots. Only the articles of the modules the person may open on a floor
// they see (the permissions article to who changes access; everything to an administrator), the search too. An
// article is the room's tab "doc:<part>/<slug>", so a link opens it and Back returns to the one before.

const texts = new Map<string, Promise<string>>(); // "<lang>/<id>" → its text, read once per visit of the app

function readArticle(lang: 'fr' | 'en', id: string): Promise<string> {
  const key = `${lang}/${id}`;
  let text = texts.get(key);
  if (!text) {
    text = fetch(articleUrl(lang, id), { credentials: 'same-origin' }).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.text();
    });
    text.catch(() => texts.delete(key)); // tried again next time
    texts.set(key, text);
  }
  return text;
}

const KNOWN_ROOMS: readonly string[] = [...ROOM_KEYS, ...MODULE_ONLY];
// the rooms a module opens; the others (overview, my day, my work, tasks, time, notifications, reports, settings) are everyone's
const GATED = new Set<string>([...ROOM_KEYS, 'archives', 'penthouse']);
const partOf = (a: DocArticle) => a.id.split('/')[0];

export function DocsRoom({ entityId, initialTab }: { entityId: string; initialTab?: string | null }) {
  const { state, ui, setUi, openRoom } = useStore();
  const say = useSay();
  const lang = ui.lang;
  const visible = useMemo(() => {
    const reader = {
      admin: state.session.role === 'admin',
      managesAccess: state.session.managesAccess === true,
      // the HR room opens to whoever sees a floor (its People tab): an HR article needs the HR module itself
      canOpen: (room: string) => (room === 'hr' ? canUseModule(state, 'hr') : state.entities.some((e) => canOpenRoom(state, e.id, room))),
    };
    return ARTICLES.filter((a) => mayRead(a, reader));
  }, [state]);
  const wanted = articleOfTab(initialTab);
  const article = visible.find((a) => a.id === wanted) ?? visible[0];
  const mayOpen = (room: string) => KNOWN_ROOMS.includes(room) && (!GATED.has(room) || canOpenRoom(state, entityId, room));

  const [menu, setMenu] = useState(false); // a phone or a tablet: the contents instead of the article
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const show = (id: string) => {
    setMenu(false);
    setUi({ tab: docTab(id) });
  };
  useEffect(() => { top.current?.closest('.page-main')?.scrollTo({ top: 0 }); }, [article?.id]);

  // the article's text, in the person's language
  const key = article ? `${lang}/${article.id}` : '';
  const [loaded, setLoaded] = useState<{ key: string; text?: string; failed?: boolean } | null>(null);
  useEffect(() => {
    if (!article) return;
    let live = true;
    readArticle(lang, article.id).then(
      (text) => { if (live) setLoaded({ key: `${lang}/${article.id}`, text }); },
      () => { if (live) setLoaded({ key: `${lang}/${article.id}`, failed: true }); },
    );
    return () => { live = false; };
  }, [lang, article]);
  const current = loaded?.key === key ? loaded : null;
  const doc = useMemo(() => (current?.text ? parseDoc(current.text) : null), [current]);

  // the search: titles and key words at once, the articles' text from 3 letters (read then, once)
  const [q, setQ] = useState('');
  const words = fold(q.trim()).split(/\s+/).filter(Boolean);
  const deep = words.join('').length >= 3;
  const [full, setFull] = useState<{ lang: string; text: Record<string, string> } | null>(null);
  useEffect(() => {
    if (!deep) return;
    let live = true;
    void Promise.all(visible.map((a) => readArticle(lang, a.id).then((t) => [a.id, fold(plainText(t))] as const, () => [a.id, ''] as const))).then((pairs) => {
      if (live) setFull({ lang, text: Object.fromEntries(pairs) });
    });
    return () => { live = false; };
  }, [deep, lang, visible]);
  const results = words.length
    ? visible
        .map((a) => {
          const head = fold(`${a.no} ${a.fr} ${a.en} ${a.keywords ?? ''}`);
          const rank = words.every((w) => head.includes(w)) ? 0 : full?.lang === lang && words.every((w) => (full.text[a.id] ?? '').includes(w)) ? 1 : 2;
          return { a, rank };
        })
        .filter((r) => r.rank < 2)
        .sort((x, y) => x.rank - y.rank)
        .map((r) => r.a)
    : null;

  const links: DocLinks = {
    lang,
    openDoc: (id) => { if (visible.some((a) => a.id === id)) show(id); },
    openApp: (room, tab) => { if (mayOpen(room)) openRoom(room as Room, tab); },
    zoom: (src, alt) => setZoom({ src, alt }),
  };

  const at = article ? visible.indexOf(article) : -1;
  const prev = at > 0 ? visible[at - 1] : null;
  const next = at >= 0 && at < visible.length - 1 ? visible[at + 1] : null;
  const part = article ? PARTS.find((p) => p.id === partOf(article)) : undefined;

  return (
    <>
      <div className="sheet-head" ref={top}>
        <h1>{say('Documentation', 'Documentation')}</h1>
        <button className="btn doc-menu-btn" onClick={() => setMenu(!menu)} aria-expanded={menu}><Icon name="menu" size={16} /> {say('Sommaire', 'Contents')}</button>
      </div>
      <div className="sheet-body">
        <div className={`docs ${menu ? 'menu-open' : ''}`}>
          <nav className="doc-nav" aria-label={say('Sommaire de la documentation', 'Documentation contents')}>
            <div className="doc-search">
              <Icon name="search" size={16} />
              <input className="in" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={say('Rechercher dans la documentation', 'Search the documentation')} aria-label={say('Rechercher dans la documentation', 'Search the documentation')} />
            </div>
            {results ? (
              results.length ? <ul className="doc-list">{results.map((a) => <NavItem key={a.id} a={a} on={a.id === article?.id} onPick={show} />)}</ul> : <div className="small muted doc-none">{deep && full?.lang !== lang ? say('Recherche…', 'Searching…') : say('Aucun article ne correspond.', 'No article matches.')}</div>
            ) : (
              PARTS.filter((p) => visible.some((a) => partOf(a) === p.id)).map((p) => (
                <div key={p.id} className="doc-part">
                  <div className="doc-part-h">{p.no} · {say(p.fr, p.en)}</div>
                  <ul className="doc-list">{visible.filter((a) => partOf(a) === p.id).map((a) => <NavItem key={a.id} a={a} on={a.id === article?.id} onPick={show} />)}</ul>
                </div>
              ))
            )}
          </nav>
          <article className="doc card">
            {!article ? (
              <p className="muted">{say("Aucun article n'est encore écrit pour vos modules.", 'No article is written for your modules yet.')}</p>
            ) : (
              <>
                <div className="doc-crumb small muted">{article.no} · {part ? say(part.fr, part.en) : ''}</div>
                <div className="doc-head">
                  <h1>{doc?.title || say(article.fr, article.en)}</h1>
                  {article.room && mayOpen(article.room) && (
                    <button className="btn" onClick={() => openRoom(article.room!, article.tab ?? null)}>
                      <Icon name="open" size={16} /> {say('Ouvrir dans Vanguard', 'Open in Vanguard')}
                    </button>
                  )}
                </div>
                {current?.failed ? (
                  <div className="banner warn" role="alert">{say("L'article n'a pas pu être lu. Réessayez dans un instant.", 'The article could not be read. Try again in a moment.')}</div>
                ) : doc ? (
                  <div className="doc-body"><DocBlocks blocks={doc.blocks} links={links} /></div>
                ) : (
                  <Loading><SkLines n={10} /></Loading>
                )}
                <div className="doc-pager">
                  {prev ? <button className="btn ghost" onClick={() => show(prev.id)}><Icon name="chevronLeft" size={16} /> <span><small>{say('Précédent', 'Previous')}</small>{prev.no} {say(prev.fr, prev.en)}</span></button> : <span />}
                  {next && <button className="btn ghost next" onClick={() => show(next.id)}><span><small>{say('Suivant', 'Next')}</small>{next.no} {say(next.fr, next.en)}</span> <Icon name="chevronRight" size={16} /></button>}
                </div>
              </>
            )}
          </article>
        </div>
      </div>
      {zoom && <Zoom src={zoom.src} alt={zoom.alt} onClose={() => setZoom(null)} />}
    </>
  );
}

function NavItem({ a, on, onPick }: { a: DocArticle; on: boolean; onPick: (id: string) => void }) {
  const say = useSay();
  return (
    <li>
      <button type="button" className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} onClick={() => onPick(a.id)}>
        <span className="no">{a.no}</span><span>{say(a.fr, a.en)}</span>
      </button>
    </li>
  );
}

// a picture at its full size, over the page; a click, Escape or Back closes it
function Zoom({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const say = useSay();
  useModal(box, onClose);
  useBackLayer(true, onClose);
  return (
    <div className="doc-zoom" ref={box} role="dialog" aria-modal="true" aria-label={alt || say('Capture', 'Screenshot')} onClick={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element -- our signed-in route's picture (next/image would fetch it without the cookie) */}
      <img src={src} alt={alt} />
      <button className="btn" onClick={onClose} aria-label={say('Fermer', 'Close')}><Icon name="close" size={18} /></button>
    </div>
  );
}
