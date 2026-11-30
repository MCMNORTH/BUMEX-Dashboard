# Withholding tax suffered

Some customers withhold 7 % on our invoices and pay it to the Treasury. That withholding is a receivable from the Treasury: Vanguard books it when the invoice is posted and lists it in the **WHT suffered** tab.

**Who:** the Clients module.

## Applying the withholding

On the invoice, pick **7 %** in the **WHT** column of the lines concerned (the customer's record can suggest it by default). The customer pays the **Net payable**: the total including tax minus the withholding. See [Creating an invoice](doc:sales/new).

## Following the withholdings

![The withholdings suffered over the period](shot:sales-wht)

1. Open **Clients › WHT suffered**.
2. Pick the **Period** (*From*, *To*): by default, from 1 January to today.
3. Each posted invoice bearing a withholding is listed: date, invoice, customer, **invoice currency**, **base excl. tax** and **WHT** in the entity's currency (the lines that bear it, at the invoice's rate), **rate** and **status** (*Settled* when the invoice is paid, *Open* otherwise).
4. **Export (Excel)** downloads the list and a summary by month.

The card on the right gives the total, the **tracking account** (the receivable from the Treasury) and, for comparison, the withholding due on our purchases.

> [!note]
> The withholding we owe on our own purchases (3 %, 15 %) and its payment are followed in Tax.

## See also

- [Creating an invoice](doc:sales/new)
