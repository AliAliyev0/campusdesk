-- Set only when an admin cancelled the reservation. Older cancellations keep NULL.
ALTER TABLE reservations ADD COLUMN cancellation_reason VARCHAR(16);
ALTER TABLE reservations ADD COLUMN cancellation_note VARCHAR(200);
ALTER TABLE reservations ADD CONSTRAINT reservations_cancellation_reason_check
    CHECK (cancellation_reason IN ('Maintenance', 'Event', 'RuleViolation', 'Other'));
