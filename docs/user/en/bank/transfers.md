# Internal transfers

An internal transfer moves money between two accounts of the entity: two banks, a bank and a cash desk, or two currencies (selling dollars for ouguiyas). Vanguard posts the transfer and reconciles both statement lines together.

**Who:** a posting role, with the Treasury module.

## Same currency

A line whose description contains *VIR INTERNE* or *VIREMENT INTERNE* offers one button per other account: **Transfer to …** for money out, **Transfer from …** for money in.

![A cash deposit from the cash desk to the bank](shot:bank-transfer-same)

1. Click the other account's button (here **Transfer from Caisse siège**).
2. Done: the transfer is posted and the line reconciled — without confirmation. When the other account has the matching line (same amount, the other way, within 3 days), it is reconciled too.

For a line with another description: **Assign…** › **Internal transfer**, then the account.

A cash desk has no statement: a cash deposit is posted from the bank's line, picking the cash desk.

## Two currencies

1. On the line, click **Transfer to / from …** the foreign-currency account (the button ends with **…**: it opens the form), or **Assign…** › **Internal transfer**.
2. **From the account** (or **To the account**): the other account.
3. **Its statement line**: the other account's line, the other way, within 10 days. Pick it: both lines will be reconciled together. Otherwise, type the **amount** sent or received.

   ![A dollar sale: the two lines and the exchange difference](shot:bank-transfer-fx)
4. The difference between today's rate and what actually arrived shows. A loss goes to **FX loss** or, if you choose it, to the **currency-sale commission**; a gain always goes to FX gain.
5. Click **Post**.

## What goes to the books

| Case | Entries |
|---|---|
| Same currency | one entry: the receiving account on the debit side, the sending one on the credit side |
| Two currencies | 1) the **funds transfers** account (580001 at BUMEX SA) on the debit side, the sending bank on the credit side, at today's rate; 2) the receiving bank on the debit side for what arrived, the transfers account on the credit side for the same functional value: it is back to zero; the difference goes to FX loss (678), to the currency-sale commission (635102 at BUMEX SA) or to FX gain (778) |

> [!tip] Good to know
> - Today's rate comes from **Settings › Exchange rates**: without a rate on that date, the transfer is refused.
> - The funds transfers account is set in **Accounting › Journals · third parties › Account settings**.
> - If you type an amount instead of picking the other line, that line stays to be reconciled.

## See also

- [Reconciling the statement](doc:bank/reconcile)
- [Bank accounts and cash desks](doc:bank/accounts)
