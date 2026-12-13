package app.somethingnothing.voice;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * What is stored next to each recording (as {@code <id>.json}). It holds no personal
 * data beyond the recording itself.
 *
 * @param durationSec as reported by the browser. It's checked against the limit, but the
 *                    server doesn't decode the audio to verify it; the size limit is the
 *                    hard cap.
 */
public record VoiceNote(
        String id,
        Instant createdAt,
        Instant expiresAt,
        String contentType,
        long sizeBytes,
        double durationSec) {

    private static final Pattern ID =
            Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$");

    /** A new note with a random id. Ids are always made here, never taken from a client. */
    static VoiceNote create(Clock clock, Duration retention, AudioType type, long size, double seconds) {
        Instant now = clock.instant();
        return new VoiceNote(UUID.randomUUID().toString(), now, now.plus(retention), type.mimeType(), size, seconds);
    }

    /** True for ids this app could have made. Anything else is rejected before touching storage. */
    public static boolean isValidId(String id) {
        return id != null && ID.matcher(id).matches();
    }

    AudioType type() {
        return AudioType.fromContentType(contentType)
                .orElseThrow(() -> new IllegalStateException("Unknown stored content type"));
    }
}
