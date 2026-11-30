# Journals and reversals

The **Journals** tab lists the entries of the chosen fiscal year, all journals together; a click on a row shows its detail. A posted entry cannot be edited: it is **reversed**.

**Who:** the Accounting module; reversing needs a posting role.

## The list

![The entries, one reversed (1) and the Reverse button (2)](shot:acc-journals)

1. Open **Accounting › Journals**. The fiscal year is the one chosen in the title bar.
2. Filter by **journal** and by **status** (*Drafts*, *Posted*, *Reversed*).
3. Each row gives the journal and number, the date, the label, the **source** (the module that posted it), the amount, the status and the **integrity** (*Chain intact* or *Chain broken*).
4. Click a row: its lines show (account, description, dimension, debit, credit, currency and rate), with when and by whom it was posted and the start of its seal.

**Edit the first draft** opens in Entry the first draft of the filtered list (filter *Drafts* and the journal to choose which one).

The list shows 200 entries at most: filter to find the others.

## Reversing an entry

1. Click the entry's row, then **Reverse (2)**.
2. Give the **Reason for the reversal**, then **Reverse**.

   ![Reversing an entry](shot:acc-reverse)

An opposite entry is posted **with today's date**, in the same journal, labelled *Extourne de …*; the original entry becomes *Reversed*.

## Other modules' entries

An entry that a module corrects itself is not reversed here; Vanguard says where to correct it:

| Entry | Corrected by |
|---|---|
| A customer invoice | a [credit note](doc:sales/credit-notes) |
| A lettering, a settlement difference | [unlettering](doc:receipts/lettering) the receipt |
| A statement line (assignment, rule, suspense, transfer) | [unmatching](doc:bank/undo) the line |
| A month's payroll | **Cancel the payroll** in [HR › Payroll](doc:hr/payroll) |
| The year's depreciation | **Cancel** in [Fixed assets › Depreciation charges](doc:assets/depreciation) |
| A disposal | **Cancel the disposal** on [the asset's record](doc:assets/sheet) |

The others (receipt, revaluation, loan instalment…) are reversed here; the window reminds you that their source document does not change.

> [!warn] Careful
> The reversal is dated today: it is refused when today's period is locked or the fiscal year is closed.

## See also

- [Entering a journal entry](doc:accounting/entry)
- [General ledger and trial balance](doc:accounting/ledger)
