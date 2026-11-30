import { describe, expect, it } from 'vitest';
import { reasonLabel, reasonNote } from '../mail-reason';

const fr = (a: string) => a;
const en = (_: string, b: string) => b;

// Settings › My account › E-mails → tickets (2026-11-30, findings 57 and 58)
describe("an e-mail's reason for people", () => {
  it('names the known reasons and never shows an unknown code', () => {
    expect(reasonLabel('newsletter', fr)).toBe('lettre d’information');
    expect(reasonLabel('not_a_task: Un remerciement.\nA thank-you.', en)).toBe('not a task');
    expect(reasonLabel('quota_exceeded', fr)).toBe('ignoré');
    expect(reasonLabel('quota_exceeded', en)).toBe('skipped');
    expect(reasonLabel(null, en)).toBe('skipped');
  });

  it("gives Claude's sentence in the person's language, an older row's as it is", () => {
    const both = 'not_a_task: Un remerciement.\nA thank-you.';
    expect(reasonNote(both, fr)).toBe('Un remerciement.');
    expect(reasonNote(both, en)).toBe('A thank-you.');
    expect(reasonNote('not_a_task: A thank-you.', fr)).toBe('A thank-you.');
    expect(reasonNote('newsletter', fr)).toBeUndefined();
    expect(reasonNote('not_a_task: ', en)).toBeUndefined();
  });
});
