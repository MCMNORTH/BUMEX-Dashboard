# The chart of accounts

The **Chart of accounts** tab shows the entity's chart and lets you complete it: an official template, an account by hand, or an Excel file.

**Who:** the Accounting module to create and edit an account. Applying a template: partner, finance and administration lead or administrator. Importing a file: those, an accountant or a manager.

## The screen

![The chart: the template (1), the export (2), the import (3), the views (4), the form (5)](shot:acc-coa)

- **Template (1)**: the active chart and its number of accounts, and the choice of a template — *Mauritanian chart of accounts (ONEC)*, *General accounting standards code (Morocco)*, *Revised SYSCOHADA*.
  - **Complete with this chart** adds the template's missing accounts (no journals nor settings).
  - **Replace (blank entity)** installs the full template (accounts, tax codes, settings, journals); only while the entity has no entry at all.
- **Views (4)**: *Accounts with entries*, *Accounts without entries*, *Subsidiary accounts* (the customers' and suppliers', with their control account), *Whole chart*; a filter by number or name, and by class.

## Creating or editing an account

In the form **(5)** (click a row to edit its account):

1. **Number**: 3 to 8 digits, shown on 6 (`6281` becomes `628100`). The 2-digit roots are kept for the official chart.
2. **Name** and **Name (EN)**.
3. **Type**: Asset, Liability, Equity, Income, Expense.
4. **Required dimension**: None, Customer, Supplier or Mission.
5. **Postable** (accepts entries) and, for an existing account, **Active** (offered in new entries): unticking *Active* deactivates the account.
6. **Create** or **Save**.

An account with entries cannot be deleted: deactivate it. Subsidiary accounts follow their customer or supplier.

## Exporting and importing with Excel

1. **Export the chart (Excel) (2)** downloads the chart; **Download the Excel template** gives a blank file with three samples.
2. Complete the file (columns Numéro, Intitulé, Intitulé (EN), Classe, Type, Imputable, Dimension, Actif).
3. **Import an Excel file… (3)**: Vanguard checks the file before changing anything.

   ![An import's check](shot:acc-coa-import)
4. The check counts what will be **created**, **updated** or left **unchanged**, lists the **blocking errors** (invalid number, missing name, duplicate, class not matching…) and the **warnings**, and shows the changes.
5. **Apply N change(s)** once there is no error left.

The import never deletes an account and never changes a number.

## See also

- [Journals and third-party accounts](doc:accounting/setup)
- [Entering a journal entry](doc:accounting/entry)
