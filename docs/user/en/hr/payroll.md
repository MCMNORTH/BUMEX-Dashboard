# The month's payroll

The **Payroll** tab computes a month's payroll from the employee records and the payroll rules, then posts it in one entry.

**Who:** the HR module; posting, a posting role (administrator, partner, finance and administration lead, manager, accountant).

## Simulating and posting

![A month's payroll: the month (1) and posting (2)](shot:hr-payroll)

1. Open **Human resources › Payroll** and pick the **Month (1)** (last month by default).
2. Until it is posted, the payroll is a **simulation**: one row per employee with the gross, the CNSS and CNAM deductions, the taxable base, the ITS, the net pay, the employer contributions and the cost.
3. The **Amounts due** card gives what is due to the employees, the CNSS, the CNAM and the Treasury, and the employer cost.
4. Pick the **entry date** (month end by default), then **Post payroll (2)**.

Once posted, the card shows the entry and its lines.

![A posted payroll and its entry](shot:hr-payroll-posted)

## Cancelling a month

A month posted with a mistake (a salary, an employee missing): correct the records, then **Cancel the payroll** in the card and give the reason. The entry is reversed at its date and the month shows as a simulation again: post it once more. The month stays cancellable while its period is open; the Journals tab sends you here.

## What goes to the books

A miscellaneous entry, *Paie 2026-10 · N collaborateur(s)*:

| Debit | Credit |
|---|---|
| Gross salaries, allowances | Net salaries to pay |
| CNSS and CNAM employer share | CNSS to pay, CNAM to pay |
| | ITS withheld |

## Paying

Salaries, CNSS, CNAM and ITS are paid from Treasury: assign the statement line to the salaries payable account (third party *Employee*) or to the body's account ([Assigning a line to accounts](doc:bank/assign)).

> [!warn] Careful
> - Payroll is computed with **today's** salaries and rules: post each month when it ends. An employee hired or leaving during the month is paid the full month; one with a leave date is paid up to that month.
> - Check the simulation before posting: a cancelled month leaves its entry and its reversal in the books.
> - Vanguard produces no printable payslip.

## See also

- [Headcount and payroll statements](doc:hr/statements)
- [Payroll rules](doc:hr/rules)
