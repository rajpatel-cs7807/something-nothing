package app.somethingnothing.message;

import java.time.Clock;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * {@code POST /api/messages} (visitor only): a written message, {@code {"text": "..."}}.
 * Stored in the database and readable only through the owner's API. Contents are never logged.
 */
@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private static final Logger log = LoggerFactory.getLogger(MessageController.class);

    static final int MAX_LENGTH = 2000;
    /** A ceiling so a stuck button or a script can't fill the database. */
    static final int MAX_MESSAGES = 100;

    public record NewMessage(String text) {
    }

    private final MessageRepository repository;
    private final Clock clock;

    public MessageController(MessageRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> add(@RequestBody NewMessage message) {
        String text = message == null || message.text() == null ? "" : clean(message.text());
        if (text.isEmpty() || text.length() > MAX_LENGTH) {
            return ResponseEntity.badRequest().body(Map.of("error", "invalid_message"));
        }
        if (repository.count() >= MAX_MESSAGES) {
            return ResponseEntity.status(HttpStatus.INSUFFICIENT_STORAGE).body(Map.of("error", "storage_full"));
        }
        long id = repository.add(text, clock.instant());
        log.info("Written message received ({} characters)", text.length());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", id));
    }

    /** Trims it and drops control characters other than line breaks and tabs. */
    static String clean(String text) {
        return text.replaceAll("[\\p{Cntrl}&&[^\\n\\t]]", "").strip();
    }
}
