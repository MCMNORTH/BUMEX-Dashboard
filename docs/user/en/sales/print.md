# Preview, printing and the invoice link

Each invoice has its own page, printable, and a link to send to the customer. The QR code printed on the invoice leads to that same page.

**Who:** the Clients module. The link itself opens **without signing in**: whoever has it sees the invoice.

## The preview

1. In **Clients › Invoices**, click **Preview** on the invoice's row.
2. The invoice shows as it will print.

   ![An invoice's preview: the language (1), the link (2), printing (3)](shot:sales-preview)
3. **Language (1)**: *Français* or *English*. By default, English for an invoice in euros or dollars or a non-resident customer, French otherwise.
4. **Copy link (2)** copies the invoice's address, in the chosen language; **Open page** opens it in a new tab.
5. **Print / PDF (3)** opens the page and starts printing: choose *Save as PDF* in the print window to get the PDF.
6. **Close**, or a click beside it, closes the preview.

The link and printing come once the invoice is saved on the server; right after creating it, wait a moment.

## The invoice's page

The page shows the entity's letterhead, the customer, the lines, the totals, the amount in words, the bank details and the QR code. At the top, **EN / FR** switches the language and **Print / PDF** prints.

![The invoice's page, opened from its link](shot:sales-public-page)

> [!warn] Careful
> - The link opens without an account: send it to the customer concerned only. The page shows that invoice only.
> - A **draft** has no link and no QR code: its page shows *Invoice not available*. **Print / PDF** prints it from Vanguard.
> - The link stays valid while the invoice is owed, then 365 days after its last event (due date, reminder, receipt, credit note); after that the page shows *Link expired*.
> - An invoice with a credit note says so at the top of the page; fully credited, it is titled *Cancelled*.

## See also

- [The invoice layout](doc:sales/layout)
- [Draft, validation, posting](doc:sales/lifecycle)
