package com.campusdesk.account;

import java.security.Principal;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** What a student can see and change of their own account. */
@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final AccountService service;
    private final AccountRepository accounts;

    public AccountController(AccountService service, AccountRepository accounts) {
        this.service = service;
        this.accounts = accounts;
    }

    @GetMapping
    ResponseEntity<OwnAccount> own(Principal user) {
        return ResponseEntity.of(accounts.findByUsername(user.getName()).map(OwnAccount::from));
    }

    @PostMapping("/phone")
    ResponseEntity<OwnAccount> changePhone(Principal user, @RequestBody PhoneChange change) {
        String phone = change.phone() == null ? "" : change.phone();
        return ResponseEntity.of(service.changePhone(user.getName(), phone).map(OwnAccount::from));
    }

    /** All other sign-ins of the student end, for example one on a lost phone. */
    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changePassword(@AuthenticationPrincipal UserDetails user, @RequestParam(defaultValue = "") String current,
            @RequestParam(defaultValue = "") String password) {
        Account changed = service.changePassword(user.getUsername(), current, password);
        if (user instanceof SignedInStudent student) {
            student.continueWith(changed);
        }
    }

    record PhoneChange(String phone) {
    }

    record OwnAccount(String studentNumber, String fullName, String email, String phone) {

        private static OwnAccount from(Account account) {
            return new OwnAccount(account.getStudentNumber(), account.getFullName(), account.getEmail(),
                    account.getPhone());
        }
    }
}
