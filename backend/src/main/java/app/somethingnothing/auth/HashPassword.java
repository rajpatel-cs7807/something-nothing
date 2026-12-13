package app.somethingnothing.auth;

import java.io.BufferedReader;
import java.io.Console;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * Tiny command-line tool that prints the BCrypt hash for {@code VISITOR_PASSWORD_HASH}.
 *
 * <p>Run from {@code backend/}:
 * <pre>./mvnw -q compile exec:java -Dexec.mainClass=app.somethingnothing.auth.HashPassword</pre>
 * It reads the password from the console (hidden) or stdin, so it never ends up in
 * shell history, and applies the same normalisation as login.
 */
public final class HashPassword {

    private HashPassword() {
    }

    public static void main(String[] args) throws IOException {
        String password = readPassword();
        if (Credentials.normalize(password).isEmpty()) {
            System.err.println("Password must not be empty.");
            System.exit(1);
        }
        System.out.println(new BCryptPasswordEncoder(12).encode(Credentials.normalize(password)));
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
