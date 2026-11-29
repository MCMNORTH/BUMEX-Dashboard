# Importing a statement

The bank statement's lines enter Vanguard from a CSV file or by copy and paste: each becomes a line **to process** in the reconciliation.

**Who:** the Treasury module.

## Importing

![The import: the account (1), the pasted statement (2), the preview (3), Import (4)](shot:bank-import)

1. Open **Treasury › Statement import**.
2. Pick the **account (1)** (cash desks have no statement).
3. **Choose a file…** (CSV or text, 5 MB at most), or paste the lines in the box **(2)**, one per line: `date;description;amount` and, optionally, `;reference`.
   - Date `DD/MM/YYYY` or `YYYY-MM-DD`.
   - Signed amount: positive for money in, negative for money out; comma or point for decimals (`1 234,56`, `1.250,50`, `(500)` for money out).
   - Separator `;` (or `,` when the line has no `;`).

   **Example** fills in three sample lines.
4. Check the counter *N line(s) recognized* and the **Preview (3)**: a line already imported on this account carries *already imported*, a line repeated in the file *2nd time in the file*.
5. If you have the paper statement, enter its **Statement closing balance**: Vanguard checks *previous balance + new lines = closing balance* (*agrees*). On a difference, the import waits until you tick **Import anyway** (the difference stays to explain).
6. Click **Import (4)**. The lines go to **Reconciliation › To process**. The **Import report** lists the lines left out and why: header, unreadable (columns, date, amount) or duplicate.

Nothing goes to the books on import.

> [!tip] Good to know
> - A line identical to one already imported on this account (same date, amount, description and reference) is dropped as a duplicate: re-importing a statement doubles nothing. Two identical lines in the same file are two operations and are both imported.
> - The closing balance is compared with the last statement imported on this account: importing an older statement, or after deleting lines, shows a difference.

## See also

- [Reconciling the statement](doc:bank/reconcile)
