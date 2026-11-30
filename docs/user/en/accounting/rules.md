# Management rules and account settings

Two cards in **Accounting › Journals · third parties** set the entity's management choices: the settlement difference threshold, who approves supplier invoices, and the accounts of a few operations.

**Who:** partner, finance and administration lead or administrator; the others see the values without being able to change them.

![The management rules and the account settings](shot:acc-rules)

## Management rules

- **Settlement difference threshold** (from 0 to 100,000, in the entity's currency; 500 by default): an amount still owed or overpaid up to this amount is proposed to the administrator in **Clients › Receipts** ([Settlement differences](doc:receipts/differences)).
- **The preparer may approve their own supplier invoices (a single accountant)**: off by default, separation of duties stays the rule; tick it for an entity where one person keeps the books. The approval thresholds still choose who approves.
- **Manager approval from** and **Partner approval from** (incl. tax, in the entity's currency; 100,000 and 500,000 by default): a supplier invoice below the first is posted on entry; from it, it waits for a manager; from the second, for a partner. The partner's threshold is at least the manager's. Invoices already entered keep their approver.

Click **Save**.

## Account settings

| Setting | Used for | PCM (default) | BUMEX SA |
|---|---|---|---|
| Funds transfers | a transfer between two currencies goes through it and leaves it at zero | 580000 | 580001 |
| Currency-sale commission | the loss on a currency sale, when booked as a commission | 637000 | 635102 |
| Settlement differences (loss) | an amount still owed written off | 638000 | 638001 |
| Settlement differences (income) | an overpayment taken to income | 748000 | 748000 |

To change one: type the account (postable and active); **Save** shows beside it.

## See also

- [Internal transfers](doc:bank/transfers)
- [Settlement differences](doc:receipts/differences)
