# Unmatching, deleting a line

A line reconciled by mistake is **unmatched**: its entries are reversed and it is to be processed again. A line imported by mistake is **deleted**.

**Who:** unmatching, a posting role. Deleting a line: the administrator or a partner directly; the finance and administration lead, a manager or an accountant request it.

## Unmatching

1. In **Treasury › Reconciliation**, **Reconciled** view (or **In suspense**), click **Unmatch…** on the line.
2. Give the **Reason** (4 characters at least), then **Unmatch**.

   ![Unmatching a line](shot:bank-unmatch)

| The line was | What happens |
|---|---|
| linked to a customer receipt (or a supplier payment) | only the link is removed: the receipt stays posted |
| posted by Vanguard (assignment, rule, suspense, transfer) | its entries are reversed, on their date when the period is open, otherwise today; for a transfer, the other line is unmatched too |

The line goes back to **To process**.

## Deleting a line imported by mistake

1. In the **To process** view, click **Delete** on the line.
2. Give the reason, then **Delete permanently** (or **Request the deletion**).

   ![Deleting a statement line](shot:bank-delete-line)

Only a line still to process, not linked to a receipt, can be deleted; the account's statement balance drops by as much. See [Deleting, and deletion requests](doc:start/deleting).

> [!warn] Careful
> Unmatching does not cancel a receipt, a supplier payment or a loan instalment: they stay, without their line. To correct a receipt, unletter it in Clients ([Lettering later, unlettering](doc:receipts/lettering)).

## See also

- [Reconciling the statement](doc:bank/reconcile)
