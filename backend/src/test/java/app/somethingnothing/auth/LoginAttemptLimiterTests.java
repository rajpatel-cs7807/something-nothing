package app.somethingnothing.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class LoginAttemptLimiterTests {

    /** A clock the test can move forward. */
    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }
    }

    private final MutableClock clock = new MutableClock();
    private final LoginAttemptLimiter limiter = new LoginAttemptLimiter(3, Duration.ofMinutes(10), clock);

    @Test
    void allowsAttemptsUnderTheLimit() {
        limiter.recordFailure("a");
        limiter.recordFailure("a");
        assertThat(limiter.retryAfter("a")).isEmpty();
    }

    @Test
    void blocksAtTheLimitAndReportsTheWait() {
        limiter.recordFailure("a");
        clock.advance(Duration.ofMinutes(2));
        limiter.recordFailure("a");
        limiter.recordFailure("a");

        // Oldest failure expires 10 min after it happened, i.e. 8 min from now.
        assertThat(limiter.retryAfter("a")).contains(Duration.ofMinutes(8));
    }

    @Test
    void unblocksOnceOldFailuresLeaveTheWindow() {
        for (int i = 0; i < 3; i++) {
            limiter.recordFailure("a");
        }
        clock.advance(Duration.ofMinutes(10));
        assertThat(limiter.retryAfter("a")).isEmpty();
    }

    @Test
    void tracksClientsSeparatelyAndResetsOnSuccess() {
        for (int i = 0; i < 3; i++) {
            limiter.recordFailure("a");
        }
        assertThat(limiter.retryAfter("b")).isEmpty();

        limiter.reset("a");
        assertThat(limiter.retryAfter("a")).isEmpty();
    }
}
