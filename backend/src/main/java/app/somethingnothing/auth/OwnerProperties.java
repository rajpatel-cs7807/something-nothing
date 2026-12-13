package app.somethingnothing.auth;

import java.util.regex.Pattern;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * The owner, who reviews and deletes voice notes at {@code /admin}
 * ({@code OWNER_USERNAME}, {@code OWNER_PASSWORD_HASH}).
 *
 * <p>Optional: with neither set, the owner login is off and always refuses. Setting only
 * one of the two, or a malformed hash, stops the app from starting.
 */
@ConfigurationProperties("app.owner")
public record OwnerProperties(@DefaultValue("") String username, @DefaultValue("") String passwordHash) {

    private static final Pattern BCRYPT = Pattern.compile("^\\$2[aby]?\\$\\d{2}\\$[./A-Za-z0-9]{53}$");

    public OwnerProperties {
        username = Credentials.unquote(username);
        passwordHash = Credentials.unquote(passwordHash);
        boolean hasUser = username != null && !username.isBlank();
        boolean hasHash = passwordHash != null && !passwordHash.isBlank();
        if (hasUser != hasHash) {
            throw new IllegalArgumentException("Set both OWNER_USERNAME and OWNER_PASSWORD_HASH, or neither");
        }
        if (hasHash && !BCRYPT.matcher(passwordHash).matches()) {
            throw new IllegalArgumentException(
                    "OWNER_PASSWORD_HASH must be a BCrypt hash (generate one with the hash tool and --owner)");
        }
    }

    public boolean configured() {
        return username != null && !username.isBlank();
    }

    @Override
    public String toString() {
        return "OwnerProperties[username=%s, passwordHash=<hidden>]".formatted(username);
    }
}
