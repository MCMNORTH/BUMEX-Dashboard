# The year's depreciation

The **Depreciation charges** tab computes the fiscal year's depreciation for each asset and posts it in one entry.

**Who:** a posting role (administrator, partner, finance and administration lead, manager, accountant), with the Fixed assets module.

![The year's depreciation: the figures (1) and posting (2)](shot:assets-yearend)

## Computing and posting

1. Open **Fixed assets › Depreciation charges**. The fiscal year is the one chosen in the title bar.
2. At the top **(1)**: the scheduled charge, what is already posted, what is left to post and the number of assets.
3. The table gives, for each asset, its value, scheduled charge, what is posted, what is left and its NBV after; a second table sums up by category. **Export the simulation (Excel)** downloads it.
4. In the card on the right **(2)**, pick the **entry date** (within the fiscal year; by default the year end if past, otherwise today), then **Post**.

## How it is computed

- By calendar year, pro rata by month; the month it is put in service counts in full; the last year absorbs rounding.
- *Declining balance*: coefficient 1.5 up to 4 years, 2 up to 6 years, 2.5 beyond; it switches to straight-line when that is higher.
- Included are the *In service* assets put in service before the year end; not those *In progress* nor land. A disposed asset received its year's depreciation to the date with [its disposal](doc:assets/sheet).

## What goes to the books

One entry in the fixed assets journal (IM), *Dotations aux amortissements 2026*: for each asset, the charge on the debit side (680, or its category's account) and its category's depreciation account on the credit side.

## Posting again, cancelling

- An asset recorded after the year's entry: **Post** again posts only what is left (a second entry); nothing is counted twice.
- The year's entries are listed under the card, with **Cancel**: give the reason; the entry is reversed at its date, the assets go back to their earlier depreciation and the year can be posted again. A disposal's depreciation is cancelled with the disposal, not here. A closed year's entries no longer cancel.

> [!warn] Careful
> - Post when all the year's assets are recorded: the whole year's charge is posted, even with a date before 31 December.
> - A past year without depreciation (*Catch-up due*) can only be posted from its own fiscal year, if it exists and is open.

## See also

- [The register and an asset's record](doc:assets/sheet)
- [Fiscal years and periods](doc:accounting/closing)
