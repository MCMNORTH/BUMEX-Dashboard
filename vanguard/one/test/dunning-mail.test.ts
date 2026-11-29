import { describe, expect, it } from 'vitest';

import { dunningMail, mailAddresses } from '../dunning-mail';

// [bumex-one] The reminder e-mail (Clients › Relances, 2026-11-29): in the invoice's language, the amount still owed, the
// due date and the invoice's link; a mailto: to the client's e-mail, none without one.
const base = { entity: 'BUMEX Audit', number: 'IN2606-0007', date: '2026-06-01', dueDate: '2026-07-01', open: 1234567.5, currency: 'MRU', daysOverdue: 100, link: 'https://erp.bumex.mr/i/abc?lang=fr' };

describe('the reminder e-mail', () => {
  it('in French, level 1: the amount, the due date, the days late, the link', () => {
    const m = dunningMail({ ...base, lang: 'fr', level: 1, to: 'compta@client.mr' });
    expect(m.subject).toBe('Rappel : facture IN2606-0007 échue le 01/07/2026');
    expect(m.body).toContain('il reste 1 234 567,50 MRU à payer (100 jours de retard)');
    expect(m.body).toContain('la facture IN2606-0007 du 01/06/2026, échue le 01/07/2026');
    expect(m.body).toContain('La facture : https://erp.bumex.mr/i/abc?lang=fr');
    expect(m.body.endsWith('Cordialement,\nBUMEX Audit')).toBe(true);
    expect(m.href!.startsWith('mailto:compta@client.mr?subject=Rappel%20%3A%20facture%20IN2606-0007')).toBe(true);
    expect(decodeURIComponent(m.href!.split('&body=')[1])).toBe(m.body.replace(/\n/g, '\r\n'));
  });

  it('in English, levels 2 and 3 say more', () => {
    const two = dunningMail({ ...base, lang: 'en', level: 2, to: 'ap@client.com' });
    expect(two.subject).toBe('Formal notice: invoice IN2606-0007 unpaid');
    expect(two.body).toContain('1,234,567.50 MRU have been due for 100 days');
    expect(two.body).toContain('within eight days');
    const three = dunningMail({ ...base, lang: 'en', level: 3, to: 'ap@client.com' });
    expect(three.subject).toBe('Final notice before legal action: invoice IN2606-0007');
    expect(three.body).toContain('handed over to our counsel');
  });

  it('no e-mail on the card: no mailto; several: all of them; no link: no line for it', () => {
    expect(dunningMail({ ...base, lang: 'fr', level: 1 }).href).toBeUndefined();
    expect(dunningMail({ ...base, lang: 'fr', level: 1, to: 'pas une adresse' }).href).toBeUndefined();
    expect(mailAddresses('a@x.mr; b@y.com, c')).toEqual(['a@x.mr', 'b@y.com']);
    expect(dunningMail({ ...base, lang: 'fr', level: 1, to: 'a@x.mr; b@y.com' }).href!.startsWith('mailto:a@x.mr,b@y.com?')).toBe(true);
    expect(dunningMail({ ...base, lang: 'fr', level: 1, link: undefined }).body).not.toContain('La facture :');
  });
});
