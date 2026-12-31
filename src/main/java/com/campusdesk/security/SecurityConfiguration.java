package com.campusdesk.security;

import java.io.IOException;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandlerImpl;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

@Configuration
public class SecurityConfiguration {

    @Bean
    SecurityFilterChain webSecurity(HttpSecurity http) throws Exception {
        return http
                .authorizeHttpRequests(requests -> requests
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, "/", "/index.html", "/rooms.html", "/app.css",
                                "/pages.css", "/common.js", "/scene.js", "/availability.js", "/login", "/campus/*",
                                "/vendor/three/*", "/scene/*", "/fonts/*",
                                "/api/session", "/api/rooms", "/api/rooms/*/availability", "/actuator/health")
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/reservations", "/api/reservations/weekly",
                                "/api/reservations/weekly/check").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.GET, "/api/reservations/mine", "/api/reservations/past",
                                "/history.html", "/history.js").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.GET, "/api/notifications").hasRole("STUDENT")
                        .requestMatchers("/api/waiting", "/api/waiting/*").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/api/notifications/*/read").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/api/reservations/*/cancel").hasAnyRole("STUDENT", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/reservations/*/check-in").hasRole("STUDENT")
                        .requestMatchers("/admin.html", "/admin.js", "/usage.html", "/usage.js",
                                "/api/admin/**").hasRole("ADMIN")
                        .anyRequest().denyAll())
                .exceptionHandling(exceptions -> exceptions
                        .defaultAuthenticationEntryPointFor(
                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                                PathPatternRequestMatcher.withDefaults().matcher("/api/**"))
                        .accessDeniedHandler(SecurityConfiguration::deny))
                .formLogin(login -> login.loginPage("/login").defaultSuccessUrl("/", true).permitAll())
                .logout(logout -> logout.logoutSuccessUrl("/"))
                .build();
    }

    /** A sign-in form that was open for too long has an outdated token: the visitor gets a new form (CD-46). */
    private static void deny(HttpServletRequest request, HttpServletResponse response, AccessDeniedException exception)
            throws IOException, ServletException {
        if (exception instanceof CsrfException && "/login".equals(request.getServletPath())) {
            response.sendRedirect("/login?expired");
        } else {
            new AccessDeniedHandlerImpl().handle(request, response, exception);
        }
    }

    @Bean
    UserDetailsService demoUsers(Environment environment) {
        if (!environment.matchesProfiles("availability-demo")) {
            return new InMemoryUserDetailsManager();
        }

        PasswordEncoder encoder = PasswordEncoderFactories.createDelegatingPasswordEncoder();
        return new InMemoryUserDetailsManager(
                User.withUsername("aylin").password(encoder.encode("campusdesk-demo")).roles("STUDENT").build(),
                User.withUsername("mehmet").password(encoder.encode("campusdesk-demo")).roles("STUDENT").build(),
                User.withUsername("facilities").password(encoder.encode("campusdesk-demo")).roles("ADMIN").build());
    }
}
