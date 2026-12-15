package app.somethingnothing.admin;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.somethingnothing.voice.VoiceNote;
import app.somethingnothing.voice.VoiceNoteProperties;
import app.somethingnothing.voice.VoiceNoteStore;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Owner-only review of voice notes (the {@code OWNER} role is required; see SecurityConfig).
 *
 * <ul>
 *   <li>{@code GET    /api/admin/voice-notes}: storage info and every note's details.</li>
 *   <li>{@code GET    /api/admin/voice-notes/{id}/audio}: the recording itself (supports
 *       Range requests, so the audio player can seek).</li>
 *   <li>{@code DELETE /api/admin/voice-notes/{id}}: deletes the audio and its details.</li>
 * </ul>
 * Every response is {@code no-store}: recordings are never cached by browsers or proxies.
 */
@RestController
@RequestMapping("/api/admin/voice-notes")
public class AdminVoiceNoteController {

    private static final Logger log = LoggerFactory.getLogger(AdminVoiceNoteController.class);

    private final VoiceNoteStore store;
    private final VoiceNoteProperties properties;

    public AdminVoiceNoteController(VoiceNoteStore store, VoiceNoteProperties properties) {
        this.store = store;
        this.properties = properties;
    }

    public record Overview(String storage, long retentionDays, List<VoiceNote> notes) {
    }

    @GetMapping
    public ResponseEntity<Overview> list() throws IOException {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new Overview(
                        properties.storage().name().toLowerCase(),
                        properties.retention().toDays(),
                        store.list()));
    }

    @GetMapping("/{id}/audio")
    public ResponseEntity<Resource> audio(@PathVariable String id) {
        Optional<VoiceNoteStore.StoredAudio> stored;
        try {
            stored = store.audio(id);
        } catch (IOException | RuntimeException e) {
            // The reason only (e.g. "ImageKit download failed with HTTP 401"): never a URL or key.
            log.warn("Voice note audio could not be fetched: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).cacheControl(CacheControl.noStore()).build();
        }
        return stored
                .map(audio -> ResponseEntity.ok()
                        .cacheControl(CacheControl.noStore())
                        .contentType(MediaType.parseMediaType(audio.contentType()))
                        .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().build().toString())
                        .<Resource>body(new ByteArrayResource(audio.bytes())))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) throws IOException {
        if (!VoiceNote.isValidId(id) || !store.delete(id)) {
            return ResponseEntity.notFound().build();
        }
        log.info("Voice note deleted by the owner");
        return ResponseEntity.noContent().build();
    }
}
