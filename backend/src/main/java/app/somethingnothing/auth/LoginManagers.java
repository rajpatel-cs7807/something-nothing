package app.somethingnothing.auth;

import org.springframework.security.authentication.AuthenticationManager;

/**
 * The two separate credential checks. They're kept out of the application context as
 * individual beans on purpose: Spring Security would otherwise treat one of them as the
 * global login, and the two must never be mixed up.
 *
 * @param visitor checks only the visitor's credentials
 * @param owner   checks only the owner's credentials (refuses all if no owner is configured)
 */
public record LoginManagers(AuthenticationManager visitor, AuthenticationManager owner) {
}
