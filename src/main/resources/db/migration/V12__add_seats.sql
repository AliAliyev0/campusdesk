-- In a room with seats, students book one numbered seat. Zero means that the room is booked as a whole.
ALTER TABLE rooms ADD COLUMN seats INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE rooms ADD CONSTRAINT rooms_seats_check CHECK (seats BETWEEN 0 AND 200);
UPDATE rooms SET seats = 12 WHERE name = 'Computer Lab';
UPDATE rooms SET seats = 4 WHERE name = 'Study Room B';

-- NULL holds the whole room. That includes reservations from before this version, also in a room that now has seats.
ALTER TABLE reservations ADD COLUMN seat INTEGER;
ALTER TABLE reservations ADD CONSTRAINT reservations_seat_check CHECK (seat > 0);
