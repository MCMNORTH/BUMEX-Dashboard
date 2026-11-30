# Loans

The **Loans** tab follows each loan of the entity: its schedule (computed, or taken from the bank's table), the instalments paid and those overdue. Paying an instalment posts it.

**Who:** the Treasury module. Creating a loan: administrator, partner, finance and administration lead, accountant or manager; paying an instalment and posting the drawdown, a posting role.

## The list and the schedule

![The loans (1), the loan picked (2) and the instalment to pay (3)](shot:bank-loans)

1. Open **Treasury › Loans**. At the top **(1)**: the active loans, the outstanding principal, the overdue instalments and the interest left to pay.
2. Each loan gives its lender, amount, rate, term, method, instalments paid, amount left and **next instalment** (red when overdue, orange within 30 days).
3. Click a loan **(2)**: its schedule shows below, with each instalment's status (*paid on…*, *overdue*, *upcoming*). **Export (Excel)** downloads it.

## Paying an instalment

On the next unpaid instalment **(3)**: pick the **Payment date**, then **Pay**. Instalments are paid in order.

Entry: the loan account (principal), the interest and the fees on the debit side, the bank on the credit side for the total.

## Creating a loan

1. Click **New loan**.

   ![A new loan and its schedule preview](shot:bank-loan-new)
2. Fill in the **Lender**, the **Contract reference**, the **Bank account** for drawdown and repayments (it sets the currency), the **Amount borrowed**, the **Annual rate**, the **Term (months)**, the **Drawdown date**, the **Frequency** (monthly or quarterly), the **Method** (*Equal instalments* or *Equal principal*) and the **Fees per instalment**.
3. **Schedule**: *Computed automatically*, or *Entered from the bank's table* — type the instalments or **Import (Excel)** the table (columns Date, Principal, Interest, Fees).
4. The loan and interest accounts and the journal are those of the settings; change them if needed.
5. Leave **Post the drawdown** ticked to post the arrival of the funds (bank on the debit side, loan on the credit side) on the drawdown date.
6. Check the **Schedule preview**, then **Save loan**.

> [!warn] Careful
> - A paid instalment no longer changes; a schedule entered by hand can be edited for the instalments to come (**Edit schedule**).
> - **Pay** asks for confirmation (principal, interest, fees, date). If the debit line is already imported, the box **Reconcile with the statement line of …** (ticked) links it to the instalment; otherwise, the line imported later suggests the instalment in the reconciliation. Do not assign it to the loan: it would be refused.
> - The figures at the top add up loans in every currency without converting them.
> - A loan with paid instalments cannot be deleted.

## See also

- [Reconciling the statement](doc:bank/reconcile)
- [The cash forecast](doc:bank/forecast)
