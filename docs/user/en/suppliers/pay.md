# Paying suppliers

A posted invoice is paid in two ways: from its **statement line** in Treasury (the best), or in **Suppliers › Payments**. The **To pay** tab shows what is still owed.

**Who:** a posting role, with the Suppliers module.

## From the statement line (recommended)

In **Treasury › Reconciliation**, on the outgoing line: **Assign…** › **Supplier invoice**, pick the invoice, then **Post**. The payment is posted and the line reconciled in one go ([Assigning a line to accounts](doc:bank/assign)).

## From Payments

![Paying an invoice](shot:sup-payments)

1. Open **Suppliers › Payments** (or **Pay** on the invoice's row).
2. **Posted invoice**: the invoice to pay (the nearest due first).
3. **Amount** (what is left by default), **Date**, **Bank account** (same currency), **Transfer reference**.
4. If the outgoing line is already imported, the box **Reconcile with the statement line of …** (ticked) links it to the payment.
5. **Save payment**.

A partial payment leaves the invoice *Posted* for the balance.

Entry: the supplier's account on the debit side, the bank on the credit side, at the payment day's rate.

> [!tip] Good to know
> A payment entered here before its line is imported is suggested in the reconciliation (**Payment RF… · supplier**, **Reconcile**); assigning that line to the supplier is refused, so the payment is not posted twice.

## What is left to pay

![The supplier payables](shot:sup-payables)

**Suppliers › To pay** lists each open invoice: its amount due, its equivalent and how overdue it is; a second table groups them by supplier. The **Payables aging** card sorts them by age (not due, 1–30, 31–90, 90+ days); **Export (Excel)** downloads them.

## The withholding tax

The withholding made on the invoice stays due to the Treasury: it is paid from Treasury, by assigning the payment's line to the withholding account (433) — see [Withholdings and the return](doc:tax/withholding).

## See also

- [Approving or rejecting an invoice](doc:suppliers/approval)
- [Reconciling the statement](doc:bank/reconcile)
