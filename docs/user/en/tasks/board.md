# The board

The **board** arranges the floor's tickets in columns, one per stage (To do, In progress, In review, Done…). Moving a ticket forward means moving its card.

**Who:** everyone sees the board of the engagements they can open. Moving a card: its reporter, its assignee, the engagement's manager or the administrator. Only the reporter moves it to the completed stage.

![The board: a column (1), a card (2), the statuses and rules (3)](shot:tasks-board)

## Reading the board

- A column's header **(1)** gives its name, its number of cards and the hours left; the arrow folds it.
- A card **(2)** shows the title, the engagement, the labels, the key (ADV-12) and its type, the estimate or the time left, the due date (red when past), the priority and the assignee. The **Log time** clock opens the [quick entry](doc:time/log).
- The completed column shows its last thirty cards.
- **Statuses and rules (3)** opens the [board's stages and rules](doc:tasks/workflow), for whoever may change them.

A click on a card opens [its page](doc:tasks/ticket); so does Enter, when it has the focus. Dragging the board's background scrolls it.

Stage names are the floor's own: they read the same in French and in English.

## Moving a card

1. Drag the card to another column.
2. While dragging, a refused column is greyed out and says why: *one step at a time*, *no going back*, *no reopening*, *the reporter signs off*, *not allowed*. An allowed column may say *reason asked* or *estimate asked*.
3. Drop it: the card changes column at once; if the server refuses, it goes back and the message says why.

The assignee and the reporter are told of the change; the ticket's history keeps it.

### A reason asked

Going back to an earlier stage, or reopening a finished ticket, may ask for a **reason** (depending on the board's rules). A field opens: type the reason, then **Move to…** (or Enter). The reason is kept in the history.

![The reason asked to go back to "À faire"](shot:tasks-reason)

### An estimate asked

A stage may require the ticket to be estimated (for example *En revue*). For a ticket with no estimate, Vanguard asks for it: pick 1, 2, 4 or 8 h or type a number (4, 2.5, 1h30), then **Estimate and move to…**. The estimate is saved on the ticket.

![The estimate asked to enter review](shot:tasks-estimate)

## On a touch screen

Cards are not dragged: each card has a stage picker. Refused stages are greyed out there with the reason; the reason or the estimate is asked in place. On a phone, the board shows one column at a time, the stages as chips above it.

> [!tip] Good to know
> - With no engagement chosen, the board shows all the floor's engagements, each card with its engagement. Narrowed to one engagement, each column has **+ Create** ([Creating tickets](doc:tasks/create)).
> - **Group** arranges the cards in lanes by assignee, priority or engagement.

## See also

- [The list and filters](doc:tasks/list)
- [The board's stages and rules](doc:tasks/workflow)
