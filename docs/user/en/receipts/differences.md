# Settlement differences

When a customer pays a little less or a little more than they owe, the difference stays open until the administrator decides: book it as a loss (or as income), or keep it open. Up to a threshold (500 MRU by default), Vanguard proposes the decision; beyond it, the decision is made separately, with a reason.

**Who:** the administrator decides. The partners and the finance and administration lead set the threshold and the accounts.

## Deciding a difference

The differences to decide show at the top of **Clients › Receipts**, in the **Settlement differences** card:

![The differences to decide](shot:receipts-differences)

- **Invoice … · still owed**: the customer paid a little less. **As a loss** books what is left as an expense, on the account shown on the button (at BUMEX SA, 638001 *Charges diverses*), and settles the invoice; **Keep open** books nothing.
- **Receipt … · overpaid**: the customer paid a little more. **As income** books the surplus as income, on the account shown (at BUMEX SA, 748000 *Autres produits exceptionnels*); **Keep to letter** keeps it for a coming invoice.

A *keep open* decision takes the row out of the card until the next receipt on that invoice.

## Beyond the threshold

1. Click **Settle a difference beyond the threshold…**: the invoices lettered in part whose remainder exceeds the threshold show.
2. Click **Settle with a difference…** on the invoice.
3. Pick the **Account**: *Bank fees*, *Settlement differences* or *FX loss*.
4. Write the **Reason (required)**, for instance *fees kept by the client's bank*.

   ![Settling a difference beyond the threshold](shot:receipts-beyond)
5. Click **Settle**.

## The threshold and the accounts

The threshold is set per entity in **Accounting › Journals · third parties**, **Management rules** card: **Settlement difference threshold** (from 0 to 100,000, in the entity's currency).

![The settlement difference threshold](shot:receipts-tolerance)

The accounts used are set in the **Account settings** card of the same tab: *Settlement differences (loss)* and *Settlement differences (income)*.

## What goes to the books

In the miscellaneous journal, dated today, with no bank movement:

| Decision | Debit | Credit |
|---|---|---|
| As a loss (still owed) | settlement differences (loss) | the customer's account |
| As income (overpaid) | the customer's account | settlement differences (income) |
| Beyond the threshold | the chosen account | the customer's account |

> [!tip] Good to know
> A difference in a foreign currency is compared with the threshold once converted into the entity's currency; the card shows both amounts.

## See also

- [Recording a receipt](doc:receipts/record)
- [Lettering later, unlettering](doc:receipts/lettering)
