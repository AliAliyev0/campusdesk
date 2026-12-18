CREATE TABLE reservation_quota_locks (
    id INTEGER PRIMARY KEY
);

INSERT INTO reservation_quota_locks (id)
SELECT low.part + high.part * 16
FROM (VALUES (0), (1), (2), (3), (4), (5), (6), (7),
             (8), (9), (10), (11), (12), (13), (14), (15)) AS low(part)
CROSS JOIN
     (VALUES (0), (1), (2), (3), (4), (5), (6), (7),
             (8), (9), (10), (11), (12), (13), (14), (15)) AS high(part);

CREATE INDEX reservations_student_date_status_idx
    ON reservations (student_username, reservation_date, status);
