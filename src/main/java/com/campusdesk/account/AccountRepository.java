package com.campusdesk.account;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface AccountRepository extends JpaRepository<Account, Long> {

    Optional<Account> findByUsername(String username);

    /** For a change. Without the lock, a student and the office could overwrite each other's change. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select account from Account account where account.username = :username")
    Optional<Account> findForChangeByUsername(String username);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select account from Account account where account.id = :id")
    Optional<Account> findForChangeById(Long id);

    List<Account> findByUsernameIn(Collection<String> usernames);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    /**
     * The text can be a part of the number, the name or the address. It is in lower case, and all four forms of the
     * Turkish i are one letter, because lower case depends on the language for them.
     */
    @Query("""
            select account from Account account
            where locate(:text, account.username) > 0
                or locate(:text, lower(replace(replace(replace(coalesce(account.fullName, ''), 'İ', 'i'), 'I', 'i'), 'ı', 'i'))) > 0
                or locate(:text, coalesce(account.email, '')) > 0
            order by account.username
            """)
    Page<Account> search(String text, Pageable page);
}
