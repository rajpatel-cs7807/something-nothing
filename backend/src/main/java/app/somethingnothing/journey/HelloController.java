package app.somethingnothing.journey;

import java.time.Clock;
import java.time.Duration;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * {@code POST /api/hello} (visitor only): the "say hi" button at the end of the journey.
 * Taps within an hour of a counted one aren't counted again, so double taps and
 * repeated clicking don't inflate the number. The response says whether this one counted.
 */
@RestController
@RequestMapping("/api/hello")
public class HelloController {

    static final Duration COOLDOWN = Duration.ofHours(1);

    public record HelloResponse(boolean counted) {
    }

    private final JourneyRepository repository;
    private final Clock clock;

    public HelloController(JourneyRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @PostMapping
    public HelloResponse hello() {
        return new HelloResponse(repository.sayHello(clock.instant(), COOLDOWN));
    }
}
