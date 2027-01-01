package com.campusdesk.account;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Answers of the account functions when a rule is broken. */
@RestControllerAdvice(basePackageClasses = Account.class)
class AccountProblems {

    @ExceptionHandler(InvalidAccountException.class)
    ProblemDetail invalid(InvalidAccountException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY, exception.getMessage());
    }

    @ExceptionHandler(AccountExistsException.class)
    ProblemDetail exists(AccountExistsException exception) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
    }
}
