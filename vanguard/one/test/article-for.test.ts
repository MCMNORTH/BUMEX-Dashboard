import { describe, expect, it } from 'vitest';

import { ARTICLES, articleFor, mayRead, type DocArticle } from '../docs/index';

// The room header's "?" (one/PageRefresh.tsx, 2026-11-30): which article a room and the tab it shows open.
const idFor = (room: Parameters<typeof articleFor>[0], tab?: string | null) => articleFor(room, tab ?? null)?.id ?? null;

describe('the article of a page (docs/index.ts articleFor)', () => {
  it('takes the article written for the room and its tab', () => {
    expect(idFor('bank', 'loans')).toBe('bank/loans');
    expect(idFor('accounting', 'closing')).toBe('accounting/closing'); // before the revaluation, which shares the tab
    expect(idFor('clients', 'credits')).toBe('sales/credit-notes'); // finding 77: the credit notes have their own tab
    expect(idFor('settings', 'rates')).toBe('accounting/rates');
    expect(idFor('settings', 'deletions')).toBe('start/deleting');
  });

  it('opens the Reports, the holding and the Settings articles', () => {
    expect(idFor('reports', 'finance')).toBe('reports/cards');
    expect(idFor('reports', 'activity')).toBe('reports/activity');
    expect(idFor('reports', 'archive')).toBe('reports/archive');
    expect(idFor('penthouse', 'board')).toBe('reports/holding');
    expect(idFor('penthouse', 'ic')).toBe('reports/holding');
    expect(idFor('penthouse', null)).toBe('reports/holding');
    expect(idFor('settings', 'general')).toBe('settings/general');
    expect(idFor('settings', 'account')).toBe('settings/account'); // the primary one; the e-mails share the tab
    expect(idFor('settings', 'access')).toBe('settings/permissions');
    expect(idFor('settings', 'history')).toBe('settings/history');
  });

  it('takes the article that covers a tab with no article of its own', () => {
    expect(idFor('missions', 'availability')).toBe('missions/planning');
    expect(idFor('clients', 'dunning')).toBe('sales/aging');
    expect(idFor('suppliers', 'payables')).toBe('suppliers/pay');
    expect(idFor('accounting', 'gl')).toBe('accounting/ledger');
    expect(idFor('assets', 'sheet')).toBe('assets/sheet');
    expect(idFor('hr', 'sheet')).toBe('hr/employees');
    expect(idFor('hr', 'headcount')).toBe('hr/statements');
    expect(idFor('tax', 'rules')).toBe('tax/codes');
  });

  it('takes the article of a detail page', () => {
    expect(idFor('missions', 'mission:p1')).toBe('missions/page');
    expect(idFor('clients', 'client:c1')).toBe('clients/page');
    expect(idFor('clients', 'contract:k1')).toBe('clients/contracts');
    expect(idFor('tasks', 'ticket:t1')).toBe('tasks/ticket');
    expect(idFor('mywork', 'ticket:t1')).toBe('tasks/ticket');
    expect(idFor('tasks', 'board:m1')).toBe('tasks/board');
    expect(idFor('hr', 'person:u1')).toBe('hr/people');
    expect(idFor('overview', 'person:u1')).toBe('start/overview');
  });

  it("takes the tab's head, then the room's article without a tab", () => {
    expect(idFor('time', 'team:2026-11-23:u1')).toBe('time/review');
    expect(idFor('time', 'mine:2026-11-23')).toBe('time/log');
    expect(idFor('time', 'mine')).toBe('time/log');
    expect(idFor('tasks', 'board')).toBe('tasks/board'); // the primary one of the room
    expect(idFor('tasks', 'list')).toBe('tasks/list');
    expect(idFor('tasks', 'rules')).toBe('tasks/workflow');
    expect(idFor('archives', 'boxes')).toBe('archives/rack');
    expect(idFor('archives', 'documents')).toBe('archives/documents');
    expect(idFor('overview', null)).toBe('start/overview');
    expect(idFor('inbox', null)).toBe('start/notifications');
    expect(idFor('mywork', 'list')).toBe('day/mywork');
    expect(idFor('myday', null)).toBe('day/myday');
  });

  it('has none for the Documentation, no room, or a room no article describes', () => {
    expect(idFor('docs', 'doc:bank/loans')).toBeNull();
    expect(idFor(null, null)).toBeNull();
    expect(idFor('reports', null)).toBeNull(); // the room always says its part (one/room-tab.ts useShowTab)
    expect(idFor('bank', 'nothing')).toBeNull();
  });

  it('leaves to the reader rule who sees it', () => {
    const staff = { admin: false, managesAccess: false, canOpen: () => false };
    expect(mayRead(articleFor('settings', 'access')!, staff)).toBe(false);
    expect(mayRead(articleFor('settings', 'access')!, { ...staff, managesAccess: true })).toBe(true);
    expect(mayRead(articleFor('penthouse', 'board')!, staff)).toBe(false);
    expect(mayRead(articleFor('penthouse', 'board')!, { ...staff, canOpen: (r) => r === 'penthouse' })).toBe(true);
    expect(mayRead(articleFor('settings', 'history')!, staff)).toBe(true);
  });

  it('every tab an article names or covers leads back to an article of its room', () => {
    for (const a of ARTICLES as DocArticle[]) {
      if (!a.room) continue;
      for (const tab of [a.tab, ...(a.also ?? [])]) if (tab) expect(articleFor(a.room, tab)?.room, `${a.id} ${tab}`).toBe(a.room);
    }
    expect(ARTICLES.filter((a) => a.room === 'settings' && a.tab === 'account' && a.primary).map((a) => a.id)).toEqual(['settings/account']);
  });
});
