# Demo Script (15 minutes)

For the rehearsal and the final demo (CD-40). The names are a proposal: each member speaks about work they did. Say it in your own words.

## Before the demo

1. Start with fresh demo data: `./scripts/reset-demo.sh` (CD-33). It deletes the local database.
2. Sign in to the admin panel (`/admin`, `facilities`), open *Students* and create a second student. Keep the temporary password for step 2:15.
3. Use two browsers, or one normal and one private window: Aylin (`20270001`) in the first, the new student in the second. The admin panel can be open next to a student, because it has its own sign-in.
4. Prepare tabs for GitHub (PR #10, the Actions page, the commits of CD-17 and CD-59) and for the Linear board.
5. All live steps use *tomorrow*, so they work at any time of the day.
6. Keep the pictures of the [final report](final-report.md) ready in case the network or the projector fails.

## Script

| Time | Speaker | Do | Say |
|---|---|---|---|
| 0:00 | Ali | Show the sign-in page | "Students walk to a study room and find it taken. CampusDesk shows which room is free and lets them book it." |
| 0:45 | Ali | – | "The client is the facilities office of a university. We had no external client, so I decided as the Product Owner. Four features were planned. Two change requests added more, and one changed a rule." |
| 1:30 | Jalil | As Aylin: tomorrow, 1 h, Study Room A, 11:00, *Book* | "Day, length, time. The server checks every rule again: opening hours, two bookings per day, overlap, 60 days." |
| 2:15 | Jalil | As the new student: sign in with the temporary password, choose a password | "The university creates the account. Nothing else opens before the student has an own password." |
| 3:00 | Jalil | Both: Computer Lab, 15:00. Aylin takes seat 5; the other student sees it crossed out and takes seat 6 | "Two students at the same time in one room. Each seat can be taken once." |
| 4:00 | Jalil | As the new student: Study Room A at 11:00, *Tell me when it is free*. As Aylin: cancel it | "It asks before it cancels. The waiting student is told, and the first to book gets it." |
| 5:30 | Ali | Admin panel: *Overview*, *Reservations*, cancel one with a reason, *Rooms*, *Usage* | "The office works in its own panel. It must give a reason, and the student reads it." |
| 7:00 | Jalil | Commits of CD-59: Red, then Green | "Ali found in a review that a stranger could lock out the admin. First a test that fails, then the code." |
| 8:00 | Jalil | `ConcurrentBookingTest` and the sequence diagram | "100 requests for the same time at the same moment give exactly one booking. The database locks the room." |
| 9:00 | Ali | PR #10, then a run on Actions | "A failing test blocks the merge. Only a tested and healthy version is published." |
| 10:00 | Ali | [rollback.md](../process/rollback.md) | "We deployed two bad versions on purpose and went back. One took 13 seconds. The other needed the backup." |
| 11:00 | Ali | CR-1 and CR-3 in the [change log](../requirements/change-log.md) | "At most two bookings per day came later, and tests showed that we needed a lock. CR-3 changed the overlap rule from rooms to seats." |
| 11:45 | Ali | D-1 in the [defect log](../defects/defect-log.md) | "The rule was tested and right, but nobody called it. A review found it. Since then a new check must be seen failing once." |
| 12:30 | Ali | Linear board, [flow metrics](../process/flow-metrics.md) | "Kanban: a limit on work in progress, and members pull work. The bottleneck was Review." |
| 13:15 | Tahircan, Furkan | #61, #63 and #68 | Own work: the setup guide with the reset script, and reservations that become Completed by themselves (Tahircan); the question before cancelling and the message for a closed room (Furkan, with Tahircan) |
| 14:00 | Ali | Section 10 of the [final report](final-report.md) | "What it cannot do yet: no e-mail, no connection to the register of the university, one shared admin account." |
| 14:30 | All | – | Questions |

## Questions we should expect

| Question | Short answer |
|---|---|
| Kanban has no sprints. Why did you have three? | They were milestones, the target dates of the course, with a misleading name. The proposal of 2026-12-13 says "milestones, not as Scrum sprints". We corrected the name on 2026-12-30. |
| Did you plan everything at the start? | 39 items. 23 came later, each with a date and a source. Kanban allows that. |
| Did you keep the WIP limits? | Not always. Review was over its limit from December 15 to 18, on December 28 and 29 one person had three items in progress instead of two, and on January 1 seven items were in Review at once. We recorded it and worked on the review waits. |
| Was every change reviewed before the merge? | No. 23 of the first 49 pull requests were merged without an approval. The policy lists them, and most were reviewed afterwards. Since #50 every merge has one. |
| How do you know that two people cannot book the same time? | `ConcurrentBookingTest`: 100 requests at once, ten times, exactly one booking each time. It runs on every push. |
| What does a student do after booking? | A reminder comes 2 hours before the start. Cancelling is possible until 1 hour before. From 15 minutes before until 15 minutes after the start the student presses *I'm here*, once. Without it the room is free again about a minute later. |
| What if somebody leaves early? | The room stays booked until the end. There is no check-out; it is an idea for a later version. |
| Did real users try it? | Three friends of the Product Owner booked and cancelled, without a clock. A fourth new user was timed: about 1 min 30 s, the target is 2 minutes. The requirement asks for three timed users, so the report says *partly met*. This was v1.0.0; the new pages were not timed. |
| Did you use AI? | Yes, throughout: documents, code, tests and pull requests. Section 12 of the final report says where, and how we checked it. Each of us explains their own part. |
| Would you use Kanban again? | Ali would choose Scrum, for the planning at the start of each Sprint and clear roles. Waiting for approval was our own rule, not a rule of Kanban. |
| Who was the client? | The team. There was no external client, and the proposal says so. |
| Is it safe to use for real? | Closer than v1.0.0, but not yet. Accounts are stored with BCrypt hashes, the first password must be changed and wrong passwords cause a pause. Missing are a connection to the university sign-in, one account for each employee, and HTTPS in front of the application. |
| Was everything developed test-first? | No. The rules of v1.0.0 were, and the sign-in protection of v1.1.0. The seats, the accounts and the 60 days have tests, but no failing test was committed first. |
| Why no separate front end project? | One application is easier to set up and to deploy for this size. The pages only use the REST API, so they can be separated later. |
| Why was the 3D view removed? | It looked good, but it was hard to see what a click does, and it needed a wide screen and WebGL 2. |

## Rehearsal record

| Date | Present | Length | What to change |
|---|---|---|---|
| | | | |
