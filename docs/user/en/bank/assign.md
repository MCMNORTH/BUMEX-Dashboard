# Assigning a line to accounts

A statement line that nothing explains is **assigned**: to any account, with a third party (client, supplier, employee) when needed, and split over several accounts. It can also collect client invoices or pay a supplier invoice.

**Who:** a posting role, with the Treasury module; the invoice modes also need the Clients or Suppliers module.

## Assigning to an account

1. In **Treasury › Reconciliation**, click **Assign…** on the line. The panel opens under it.

   ![A line assigned to an account, with a third party (2) and a rule (3)](shot:bank-assign)
2. **Account (1)**: type its number or name (the banks' own accounts are left out: a movement between two accounts is an [internal transfer](doc:bank/transfers)).
3. **Third party (2)**: *No third party*, *Client*, *Supplier* or *Employee*, then the person. Picking a client or a supplier takes their sub-ledger account; an employee, the salaries payable account. An account that requires a client or a supplier imposes it.
4. The **description** is the statement's; change it if needed.
5. **Create a rule (3)**: tick it so that the next lines with the same description are suggested on this account ([Description rules](doc:bank/rules)). The text to recognise is pre-filled without numbers or dates.
6. Click **Post**. The button stays greyed out until the split adds up to the line's amount; the error shows in orange.

## Splitting over several accounts

1. Enter the first account's amount, then click **+ split over another account**: a row is added with what is left.
2. Pick its account, third party and description. **×** removes a row.
3. *X left to split* or *X too much* shows the difference; **Post** when it is zero.

![A rent split between rent and insurance](shot:bank-assign-split)

## Collecting invoices, paying a supplier

The buttons at the top of the panel change the mode:

- **Client invoices** (money in): pick the client, then the amount to letter on each of their open invoices (**Spread** fills them, oldest first). The receipt is created, lettered, and the line reconciled — as in [Recording a receipt](doc:receipts/record).
- **Supplier invoice** (money out): pick the invoice to pay. The whole line pays it; it cannot exceed what is still due.

  ![Paying a supplier invoice from its line](shot:bank-assign-supplier)
- **Internal transfer**: see [Internal transfers](doc:bank/transfers).

## What goes to the books

In the account's journal (bank or cash), on the line's date: money out debits each account of the split and credits the bank; money in does the reverse. An assignment to a third party's account letters no invoice: to settle an invoice, use the *Client invoices* or *Supplier invoice* mode.

## See also

- [Reconciling the statement](doc:bank/reconcile)
- [Suspense and reclassification](doc:bank/suspense)
