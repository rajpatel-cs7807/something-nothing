package app.somethingnothing.voice;

import java.time.Instant;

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
}
