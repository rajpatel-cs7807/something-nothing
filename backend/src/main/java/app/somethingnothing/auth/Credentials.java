package app.somethingnothing.auth;

import java.util.Locale;

/**
 * Input normalisation shared by login and the hash tool.
 *
 * <p>The entry screen is a playful puzzle, not a bank vault: "Something",
 * " something " and "SOMETHING" should all count. So both username and
 * password are trimmed and lower-cased before hashing and before checking.
 * The trade-off (a smaller password space) is covered by login rate limiting.
 *
 * <p>The owner login is different: only the username is normalised; the password is
 * checked exactly as typed.
 */
public final class Credentials {

    /** Enforced by the hash tool for the owner password. */
    public static final int OWNER_MIN_PASSWORD_LENGTH = 12;

    private Credentials() {
    }

    public static String normalize(String value) {
        return value == null ? "" : value.strip().toLowerCase(Locale.ROOT);
    }

    /**
     * Drops one pair of matching surrounding quotes from a configured value.
     *
     * <p>BCrypt hashes contain {@code $}, which Docker Compose would read as a variable
     * unless the value is single-quoted in {@code .env}. Compose strips those quotes, but
     * Spring's own {@code .env} import keeps them, so accept the value either way.
     */
    public static String unquote(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.strip();
        if (trimmed.length() >= 2) {
            char first = trimmed.charAt(0);
            if ((first == '\'' || first == '"') && trimmed.charAt(trimmed.length() - 1) == first) {
                return trimmed.substring(1, trimmed.length() - 1);
            }
        }
        return trimmed;
    }
}
