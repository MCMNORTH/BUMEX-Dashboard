# The register and an asset's record

The **register** lists the entity's fixed assets with their value, depreciation and net book value; an asset's **record** gives its depreciation schedule and its entries.

**Who:** the Fixed assets module; editing a record or disposing of an asset, administrator, partner, finance and administration lead, accountant or manager.

## The register

![The fixed assets register](shot:assets-register)

Open **Fixed assets › Register**. At the top: the assets in service, the gross value, the accumulated depreciation (and the share depreciated) and the net book value. Each asset gives its code, category, acquisition date, value, useful life and rate, method, accumulated depreciation, NBV, the year's charge, its progress and its status; a second table groups them by category. **Export (Excel)** downloads the register.

## An asset's record

Click an asset in the register.

![An asset's record: Edit (1) and its entries (2)](shot:assets-sheet)

- The asset's details: name, serial, category and accounts, acquisition, values, life and rate, depreciation period, accumulated and net value.
- The **depreciation schedule**, year by year: opening NBV, charge, cumulative, closing NBV and *Posted* (*Yes*, *Upcoming*, or *Catch-up due* for a past year without a charge).
- **Linked journal entries (2)**: the asset's acquisition and depreciation.

## Editing

**Edit (1)** changes the name, serial, location, **status** (*In service*, *In progress*), notes and, while no depreciation is posted, the life, method and depreciation start. The category, cost and acquisition date do not change.

## Disposing of or scrapping an asset

An asset sold, given away or thrown out leaves through the **Dispose or scrap** card, on the right of its record.

![The Dispose or scrap card, filled in](shot:assets-dispose)

1. **Disposal date**: today or before, not before the acquisition.
2. **Sale price**: 0 for an asset scrapped.
3. With a price, **Received in**: the bank account or cash desk the money came into, or *To be received* (a receivable on disposal, collected later).
4. **Reason**, if useful.
5. Check the figures under it: this year's depreciation up to the date, the accumulated depreciation, the net book value and the **gain** or **loss**.
6. **Dispose** (or **Scrap**), then confirm.

The asset goes to *Disposed · retired*: it leaves the totals and the depreciation. The card then gives the disposal's figures and its entry.

![A disposed asset's card: price, net book value, loss and entry](shot:assets-disposed)

### What goes to the books

One entry in the fixed assets journal, on the disposal date:

- this year's depreciation up to the date (the disposal's month counts): charge Dr, depreciation account Cr;
- the depreciation account Dr (everything accumulated) and the asset account Cr (its cost): the asset leaves;
- the price: the bank account Dr, or the receivable on disposals (462) Dr;
- the difference between the price and the net book value: gain on disposal (840) Cr or loss (849) Dr. On a SYSCOHADA chart, the book value goes to 81 Dr and the price to 82 Cr.

### Cancelling a disposal

**Cancel the disposal**, on the card, asks for a reason: the entry is reversed at its date, this year's depreciation goes back and the asset is in service again. The Journals tab sends you here.

## Deleting an asset

**Delete** is only possible for an asset with no entry (neither a posted acquisition nor depreciation); otherwise dispose of it. See [Deleting, and deletion requests](doc:start/deleting).

## See also

- [The year's depreciation](doc:assets/depreciation)
- [Recording a fixed asset](doc:assets/new)
