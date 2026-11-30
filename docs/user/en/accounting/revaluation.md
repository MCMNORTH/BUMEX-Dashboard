# The year-end revaluation

On 31 December, what the entity holds or owes in foreign currencies (bank accounts, customer receivables, supplier payables) is revalued at the latest known rate. Vanguard computes the differences and posts them in one click.

**Who:** a posting role, with the Accounting module.

## The revaluation card

It shows in **Accounting › Closing**, in the fiscal year's card, as soon as the entity has foreign-currency items.

![The currency revaluation and its detail](shot:acc-revaluation)

1. The header says the state: *to do · N item(s)*, *rate missing* or *posted*, and the **net difference**. A chip flags the banks whose book balance differs from the statement.
2. **Details** lists each item: its kind, its amount in currency, the **statement** (for a bank), the rate, the **book** value, the **revalued** value, the **difference** and the account.
3. A rate is missing: **Enter the rates** opens [Exchange rates](doc:accounting/rates).
4. Click **Post the revaluation**.

## What goes to the books

In the miscellaneous journal:

| Item | On 31 December | On 1 January |
|---|---|---|
| Foreign-currency bank accounts | the bank against FX gain (778) or FX loss (678) | — (final) |
| Foreign-currency receivables and payables | the third party's account against the translation differences (485 for a latent gain, 484 for a latent loss) | reversal |

> [!warn] Careful
> - The next fiscal year must exist and its January be open: the reversal is dated 1 January there.
> - The rate used is the latest known on 31 December: enter the 31st's rate before posting.
> - To redo a revaluation, reverse **all** its entries (the 1 January reversal included) in [Journals](doc:accounting/journals), then post again.
> - The account numbers given are those of the Mauritanian chart; another chart uses its own accounts.

## See also

- [Fiscal years and periods](doc:accounting/closing)
- [Exchange rates](doc:accounting/rates)
