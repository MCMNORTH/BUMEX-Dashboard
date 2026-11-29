# Entering a journal entry

The **Entry** tab posts an entry by hand: the date, the journal, the label, the currency, then the debit and credit lines. It can stay a draft or be posted.

**Who:** the Accounting module to enter and keep a draft; posting needs a posting role (administrator, partner, finance and administration lead, manager, accountant) — and, in a soft-closed period, a partner, the finance and administration lead or the administrator.

## Entering

![An entry: the header (1), the lines (2), the balance (3), the buttons (4), the drafts (5)](shot:acc-entry)

1. Open **Accounting › Entry**. At the top right, the fiscal year and the state of the date's period (open, soft close, locked).
2. **Header (1)**:
   - **Date**: in an open period.
   - **Journal**: miscellaneous operations (OD) by default.
   - **Label**: the document or reference; blank, *Écriture manuelle*.
   - **Currency · Rate**: for a currency other than the floor's, the date's rate is taken from **Settings › Exchange rates** and follows the date until you change it. Without a recorded rate, the field stays empty and red: enter the entry's rate.
3. **Lines (2)**: for each, the **account** (type the number or the name: `6331` finds `633100`), the **line description** (blank, the entry's), the **debit** or the **credit**. An account that requires a customer, a supplier or an engagement shows its choice in the **Dimension** column. **+ line** adds one, **×** removes it.
4. **Total (3)**: *balanced* in green, otherwise *unbalanced* with the difference. An orange banner says what prevents posting.
5. **Buttons (4)**: **Keep as draft**, or **Post** (active when everything is in order).

## Shortcuts

| Key | Effect |
|---|---|
| [[Tab]] | next cell |
| [[Ctrl+D]] | duplicate the line |
| [[F2]] | balance on this line: puts the missing amount there |
| [[Ctrl+S]] | keep as draft |
| [[Ctrl+Enter]] | post |

On a Mac, [[⌘]] replaces [[Ctrl]].

## Drafts

The **Drafts (5)** card lists the floor's drafts, with what prevents posting them. **Post** posts them; **Delete** removes them at once, without confirmation. To edit a draft, use **Edit the first draft** in the [Journals](doc:accounting/journals) tab.

On posting, the entry gets its number in the journal (continuous over the fiscal year) and its seal ([Journal integrity](doc:accounting/integrity)): it can no longer be edited, it is [reversed](doc:accounting/journals).

> [!warn] Careful
> - The other modules' entries (invoices, receipts, bank, payroll, depreciation…) post themselves: do not enter them again.

## See also

- [Journals and reversals](doc:accounting/journals)
- [Fiscal years and periods](doc:accounting/closing)
