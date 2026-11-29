# A ticket's page

A ticket's page gathers everything about it: its title and description, its sub-tasks, linked tickets and attachments, its stage, its details and its activity.

**Who:** everyone reads the tickets of their engagements. Editing: the administrator, the engagement's manager, or the assignee; a shareholder sees a summary only.

![A ticket's page: the title (1), Add (2), the stage (3) and the details (4)](shot:tasks-ticket)

## At the top

- The trail: the floor, the engagement (a link to it) and the ticket's key.
- **Add (2)**: a **Sub-task**, a **Link to a ticket** or an **Attachment**.
- **•••**: **Copy the key**, **Copy the link** (the address that reopens this ticket), **Open the mission**, **Delete the ticket**.

## The title and the description

- Click the **title (1)** to edit it; Enter saves, Esc cancels.
- Click the **description** (or *Add a description…*): the bar sets bold, italic, a heading, bullet, numbered or check lists, and inserts a link. **Ctrl/⌘ Enter** or **Save** saves it; **Esc** cancels.

## Sub-tasks, linked tickets, attachments

![The sub-tasks and the linked tickets](shot:tasks-subtasks)

- **Sub-tasks**: the bar and *N / M done* follow progress. Tick a sub-task done; click its title to change it; choose its **owner** and its **due date**; **Up**, **Down**, **Delete**. The field at the bottom adds one. A sub-task's owner may tick it even without the right to edit the ticket.
- **Linked tickets**: grouped by relation (*relates to*, *blocks*, *is blocked by*, *duplicates*, *has action item*…). To add one: **Add › Link to a ticket**, choose the relation, type a key (ADV-3) or a title, then pick the ticket. **×** removes the link.
- **Attachments**: **+** adds a file, or drag one or more onto the section (PDF, Office, text, CSV, images, e-mails, ZIP; 10 MB at most); *All*, *Images*, *Documents* filter; **×** deletes. Attaching and removing: the administrator, the engagement's managers, the ticket's assignee and reporter.

## The stage (3)

The **Status** picker moves the ticket, with the board's rules: greyed stages and their reason, reason or estimate asked ([The board](doc:tasks/board)). The reporter also has **Sign off → Done**. A banner says what is left to do: assign it, sign it off, document a blocker, agree a new date, estimate it…

## The details (4)

Each field saves as soon as it changes:

- **Assignee** (**Assign to me** to take it) and their load; **Reporter**; **Priority**; **Type**; **Due**.
- **Estimate**: click to enter it (1, 2, 4, 8, 16 h or a number); **Time spent**: the hours logged on the ticket, what is left, and **Log time**.
- **Labels**: type then Enter (ten at most); **×** removes one.
- **Mission**: a manager can move the ticket to another engagement; it restarts at the board's default stage.
- **Client** and **GitHub** (an issue's link, to add or edit).

Each change is written to the ticket's [activity](doc:tasks/comments); the assignee and the reporter are told of a reassignment or a stage change.

> [!tip] Good to know
> - The page reads itself again every minute while it is open.
> - On a narrow screen, the stage moves under the title and the details fold under **Details**.
> - **Esc**, outside a field, closes the ticket and goes back to the board or the list (as **←** does).

## See also

- [Comments, mentions and history](doc:tasks/comments)
- [Logging time](doc:time/log)
