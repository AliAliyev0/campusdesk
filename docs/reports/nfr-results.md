# NFR Measurement Results (CD-36)

Measured on 2026-12-28 on `dev` at `0b4ac66` and repeated on later versions, last on 2027-01-01 for v1.1.0. Targets are defined in SRS §4.

## Summary

| NFR | Target | Result | Status |
|---|---|---|---|
| NFR-1 Availability request | 95 % ≤ 1 s, 50 concurrent users | Worst run: p95 249 ms, 0 errors | **Met** |
| NFR-2 Reservation request | 95 % ≤ 2 s, 20 concurrent users | Worst run: p95 493 ms, 0 errors | **Met** |
| NFR-3 Integrity | Exactly 1 of 100 simultaneous requests Confirmed, 10 of 10 runs | 1 of 100 in all 10 runs | **Met** |
| NFR-4 Usability | First booking ≤ 2 min without help, ≥ 3 test users | Three people booked and cancelled in an informal trial. No clock was used; for one of them the whole visit was estimated at 3 to 4 minutes. After that, 1 of 3 timed users booked in about 1 min 30 s | **Partly met** |
| NFR-5 Rule coverage | ≥ 80 % of lines, reported in CI | v1.1.0: 99.6 % (561 of 563 lines). v1.0.0: 100 % (435 of 435) | **Met** |
| NFR-6 Deployability | New person starts the release in ≤ 15 min | Technical trial opened the app in 1 min 2 s and confirmed a demo booking in 1 min 50 s | **Open**, independent first-time setup pending (CD-34) |
| NFR-7 Password storage | BCrypt hashes only; no plain text in database or logs | No password found in either | **Met**, see the note below |

The admin view (CD-28) was not part of this version, so the load and password checks were repeated.

### Release candidate, 2026-12-28

`dev` at `a143637` with all features of CR-2, on the same machine with a fresh database. Future reservations were removed between the booking runs. Every request succeeded.

| Check | p95 of each run | Result |
|---|---|---|
| NFR-1, 3 runs | 131 ms, 89 ms, 61 ms | **Met** |
| NFR-2, first run after the start and 3 more | 153 ms, 99 ms, 93 ms, 68 ms | **Met**; each run stored exactly 400 reservations |
| NFR-7 | Demo password in `pg_dump`: 0 matches, in the logs: 0 matches | **Met** |

### Current version, 2026-12-30

`dev` at `a225f54` with the campus view, on the same machine with a fresh database. Future reservations were removed between the booking runs. Every request succeeded.

| Check | p95 of each run | Result |
|---|---|---|
| NFR-1, 3 runs | 164 ms, 87 ms, 185 ms | **Met** |
| NFR-2, first run after the start and 3 more | 244 ms, 133 ms, 170 ms, 299 ms | **Met**; each run stored exactly 400 reservations |
| NFR-7 | Demo password in `pg_dump`: 0 matches, in the logs: 0 matches | **Met** |

The figures differ between runs and days because other programs were running on the same machine. All are far below the targets.

### Version 1.1.0, 2027-01-01

The code of v1.1.0 on the same kind of set-up, with a fresh database. NFR-1 and NFR-2 were measured **once each**, before the last change of the sign-in pause (`f434e95`), which does not touch these requests.

| Check | Result | Status |
|---|---|---|
| NFR-1, 1 run | p95 53 ms, 0 errors | **Met** |
| NFR-2, 1 run of 400 bookings | p95 136 ms, 0 errors | **Met** |
| NFR-3 | `ConcurrentBookingTest` passes as before. `SeatBookingTest`: 8 simultaneous requests for one seat give one booking, and 8 requests for 8 seats give 8 | **Met** |
| NFR-4 | Not repeated with the new pages | Partly met for v1.0.0 only |
| NFR-5 | 99.6 % of 563 lines; the two lines that no test reaches are in `AccountService` | **Met** |
| NFR-6 | No first-time user has tried the setup guide | **Open** |
| NFR-7 | `pg_dump` of a database with six accounts: 0 matches for the demo password, 6 BCrypt hashes. Logs: 0 matches | **Met** |

## Environment

| | |
|---|---|
| Machine | MacBook, Apple M1, 8 cores, 16 GB available to Docker 29.1.5 |
| System | Docker Compose with the application image built from the commit and PostgreSQL 16, own database volume, `availability-demo` profile |
| Client | The load scripts ran on the same machine, so there is no network delay in the figures |

Other containers were running on the machine. The figures show a margin to the target, not the capacity of a server.

## NFR-1 Availability request

`scripts/nfr/availability_load.py`: 50 concurrent users, 2000 requests per run after 100 warm-up requests, all rooms, today's date.

| Run | p50 | p95 | Max | Errors | Throughput |
|---|---|---|---|---|---|
| 1 | 47 ms | 110 ms | 270 ms | 0 | 927 req/s |
| 2 | 72 ms | 249 ms | 472 ms | 0 | 514 req/s |
| 3 | 59 ms | 188 ms | 515 ms | 0 | 643 req/s |

## NFR-2 Reservation request

`scripts/nfr/booking_load.py`: 20 concurrent users, 400 bookings per run. Each user has its own signed-in session. Every request asks for a different free slot within the daily quota, so every one passes all rules, takes both locks and is stored. Future reservations were removed before runs 1 to 3.

| Run | p50 | p95 | Max | Errors | Throughput |
|---|---|---|---|---|---|
| First after start | 141 ms | 493 ms | 901 ms | 0 | 100 req/s |
| 1 | 72 ms | 115 ms | 175 ms | 0 | 261 req/s |
| 2 | 71 ms | 259 ms | 566 ms | 0 | 197 req/s |
| 3 | 65 ms | 137 ms | 173 ms | 0 | 263 req/s |

After the first run the database held exactly 400 new Confirmed reservations. A repeat on the same data was rejected in full and the script exited with 1, so it does report failures.

**Limit:** there are two demo students, so the 20 sessions share two accounts.

## NFR-3 Integrity

`ConcurrentBookingTest` sends 100 simultaneous requests for one slot to PostgreSQL 16 and checks every response and the stored rows, ten times. It runs in CI on every push and also passed in the local full run (102 tests) on 2026-12-28.

## NFR-7 Password storage

| Check | Result |
|---|---|
| Code | User accounts are created in `SecurityConfiguration` with Spring's delegating password encoder, whose default is BCrypt |
| Database | Full `pg_dump` searched for the demo password: 0 matches. Until v1.0.0 no table had a password column; since v1.1.0 the table `accounts` holds BCrypt hashes |
| Logs | Application and database logs searched after 20 sign-ins per booking run and one failed sign-in: 0 matches for the demo password and for the wrong password |

**Note for v1.0.0:** accounts were demo accounts held in memory, so the database stored no user accounts and no hashes at all. The demo password itself is public: it is in the source code and only active in the `availability-demo` profile. Since v1.1.0 student accounts are stored in the database. The office account takes its password from `CAMPUSDESK_ADMIN_PASSWORD`.

## NFR-4 Usability check

### Informal trial

Reported by the Product Owner on 2026-12-30, after the trial. Three friends of the Product Owner tried the system. The names are left out for privacy.

| Point | Result |
|---|---|
| Sign-in | Done by the Product Owner before the trial |
| Booking | All three booked a time they chose, according to the Product Owner without difficulty |
| Cancelling | All three cancelled, after the Product Owner had shown them how |
| Opinion | They liked the pages and found booking easy |
| Path of one person | Looked around first, tried a time that was taken, saw that it was taken, booked another one and checked in with *I’m here* |
| Time | **Not measured.** The Product Owner estimates 3 to 4 minutes for this whole path, most of it for getting to know the page. No estimate for the other two |

This shows that new users can book. It does not show that the target of 2 minutes is met: nobody took the time, no notes were made during the trial, and the only estimate is above 2 minutes. That estimate covers more than the booking, so it does not show that the target is missed either.

### Timed check: how to run it

1. Three people who have not seen CampusDesk. Give each the web address and a demo account, and the task: "Book Study Room A tomorrow for one hour."
2. Start the clock when the page is open. Stop it when the page shows the confirmed booking. Do not help.
3. Record the times below. Target: each within 2 minutes.

| Test user | Date | Time | Help needed? | What was unclear |
|---|---|---|---|---|
| 1 | 2026-12-30 | about 1 min 30 s | Told to wait for the check-in, no help with the booking reported | Nothing, according to the Product Owner |
| 2 | Not done | | | |
| 3 | Not done | | | |

The time of user 1 was reported by the Product Owner and includes the check-in. The database of the trial site holds the reservation: Study Room A, 15:45 to 16:15, checked in at 15:40. The user chose the time freely instead of the task in step 1.

**Decision of the Product Owner, 2026-12-30:** the check is closed as *partly met*. The one timed user was within 2 minutes, but the requirement asks for three. There was no time for two more before the delivery. It is a known limitation of v1.0.0.

## NFR-6 Setup: trial of the commands

On 2026-12-30 the start commands were run by a script on the machine above, in a new clone of `dev` at `a225f54` with an empty database.

| Step | Time |
|---|---|
| Clone | 3 s |
| Build the image without the build cache | 49 s |
| Start until the health check reports UP | 22 s |

The base images were already on the machine, and nothing had to be installed or read. So this shows only that the commands take little of the 15 minutes. NFR-6 stays open until a new person has followed the setup guide (CD-34).

### December 31 technical setup and first booking

The technical trial started from a fresh clone of `dev` at `1984922` with an empty PostgreSQL volume. The machine ran macOS 26.3.1 on Apple Silicon, with Git 2.50.1, Docker Engine 29.2.1 and Compose v5.0.2 already installed. Docker base images were available. The application image was built without the build cache and started under the `availability-demo` profile. Port 8080 was occupied, so the [setup guide](../../INSTALL.md) workaround using `APP_PORT=8081` was used.

| Checkpoint | Time |
|---|---:|
| Clone | 3 s |
| Application image build without the build cache | 48 s |
| Start to health response `UP` | 9 s |
| Clone to CampusDesk open in Chromium | **1 min 2 s** |
| Clone to first confirmed demo booking visible in *Your bookings* | **1 min 50 s** |

Chromium 160 used the narrow-screen view. The first-booking time includes retries after adjusting browser automation selectors. This automated technical trial verifies startup and booking on an existing development machine. An independent first-time participant was unavailable, so NFR-6 remains unverified. [CD-34 trial record](https://linear.app/campusdesk/issue/CD-34#comment-38a4c083-88a3-4432-a027-7fc932a90817)

## Repeat the load tests

```sh
docker build -t campusdesk:nfr .
export APP_IMAGE=campusdesk:nfr APP_PORT=18099 SPRING_PROFILES_ACTIVE=availability-demo
docker compose -p campusdesk-nfr up -d --no-build
python3 scripts/nfr/availability_load.py http://127.0.0.1:18099
python3 scripts/nfr/booking_load.py http://127.0.0.1:18099
docker compose -p campusdesk-nfr down -v   # deletes the test database
```
