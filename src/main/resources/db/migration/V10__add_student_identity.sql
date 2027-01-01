-- Accounts from before this version have neither value. Every new account has both.
ALTER TABLE accounts ADD COLUMN student_number VARCHAR(20);
ALTER TABLE accounts ADD COLUMN email VARCHAR(254);
ALTER TABLE accounts ADD CONSTRAINT accounts_student_number_once UNIQUE (student_number);
ALTER TABLE accounts ADD CONSTRAINT accounts_email_once UNIQUE (email);
