package com.campusdesk.account;

import java.util.List;
import java.util.Locale;

import com.campusdesk.account.AccountService.IssuedAccount;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The student accounts, for the office. SecurityConfiguration allows /api/admin/** for ADMIN only. */
@RestController
@RequestMapping("/api/admin/students")
public class StudentAdminController {

    private static final int SHOWN = 100;

    private final AccountService service;
    private final AccountRepository accounts;

    public StudentAdminController(AccountService service, AccountRepository accounts) {
        this.service = service;
        this.accounts = accounts;
    }

    @GetMapping
    StudentList list(@RequestParam(defaultValue = "") String search) {
        String text = search.strip().replaceAll("[İIı]", "i").toLowerCase(Locale.ROOT);
        Page<Account> found = accounts.search(text, PageRequest.of(0, SHOWN));
        return new StudentList(found.getTotalElements(), found.map(Student::from).getContent());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    IssuedAccount create(@RequestBody NewStudent student) {
        return service.create(text(student.studentNumber()), text(student.fullName()), text(student.email()));
    }

    @PostMapping("/import")
    @ResponseStatus(HttpStatus.CREATED)
    List<IssuedAccount> createAll(@RequestBody StudentLines students) {
        return service.createAll(text(students.list()));
    }

    @PostMapping("/{id}/password")
    ResponseEntity<IssuedAccount> resetPassword(@PathVariable Long id) {
        return ResponseEntity.of(service.resetPassword(id));
    }

    @PostMapping("/{id}/deactivate")
    ResponseEntity<Student> deactivate(@PathVariable Long id) {
        return ResponseEntity.of(service.setActive(id, false).map(Student::from));
    }

    @PostMapping("/{id}/activate")
    ResponseEntity<Student> activate(@PathVariable Long id) {
        return ResponseEntity.of(service.setActive(id, true).map(Student::from));
    }

    private static String text(String value) {
        return value == null ? "" : value;
    }

    record NewStudent(String studentNumber, String fullName, String email) {
    }

    record StudentLines(String list) {
    }

    record StudentList(long total, List<Student> students) {
    }

    record Student(Long id, String username, String studentNumber, String fullName, String email, String phone,
            boolean active, boolean passwordChangeRequired) {

        private static Student from(Account account) {
            return new Student(account.getId(), account.getUsername(), account.getStudentNumber(),
                    account.getFullName(), account.getEmail(), account.getPhone(), account.isActive(),
                    account.isPasswordChangeRequired());
        }
    }
}
