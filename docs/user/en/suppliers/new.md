# Entering a supplier invoice

An invoice received from a supplier is entered in **Suppliers › New invoice**. Under the entity's first threshold (100,000 including tax by default), it is posted at once; above, it waits for approval.

**Who:** the Suppliers module. An invoice posted on entry needs a posting role (administrator, partner, finance and administration lead, manager, accountant).

![A supplier invoice: the fields (1), the summary (2), saving (3)](shot:sup-new)

## Entering

1. Open **Suppliers › New invoice**.
2. The fields **(1)**:
   - **Supplier**: their withholding and default expense account are brought in.
   - **Supplier invoice no.**: the one printed on their invoice.
   - **Date** and **terms** (blank: the record's): the due date follows.
   - **Amount excl. tax** and its **currency**. In a foreign currency, a **Rate** field shows the table's rate at the date (greyed); type one to use another. With no rate on file and none typed, the field turns red and the invoice cannot be saved.
   - **VAT**: the VAT code, or *No VAT*.
   - **Withholding tax (we withhold)**: the record's, *None*, *RAS-3 · 3 %* or *RAS-15 · 15 %*.
   - **Expense or fixed asset account** and **Description**.
3. The **summary (2)** gives the amount excluding tax, the VAT, the total including tax, the withholding (paid to the Treasury) and the **net payable to the supplier**, the approval needed and the planned entry.
4. **Save invoice (3)**.

| Total incl. tax (default thresholds) | What happens |
|---|---|
| under 100,000 | posted on saving |
| 100,000 or more | waiting for a manager's approval |
| 500,000 or more | waiting for a partner's approval |

Each entity sets its thresholds in [Management rules](doc:accounting/rules).

## What goes to the books

In the purchases journal, on the invoice date: the expense (excl. tax) and the input VAT on the debit side; the supplier's account (net payable) and the withholding to remit on the credit side. The invoice gets its internal number (`FA2611-0001`).

> [!warn] Careful
> - The same reference cannot be entered twice for a supplier, even rejected. A supplier invoice can be neither edited nor deleted once saved.
> - The rate is never 1 by default: without a rate at the date, type it, or record it first in [Exchange rates](doc:accounting/rates).
> - A fixed asset account (class 2) does not create the asset in Fixed assets; record it there too, without an acquisition entry.

## See also

- [Approving or rejecting an invoice](doc:suppliers/approval)
- [Paying suppliers](doc:suppliers/pay)
