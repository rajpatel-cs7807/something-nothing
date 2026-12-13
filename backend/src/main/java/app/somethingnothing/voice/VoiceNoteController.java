package app.somethingnothing.voice;

import java.io.IOException;
import java.util.Arrays;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Voice notes from the visitor (login required, CSRF-protected like every POST).
 *
 * <ul>
 *   <li>{@code GET /api/voice-notes/config}: whether sending is set up, and the limits.</li>
 *   <li>{@code POST /api/voice-notes}: multipart with an {@code audio} file and
 *       {@code durationSeconds}. Returns 201 with the new id.</li>
 * </ul>
 *
 * <p>Errors are small JSON bodies ({@code {"error": "..."}}). Contents are never logged.
 */
@RestController
@RequestMapping("/api/voice-notes")
public class VoiceNoteController {

    private static final Logger log = LoggerFactory.getLogger(VoiceNoteController.class);
    /** Allowance for the browser's own rounding of the recording length. */
    private static final double DURATION_TOLERANCE_SEC = 2;

    private final VoiceNoteProperties properties;
    private final VoiceNoteStore store;

    public VoiceNoteController(VoiceNoteProperties properties, VoiceNoteStore store) {
        this.properties = properties;
        this.store = store;
    }

    public record Config(boolean enabled, int maxSeconds, long maxBytes, long retentionDays) {
    }

    @GetMapping("/config")
    public ResponseEntity<Config> config() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new Config(
                        store.enabled(),
                        properties.maxSeconds(),
                        properties.maxSize().toBytes(),
                        properties.retention().toDays()));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> upload(
            @RequestParam("audio") MultipartFile audio,
            @RequestParam("durationSeconds") double durationSeconds) throws IOException {
        if (!store.enabled()) {
            return error(HttpStatus.SERVICE_UNAVAILABLE, "not_configured");
        }
        if (audio.isEmpty() || !Double.isFinite(durationSeconds) || durationSeconds <= 0
                || durationSeconds > properties.maxSeconds() + DURATION_TOLERANCE_SEC) {
            return error(HttpStatus.BAD_REQUEST, "invalid_recording");
        }
        if (audio.getSize() > properties.maxSize().toBytes()) {
            return error(HttpStatus.CONTENT_TOO_LARGE, "too_large");
        }
        Optional<AudioType> type = AudioType.fromContentType(audio.getContentType());
        byte[] bytes = audio.getBytes();
        if (type.isEmpty() || !type.get().matches(head(bytes))) {
            return error(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "unsupported_type");
        }
        if (store.count() >= properties.maxCount()) {
            return error(HttpStatus.INSUFFICIENT_STORAGE, "storage_full");
        }

        VoiceNote note = store.save(bytes, type.get(), durationSeconds);
        log.info("Voice note received ({} bytes, {} s)", note.sizeBytes(), Math.round(note.durationSec()));
        return ResponseEntity.status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(Map.of("id", note.id()));
    }

    private static byte[] head(byte[] bytes) {
        return Arrays.copyOf(bytes, Math.min(bytes.length, 16));
    }

    static ResponseEntity<Map<String, Object>> error(HttpStatus status, String code) {
        return ResponseEntity.status(status).body(Map.of("error", code));
    }
}
