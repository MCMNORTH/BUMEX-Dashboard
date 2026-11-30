# Customer records

A customer's record holds what is needed to invoice them: their code, sub-ledger account, VAT regime, default withholding, currency and payment terms. Each record has its sub-ledger account, under the customers' control account.

**Who:** the Clients module.

## The list

![The customer records (1) and the form (2)](shot:sales-customers)

Open **Clients › Customers**. Each row gives the **sub-ledger code (1)**, the name (with *group* for a group company), the control account, the VAT regime, the withholding, the currency, the terms, the **sub-ledger balance** and the amount **overdue**.

## Creating a customer

In the **New customer account (2)** form (the client in the entity's books: its invoices and its sub-ledger account):

1. **Name** (required).
2. **Sub-ledger code**: blank, it is given automatically (`C001`, `C002`…); otherwise 2 to 12 letters, digits or `. _ -`, unique.
3. **Control account**: the one from the settings, or another.
4. **VAT regime**: Standard, GTA · registered subcontractor, Exempt, Non-resident · export, Public body.
5. **Default WHT on their invoices**: *7 %* when this customer withholds the tax, otherwise *Not applicable*.
6. **Currency**, **Payment terms (days)** (30 when blank), **NIF**, **Email**, **Address** (printed on invoices).
7. Click **Create**: the record and its sub-ledger account are created.

## Editing a customer

Click **Edit** on their row: the record opens on the right with its sub-ledger account and balance. Changing the code or the name renames the account. Below, **Receipts not lettered** lists their receipts still to letter.

![A customer's record being edited](shot:sales-customer-edit)

## The relationships

Under the list, the **Relations** card shows the group's clients (those of the missions). **Open a customer account** creates the accounting record of a relationship that has none yet in this entity.

## Deactivating a customer

On the record, **Deactivate** takes the customer off new invoices (after confirming). Their invoices, receipts and sub-ledger account stay; they can still pay and be reminded. **Reactivate** brings them back. The list filters *All*, *Active* and *Inactive*; a deactivated customer carries *inactive* there.

> [!tip] Good to know
> - A customer with invoices or missions cannot be deleted: deactivate them.
> - The record's withholding and regime are brought into each new invoice, and stay editable invoice by invoice.

## See also

- [Creating an invoice](doc:sales/new)
