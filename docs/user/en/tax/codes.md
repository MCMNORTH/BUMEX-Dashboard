# Tax codes and VAT rules

The **tax codes** (VAT, withholdings) give the rates and accounts; the **VAT rules** choose the code of each customer invoice line from the customer's regime and the service's category.

**Who:** administrator, partner, finance and administration lead, accountant or manager, with the Tax module.

## Tax codes

![The entity's tax codes](shot:tax-codes)

**Tax › Tax codes** lists each code: description (and its note), type (*VAT*, *WHT · customers*, *Withholding due · suppliers*), rate, revenue status, accounts and use. **Edit** opens a code.

To create one:

1. **Code** (2 to 12 letters, digits or hyphens) and **Type**: *VAT* or *WHT · withholding tax*.
2. **Description** and **Rate (%)**.
3. For VAT: **Revenue status** (standard rate, reduced, exempt, export…) and the **output VAT** and **input VAT** accounts.
4. For a withholding: the **payable** account (withholding made on our purchases) or the **suffered** account (withholding made on our sales).
5. **Create**.

The Mauritanian chart installs TVA-16 (16 %), GTA-EXO, EXO, EXP-0 (0 %), RAS-3, RAS-15 (withholdings due) and RAS-7 (withholding suffered). A code cannot be deleted, and its code and type no longer change.

## VAT rules

![The VAT rules grid](shot:tax-rules)

**Tax › VAT rules** is a grid: one row per **customer regime** (Standard, GTA, Exempt, Non-resident, Public body) and the entity's default, one column per **category** (Audit, Tax, Legal, Advisory, IT, Other) and *All categories*. Pick a cell's code: it is saved at once.

For a customer invoice line, Vanguard takes, in order:

1. the code forced on the line;
2. the regime + category rule;
3. the regime-only rule;
4. the category-only rule;
5. the entity's default.

To empty a cell, pick *— (inherits)*: the rule is removed and the cell takes the level above again.

> [!note]
> The rules apply to customer invoices only; the VAT of a supplier invoice is chosen at entry.

## See also

- [Invoice notes](doc:tax/notes)
- [Creating an invoice](doc:sales/new)
