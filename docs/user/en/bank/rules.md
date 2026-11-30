# Description rules

A **rule** tells Vanguard where a statement line goes from its description: "CERTIFICATION CHEQUE" to bank fees, "LOYER" (rent) to rent… A recognised line is suggested on the rule's account, and **Post by rules** posts them all in one go.

**Who:** the Treasury module.

## The Rules tab

![The entity's rules (1) and a new rule (2)](shot:bank-rules)

Open **Treasury › Rules**. The list **(1)** shows for each rule the text recognised, the account, the third party, the bank account (*All* when not restricted) and how many lines to process it recognises. **Edit** and **Delete** on each row.

Below, **Rules supplied with the chart** (read-only): *FRAIS · COMMISSION · TENUE DE COMPTE* to bank services, *AGIOS · INTERETS DEB* to interest expense, *INTERETS CRED · REMUNERATION DEPOT* to financial income, *VIR INTERNE · VIREMENT INTERNE* to internal transfer. A team rule comes before them.

## Creating a rule

In the **New rule (2)** card:

1. **Description contains**: the text to recognise. Several wordings are separated by `|` (`CERTIFICATION CHEQUE|CERTIF CHQ`). Upper case and accents do not matter; 3 characters at least.
2. **Account and third party**: the account, and if needed a client, a supplier or an employee.
3. **On the bank account**: *All accounts*, or a single one.
4. **Name** (optional).
5. *Recognises N line(s) to process* confirms the text; click **Create the rule**.

A rule can also be made while assigning a line: the **Create a rule** box ([Assigning a line to accounts](doc:bank/assign)).

## Applying the rules

In **Reconciliation**, a recognised line shows the rule as its suggestion with a **Post** button; **Post by rules** posts all those of the account shown.

> [!warn] Careful
> - The text is looked for **as it is** in the description: "CERTIFICATION CHEQUE" does not recognise "CHEQUE CERTIFIE". Add the variants with `|`.
> - The rules supplied with the chart are accent-sensitive: "INTÉRÊTS" is not recognised by "INTERETS".
> - Deleting or editing a rule does not change the lines already posted.

## See also

- [Reconciling the statement](doc:bank/reconcile)
