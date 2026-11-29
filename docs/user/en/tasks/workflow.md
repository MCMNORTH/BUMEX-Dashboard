# The board's stages and rules

Each floor has **one board**: its stages (the columns) and the rules for moving cards. All the floor's engagements follow it: a stage added appears on each.

**Who:** the administrator, partners, the finance and administration lead, and the managers whose floor it is. The others see the board read-only.

![Statuses and rules: start from a model (1), the stages (2), the moves (3)](shot:tasks-rules)

Open **Tasks › Statuses and rules** (or the button of the same name above the board).

## Starting from a model (1)

**Start from** applies a model: *Standard* (four stages, the last one done), *Development* or *Audit* (five stages, from planning to report). **or copy the board of** takes another floor's. Nothing is saved before **Save the board**.

## The stages (2)

For each stage:

- **Stage**: its name (40 characters, unique);
- **Counts as**: what it stands for in the figures (*Backlog*, *To do*, *In progress*, *In review*, *Blocked*);
- **Completed**: the stage where the ticket is done (only the reporter moves it there);
- **Default**: the new tickets' stage (only one; it cannot force an estimate);
- **Force estimate**: a ticket with no estimate cannot enter it without giving one;
- **Cards**: the number of tickets in it.

**Up** and **Down** change the order; **Add a stage** creates one (twelve active stages at most). A stage is never deleted: **Archive** takes it off the board once its cards are moved; **Restore** brings it back.

## The moves (3)

- **Allow backward movement**: to an earlier stage.
- **Allow skipping forward**: without going through each stage.
- **Allow reopening completed cards**.
- **Require a reason for backward moves or reopening**: the reason is asked and kept in the history.
- **Custom transitions**: a *From ↓ · to →* grid ticks each move allowed (↩ a move back, ⟲ a reopening); Vanguard warns when a stage can no longer be left or reached.

**Try a move** checks a move before saving: *Allowed* (with the reason or estimate that will be asked), or why it is refused.

## Saving

**Save the board** applies it to all the floor's engagements; no card changes stage. **Discard the changes** goes back to the saved version. If someone saved meanwhile, reload the page.

The stage names are the floor's own: they read the same in both languages.

> [!tip] Good to know
> Moving to a completed stage stays the ticket reporter's, whatever the rules.

## See also

- [The board](doc:tasks/board)
- [Creating tickets](doc:tasks/create)
