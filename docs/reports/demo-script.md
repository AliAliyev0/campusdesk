# Demo Script (15 minutes)

For the rehearsal and the final demo (CD-40). The names are a proposal: each member speaks about work they did. Say it in your own words.

## Before the demo

1. Start with fresh demo data: `./scripts/reset-demo.sh` (CD-33). It deletes the local database.
2. Open three browser windows that do not share a session, each at least 900 pixels wide: Aylin, Mehmet and the facilities office. Two normal windows of one browser share the session.
3. Prepare tabs for GitHub (PR #10, the Actions page, the commits of CD-11) and for the Linear board.
4. Rooms can only be booked between 08:00 and 22:00. All live steps use *tomorrow*, so they work at any time of the day.
5. Keep screenshots of each live step in case the network or the projector fails.

## Script

| Time | Speaker | Do | Say |
|---|---|---|---|
| 0:00 | Ali | Show the start page | "Students walk to a study room and find it taken. CampusDesk shows which room is free. Each floor is a room, each window is half an hour. See a light? Take a seat." |
| 0:45 | Ali | – | "We had no external client, so I decided as the Product Owner, and every decision is written down with its date. Four features were planned. Nine more came with one change request." |
| 1:30 | Jalil | As Aylin: tomorrow, Study Room A, 11:00, 1 hour, *Book 11:00* | "The server checks every rule again: length, opening hours, two bookings per day, and overlap." |
| 2:30 | Jalil | As Mehmet: the same room, 11:30 | "Taken until 12:00. He can take the next free time or ask to be told when this one is free." Press *Tell me when it is free*. |
| 3:30 | Jalil | As Aylin: *Cancel booking*, confirm | "It asks first. The window is lit again." |
| 4:15 | Jalil | As Mehmet: *Notifications* | "Mehmet is told. The first to book gets it." Press *Book it*. |
| 5:30 | Ali | As facilities: *Bookings*, *Choose days*, tomorrow. Open the booking of Mehmet, *Cancel booking*, *Room maintenance or defect* | "The office must give a reason, and the student reads it." |
| 6:15 | Ali | *Usage* | "How much each room is used. Click an hour to see the bookings behind it." |
| 7:00 | Jalil | Commits of one rule: Red, then Green | "First a test that fails, then the code. We never squash, so you can check it." |
| 8:00 | Jalil | `ConcurrentBookingTest` and the sequence diagram | "100 requests for the same time at the same moment give exactly one booking. The database locks the room." |
| 9:00 | Ali | PR #10, then a run on Actions | "A failing test blocks the merge. Only a tested and healthy version is published." |
| 10:00 | Ali | [rollback.md](../process/rollback.md) | "We deployed two bad versions on purpose and went back. One took 13 seconds. The other needed the backup." |
| 11:00 | Ali | CR-1 in the [change log](../requirements/change-log.md) | "At most two bookings per day came later. The estimate said no schema change. Tests with simultaneous requests showed that we needed a lock." |
| 11:45 | Ali | D-1 in the [defect log](../defects/defect-log.md) | "The rule was tested and right, but nobody called it. A review found it. Since then a new check must be seen failing once." |
| 12:30 | Ali | Linear board, [flow metrics](../process/flow-metrics.md) | "Kanban: no sprints, a limit on work in progress, and members pull work. Three milestones were target dates. The bottleneck was Review." |
| 13:15 | Tahircan, Furkan | #61, #63 and #68 | Own work: the setup guide with the reset script, and reservations that become Completed by themselves (Tahircan); the question before cancelling and the message for a closed room (Furkan, with Tahircan) |
| 14:00 | Ali | Section 9 of the [final report](final-report.md) | "What it cannot do yet: no university sign-in, no e-mail, no phone design." |
| 14:30 | All | – | Questions |

## Questions we should expect

| Question | Short answer |
|---|---|
| Kanban has no sprints. Why did you have three? | They were milestones, the target dates of the course, with a misleading name. The proposal of 2026-12-13 says "milestones, not as Scrum sprints". We corrected the name on 2026-12-30. |
| Did you plan everything at the start? | 39 items. 15 came later, each with a date and a source. Kanban allows that. |
| Did you keep the WIP limits? | Not always. Review was over its limit from December 15 to 18, and on December 28 and 29 one person had three items in progress instead of two. We recorded it and worked on the review waits. |
| Was every change reviewed before the merge? | No. 23 of the first 49 pull requests were merged without an approval. The policy lists them, and most were reviewed afterwards. Since #50 every merge has one. |
| How do you know that two people cannot book the same time? | `ConcurrentBookingTest`: 100 requests at once, ten times, exactly one booking each time. It runs on every push. |
| What does a student do after booking? | A reminder comes 2 hours before the start. Cancelling is possible until 1 hour before. From 15 minutes before until 15 minutes after the start the student presses *I'm here*, once. Without it the room is free again about a minute later. |
| What if somebody leaves early? | The room stays booked until the end. There is no check-out; it is an idea for a later version. |
| Did real users try it? | Three friends of the Product Owner booked and cancelled, without a clock. A fourth new user was timed: about 1 min 30 s, the target is 2 minutes. The requirement asks for three timed users, so the report says *partly met*. |
| Did you use AI? | Yes, throughout: documents, code, tests and pull requests. Section 10 of the final report says where, and how we checked it. Each of us explains their own part. |
| Would you use Kanban again? | Ali would choose Scrum, for the planning at the start of each Sprint and clear roles. Waiting for approval was our own rule, not a rule of Kanban. |
| Who was the client? | The team. There was no external client, and the proposal says so. |
| Is it safe to use for real? | Not yet. The accounts are demo accounts in memory. The university sign-in would come first. |

## Rehearsal record

| Date | Present | Length | What to change |
|---|---|---|---|
| | | | |
