# Suspense and reclassification

A line that cannot be explained yet can be **moved to suspense**: it is posted to the suspense account (488), the bank is up to date, and it is **reclassified** to the right account later.

**Who:** a posting role, with the Treasury module.

## Moving to suspense

In **Treasury › Reconciliation**, click **Move to suspense** on the line. It is posted at once, on its date: the bank on one side, the suspense account on the other.

## Reclassifying

1. Click the **In suspense (488…)** view. A banner compares the suspense account's balance with the lines in suspense on all accounts; it turns orange when they disagree.
2. Click **Reclassify…** on the line.
3. Pick the account or accounts (and a third party if needed), as when [assigning a line](doc:bank/assign), and the **Reclassification date**.

   ![A line in suspense, reclassified](shot:bank-suspense)
4. Click **Reclassify**.

The reclassification posts a miscellaneous entry from the suspense account to the chosen account; the bank account does not move.

> [!tip] Good to know
> - A line in suspense does not letter an invoice: to collect an invoice, unmatch it first ([Unmatching, deleting a line](doc:bank/undo)), then assign it as *Client invoices*.
> - A line reclassified by hand with an entry of the same amount leaves the list; a grouped reclassification of several lines is not recognised.
> - Lines in suspense also show in the *Reconciled* view.

## See also

- [Reconciling the statement](doc:bank/reconcile)
