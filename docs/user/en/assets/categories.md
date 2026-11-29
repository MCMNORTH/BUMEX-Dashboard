# Asset categories

Each fixed asset belongs to a **category**: it takes the category's useful life, depreciation method and accounts. Categories are set once, in **Fixed assets › Categories**.

**Who:** administrator, partner, finance and administration lead, accountant or manager, with the Fixed assets module.

![The categories (1), a non-depreciable category (2), Create (3)](shot:assets-categories)

## The list (1)

Each category gives its code, its name, its **useful life** and **rate**, its **method** (*Straight-line* or *Declining balance*), its **fixed asset account**, its **depreciation account** and its number of assets. **Edit** opens the category in the form.

## Creating a category

1. **Code (settings key)**: 2 to 16 letters, digits or `_` (`IT`, `VEHICLE`…). It no longer changes afterwards.
2. **Name**.
3. **Not depreciable (land) (2)**: tick it for land — no depreciation, the asset stays on the balance sheet at cost.
4. Otherwise, **Default useful life (months)** (6 to 600) and **Method**.
5. **Fixed asset account** (class 2) and **Accumulated depreciation account** (28…).
6. **Create (3)**.

The depreciation charge goes to the settings' charge account (680 in the Mauritanian chart); a category can have its own with the key `DEPR_EXPENSE:<code>`.

> [!tip] Good to know
> - Changing a category's life or method does not change the assets already recorded: each keeps its own.
> - A category cannot be deleted, and can no longer become *not depreciable* once one of its assets has been depreciated.
> - The Mauritanian chart has no land account: create it in the [chart of accounts](doc:accounting/chart) before the category.

## See also

- [Recording a fixed asset](doc:assets/new)
- [The year's depreciation](doc:assets/depreciation)
