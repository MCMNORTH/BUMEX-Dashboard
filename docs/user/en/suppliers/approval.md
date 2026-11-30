# Approving or rejecting an invoice

A supplier invoice from the entity's first threshold (100,000 including tax by default) waits for **approval** before it is posted. Whoever entered it does not approve it themselves.

**Who:** approving or rejecting, a manager (between the two thresholds; 100,000 and 500,000 incl. tax by default), a partner, the finance and administration lead or the administrator (above). Accountants do not approve: separation of duties. Whoever entered an invoice may also withdraw it by rejecting it.

![An invoice to approve: Approve (1), Reject (2), the detail (3)](shot:sup-invoices)

## Approving

1. Open **Suppliers › Invoices** and filter **To approve** (the count also shows on the tab and in the navigation).
2. Click the row to see its **detail (3)**: amounts, expense account, who prepared it (by name), the approval level.
3. Click **Approve (1)**: the invoice is posted, on its date.

A greyed-out **Approve** button says why when hovered: your role is not enough for this amount, or you entered the invoice.

## Rejecting

1. Click **Reject (2)**.
2. Give the **Reason for rejection**, then **Reject**.

   ![Rejecting an invoice](shot:sup-reject)

Nothing is posted; the invoice becomes *Rejected*. A greyed-out **Reject** button says why when hovered.

## Filters and statuses

*All*, *To approve*, *To pay* (posted, paid in part or not), *Paid*, *Rejected*. Statuses: **To approve**, **Posted**, **Paid**, **Rejected**.

> [!tip] Good to know
> - The thresholds, and whether an entity kept by a single person lets the preparer approve, are set in **Accounting › Journals · third parties › Management rules** ([Management rules and account settings](doc:accounting/rules)).
> - The entry is dated on the invoice, even when approved later: a locked period blocks the approval.
> - A rejected invoice keeps its reference: it cannot be entered again under the same number.

## See also

- [Entering a supplier invoice](doc:suppliers/new)
- [Paying suppliers](doc:suppliers/pay)
