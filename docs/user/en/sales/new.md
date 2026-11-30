# Creating an invoice

An invoice is prepared in **Clients › New invoice**: the customer, its lines, and the VAT and withholding tax of each line. It can stay a draft, be validated (numbered) or be posted at once.

**Who:** anyone with the Clients module in the entity prepares, saves and validates. Posting needs a posting role: administrator, partner, finance and administration lead, manager or accountant.

## Filling in the invoice

![An invoice being prepared: the header (1), the lines (2), the totals (3), the buttons (4)](shot:sales-new-form)

1. Open **Clients › New invoice**.
2. **Header (1)**:
   - **Customer**: picking the customer brings in their currency, bank account, default withholding and regime.
   - **Client regime**: *Normal* applies the entity's VAT rules; *GTA · registered subcontractor* sets VAT to 0 % with its note. The choice holds for this invoice only.
   - **Invoice number**: leave it blank and the number is given on validation (`IN2611-0001`, one series a month). Type it only to bring in an old invoice (40 characters at most, unique in the entity).
   - **Date**: the due date follows, from the customer record's terms (shown beside it: *due in 30 d*).
   - **Currency** and **Mission** (optional).
   - **Printed bank details**: the account whose details print on the invoice (the ★ favourite in the currency is suggested).
3. **Lines (2)**: for each, the **Description**, the **Qty**, the **Unit price** and the **Category** (Audit, Tax, Legal, Advisory, IT, Other). **+ line** adds one; **×** removes it.
   - **VAT**: keep the suggested value (the rule for the regime and category) or force another code.
   - **WHT**: *7 %* when the customer withholds the tax on this line, otherwise *Not applicable*.
   - **Revenue account**: the suggested account, or any other income account (class 7).
4. **Totals (3)**: Total excl. tax, VAT, Total incl. tax, the withholding when a line bears it, and the **Net payable**. Below, the **planned journal entry** shows what will go to the books.
5. **Buttons (4)**:
   - **Keep as draft**: the invoice stays editable.
   - **Validate**: it is numbered and locked, but not yet in the books.
   - **Post**: it is validated, numbered and entered in the sales journal.

A line without a description or a readable price is ignored when saving.

## An invoice in a foreign currency

For a currency other than the entity's (USD, EUR…), a **rate** field appears: *1 USD = … MRU*. It is required, even for a draft; the latest recorded rate shows when hovering over the field.

![The rate of an invoice in USD](shot:sales-new-currency)

## The “?” help

The **?** button at the right of the form opens the help: how the tax is chosen (a code forced on the line, otherwise the rule, otherwise the entity's), VAT and withholding, the invoice regime and the list of the entity's VAT codes. **×** folds it; Vanguard remembers your choice.

![The invoice help](shot:sales-new-help)

## What goes to the books

On posting, in the sales journal, on the invoice date:

| Account | Debit | Credit |
|---|---|---|
| The customer's sub-ledger account | net payable | |
| Withholding tax receivable (when a line bears it) | amount withheld | |
| Each line's revenue account | | the line's total excl. tax |
| VAT collected | | VAT |

> [!tip] Good to know
> - The 7 % withholding is computed on the lines that bear it, excluding tax; VAT stays due on the whole amount excluding tax. An invoice has one withholding code.
> - The printed payment method is always *Bank transfer*.
> - An invoice cannot be posted in a locked period, nor in a soft-closed period except by a partner.

## See also

- [Draft, validation, posting](doc:sales/lifecycle)
- [Customer records](doc:sales/customers)
- [Withholding tax suffered](doc:sales/wht)
