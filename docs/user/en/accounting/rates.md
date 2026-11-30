# Exchange rates

Exchange rates are shared by the group and kept in **Settings › Exchange rates**: one rate per currency pair and per day, entered by hand or imported from the BCM's file.

**Who:** everyone can read them. Entering, importing or deleting: administrator, partner, finance and administration lead, accountant or manager, with the Accounting module.

## The page

![The rates: the latest rates (1), entering (2), importing (3)](shot:acc-rates)

At the top **(1)**, the latest EUR/MRU and USD/MRU rates and the number of rates on file. Below, the list, filtered by **pair** and **year**; *posted entry* marks a rate that has been used.

## Entering a rate

In the **New rate (2)** card:

1. **Currency**, **Into** (an entity's currency), **Date**.
2. **1 EUR = ? MRU**: the rate.
3. **Source** (BCM by default).
4. **Save**.

One rate per pair and per day: entering another the same day replaces it. **Edit** corrects a rate; **Delete** removes it (without confirmation), unless it has been used by a posted entry.

## Importing the BCM's rates

1. Download the rates file from the BCM's website (the yearly history or the site's export), or prepare a Date · Currency · Rate table.
2. In the **Import (3)** card, pick the file (.xlsx, .xls or .csv).
3. Vanguard says what it recognised; tick the currencies (EUR and USD by default) and the period **From / To**.
4. **Import N rates**: they are added, or replace those of the same day.

Rates before 2018 (old ouguiyas) are left out; the dirham is brought back to one unit.

## Which rate is used when

| Operation | Rate |
|---|---|
| Customer invoice | the one entered on the invoice |
| Receipt, supplier payment, bank line, transfer | the one of the operation's day |
| Supplier invoice | the one of its date |
| Entry made by hand | suggested on its date, editable |
| Year-end revaluation | the latest known on 31 December |

The rate of a day without a quote is the latest known before it. With no rate at all, the operation is refused.

> [!note]
> Correcting a rate does not change entries already posted: they keep their own rate.

## See also

- [The year-end revaluation](doc:accounting/revaluation)
- [Internal transfers](doc:bank/transfers)
