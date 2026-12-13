package app.somethingnothing.auth;

import java.io.BufferedReader;
import java.io.Console;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * Tiny command-line tool that prints a BCrypt hash for {@code VISITOR_PASSWORD_HASH}
 * or, with {@code --owner}, for {@code OWNER_PASSWORD_HASH}.
 *
 * <p>Run from {@code backend/}:
 * <pre>
 * ./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword
 * ./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword -Dexec.args=--owner
 * </pre>
 * It reads the password from the console (hidden) or stdin, so it never ends up in
 * shell history.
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
        boolean owner = args.length > 0 && args[0].equals("--owner");
        String password = readPassword();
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
        System.out.println(new BCryptPasswordEncoder(12).encode(toHash));
    }

    private static String readPassword() throws IOException {
        Console console = System.console();
        if (console != null) {
            char[] chars = console.readPassword("Password to hash: ");
            return chars == null ? "" : new String(chars);
        }
        System.err.print("Password to hash: ");
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        String line = in.readLine();
        return line == null ? "" : line;
    }
}
