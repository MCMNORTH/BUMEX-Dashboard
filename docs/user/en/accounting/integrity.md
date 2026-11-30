# Journal integrity

Each posted entry is **sealed**: a fingerprint (SHA-256) computed on its content and on the fingerprint of the previous entry of the same journal. The entries thus form a chain; a change made outside Vanguard breaks it and shows.

**Who:** the Accounting module.

## Checking

![The journals' integrity](shot:acc-integrity)

Open **Accounting › Integrity**. For each journal: the **sealed entries**, those **verified**, the **status** — *Chain intact* in green, or *Chain broken* in red — and the start of the last fingerprint.

The server checks the chains at every load and every save. Each entry's state also shows in **Journals** (the *Integrity* column).

## A broken chain

*Chain broken* means that a posted entry (or the number of one of its accounts) was changed directly in the database, or that an entry was removed or moved. Vanguard never does that.

> [!warn] Careful
> A broken chain cannot be repaired in Vanguard: tell the administrator, who will look for the change.

## See also

- [Journals and reversals](doc:accounting/journals)
