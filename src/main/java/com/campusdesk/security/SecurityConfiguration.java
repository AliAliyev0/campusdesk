package com.campusdesk.security;

import java.io.IOException;
import java.time.Clock;
import java.util.Locale;
import java.util.Set;

import com.campusdesk.account.AccountRepository;
import com.campusdesk.account.SignedInStudent;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandlerImpl;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

/**
 * The student site and the admin panel are separate: each has its own addresses, sign-in page, accounts and sign-in state.
 * An account of one of them does not open the other, and signing out of one does not end the other.
 */
@Configuration
public class SecurityConfiguration {

    private static final String STUDENT_LOGIN = "/login";
    private static final String ADMIN_LOGIN = "/admin/login";
    private static final String DEMO_PASSWORD = "campusdesk-demo";

    @Bean
    @Order(1)
    SecurityFilterChain adminPanel(HttpSecurity http, PasswordEncoder encoder, InMemoryUserDetailsManager adminAccounts,
            Clock clock) throws Exception {
        KnownBrowsers browsers = new KnownBrowsers(ADMIN_LOGIN);
        HttpSessionSecurityContextRepository signIn = new HttpSessionSecurityContextRepository();
        signIn.setSpringSecurityContextKey("ADMIN_SECURITY_CONTEXT");
        HttpSessionCsrfTokenRepository csrfToken = new HttpSessionCsrfTokenRepository();
        csrfToken.setSessionAttributeName("ADMIN_CSRF_TOKEN");
        return http
                .securityMatcher("/admin", "/admin/**", "/api/admin/**")
                .authenticationManager(accounts(adminAccounts, encoder, clock))
                .securityContext(context -> context.securityContextRepository(signIn))
                .csrf(csrf -> csrf.csrfTokenRepository(csrfToken))
                .authorizeHttpRequests(requests -> requests
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, ADMIN_LOGIN, "/api/admin/session").permitAll()
                        .anyRequest().hasRole("ADMIN"))
                .exceptionHandling(exceptions -> exceptions
                        .defaultAuthenticationEntryPointFor(
                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                                PathPatternRequestMatcher.withDefaults().matcher("/api/**"))
                        .accessDeniedHandler(SecurityConfiguration::deny))
                .formLogin(login -> login.loginPage(ADMIN_LOGIN).successHandler(rememberAndOpen("/admin", browsers))
                        .authenticationDetailsSource(request -> markOf(request, browsers))
                        .failureHandler(returnTo(ADMIN_LOGIN)).permitAll())
                .logout(logout -> logout.logoutUrl("/admin/logout").logoutSuccessUrl(ADMIN_LOGIN)
                        .invalidateHttpSession(false))
                .build();
    }

    @Bean
    @Order(2)
    SecurityFilterChain studentSite(HttpSecurity http, AccountRepository accounts, PasswordEncoder encoder,
            UserDetailsService studentAccounts, Clock clock) throws Exception {
        KnownBrowsers browsers = new KnownBrowsers(STUDENT_LOGIN);
        return http
                .authenticationManager(accounts(studentAccounts, encoder, clock))
                .authorizeHttpRequests(requests -> requests
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, "/app.css", "/pages.css", "/common.js", "/language.js",
                                STUDENT_LOGIN, "/account.js", "/theme.js", "/rooms.js",
                                "/admin.html", "/usage.html", "/fonts/*", "/api/session", "/actuator/health")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, "/", "/index.html", "/availability.js", "/rooms.html",
                                "/api/rooms", "/api/rooms/*/availability").authenticated()
                        .requestMatchers("/password", "/profile.html", "/profile.js", "/api/account", "/api/account/*")
                        .hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/api/reservations", "/api/reservations/weekly",
                                "/api/reservations/weekly/check").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.GET, "/api/reservations/mine", "/api/reservations/past",
                                "/history.html", "/history.js").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.GET, "/api/notifications").hasRole("STUDENT")
                        .requestMatchers("/api/waiting", "/api/waiting/*").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/api/notifications/*/read").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/api/reservations/*/cancel").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/api/reservations/*/check-in").hasRole("STUDENT")
                        .anyRequest().denyAll())
                .exceptionHandling(exceptions -> exceptions
                        .defaultAuthenticationEntryPointFor(
                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                                PathPatternRequestMatcher.withDefaults().matcher("/api/**"))
                        .accessDeniedHandler(SecurityConfiguration::deny))
                .formLogin(login -> login.loginPage(STUDENT_LOGIN).successHandler(rememberAndOpen("/", browsers))
                        .authenticationDetailsSource(request -> markOf(request, browsers))
                        .failureHandler(returnTo(STUDENT_LOGIN)).permitAll())
                .addFilterBefore(new AccountStateFilter(accounts), AuthorizationFilter.class)
                .logout(logout -> logout.logoutSuccessUrl("/").invalidateHttpSession(false))
                .build();
    }

    /** A sign-in form that was open for too long has an outdated token: the visitor gets a new form (CD-46). */
    private static void deny(HttpServletRequest request, HttpServletResponse response, AccessDeniedException exception)
            throws IOException, ServletException {
        if (exception instanceof CsrfException
                && Set.of(STUDENT_LOGIN, ADMIN_LOGIN).contains(request.getServletPath())) {
            response.sendRedirect(request.getServletPath() + "?expired");
        } else {
            new AccessDeniedHandlerImpl().handle(request, response, exception);
        }
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    private static AuthenticationFailureHandler returnTo(String page) {
        return (request, response, problem) -> response.sendRedirect(
                page + (problem instanceof LockedException ? "?paused" : "?error"));
    }

    private static AuthenticationSuccessHandler rememberAndOpen(String home, KnownBrowsers browsers) {
        return (request, response, signedIn) -> {
            browsers.remember(request, response, signedIn.getName());
            response.sendRedirect(home);
        };
    }

    private static String markOf(HttpServletRequest request, KnownBrowsers browsers) {
        String username = request.getParameter(UsernamePasswordAuthenticationFilter.SPRING_SECURITY_FORM_USERNAME_KEY);
        return username == null ? "" : browsers.markOf(request, username);
    }

    private static AuthenticationManager accounts(UserDetailsService accounts, PasswordEncoder encoder, Clock clock) {
        SignInAttempts attempts = new SignInAttempts(clock);
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(accounts) {
            @Override
            public Authentication authenticate(Authentication request) {
                SignInAttempts.Source source = new SignInAttempts.Source(
                        KnownBrowsers.account(request.getName()),
                        request.getDetails() instanceof String browser ? browser : "");
                if (attempts.arePaused(source)) {
                    throw new LockedException("Too many wrong passwords");
                }
                try {
                    Authentication signedIn = super.authenticate(request);
                    attempts.succeeded(source);
                    return signedIn;
                } catch (BadCredentialsException wrong) {
                    attempts.failed(source);
                    throw wrong;
                }
            }
        };
        provider.setPasswordEncoder(encoder);
        return new ProviderManager(provider);
    }

    /** Ends one of the two sign-ins. The browser session stays, because it may also hold the other one. */
    static SecurityContextLogoutHandler signOut() {
        SecurityContextLogoutHandler handler = new SecurityContextLogoutHandler();
        handler.setInvalidateHttpSession(false);
        return handler;
    }

    @Bean
    UserDetailsService studentAccounts(AccountRepository accounts) {
        return username -> accounts.findByUsername(username.strip().toLowerCase(Locale.ROOT))
                .map(SignedInStudent::new)
                .orElseThrow(() -> new UsernameNotFoundException("Unknown user"));
    }

    /** The account of the facilities office. It exists when its password is set, or in the demo profile. */
    @Bean
    InMemoryUserDetailsManager adminAccounts(Environment environment, PasswordEncoder encoder,
            @Value("${campusdesk.admin-password:}") String adminPassword) {
        InMemoryUserDetailsManager office = new InMemoryUserDetailsManager();
        String password = adminPassword.isBlank() && isDemo(environment) ? DEMO_PASSWORD : adminPassword;
        if (!password.isBlank()) {
            office.createUser(User.withUsername("facilities").password(encoder.encode(password)).roles("ADMIN").build());
        }
        return office;
    }

    private static boolean isDemo(Environment environment) {
        return environment.matchesProfiles("availability-demo");
    }
}
