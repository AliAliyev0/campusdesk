package com.campusdesk.account;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** The synthetic student of the demo profile: an ordinary stored account that has already chosen its password. */
@Component
@Profile("availability-demo")
class DemoStudent implements ApplicationRunner {

    private static final String NUMBER = "20270001";

    private final AccountRepository accounts;
    private final PasswordEncoder passwords;

    DemoStudent(AccountRepository accounts, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.passwords = passwords;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!accounts.existsByUsername(NUMBER)) {
            String password = passwords.encode("campusdesk-demo");
            Account aylin = new Account(NUMBER, "Aylin Demir", "aylin.demir@ornek.edu.tr", password);
            aylin.choosePassword(password);
            accounts.save(aylin);
        }
    }
}
