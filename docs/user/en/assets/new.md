# Recording a fixed asset

A durable asset (equipment, vehicle, furniture…) is recorded in **Fixed assets › New fixed asset**, with its depreciation schedule. Its purchase can be posted at the same time.

**Who:** administrator, partner, finance and administration lead, accountant or manager, with the Fixed assets module.

![A fixed asset: the asset (1), the acquisition entry (2), the schedule preview (3), saving (4)](shot:assets-new)

## Recording

1. Open **Fixed assets › New fixed asset**.
2. The asset **(1)**:
   - **Name** and **Serial number or unique reference**.
   - **Category**: it gives the useful life, the method and the accounts.
   - **Acquisition date** and **In service since** (the start of depreciation; blank, the acquisition date).
   - **Acquisition cost (excl. tax)** and **Residual value**.
   - **Useful life (months)** and **Method**: blank, the category's.
   - **Location**, **Supplier**, **Notes**.
3. **Acquisition entry (2)**:
   - *None (already posted)*: the purchase is already in the books (through a supplier invoice, for instance);
   - *Fixed asset Dr · supplier Cr*: bought on credit, on the supplier's account;
   - *Fixed asset Dr · bank Cr*: paid, on the chosen bank account.

   With an entry, give the **Deductible VAT**.
4. Check the **schedule preview (3)**: each year's charge and net book value.
5. Click **Save fixed asset (4)**. The asset's record opens.

The code is given automatically: `IMM-2026-001`, one series per acquisition year.

## What goes to the books

With an acquisition entry, in the fixed assets journal (IM), on the acquisition date: the fixed asset account and the deductible VAT on the debit side, the supplier or the bank on the credit side.

> [!warn] Careful
> - *Fixed asset Dr · supplier Cr* creates no supplier invoice: if the purchase is also entered in Suppliers, it would be counted twice. Choose *None* then.
> - If the entry cannot be posted (locked period…), the asset is not recorded either.

## See also

- [Asset categories](doc:assets/categories)
- [The register and an asset's record](doc:assets/sheet)
