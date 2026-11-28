# Recording a receipt

A receipt records money received from a customer on a bank account, and **letters** it against their invoices: it says which invoices it pays. One receipt can pay several invoices, or only part of one.

**Who:** a posting role (administrator, partner, finance and administration lead, manager, accountant), with the Clients module.

## From the invoice list

The simplest way: in **Clients › Invoices**, click **Record payment** on the invoice's row. The receipt opens already filled in: the customer, the currency, the amount still due, the invoice lettered and its reference.

![The Record payment button of an open invoice](shot:receipts-from-invoice)

## One receipt over several invoices

1. Open **Clients › Receipts**.
2. In the **Receipt (1)** card, pick the **Client**: their currency and favourite bank account are brought in. Fill in the **Amount received**, the **Date**, the **Bank account** (in the same currency) and the **Reference** (the transfer's label, for instance).

   ![A receipt spread over the customer's invoices](shot:receipts-form)
3. **To letter (2)** lists the customer's open invoices in that currency, oldest first. Type the amount to letter on each, or click **Spread (oldest first) (3)**.
4. Under the table, Vanguard shows what is lettered and what is left: *X left to letter later*, or in red when the lettering exceeds the receipt.
5. Click **Save receipt (4)**.

An invoice fully covered becomes **Paid**; in part, **Partially paid**.

## The list of receipts

![The receipts and the Not lettered filter](shot:receipts-list)

Under the card, the list shows the **Recent** receipts, or the **Not lettered** ones: their amount, what is **Lettered**, what is **Left** and whether they are **Reconciled** with a statement line. Click a row to see which invoices it is lettered on.

## What goes to the books

| Entry | Debit | Credit |
|---|---|---|
| The receipt, in the bank account's journal | the bank's account | the customer's account |
| When the rate changed between invoice and receipt (foreign currency) | gain: customer's account · loss: 678 | gain: 778 · loss: customer's account |

> [!tip] Good to know
> - The rate of a receipt in a foreign currency comes from the rate table on its date (**Settings › Exchange rates**): when it is missing, the receipt is refused.
> - An advance without an invoice is recorded without lettering anything: it stays **to letter** ([Lettering later, unlettering](doc:receipts/lettering)).
> - A small difference (a few hundred ouguiyas) between what is due and what is received is handled in the [settlement differences](doc:receipts/differences).

## See also

- [Lettering later, unlettering](doc:receipts/lettering)
- [Settlement differences](doc:receipts/differences)
