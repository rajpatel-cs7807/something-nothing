package app.somethingnothing.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * The one visitor allowed in. Both values come from the environment
 * ({@code VISITOR_USERNAME}, {@code VISITOR_PASSWORD_HASH}); there are no defaults,
 * so the app refuses to start if they're missing or the hash is malformed.
 *
 * @param username     case-insensitive login name
 * @param passwordHash BCrypt hash of the normalised password (see {@link Credentials})
 */
@Validated
@ConfigurationProperties("app.visitor")
public record VisitorProperties(
        @NotBlank(message = "VISITOR_USERNAME must be set") String username,
        @NotBlank(message = "VISITOR_PASSWORD_HASH must be set")
        @Pattern(
                regexp = "^\\$2[aby]?\\$\\d{2}\\$[./A-Za-z0-9]{53}$",
                message = "VISITOR_PASSWORD_HASH must be a BCrypt hash (generate one with the hash-password tool)")
        String passwordHash) {

    public VisitorProperties {
        // Validation runs on the record's fields, so it sees the unquoted values.
        username = Credentials.unquote(username);
        passwordHash = Credentials.unquote(passwordHash);
    }

    @Override
    public String toString() {
        return "VisitorProperties[username=%s, passwordHash=<hidden>]".formatted(username);
    }
}
