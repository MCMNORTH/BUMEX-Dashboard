# Aged receivables and reminders

The **aged receivables** sort what customers owe by age; the **reminders** suggest, for each overdue invoice, the reminder level it has reached.

**Who:** the Clients module.

## Aged receivables

![The aged receivables](shot:sales-aging)

1. Open **Clients › Aging** (the number beside the tab counts the overdue invoices).
2. Each customer has their amounts **Not due**, **1–30 d**, **31–90 d** and **90+ d** (in red), and their **Total**. The grand total is in the floor's currency, at each invoice's rate.
3. The card on the right sums up: open invoices, overdue, over 90 days.

Only **posted** invoices are included.

## Reminders

![The reminders to make](shot:sales-dunning)

1. Open **Clients › Dunning**.
2. Each overdue invoice suggests a **level** and a **template**:

| Level | Overdue | Template |
|---|---|---|
| 1 · Friendly reminder | 15 days | Email + PDF |
| 2 · Formal notice | 45 days | Letter signed by a partner |
| 3 · Litigation | 90 days | Handed over to BUMEX Avocats |

3. Send the reminder to the customer yourself (e-mail, letter), then click **Send** to record it.

> [!warn] Careful
> **Send** sends nothing: it records the reminder (its level and date) on the invoice, whose payment status then reads *· reminder 1*. Each click raises the invoice by one level: a long-overdue invoice stays in the list until its level reaches the suggested one.

## See also

- [Draft, validation, posting](doc:sales/lifecycle)
- [Recording a receipt](doc:receipts/record)
