# Stakeholder Analysis

CampusDesk gives students access to study rooms and laboratories while the facilities office manages availability and room closures. This analysis follows the [project proposal](../proposal.md) and [SRS v1.0](srs.md). There is no external client: the team acts as the client and the Product Owner (Ali) speaks for each stakeholder role (see proposal §3). The contact arrangements below describe how each role's view is represented and recorded.

| Stakeholder | Uses CampusDesk | Goals and needs | Conflicts and trade-offs | Decision authority | Contact arrangement |
|---|---|---|---|---|---|
| Student | Yes, student view | Find a free room quickly, reserve a suitable slot, understand rejection reasons and cancel a booking when plans change. | Students may compete for the same slot. Longer reservations benefit one group while reducing availability for others. | Selects room and time and can cancel their own confirmed reservation within the student cancellation window. | Represented by the team: both members walk through booking and cancellation as a student during each milestone demo; the Product Owner records findings in `docs/meetings/`. |
| Facilities administrator | Yes, admin view | See reservations, resolve conflicts, and close rooms for maintenance or an operational issue. | A room closure can disrupt study plans. Existing reservations require case-by-case handling. | Can close or reopen rooms, filter reservations, and cancel any confirmed reservation. The Product Owner approves changes to reservation policy. | The Product Owner acts as the facilities office and reviews room closure and cancellation scenarios at each milestone demo; decisions go into the SRS or `change-log.md`. |
| Cleaning and security staff | No, affected by room use | Clean and secure rooms at suitable times and understand when occupancy may affect their work. | Cleaning, locking, and unexpected security needs can coincide with bookings. Occupancy information is enough for most coordination. | Reports maintenance windows and safety concerns through facilities. The administrator decides what to close or cancel in CampusDesk. | Not contacted directly (no external client). The Product Owner records their assumed constraints as SRS assumptions; in the system, the admin relays room-level timing when coordination is needed. |
| Product Owner | Yes, for MVP review and demos | Keep the MVP aligned with user needs, course scope, and documented acceptance criteria. | Student convenience, facilities constraints, and the sprint deadline can compete for priority. | Approves requirement changes and resolves cross-role trade-offs. Records decisions in the SRS or the requirement change log. | The team records open questions in Linear, discusses them at milestone reviews, and logs approved changes in the repository. |

## How trade-offs affect the MVP

- **Competing bookings.** Student access depends on accurate availability and first-come booking validation. Confirmed reservations hold their slot and adjacent bookings remain possible. The two-hour limit preserves access for other students. See SR-1, SR-4, SR-6 and SR-7.
- **Facilities closures.** Closing a room prevents new bookings. Existing reservations are kept, and the administrator can resolve them individually. This preserves oversight when maintenance and a scheduled booking collide. See SR-11 and SR-14.
- **Staff coordination.** Facilities can relay room and time information to cleaning and security staff. In the MVP their constraints are represented by the Product Owner and recorded as assumptions.

## Review questions

| Question to validate | Who should confirm | Evidence to record |
|---|---|---|
| Can a student interpret a free slot and complete a booking after a cancellation? | Both team members acting as students; confirmed by the Product Owner | Demo notes for SRS scenarios S-1 and S-2 |
| Is the admin closure flow adequate when a room already has confirmed bookings? | Product Owner acting as facilities office | Demo notes for SRS scenario S-3 |
| What notice and room-level information do cleaning and security staff need? | Product Owner on behalf of staff | Assumption to be added to SRS §8 when decided |

Drafted with Codex assistance and checked against the proposal and SRS. Contact arrangements updated to the team-as-client decision.
