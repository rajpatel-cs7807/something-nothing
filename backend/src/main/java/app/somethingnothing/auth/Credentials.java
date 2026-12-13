package app.somethingnothing.auth;

import java.util.Locale;

/**
 * Input normalisation shared by login and the hash tool.
 *
 * <p>The entry screen is a playful puzzle, not a bank vault: "Something",
 * " something " and "SOMETHING" should all count. So both username and
 * password are trimmed and lower-cased before hashing and before checking.
 * The trade-off (a smaller password space) is covered by login rate limiting.
 */
public final class Credentials {

    private Credentials() {
    }

    public static String normalize(String value) {
        return value == null ? "" : value.strip().toLowerCase(Locale.ROOT);
    }
}
