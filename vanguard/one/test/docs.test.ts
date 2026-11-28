import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { ARTICLES, PARTS, articleOfTab, docTab, fold, mayRead, type DocArticle } from '../docs/index';
import { docLinksOf, inline, parseDoc, plainText, shotsOf } from '../docs/parse';

const root = join(__dirname, '..', '..', '..', 'docs', 'user');

describe('the documentation reader (docs/parse.ts)', () => {
  it('reads the title, sections, paragraphs and steps with their pictures and notes', () => {
    const doc = parseDoc([
      '# Créer une facture',
      '',
      'Une facture se prépare en **brouillon**, puis se valide.',
      'La suite du paragraphe.',
      '',
      '## Étapes',
      '',
      '1. Ouvrez **Clients › Factures**.',
      '',
      '   ![La liste des factures](shot:sales-list)',
      '2. Cliquez [[Ctrl+K]] puis `411000`.',
      '   > [!tip] Bon à savoir',
      '   > Le numéro vient à la validation.',
      '3. Fini.',
      '',
      '- un point',
      '- un autre',
      '',
      '| Statut | Sens |',
      '|---|---|',
      '| Brouillon | modifiable |',
      '',
      '---',
    ].join('\n'));
    expect(doc.title).toBe('Créer une facture');
    expect(doc.blocks.map((b) => b.t)).toEqual(['p', 'h', 'list', 'list', 'table', 'hr']);
    const p = doc.blocks[0];
    expect(p.t === 'p' && p.text).toEqual([{ t: 'text', v: 'Une facture se prépare en ' }, { t: 'b', c: [{ t: 'text', v: 'brouillon' }] }, { t: 'text', v: ', puis se valide. La suite du paragraphe.' }]);
    const steps = doc.blocks[2];
    if (steps.t !== 'list') throw new Error('steps');
    expect(steps.ordered).toBe(true);
    expect(steps.items).toHaveLength(3);
    expect(steps.items[0].body).toEqual([{ t: 'shot', id: 'sales-list', alt: 'La liste des factures' }]);
    expect(steps.items[1].text).toEqual([{ t: 'text', v: 'Cliquez ' }, { t: 'kbd', v: 'Ctrl+K' }, { t: 'text', v: ' puis ' }, { t: 'code', v: '411000' }, { t: 'text', v: '.' }]);
    expect(steps.items[1].body[0]).toMatchObject({ t: 'note', kind: 'tip', title: [{ t: 'text', v: 'Bon à savoir' }] });
    const bullets = doc.blocks[3];
    expect(bullets.t === 'list' && !bullets.ordered && bullets.items.length).toBe(2);
    const table = doc.blocks[4];
    expect(table.t === 'table' && table.rows.length).toBe(1);
  });

  it('keeps only the links it knows: an article, a page of the app, a web address', () => {
    expect(inline('[x](doc:sales/new)')).toEqual([{ t: 'link', kind: 'doc', href: 'sales/new', c: [{ t: 'text', v: 'x' }] }]);
    expect(inline('[x](app:clients/invoices)')[0]).toMatchObject({ t: 'link', kind: 'app', href: 'clients/invoices' });
    expect(inline('[x](https://bumex.mr)')[0]).toMatchObject({ t: 'link', kind: 'web' });
    expect(inline('[x](javascript:alert(1))')).toEqual([{ t: 'text', v: 'x' }, { t: 'text', v: ')' }]);
    expect(inline('[x](http://bumex.mr)')).toEqual([{ t: 'text', v: 'x' }]);
    expect(inline('<img src=x onerror=alert(1)>')).toEqual([{ t: 'text', v: '<img src=x onerror=alert(1)>' }]);
  });

  it('reads italics without taking a lone star', () => {
    expect(inline('*important* et 2 * 3')).toEqual([{ t: 'i', c: [{ t: 'text', v: 'important' }] }, { t: 'text', v: ' et 2 * 3' }]);
  });

  it('gives the words, the pictures and the links of an article', () => {
    const text = '# T\n\nVoir [la facture](doc:sales/new).\n\n![A](shot:a-1)\n';
    expect(shotsOf(text)).toEqual(['a-1']);
    expect(docLinksOf(text)).toEqual(['sales/new']);
    expect(plainText(text)).toContain('la facture');
    expect(fold('Écritures à lettrer')).toBe('ecritures a lettrer');
  });
});

describe('who reads which article (docs/index.ts)', () => {
  const bank: DocArticle = { id: 'bank/import', no: '8.2', fr: 'Importer', en: 'Import', module: 'bank' };
  const access: DocArticle = { id: 'settings/permissions', no: '16.4', fr: 'Permissions', en: 'Permissions', access: 'permissions' };
  const open: DocArticle = { id: 'start/screen', no: '0.1', fr: 'Écran', en: 'Screen' };
  const staff = { admin: false, managesAccess: false, canOpen: (room: string) => room === 'missions' };
  it('shows a module’s articles to who may open it, the others to all, everything to an administrator', () => {
    expect(mayRead(open, staff)).toBe(true);
    expect(mayRead(bank, staff)).toBe(false);
    expect(mayRead(bank, { ...staff, canOpen: (r) => r === 'bank' })).toBe(true);
    expect(mayRead(access, staff)).toBe(false);
    expect(mayRead(access, { ...staff, managesAccess: true })).toBe(true);
    expect(mayRead(bank, { ...staff, admin: true })).toBe(true);
    expect(articleOfTab(docTab('bank/import'))).toBe('bank/import');
    expect(articleOfTab('bank/import')).toBe('bank/import');
  });
});

describe('the articles written (docs/user)', () => {
  const ids = new Set(ARTICLES.map((a) => a.id));
  it('are numbered once, each in a part', () => {
    expect(ids.size).toBe(ARTICLES.length);
    expect(new Set(ARTICLES.map((a) => a.no)).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) {
      const part = PARTS.find((p) => p.id === a.id.split('/')[0]);
      expect(part, a.id).toBeDefined();
      expect(a.no.startsWith(`${part!.no}.`), a.id).toBe(true);
    }
  });
  for (const lang of ['fr', 'en'] as const) {
    it(`exist in ${lang === 'fr' ? 'French' : 'English'}, with their title, their pictures and links that lead somewhere`, () => {
      for (const a of ARTICLES) {
        const file = join(root, lang, `${a.id}.md`);
        expect(existsSync(file), file).toBe(true);
        const text = readFileSync(file, 'utf8');
        expect(parseDoc(text).title, file).toBe(lang === 'fr' ? a.fr : a.en);
        for (const shot of shotsOf(text)) expect(existsSync(join(root, 'shots', lang, `${shot}.webp`)), `${file}: shot ${shot}`).toBe(true);
        for (const link of docLinksOf(text)) expect(ids.has(link), `${file}: link to ${link}`).toBe(true);
        if (lang === 'en') expect(text, `${file} reads English`).not.toMatch(/\b(les|des|une|cliquez|ouvrez)\b/i);
      }
    });
  }
  it('show the same pictures in both languages', () => {
    for (const a of ARTICLES) {
      const fr = shotsOf(readFileSync(join(root, 'fr', `${a.id}.md`), 'utf8'));
      const en = shotsOf(readFileSync(join(root, 'en', `${a.id}.md`), 'utf8'));
      expect(en, a.id).toEqual(fr);
    }
  });
});
