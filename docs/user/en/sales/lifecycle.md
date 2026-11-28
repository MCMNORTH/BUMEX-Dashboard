# Draft, validation, posting

An invoice goes through four states: **draft**, **validated** (numbered, locked), **posted** (in the books) and **paid**. The invoice list shows where each one stands, in two columns: its accounting and its payment.

**Who:** the Clients module to see, edit and validate; a posting role to post; administrator or partner to delete a draft (other roles request it).

## The invoice list

![The invoice list: the filters (1), the Accounting (2) and Payment (3) columns, a row's buttons (4)](shot:sales-list)

1. **Filters (1)**: *All*, *Open* (posted with an amount still due), *Overdue*, *Drafts*, *Not posted* (validated but not in the books), *Paid*. Each shows its count.
2. **Accounting (2)**:
   - **Posted** (green): the journal entry is in.
   - **Not posted** (bright orange): validated and numbered, but not yet in the books. This is an anomaly to clear: post it.
   - **Not posted** (grey): a draft.
3. **Payment (3)**:
   - **Draft** (grey).
   - **Unpaid** or **Partially paid**: pale orange before the due date, **bright orange once overdue**; after a reminder, *· reminder 1*.
   - **Paid** (green).
   - **Settled by credit note** (grey): cancelled by a credit note, with no receipt.
4. **A row's buttons (4)**, depending on its state:

| State | Buttons |
|---|---|
| Draft | Preview · Edit · Validate · Post · Delete |
| Validated | Preview · Post |
| Posted, with an amount due | Preview · Record payment · Credit note |
| Paid | Preview |

The **Open** and **Overdue** columns (in days, orange up to 30, red beyond) complete the row. The list runs from the most recent to the oldest.

## Editing a draft

1. Click **Edit** on the draft's row.
2. The tab becomes **Edit draft**: change what is needed, then **Keep as draft**, **Validate** or **Post**. **Cancel** goes back to the list without changing anything.

![A draft open for editing](shot:sales-edit-draft)

A validated or posted invoice can no longer be edited: it is corrected by a [credit note](doc:sales/credit-notes).

## Deleting a draft

Only a draft can be deleted: **Delete** on its row, then the reason. See [Deleting, and deletion requests](doc:start/deleting).

## What each step does

| Step | What happens |
|---|---|
| **Validate** | the invoice gets its number (or keeps the one typed) and is locked; nothing goes to the books |
| **Post** | the entry goes to the sales journal (see [Creating an invoice](doc:sales/new)); a draft is validated on the way |
| **Paid** | through lettered receipts, a credit note, or a settled difference |

## See also

- [Creating an invoice](doc:sales/new)
- [Recording a receipt](doc:receipts/record)
