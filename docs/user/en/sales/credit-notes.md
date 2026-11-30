# Credit notes

A validated or posted invoice no longer changes. To correct it, you issue a **credit note**: on all or some of its lines, for an amount you choose, posted at once.

**Who:** a posting role (administrator, partner, finance and administration lead, manager, accountant).

## Issuing a credit note

1. In **Clients › Invoices**, click **Credit note** on the invoice's row. The button shows on a posted invoice, paid or not, while something is left to credit.
2. The window recalls the amount incl. tax, what is already credited and what is still owed, then the lines with their amount invoiced, credited and left (excl. tax).

   ![The credit note window](shot:sales-credit-dialog)
3. Tick the lines to credit and enter the **Amount excl. tax to credit**: it is spread pro rata over the ticked lines, their VAT and withholding following (at most what is left to credit).
4. **Credit note date** (today by default, not before the invoice, in an open period), **Credit note reason** (required) and, if needed, **Credit note number** (blank: automatic, `AV2611-0001`).
5. Check the summary (excl. tax, VAT, incl. tax, WHT reversed, *Taken off the receivable*), then **Issue credit note**.

The invoice's balance due goes down by as much; fully credited and with no receipt, its Payment column shows **Settled by credit note**.

![An invoice settled by credit note](shot:sales-credit-settled)

## A credit note larger than the balance due

On an invoice already paid in full or in part, the credit note may exceed what it still owes: the window says so. The excess goes back to the customer: their receipts on this invoice are unlettered by as much and appear in **Receipts › Not lettered**, to letter on another invoice, refund or settle ([Lettering later, unlettering](doc:receipts/lettering)).

## The credit notes list

The **Credit notes** tab lists the entity's credit notes: number, date, invoice, customer, currency, excl. tax, VAT, incl. tax and reason; the search covers the number, the invoice, the customer and the reason.

![The credit notes list](shot:sales-credit-list)

## What goes to the books

The mirror of the lines credited, in the sales journal, at the invoice's rate: revenue and VAT on the debit side, the customer's account on the credit side for the net, and the withholding taken back in proportion.

> [!tip] Good to know
> A credit note spreads one amount: for different amounts on different lines, issue one credit note per line.

## See also

- [Draft, validation, posting](doc:sales/lifecycle)
- [Lettering later, unlettering](doc:receipts/lettering)
