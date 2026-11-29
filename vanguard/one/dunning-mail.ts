// [bumex-one] The reminder e-mail (Clients › Relances, 2026-11-29): "Envoyer" recorded a reminder and sent nothing. It
// now opens the person's mail with the message ready (mailto:) — to the client's e-mail (its card), in the invoice's
// language, at the level the lateness calls for (lib/erp/engine/sales.ts, dunningLevelFor): the amount still owed, the
// due date, the days late and the invoice's link (its public page, app/i/[token]). The reminder itself (its day, its
// level) is recorded by the engine (sendDunning). Pure: no store, no React.

export type DunningMailInput = {
  lang: 'fr' | 'en';
  level: number; // 1 friendly reminder, 2 formal notice, 3 before litigation
  to?: string; // the client's e-mail (one or more, separated by commas or semicolons)
  entity: string; // who signs
  number: string;
  date: string; // ISO
  dueDate: string; // ISO
  open: number; // still owed, in the invoice's currency
  currency: string;
  daysOverdue: number;
  link?: string; // the invoice's page
};

export type DunningMail = { subject: string; body: string; to: string[]; href?: string };

const dmy = (iso: string) => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };

function amount(x: number, lang: 'fr' | 'en'): string {
  const [i, f] = Math.abs(x).toFixed(2).split('.');
  const grouped = i.replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'fr' ? ' ' : ',');
  return `${x < 0 ? '-' : ''}${grouped}${lang === 'fr' ? ',' : '.'}${f}`;
}

// the addresses written on the card: each one that looks like an e-mail
export function mailAddresses(text?: string): string[] {
  return (text ?? '').split(/[\s,;]+/).map((a) => a.trim()).filter((a) => /^[^@\s?&#/]+@[^@\s?&#/]+\.[^@\s?&#/]+$/.test(a));
}

export function dunningMail(i: DunningMailInput): DunningMail {
  const fr = i.lang === 'fr';
  const due = `${amount(i.open, i.lang)} ${i.currency}`;
  const level = Math.min(3, Math.max(1, Math.round(i.level)));
  const subject = fr
    ? [`Rappel : facture ${i.number} échue le ${dmy(i.dueDate)}`, `Mise en demeure : facture ${i.number} impayée`, `Dernier avis avant contentieux : facture ${i.number}`][level - 1]
    : [`Reminder: invoice ${i.number} due on ${dmy(i.dueDate)}`, `Formal notice: invoice ${i.number} unpaid`, `Final notice before legal action: invoice ${i.number}`][level - 1];
  const facts = fr
    ? `la facture ${i.number} du ${dmy(i.date)}, échue le ${dmy(i.dueDate)}`
    : `invoice ${i.number} of ${dmy(i.date)}, due on ${dmy(i.dueDate)}`;
  const link = i.link ? (fr ? `La facture : ${i.link}` : `The invoice: ${i.link}`) : '';
  const paragraphs = fr
    ? [
        'Bonjour,',
        level === 1
          ? `Sauf erreur ou omission de notre part, ${facts}, n'est pas encore réglée : il reste ${due} à payer (${i.daysOverdue} jours de retard).`
          : `Malgré nos rappels, ${facts}, reste impayée : ${due} sont dus depuis ${i.daysOverdue} jours.`,
        level === 2 ? 'Nous vous mettons en demeure de régler cette somme sous huit jours à compter de ce message.' : level === 3 ? 'Sans règlement de votre part, ce dossier sera transmis à notre conseil pour un recouvrement contentieux.' : '',
        link,
        'Si votre règlement est déjà parti, merci de ne pas tenir compte de ce message et de nous en indiquer la référence.',
        `Cordialement,\n${i.entity}`,
      ]
    : [
        'Hello,',
        level === 1
          ? `Unless we are mistaken, ${facts}, has not been paid yet: ${due} remain to be paid (${i.daysOverdue} days overdue).`
          : `Despite our reminders, ${facts}, remains unpaid: ${due} have been due for ${i.daysOverdue} days.`,
        level === 2 ? 'We formally request payment of this amount within eight days of this message.' : level === 3 ? 'Without payment from you, this matter will be handed over to our counsel for legal recovery.' : '',
        link,
        'If your payment is already on its way, please disregard this message and send us its reference.',
        `Kind regards,\n${i.entity}`,
      ];
  const body = paragraphs.filter(Boolean).join('\n\n');
  const to = mailAddresses(i.to);
  const enc = (text: string) => encodeURIComponent(text.replace(/\r?\n/g, '\r\n'));
  return { subject, body, to, href: to.length ? `mailto:${to.join(',')}?subject=${enc(subject)}&body=${enc(body)}` : undefined };
}
