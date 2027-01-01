-- The university creates the accounts. A student signs in with the student number and a temporary password, and must
-- replace that password first. Accounts from before this version keep their username and password.
ALTER TABLE accounts ADD COLUMN full_name VARCHAR(100);
ALTER TABLE accounts ADD COLUMN password_change_required BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE accounts ADD COLUMN active BOOLEAN DEFAULT TRUE NOT NULL;
ALTER TABLE accounts ALTER COLUMN phone DROP NOT NULL;
