# Employee records

Each employee of the floor has a **record**: identity, job, contract, salary and allowances. Payroll is computed from these records.

**Who:** the HR module. Creating and editing a record: administrator, partner, finance and administration lead or manager.

## The list

![The employees](shot:hr-employees)

Open **Human resources › Employees**. Each record gives the employee ID, the name, the job, the department, the category, the contract, the hire date, the **monthly gross** (salary and allowances), the **estimated net**, their **planning** load and their Vanguard account. **Include leavers** shows former employees too; **Export (Excel)** downloads the list (salaries included).

## Creating or editing a record

1. **New employee**, or click a record.

   ![An employee's record and their estimated payslip](shot:hr-employee-sheet)
2. **First name**, **Last name**, **Job title**, **Department**, **Category** (Partner, Manager, Senior, Assistant, Intern, Support), **Contract** (Permanent, Fixed-term, Internship, Contractor, Partner), **Hire date**.
3. **Email** (it links the record to the person in the *People* tab) and **Phone**.
4. **Monthly gross salary** and **Monthly allowances and bonuses**.
5. **Create record** or **Save**.

The employee ID is given automatically, after the highest (`P001`, `P002`…; a deleted record's number is not given again). The **Estimated payslip** card on the right shows, from the [payroll rules](doc:hr/rules), the gross, the CNSS, CNAM and ITS deductions, the net pay and the employer cost.

For an existing record: the **leave date** and the **status** (*Active* or *Left the company*), the **assignments** (made in Engagements › Planning) and the **posted payslips** of the last twelve months.

> [!warn] Careful
> - A leave date to come keeps the person *Active* until then: they are paid up to that month. A leave date today or past sets the record to *Left the company*; removing the date brings them back.
> - A record present in a payroll cannot be deleted: set it to *Left the company*.

## See also

- [The month's payroll](doc:hr/payroll)
- [The floor's people](doc:hr/people)
