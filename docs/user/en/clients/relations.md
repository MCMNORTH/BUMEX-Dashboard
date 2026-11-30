# Client relationships

A client lives in two places. Its **relationship** (its details, its account manager, its sales stage) is shared by the group; its **customer account** (its invoices, its sub-ledger account) belongs to an entity. **Clients › Customers** shows both: at the top the entity's customer accounts ([Customer records](doc:sales/customers)), at the bottom the **Relations**.

**Who:** the Clients module. Creating a relationship: administrators and managers. Editing or archiving it: an administrator, or the manager who is its account manager.

![The relations: the search (1), No account here (2), a client (3), Open a customer account (4)](shot:clients-relations)

## The relations list

- **Search (1)**; **All** or **No account here (2)**: the clients with no account in this entity yet.
- Each client **(3)**: its status (*Prospect*, *Active*, *Inactive*, *Suspended*, *Archived*), its city and country, the number of entities where it has an account, its account manager, its contact and its **account here** (its sub-ledger code).
- **Client page** opens [its page](doc:clients/page).

## Creating a client relationship

1. **New client relationship**.

   ![The form of a new client relationship](shot:clients-new)
2. **Name**, **Legal name**, **Type** (*Company*, *Public institution*, *NGO*, *Individual*, *Other*), **Status** (*Prospect* by default).
3. For a prospect: **Sales stage** (*Initial contact*, *Qualification*, *Negotiation*, *Proposal sent*, *Pending signature*) and **Next follow-up**.
4. **Account manager** (you by default; a manager chooses themself), **Industry**, **E-mail**, **Phone**, **Tax id**, **Website** (full address), **Address**, **City**, **Country**, **Notes**.
5. **Save**: *Client relationship created*. No customer account is opened yet.

## Opening a customer account in the entity

**Open a customer account (4)** creates its account in this entity, with its sub-ledger account (standard regime, 30 days, the entity's currency, its e-mail and tax id): it can then be invoiced. A mission saved with this client opens it on its own too. The name, e-mail and tax id then follow whichever side was edited.

> [!warn] Careful
> Two clients cannot share a name: Vanguard refuses it and offers to open the existing one.

## See also

- [A client's page](doc:clients/page)
- [Customer records](doc:sales/customers)
