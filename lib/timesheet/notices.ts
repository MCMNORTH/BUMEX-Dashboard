// The timesheet's notifications, stored in English like the others and said in the person's language when shown
// (lib/notifications/localize.ts, which knows each of these sentences). Each names its week; its subject is the Temps
// room's tab of that week (lib/timesheet/link.ts): the review for a reviewer, their own sheet for the person.

type Notice = { title: string; body: string };

export const timesheetNotice = {
  /** to the reviewers: someone sent their week */
  submitted: (name: string, week: string): Notice => ({
    title: "Timesheet submitted",
    body: `${name} submitted the timesheet for the week of ${week} for review.`,
  }),
  approved: (week: string): Notice => ({
    title: "Timesheet approved",
    body: `Your timesheet for the week of ${week} was approved.`,
  }),
  /** returned for changes; reopened: it had been approved */
  returned: (week: string, reason: string, reopened: boolean): Notice => ({
    title: "Timesheet needs changes",
    body: reopened
      ? `Your approved timesheet for the week of ${week} was reopened for changes: ${reason}`
      : `Your timesheet for the week of ${week} was returned: ${reason}`,
  }),
  /** a reviewer's reminder: a week not sent, or returned and not sent again */
  reminder: (week: string, returned: boolean): Notice => (returned
    ? { title: "Timesheet correction reminder", body: `Please correct and resubmit your timesheet for the week of ${week}.` }
    : { title: "Timesheet reminder", body: `Please complete and submit your timesheet for the week of ${week}.` }),
};
