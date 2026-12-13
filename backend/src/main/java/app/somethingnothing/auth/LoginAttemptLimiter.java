package app.somethingnothing.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Counts failed logins per client address in a sliding time window.
 *
 * <p>In memory on purpose: one server, one visitor, so no Redis. A restart clears the
 * counters, which is acceptable for this threat model (casual guessing, not a botnet).
 */
@Component
public class LoginAttemptLimiter {

    /** Upper bound on tracked addresses so a flood of fake IPs can't grow memory forever. */
    private static final int MAX_TRACKED_CLIENTS = 10_000;

    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();
    private final int maxFailures;
    private final Duration window;
    private final Clock clock;

    public LoginAttemptLimiter(
            @Value("${app.login.max-failures}") int maxFailures,
            @Value("${app.login.failure-window}") Duration window,
            Clock clock) {
        this.maxFailures = maxFailures;
        this.window = window;
        this.clock = clock;
    }

    /** How long the client must wait, if it has used up its attempts. */
    public Optional<Duration> retryAfter(String client) {
        Deque<Instant> attempts = failures.get(client);
        if (attempts == null) {
            return Optional.empty();
        }
        synchronized (attempts) {
            dropExpired(attempts);
            if (attempts.size() < maxFailures) {
                return Optional.empty();
            }
            Duration wait = Duration.between(clock.instant(), attempts.peekFirst().plus(window));
            return Optional.of(wait.isNegative() ? Duration.ZERO : wait);
        }
    }

    public void recordFailure(String client) {
        if (failures.size() >= MAX_TRACKED_CLIENTS) {
            pruneAll();
        }
        Deque<Instant> attempts = failures.computeIfAbsent(client, key -> new ArrayDeque<>());
        synchronized (attempts) {
            dropExpired(attempts);
            attempts.addLast(clock.instant());
        }
    }

    public void reset(String client) {
        failures.remove(client);
    }

    private void dropExpired(Deque<Instant> attempts) {
        Instant cutoff = clock.instant().minus(window);
        while (!attempts.isEmpty() && !attempts.peekFirst().isAfter(cutoff)) {
            attempts.removeFirst();
        }
    }

    private void pruneAll() {
        failures.entrySet().removeIf(entry -> {
            synchronized (entry.getValue()) {
                dropExpired(entry.getValue());
                return entry.getValue().isEmpty();
            }
        });
    }
}
