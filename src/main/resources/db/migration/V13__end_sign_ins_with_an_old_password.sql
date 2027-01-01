-- Counts the passwords of an account. A sign-in remembers the number, and ends when the account has a newer password.
ALTER TABLE accounts ADD COLUMN password_version INTEGER DEFAULT 0 NOT NULL;
