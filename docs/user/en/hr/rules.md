# Payroll rules

The **Payroll rules** tab sets, for each company, the payroll regime, the contribution rates and the salary tax brackets.

**Who:** administrator, partner, finance and administration lead or manager, with the HR module.

![The payroll rules](shot:hr-rules)

## The regime

**Regime applicable to the company**: *Standard regime · taxes and contributions*, or *GTA regime · exemptions* (which ticks the three exemptions). The **CNSS exemption**, **CNAM exemption** and **ITS exemption** boxes can also be set one by one. Each company keeps its own settings.

## Rates and brackets

- The labels of the social security body, the health insurance and the payroll tax.
- The CNSS and CNAM **employee** and **employer** rates, in %.
- The **monthly CNSS ceiling** (0 = none) and the **monthly ITS deduction**.
- The ITS **monthly progressive brackets**: each bracket up to a ceiling, with its rate; the last one stays open. **+ bracket** adds one.

Click **Save rules**.

## How payroll is computed

| Item | Computation |
|---|---|
| Gross | salary + allowances |
| CNSS (employee and employer) | on the gross, up to the ceiling |
| CNAM | on the whole gross |
| Taxable base | gross − employee CNSS − employee CNAM − deduction |
| ITS | monthly progressive brackets on the taxable base |
| Net pay | gross − employee deductions − ITS |

The card on the right gives the accounts of the payroll entry (they are set in the chart of accounts).

> [!warn] Careful
> The default rates and brackets are to be checked against the regulations in force. A payroll already posted is never recomputed.

## See also

- [The month's payroll](doc:hr/payroll)
