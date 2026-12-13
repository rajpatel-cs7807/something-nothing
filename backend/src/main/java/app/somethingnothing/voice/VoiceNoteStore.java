package app.somethingnothing.voice;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

/**
 * Keeps voice notes in a private folder: {@code <id>.<ext>} for the audio and
 * {@code <id>.json} for its {@link VoiceNote} details.
 *
 * <ul>
 *   <li>Ids are random UUIDs made here, never taken from a client, so file names
 *       can't be steered.</li>
 *   <li>Files are written to a temporary name and then moved into place. The
 *       details file is written last, so a note only "exists" once it is complete.</li>
 *   <li>Nothing here is served statically; recordings are only reachable through
 *       authenticated endpoints.</li>
 * </ul>
 */
@Component
public class VoiceNoteStore {

    private static final Logger log = LoggerFactory.getLogger(VoiceNoteStore.class);
    private static final Pattern ID = Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$");

    private final VoiceNoteProperties properties;
    private final ObjectMapper mapper;
    private final Clock clock;

    public VoiceNoteStore(VoiceNoteProperties properties, ObjectMapper mapper, Clock clock) {
        this.properties = properties;
        this.mapper = mapper;
        this.clock = clock;
    }

    public boolean enabled() {
        return properties.enabled();
    }

    private Path folder() {
        if (!enabled()) {
            throw new IllegalStateException("Voice notes are not configured");
        }
        try {
            return Files.createDirectories(Path.of(properties.dir()));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Stores a recording that has already been validated. */
    public VoiceNote save(byte[] audio, AudioType type, double durationSec) throws IOException {
        Path folder = folder();
        Instant now = clock.instant();
        VoiceNote note = new VoiceNote(
                UUID.randomUUID().toString(),
                now,
                now.plus(properties.retention()),
                type.mimeType(),
                audio.length,
                durationSec);

        writeAtomically(folder.resolve(note.id() + "." + type.extension()), audio);
        writeAtomically(folder.resolve(note.id() + ".json"), mapper.writeValueAsBytes(note));
        return note;
    }

    /** All complete notes, newest first. */
    public List<VoiceNote> list() throws IOException {
        if (!enabled()) {
            return List.of();
        }
        List<VoiceNote> notes = new ArrayList<>();
        try (Stream<Path> files = Files.list(folder())) {
            for (Path file : files.filter(f -> f.getFileName().toString().endsWith(".json")).toList()) {
                try {
                    notes.add(mapper.readValue(file.toFile(), VoiceNote.class));
                } catch (RuntimeException e) {
                    log.warn("Skipping unreadable voice note details: {}", file.getFileName());
                }
            }
        }
        notes.sort((a, b) -> b.createdAt().compareTo(a.createdAt()));
        return notes;
    }

    public long count() throws IOException {
        return list().size();
    }

    /** Deletes a note's audio and details. Returns false if there was no such note. */
    public boolean delete(String id) throws IOException {
        if (!enabled() || !ID.matcher(id).matches()) {
            return false;
        }
        Path folder = folder();
        boolean found = Files.deleteIfExists(folder.resolve(id + ".json"));
        for (AudioType type : AudioType.values()) {
            found |= Files.deleteIfExists(folder.resolve(id + "." + type.extension()));
        }
        return found;
    }

    /** Finds a note's audio file, for the owner's review page. */
    public Optional<Path> audioFile(VoiceNote note) {
        return AudioType.fromContentType(note.contentType())
                .map(type -> folder().resolve(note.id() + "." + type.extension()))
                .filter(Files::exists);
    }

    /** Deletes every note past its retention date. Returns how many were removed. */
    public int purgeExpired() throws IOException {
        Instant now = clock.instant();
        int removed = 0;
        for (VoiceNote note : list()) {
            if (!note.expiresAt().isAfter(now) && delete(note.id())) {
                removed++;
            }
        }
        return removed;
    }

    private static void writeAtomically(Path target, byte[] bytes) throws IOException {
        Path temp = Files.createTempFile(target.getParent(), ".upload-", ".tmp");
        try {
            Files.write(temp, bytes);
            Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(temp);
        }
    }
}
