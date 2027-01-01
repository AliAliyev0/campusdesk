# Health Check, Logs and Rollback (CD-35)

## 1. Health check and logs

| What | How |
|---|---|
| Health | `GET /actuator/health` returns `{"status":"UP"}`, only after the database connection and the migrations succeeded. `scripts/deploy-test.sh` fails when this does not happen within 90 seconds |
| Application logs | Standard output: `docker compose -p campusdesk-test logs app` (add `-f` to follow, `--since 10m` for recent lines) |
| After a failed deployment | The script prints the last 80 log lines and the command for going back |

Lines to look for: `Started CampusDeskApplication` (running), `Migrating schema` (the database changes), `Schema-validation: missing column` (this version does not fit the database).

## 2. Rollback

Every version is an image tagged with its commit SHA, so going back means deploying the previous tag.

1. **Before every deployment that contains a migration, take a backup:**
   ```sh
   export APP_IMAGE=unused   # Compose only needs a value here
   docker compose -p campusdesk-test exec -T db pg_dump -U campusdesk --clean --if-exists campusdesk > backup.sql
   ```
2. **Deploy the previous version.** The failed deployment prints this command:
   ```sh
   scripts/deploy-test.sh ghcr.io/alialiyev0/campusdesk:<previous-sha>
   ```
3. **Only if the previous version does not start because of the database**, restore the backup and repeat step 2. **Everything stored after the backup is lost:**
   ```sh
   docker compose -p campusdesk-test stop app
   docker compose -p campusdesk-test exec -T db psql -U campusdesk -c 'drop schema public cascade; create schema public'
   docker compose -p campusdesk-test exec -T db psql -U campusdesk -v ON_ERROR_STOP=1 < backup.sql
   ```

## 3. Database compatibility

Flyway only migrates forward: rolling back the application does **not** undo a migration. The previous version then runs on the newer schema. Flyway accepts that with a warning, but Hibernate checks at start that every table and column it needs is there.

| Migration in the new version | Previous version on the new schema | Rollback |
|---|---|---|
| Adds a table, an index or a nullable column | Works | Previous image only |
| Adds a required column without a default | Starts, but its inserts fail | Backup needed |
| Renames or drops a table or column in use | Does not start | Backup needed |

**Rule for new migrations:** only add. To rename or drop, add the new column first, and remove the old one in a later release, when no version that uses it can come back.

Going back past the existing migrations: V2 only adds a table and an index, so a version from before V2 can start on it, but it does not enforce the daily quota. V3 only adds two optional columns, so a version from before V3 can start on it, but its cancellations store no reason. V4 also adds two optional columns; a version from before V4 offers no check-in and shows missed reservations only as Cancelled.

| Migration | An older version on the new schema |
|---|---|
| V5: notifications and time of the reminder | Starts, but creates no notifications |
| V6: closed days | Starts, but **accepts bookings on closed days** |
| V7: notification about a closed room | Starts. A version with V5 or V6 does not know this kind: the notifications of a student who has one fail to load |
| V8: waiting list | Starts, but tells no waiting students |
| V9: accounts | Starts, but registered students cannot sign in. Their bookings stay |
| V10: student number and e-mail | Starts. Accounts created by the older version have neither |
| V11: accounts from the university | Does not ask for a new password in place of a temporary one, and lets deactivated students sign in. It cannot create accounts without a phone number |
| V12: seats | Books every room as a whole again and does not see that seats are numbered. Its bookings then hold all seats, also after the update |
| V13: number of the password | Starts, but a new password does not end the other sign-ins of the student |

Before going back from V7 or later to a version with V5 or V6, delete the unknown messages:

```sh
docker compose -p campusdesk-test exec -T db psql -U campusdesk -c "delete from notifications where kind = 'RoomClosed'"
```

This follows from the migrations and the code; it was not rehearsed.

## 4. Rehearsal, 2026-12-28

Good version: `dev` at `0b4ac66`. Two bad versions were built from it in isolated copies and never pushed. Both listen on the wrong port, so their health check fails, and each contains a migration V3. Each ran in its own throwaway environment.

| Step | A: V3 adds a nullable column | B: V3 renames a column in use |
|---|---|---|
| Good version deployed, one booking made, backup taken | UP, booking stored | UP, booking stored |
| Bad version deployed | Health check fails, exit code 1; schema is now at V3 | Health check fails, exit code 1; schema is now at V3 |
| Previous tag deployed | **UP after 13 s** | **Does not start:** `missing column [student_username]` |
| Backup restored, previous tag deployed | Not needed | **UP after 9 s** (restore and deployment) |
| Earlier booking still there, new booking accepted | Yes | Yes |

The bad version was detected after 42 s, because the rehearsal allowed 20 health checks. With the default of 45 checks it takes about 90 s.

**Found and fixed:** the first version of the "Roll back with" hint named the image that ran before, even if that one was broken too. The script now only suggests a version that was healthy. Checked with two bad deployments in a row.

**Limits:** rehearsed on a developer laptop with a nearly empty database. A restore takes longer with more data.
