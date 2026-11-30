import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { Icon } from '../ui/common';
import { refreshPage, usePageUpdatedAt } from './cache';
import { articleFor, docTab, mayRead } from './docs/index';
import { useDocReader } from './docs/reader';
import { useScreen } from './screen';
import { useSay } from './say';
import { useShownTab } from './room-tab';
import { ago } from './ticket-history';

// "?" before ↻ (2026-11-30): the Documentation's article on the page shown, the room and the tab it shows (one/room-tab.ts
// useShownTab; docs/index.ts articleFor). None in the Documentation itself, nor where no article describes the page or
// the person may not read it (the Documentation's own rule, docs/reader.ts). The article is a tab of the Documentation
// ("doc:<id>"), so Back returns to the page.
function PageHelp() {
  const say = useSay();
  const { phone } = useScreen();
  const room = useStore((s) => s.ui.room) ?? (phone ? 'myday' : 'overview'); // the room shown (ui/Rooms.tsx FlatLayout)
  const tab = useShownTab(room);
  const reader = useDocReader();
  const openRoom = useStore((s) => s.openRoom);
  const article = articleFor(room, tab);
  if (!article || !mayRead(article, reader)) return null;
  const label = say('Aide sur cette page', 'Help on this page');
  return (
    <button type="button" className="btn sm ghost pg-help-btn" onClick={() => openRoom('docs', docTab(article.id))} aria-label={label} title={label}>
      <Icon name="help" size={16} />
    </button>
  );
}

// ↻ at the right of a page's header (asked on 2026-11-22): what the page shows read again from the server, without
// reloading the app, what it showed kept meanwhile (one/cache.ts refreshPage), and when it was last read. A second
// press while it reads does nothing; a failure says so and keeps what was shown.
export function PageRefresh() {
  const say = useSay();
  const toast = useStore((s) => s.toast);
  const { at, busy } = usePageUpdatedAt();
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  // "il y a 2 minutes" moves on by itself
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);

  const click = async () => {
    if (running) return;
    setRunning(true);
    try {
      const { ok } = await refreshPage();
      if (!ok) toast('error', say('Actualisation impossible : serveur injoignable. La page montre ce qui a été lu en dernier.', 'Could not refresh: server unreachable. The page shows what was read last.'));
    } finally {
      setRunning(false);
      setNow(Date.now());
    }
  };

  const when = at ? ago(new Date(at).toISOString(), Math.max(now, at), say) : '';
  const label = say('Actualiser', 'Refresh');
  return (
    <div className="pg-refresh">
      {when && <span className="small muted pg-refresh-at" title={new Date(at).toLocaleString()}>{say(`Mis à jour ${when}`, `Updated ${when}`)}</span>}
      <PageHelp />
      <button type="button" className={`btn sm ghost pg-refresh-btn ${running || busy ? 'spinning' : ''}`} onClick={click} disabled={running} aria-busy={running || busy} aria-label={label} title={label}>
        <Icon name="refresh" size={16} />
      </button>
    </div>
  );
}
