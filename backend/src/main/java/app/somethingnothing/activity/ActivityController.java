package app.somethingnothing.activity;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * {@code POST /api/activity} (visitor only): a batch of things she did, for the owner's
 * activity log. The browser collects events and sends them every few seconds, so each
 * one says how long ago it happened ({@code ago}, in milliseconds); the server's clock
 * sets the actual time. Strictly bounded, since the browser is not trusted.
 */
@RestController
@RequestMapping("/api/activity")
public class ActivityController {

    /** Events older than this are clamped to it: a batch is sent within seconds. */
    static final Duration MAX_AGO = Duration.ofMinutes(30);

    public record Batch(
            @NotNull @Pattern(regexp = "^[a-z0-9-]{8,36}$") String visit,
            @NotNull @Size(min = 1, max = 30) List<@Valid @NotNull Event> events) {
    }

    public record Event(
            @NotNull @Pattern(regexp = "^[a-z][a-z-]{1,31}$") String kind,
            @Size(max = 300) String detail,
            @Min(0) @Max(86_400_000) long ago) {
    }

    private final ActivityRepository repository;
    private final Clock clock;

    public ActivityController(ActivityRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> record(@Valid @RequestBody Batch batch) {
        Instant now = clock.instant();
        repository.addAll(batch.events().stream()
                .map(event -> new ActivityRepository.NewEntry(
                        batch.visit(),
                        event.kind(),
                        clean(event.detail()),
                        now.minus(Duration.ofMillis(Math.min(event.ago(), MAX_AGO.toMillis())))))
                .toList());
        return ResponseEntity.noContent().build();
    }

    /** Trims it, drops control characters and caps the length. */
    static String clean(String detail) {
        if (detail == null) {
            return "";
        }
        String text = detail.replaceAll("\\p{Cntrl}", " ").strip();
        return text.length() > 300 ? text.substring(0, 300) : text;
    }
}
