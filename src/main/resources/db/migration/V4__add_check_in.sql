-- Campus time of the check-in, and of the release when nobody checked in. Both stay NULL for older reservations.
ALTER TABLE reservations ADD COLUMN checked_in_at TIMESTAMP(6);
ALTER TABLE reservations ADD COLUMN missed_at TIMESTAMP(6);
