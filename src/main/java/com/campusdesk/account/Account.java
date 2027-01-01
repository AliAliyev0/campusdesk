package com.campusdesk.account;

import java.util.Locale;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A student to whom the university gave an account. */
@Entity
@Table(name = "accounts")
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The student number in lower case. It owns the reservations. Accounts from before V11 chose a name of their own. */
    @Column(nullable = false, unique = true, length = 30)
    private String username;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    /** Optional. Only the student enters it. */
    @Column(length = 16)
    private String phone;

    /** Null, like the e-mail address and the name, only for an account from before these were stored. */
    @Column(name = "student_number", unique = true, length = 20)
    private String studentNumber;

    @Column(unique = true, length = 254)
    private String email;

    @Column(name = "full_name", length = 100)
    private String fullName;

    /** True while the password is a temporary one of the university. */
    @Column(name = "password_change_required", nullable = false)
    private boolean passwordChangeRequired;

    /** Grows with every new password, so that sign-ins with an older one can be ended. */
    @Column(name = "password_version", nullable = false)
    private int passwordVersion;

    @Column(nullable = false)
    private boolean active = true;

    protected Account() {
    }

    public Account(String studentNumber, String fullName, String email, String temporaryPasswordHash) {
        this.studentNumber = Objects.requireNonNull(studentNumber, "studentNumber");
        this.username = studentNumber.toLowerCase(Locale.ROOT);
        this.fullName = Objects.requireNonNull(fullName, "fullName");
        this.email = Objects.requireNonNull(email, "email");
        giveTemporaryPassword(temporaryPasswordHash);
    }

    /** The student must replace it before doing anything else. */
    void giveTemporaryPassword(String hash) {
        passwordHash = Objects.requireNonNull(hash, "hash");
        passwordChangeRequired = true;
        passwordVersion++;
    }

    void choosePassword(String hash) {
        passwordHash = Objects.requireNonNull(hash, "hash");
        passwordChangeRequired = false;
        passwordVersion++;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    /** The number with its country code, such as +905321234567, or null. */
    public String getPhone() {
        return phone;
    }

    void setPhone(String phone) {
        this.phone = phone;
    }

    public String getStudentNumber() {
        return studentNumber;
    }

    public String getEmail() {
        return email;
    }

    public String getFullName() {
        return fullName;
    }

    public boolean isPasswordChangeRequired() {
        return passwordChangeRequired;
    }

    public int getPasswordVersion() {
        return passwordVersion;
    }

    public boolean isActive() {
        return active;
    }

    void setActive(boolean active) {
        this.active = active;
    }
}
