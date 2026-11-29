# Reconciling the statement

**Reconciliation** explains each statement line with an entry. Vanguard suggests an explanation for each line; a click opens it, Vanguard shows the entry it will post, you confirm.

**Who:** the Treasury module. Posting needs a posting role (administrator, partner, finance and administration lead, manager, accountant); collecting an invoice also needs the Clients module.

## The screen

![The reconciliation: the views (1), the suggestions (2), Post by rules (3)](shot:bank-recon)

1. Open **Treasury › Reconciliation** and pick the account.
2. **The views (1)**: *To process*, *In suspense* (the [suspense account](doc:bank/suspense)) and *Reconciled*.
3. Each line has its **Suggestion (2)** and its action buttons. Negative amounts (money out) are in red.

## The suggestions

Vanguard looks, in this order, for:

| Suggestion | Button | What happens |
|---|---|---|
| **Receipt EN… · client**: a receipt already recorded, same amount, within 7 days | **Reconcile** | the line is linked to the receipt; nothing more is posted |
| **Payment RF… · supplier** or **Instalment N · loan**: a supplier payment or a loan instalment already posted, same amount, within 7 days | **Reconcile** | the line is linked to their entry; nothing more is posted |
| **Collect IN… · client**: an open invoice's number is in the description | **Record payment and reconcile** | the receipt is created and lettered on the invoice, the line reconciled |
| A [rule](doc:bank/rules) made by the team | **Post** | the line is posted to the rule's account |
| **Collect IN… · client · same amount**: an open invoice of the same amount, of the client the description names (or of the only client with one) | **Record payment and reconcile** | as above |
| **Same amount: N candidates · choose one**: several clients have an invoice of that amount and the description names none | pick the invoice in the list, then **Record payment and reconcile** | as above |
| A rule supplied with the chart (fees, overdraft interest, interest, internal transfer) | **Post**, or **Transfer to / from…** | the line is posted to the account set up, or the [transfer](doc:bank/transfers) is posted |
| **No match** | **Assign…** | see [Assigning a line to accounts](doc:bank/assign) |

Each line also keeps **Assign…**, **Move to suspense** and **Delete**.

**Post by rules (3)** posts in one go every line of the account explained by a rule (not transfers, nor receipts). A refused line (locked period…) stays to be assigned.

## Confirming

Each button that posts (**Reconcile**, **Record payment and reconcile**, **Post**, **Transfer to / from…**, **Move to suspense**, **Post by rules**) first opens a window: the statement line, then the entry Vanguard will post (date, journal, accounts debited and credited, amounts). **Post by rules** gives the number of lines, their total (out, in) and each one with its account. Confirm, or cancel: nothing is posted.

![Confirming an entry](shot:bank-confirm)

> [!warn] Careful
> - A supplier payment or a loan instalment already posted waits for its line: reconcile them. Assigning the line to the supplier or the loan is then refused, so the operation is not posted twice.
> - The "same amount" suggestion only takes an invoice if the client is named in the description or the reference (their name, code or a distinctive word of their name), or is the only one with an invoice of that amount.

## The reconciled lines

The **Reconciled** view shows the latest 150 lines dealt with: *reconciled* (linked to a receipt or payment) or *posted* (posted by Vanguard), with the entry's reference and **Unmatch…** ([Unmatching, deleting a line](doc:bank/undo)).

![The reconciled lines](shot:bank-recon-done)

## See also

- [Assigning a line to accounts](doc:bank/assign)
- [Description rules](doc:bank/rules)
- [Recording a receipt](doc:receipts/record)
