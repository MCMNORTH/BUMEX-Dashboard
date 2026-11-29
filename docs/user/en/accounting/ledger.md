# General ledger and trial balance

The **general ledger** gives an account's movements over the fiscal year; the **trial balance** gives each account's totals and exports to Excel.

**Who:** the Accounting module.

## The general ledger

![An account's general ledger](shot:acc-gl)

1. Open **Accounting › General ledger**.
2. Pick the **Account** (number or name). A control account (customers, suppliers) includes its subsidiary accounts.
3. Each movement gives the date, the journal and number, the label, the debit, the credit and the running **balance**; at the top right, the year's balance.

## The trial balance

![The year's trial balance: the third-party detail (1) and the export (2)](shot:acc-tb)

1. Open **Accounting › Trial balance**. The chip says whether it is *Balanced*.
2. Each account with movements in the year gives its debit, credit and balance.
3. **Subsidiary account detail (1)**: ticked, each customer and supplier has its row; unticked, they are grouped on their control account.
4. **Export (CSV for Excel) (2)** downloads the trial balance (`balance-2026.csv`), to open in Excel.

Both follow the **fiscal year** chosen in the title bar.

> [!note]
> - The ledger and the trial balance start from zero each fiscal year: closing posts no opening balances.
> - The ledger does not export; the trial balance file has a French header and amounts with a decimal point.

## See also

- [Journals and reversals](doc:accounting/journals)
- [Fiscal years and periods](doc:accounting/closing)
