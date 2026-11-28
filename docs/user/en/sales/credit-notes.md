# Credit notes

A validated or posted invoice can no longer be edited. To cancel it, you issue a **credit note**: it takes back all its lines and is posted at once.

**Who:** a posting role (administrator, partner, finance and administration lead, manager, accountant).

## Issuing a credit note

1. In **Clients › Invoices**, click **Credit note** on the invoice's row. The button shows only on a posted invoice with an amount still due.
2. Fill in the **Credit note reason** and, if needed, the **Credit note number** (blank: automatic, `AV2611-0001`).

   ![The credit note window](shot:sales-credit-dialog)
3. Click **Issue credit note**.

The credit note is dated today. The invoice's amount due drops by as much; with no receipt, its Payment column reads **Settled by credit note**.

![An invoice settled by credit note](shot:sales-credit-settled)

## What goes to the books

The invoice's mirror, in the sales journal, at the invoice's rate: the revenue and the VAT on the debit side, the customer's account on the credit side for the net, and the withholding tax cancelled.

> [!warn] Careful
> - The credit note takes back **the whole** invoice: for a partial discount, issue the credit note, then a new invoice for the right amount.
> - On an invoice already paid in part, check the amount due before issuing: Vanguard does not stop a credit note larger than what is left.
> - Credit notes have no list of their own: they are in the sales journal (Accounting › Journals).

## See also

- [Draft, validation, posting](doc:sales/lifecycle)
