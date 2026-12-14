package app.somethingnothing.auth;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * Tiny command-line tool that prints a BCrypt hash for {@code VISITOR_PASSWORD_HASH}
 * or, with {@code --owner}, for {@code OWNER_PASSWORD_HASH}. With {@code --check} it
 * instead tells whether a password matches a hash you already have.
 *
 * <p>Run from {@code backend/}:
 * <pre>
 * ./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword
 * ./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword -Dexec.args=--owner
 * ./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword -Dexec.args=--check
 * </pre>
 * Input is read as plain lines from stdin, so it never ends up in shell history. It is
 * visible while typing: hidden console input proved unreliable when run through Maven,
 * and a silently mistyped password makes a hash that can never match.
 * <ul>
 *   <li>Visitor passwords are normalised the same way as at login.</li>
 *   <li>Owner passwords are taken exactly as typed, and must be at least
 *       {@value Credentials#OWNER_MIN_PASSWORD_LENGTH} characters.</li>
 * </ul>
 */
public final class HashPassword {

    private HashPassword() {
    }

    public static void main(String[] args) throws IOException {
        List<String> flags = List.of(args);
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(12);

        if (flags.contains("--check")) {
            String hash = Credentials.unquote(prompt(in, "Hash to check (starts with $2a$): "));
            String password = prompt(in, "Password: ");
            boolean owner = matches(encoder, password, hash);
            boolean visitor = matches(encoder, Credentials.normalize(password), hash);
            System.out.println(owner ? "Match: this is the right owner password for that hash."
                    : visitor ? "Match as a visitor password (lower-cased), but not as typed for the owner."
                    : "No match: this password does not belong to that hash.");
            return;
        }

        boolean owner = flags.contains("--owner");
        String password = prompt(in, "Password to hash (visible while you type): ");
        if (owner && password.length() < Credentials.OWNER_MIN_PASSWORD_LENGTH) {
            System.err.println("The owner password must be at least "
                    + Credentials.OWNER_MIN_PASSWORD_LENGTH + " characters.");
            System.exit(1);
        }
        if (!owner && Credentials.normalize(password).isEmpty()) {
            System.err.println("Password must not be empty.");
            System.exit(1);
        }
        String toHash = owner ? password : Credentials.normalize(password);
        System.out.println(encoder.encode(toHash));
    }

    private static boolean matches(BCryptPasswordEncoder encoder, String password, String hash) {
        try {
            return encoder.matches(password, hash);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static String prompt(BufferedReader in, String label) throws IOException {
        System.err.print(label);
        System.err.flush();
        String line = in.readLine();
        // Only the line ending is dropped: owner passwords are checked exactly as typed.
        return line == null ? "" : line;
    }
}
