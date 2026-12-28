# 18. Bringing back deleted goals and milestones

Status: accepted, 28 December 2026

## Context

Deleting a goal or a milestone was final. It asked first, but a goal takes its milestones, their
calendar entries and its links to past sessions along, which is a lot to lose to one wrong press.

## Decision

- **What is deleted can be restored for 30 days,** from its own page in Settings. The question before
  deleting says so. It is out of the way because it is rarely needed.
- **It is moved, not marked.** Deleting copies the goal or milestone into `DeletedItem`, with its
  milestones, calendar entries and the links that others had to it, and then deletes it as before.
  Marking it as deleted instead would have meant leaving it out of every query that reads goals,
  milestones, blocks and sessions, where one that was forgotten would show it again.
- **It comes back as it was,** with the same IDs. A test compares every row before and after. Whatever
  has been put on another goal since then stays there.
- **A milestone brings its goal along** if that was deleted after it.
- **It can be deleted for good** at once. A goal takes the milestones deleted from it along, because
  they have nowhere to go back to.
- An account keeps its latest 200. The daily clean-up deletes copies whose 30 days are up, and they
  can't be seen or restored after that even before it has been.

## Consequences

- Deleted goals are kept a while longer, which the privacy page says. The account export has them too.
- The copy is JSON, checked by a schema on the way in and out. When one of the copied tables gets a
  column, that schema stops compiling until it has it as well, with a default for older copies.
- Calendar entries and sessions deleted by themselves still can't be restored.
