# Aged receivables and reminders

The **aged receivables** sort what customers owe by age; the **reminders** suggest, for each overdue invoice, the reminder level it has reached.

**Who:** the Clients module.

## Aged receivables

![The aged receivables](shot:sales-aging)

1. Open **Clients › Aging** (the number beside the tab counts the overdue invoices).
2. Each customer has their amounts **Not due**, **1–30 d**, **31–90 d** and **90+ d** (in red), and their **Total**. The grand total is in the entity's currency, at each invoice's rate.
3. The card on the right sums up: open invoices, overdue, over 90 days.

Only **posted** invoices are included.

## Reminders

![The reminders: Send by email (1) and Record as sent (2)](shot:sales-dunning)

1. Open **Clients › Dunning**. Each posted invoice 15 days overdue or more is listed: customer and the e-mail on their record, invoice, balance due, due date, days overdue, **level**, last reminder and **template**.
2. The level follows how late the invoice is, the same for every entity:

| Level | Overdue | Template |
|---|---|---|
| 1 · Friendly reminder | 15 days | E-mail + PDF |
| 2 · Formal notice | 45 days | Letter signed by a partner |
| 3 · Litigation | 90 days | Handed over to BUMEX Avocats |

3. **Send by email (1)** records the reminder (level and date) and opens your mail app with the message ready, addressed to the e-mail on the customer's record, in the invoice's language: number and date, due date, days overdue, balance due and the invoice's link; the tone firms up at levels 2 and 3. Check it and send it.
4. **Record as sent (2)** records a reminder made by letter or by phone, without an e-mail.

With no e-mail on the record, **Send by email** is greyed out: add it to [the customer's record](doc:sales/customers). The invoice then shows *· reminder N* in its Payment column.

> [!warn] Careful
> The e-mail leaves from your mail app, not from Vanguard: the reminder is recorded at the click, even if the message is not sent. An invoice less than 15 days overdue, or already settled, is not reminded.

## See also

- [Draft, validation, posting](doc:sales/lifecycle)
- [Recording a receipt](doc:receipts/record)
