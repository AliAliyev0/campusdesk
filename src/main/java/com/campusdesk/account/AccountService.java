package com.campusdesk.account;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The accounts of the students. The university creates them with a temporary password, which is returned once and stored
 * only as a hash. The student replaces it at the first sign-in.
 */
@Service
public class AccountService {

    static final int MAX_IMPORT = 100;

    /** Universities number their students differently, so only the length and the characters are checked. */
    private static final Pattern STUDENT_NUMBER = Pattern.compile("(?=.*[0-9])[A-Z0-9][A-Z0-9.-]{3,19}");
    private static final Pattern EMAIL = Pattern.compile("[a-z0-9._%+-]{1,64}@([a-z0-9-]+\\.)+[a-z]{2,}");
    /** For example .edu, .edu.tr, .edu.az and .ac.uk. */
    private static final Pattern UNIVERSITY_DOMAIN = Pattern.compile(".+\\.(edu|(edu|ac)\\.[a-z]{2})");
    private static final int MAX_EMAIL_LENGTH = 254;
    private static final Pattern NAME = Pattern.compile("[\\p{L}\\p{M}][\\p{L}\\p{M} .'’-]{1,99}");
    private static final Pattern PHONE = Pattern.compile("\\+[1-9][0-9]{7,14}");
    private static final Pattern PHONE_SEPARATORS = Pattern.compile("[\\s().-]");
    /** A list copied from a spreadsheet has tabs, a CSV file has semicolons or commas. */
    private static final Pattern COLUMN = Pattern.compile("[\\t;,]");

    private static final int MIN_PASSWORD_LENGTH = 8;
    /** BCrypt reads no more than this. */
    private static final int MAX_PASSWORD_BYTES = 72;
    /** Without characters that look alike, because a temporary password is often read from paper. */
    private static final String TEMPORARY_CHARACTERS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final int TEMPORARY_LENGTH = 10;

    private final SecureRandom random = new SecureRandom();
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final String emailDomain;

    /** Without a domain in the settings, the address of any university is accepted. */
    public AccountService(AccountRepository accounts, PasswordEncoder passwords,
            @Value("${campusdesk.university-email-domain:}") String emailDomain) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.emailDomain = emailDomain.strip().toLowerCase(Locale.ROOT);
    }

    @Transactional
    public IssuedAccount create(String studentNumber, String fullName, String email) {
        String number = checkStudentNumber(studentNumber);
        String name = checkName(fullName);
        String address = checkEmail(email);
        if (accounts.existsByUsername(number.toLowerCase(Locale.ROOT))) {
            throw numberExists();
        }
        if (accounts.existsByEmail(address)) {
            throw new AccountExistsException("There is already an account with this e-mail address.");
        }
        String password = temporaryPassword();
        try {
            accounts.saveAndFlush(new Account(number, name, address, passwords.encode(password)));
        } catch (DataIntegrityViolationException exception) {
            // Somebody else created it at the same moment.
            throw numberExists();
        }
        return new IssuedAccount(number, name, address, password);
    }

    /** One student per line: number, name and e-mail address. A mistake in one line creates no account at all. */
    @Transactional
    public List<IssuedAccount> createAll(String list) {
        List<String> lines = list.lines().toList();
        if (lines.stream().filter(line -> !line.isBlank()).count() > MAX_IMPORT) {
            throw new InvalidAccountException("Add at most " + MAX_IMPORT + " students at once.");
        }
        List<IssuedAccount> issued = new ArrayList<>();
        for (int index = 0; index < lines.size(); index++) {
            if (!lines.get(index).isBlank()) {
                issued.add(createFromLine(lines.get(index), index + 1));
            }
        }
        if (issued.isEmpty()) {
            throw new InvalidAccountException("The list is empty.");
        }
        return issued;
    }

    private IssuedAccount createFromLine(String line, int number) {
        String[] columns = COLUMN.split(line, -1);
        try {
            if (columns.length != 3) {
                throw new InvalidAccountException("Write the number, the name and the e-mail address.");
            }
            return create(columns[0], columns[1], columns[2]);
        } catch (InvalidAccountException exception) {
            throw new InvalidAccountException("Line " + number + ": " + exception.getMessage());
        } catch (AccountExistsException exception) {
            throw new AccountExistsException("Line " + number + ": " + exception.getMessage());
        }
    }

    @Transactional
    public Optional<IssuedAccount> resetPassword(Long id) {
        return accounts.findForChangeById(id).map(account -> {
            String password = temporaryPassword();
            account.giveTemporaryPassword(passwords.encode(password));
            return new IssuedAccount(account.getStudentNumber() == null ? account.getUsername()
                    : account.getStudentNumber(), account.getFullName(), account.getEmail(), password);
        });
    }

    /** A student who left cannot sign in any more. The reservations are kept. */
    @Transactional
    public Optional<Account> setActive(Long id, boolean active) {
        Optional<Account> found = accounts.findForChangeById(id);
        found.ifPresent(account -> account.setActive(active));
        return found;
    }

    @Transactional
    public Account changePassword(String username, String current, String chosen) {
        Account account = accounts.findForChangeByUsername(username).filter(Account::isActive)
                .orElseThrow(() -> new InvalidAccountException("The password of this account cannot be changed."));
        if (!passwords.matches(current, account.getPasswordHash())) {
            throw new InvalidAccountException("The current password is wrong.");
        }
        if (chosen.length() < MIN_PASSWORD_LENGTH) {
            throw new InvalidAccountException("The password needs at least 8 characters.");
        }
        if (chosen.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new InvalidAccountException("The password is too long.");
        }
        if (chosen.equals(current)) {
            throw new InvalidAccountException("Choose a password that differs from the current one.");
        }
        if (chosen.equalsIgnoreCase(account.getStudentNumber()) || chosen.equalsIgnoreCase(account.getEmail())) {
            throw new InvalidAccountException("Do not use your student number or e-mail address as the password.");
        }
        account.choosePassword(passwords.encode(chosen));
        return account;
    }

    /** An empty number removes the stored one. */
    @Transactional
    public Optional<Account> changePhone(String username, String phone) {
        String number = phone.isBlank() ? null : checkPhone(phone);
        Optional<Account> found = accounts.findForChangeByUsername(username);
        found.ifPresent(account -> account.setPhone(number));
        return found;
    }

    private static AccountExistsException numberExists() {
        return new AccountExistsException("There is already an account with this student number.");
    }

    private String temporaryPassword() {
        StringBuilder password = new StringBuilder();
        for (int index = 0; index < TEMPORARY_LENGTH; index++) {
            password.append(TEMPORARY_CHARACTERS.charAt(random.nextInt(TEMPORARY_CHARACTERS.length())));
        }
        return password.toString();
    }

    private static String checkStudentNumber(String studentNumber) {
        String number = studentNumber.strip().toUpperCase(Locale.ROOT);
        if (!STUDENT_NUMBER.matcher(number).matches()) {
            throw new InvalidAccountException("Enter a valid student number.");
        }
        return number;
    }

    private static String checkName(String fullName) {
        String name = fullName.strip();
        if (!NAME.matcher(name).matches()) {
            throw new InvalidAccountException("Enter the first and last name.");
        }
        return name;
    }

    private String checkEmail(String address) {
        String email = address.strip().toLowerCase(Locale.ROOT);
        String domain = email.substring(email.indexOf('@') + 1);
        boolean ofUniversity = emailDomain.isEmpty() ? UNIVERSITY_DOMAIN.matcher(domain).matches()
                : domain.equals(emailDomain) || domain.endsWith("." + emailDomain);
        if (email.length() > MAX_EMAIL_LENGTH || !EMAIL.matcher(email).matches() || !ofUniversity) {
            throw new InvalidAccountException("Enter an e-mail address of the university.");
        }
        return email;
    }

    /** Numbers are stored with their country code. One without a code is a Turkish mobile number. */
    private static String checkPhone(String phone) {
        String number = PHONE_SEPARATORS.matcher(phone).replaceAll("");
        if (number.startsWith("00")) {
            number = "+" + number.substring(2);
        } else if (number.matches("0?5[0-9]{9}")) {
            number = "+90" + number.substring(number.length() - 10);
        }
        if (!PHONE.matcher(number).matches()) {
            throw new InvalidAccountException("Enter a valid phone number, with the country code if it is not Turkish.");
        }
        return number;
    }

    /** What the university hands to the student. The password cannot be shown again. */
    public record IssuedAccount(String studentNumber, String fullName, String email, String temporaryPassword) {
    }
}
