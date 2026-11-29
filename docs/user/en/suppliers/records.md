# Supplier records

A supplier's record holds what is needed to enter and pay their invoices: their code, sub-ledger account, default withholding tax, payment terms and usual expense account.

**Who:** the Suppliers module.

![The suppliers (1) and the form (2)](shot:sup-records)

## The list (1)

Open **Suppliers › Suppliers**. Each supplier gives their **subsidiary code**, their name (with email, phone and tax ID), their **control account**, **regime**, **withholding**, **payment terms**, **expense account** and **subsidiary balance**. **Edit** and **Delete** on each row.

## Creating a supplier (2)

1. **Name** (required).
2. **Subsidiary code**: blank, it is given automatically (`F001`, `F002`…).
3. **Control account**: the one from the settings, or another.
4. **Regime**: Standard, GTA · registered subcontractor, Exempt, Non-resident, Public body.
5. **Withholding tax**: *None*, *RAS-3 · 3 %* or *RAS-15 · 15 %* — the withholding we make on their invoices, suggested at each entry.
6. **Payment terms (days)** (30 when blank), **Tax ID (NIF)**, **Email**, **Phone**, **Address**.
7. **Default expense account**: suggested on each invoice.
8. **Create**: the record and its subsidiary account are created.

Changing the code or the name renames the subsidiary account.

> [!note]
> The record's regime does not act on the VAT of supplier invoices: it is chosen at entry. A supplier with invoices cannot be deleted.

## See also

- [Entering a supplier invoice](doc:suppliers/new)
- [Journals and third-party accounts](doc:accounting/setup)
