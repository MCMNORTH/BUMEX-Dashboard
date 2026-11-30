# Bank accounts and cash desks

The Treasury's **Accounts** tab lists the entity's bank accounts and cash desks, with their book balance, statement balance and what is left to reconcile. Each account has its own GL account (class 5) and journal: all its transactions go there.

**Who:** the Treasury module. Creating, editing, marking as favourite and deactivating: administrator, partner, finance and administration lead, accountant or manager.

## The list

![The entity's accounts: the favourite (1), the balances (2), the reconciliation (3), New bank account (4)](shot:bank-accounts)

- **★ (1)**: a favourite account is offered first everywhere and is the default bank on new invoices (in its currency). Click the star to add or remove it.
- **Book balance (2)**: the balance of the posted entries. For a foreign-currency account it is converted at today's rate; without a rate, **Enter rate** opens Settings › Exchange rates. **Statement balance**: the sum of the imported statement lines.
- **Reconciliation (3)**: *N line(s) to process*, *Up to date*, or *count* for a cash desk.
- **Edit**, **Deactivate** / **Reactivate** on each row; **Show inactive accounts** shows them too.
- At the bottom: the total in the entity's currency and the **cash threshold** (above or below).

## Creating an account

1. Click **New bank account (4)**.

   ![An account's form](shot:bank-account-form)
2. Fill in the **Account name**. For a cash desk, tick **Cash desk (cash, no statement)**: the bank fields disappear.
3. For a bank: **Bank name**, **Account number**, **RIB**, **IBAN**, **BIC / SWIFT**, **Account holder**, **Bank address** (they print on invoices).
4. **Currency** (MRU, USD, EUR, MAD), **Transactions journal** (bank or cash) and **GL account** (class 5, this account's own).
5. Tick **Print the bank details on invoices** and, if needed, **★ Favorite**.
6. Click **Create account**. Nothing goes to the books.

Once transactions are posted, the currency and GL account no longer change; everything else can be edited.

> [!tip] Good to know
> - An account cannot be deleted: deactivate it. It then takes no more transactions. This is refused while it has lines to reconcile or an active loan.
> - Each invoice prints **one** account: the one chosen on the invoice, otherwise the favourite in its currency.
> - The **cash threshold** is each entity's own: **Change…**, beside it at the bottom of the list, changes it (partner, finance and administration lead or administrator). Below the threshold the alert is amber; below 70 %, red, here, in the forecast and on the entity's **T** lamp ([The entity's alerts and figures](doc:start/alerts)).

## See also

- [Importing a statement](doc:bank/import)
- [Internal transfers](doc:bank/transfers)
