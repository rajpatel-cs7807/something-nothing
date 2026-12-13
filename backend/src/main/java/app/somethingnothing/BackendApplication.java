package app.somethingnothing;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Entry point for the Something Nothing backend.
 *
 * <p>The backend is deliberately small: it authenticates the single visitor,
 * serves the private site content, and (later) stores optional voice notes.
 * Everything else lives in the frontend.
 */
@SpringBootApplication
public class BackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(BackendApplication.class, args);
    }
}
