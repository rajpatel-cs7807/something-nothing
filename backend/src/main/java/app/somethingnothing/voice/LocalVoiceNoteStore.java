package app.somethingnothing.voice;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import tools.jackson.databind.ObjectMapper;

/**
 * Keeps voice notes in a private folder (development, or a single server with a
 * persistent volume).
 *
 * <p>Files are written to a temporary name and then moved into place, so a crash
 * never leaves a half-written note. Nothing here is served statically; recordings
 * are only reachable through the owner's authenticated endpoints.
 */
public class LocalVoiceNoteStore implements VoiceNoteStore {

    private static final Logger log = LoggerFactory.getLogger(LocalVoiceNoteStore.class);

    private final Path folder;
    private final Duration retention;
    private final ObjectMapper mapper;
    private final Clock clock;

    public LocalVoiceNoteStore(Path folder, Duration retention, ObjectMapper mapper, Clock clock) {
        this.folder = folder;
        this.retention = retention;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Override
    public boolean enabled() {
        return true;
    }

    private Path folder() throws IOException {
        return Files.createDirectories(folder);
    }

    @Override
    public VoiceNote save(byte[] audio, AudioType type, double durationSec) throws IOException {
        Path dir = folder();
        VoiceNote note = VoiceNote.create(clock, retention, type, audio.length, durationSec);
        writeAtomically(dir.resolve(note.id() + "." + type.extension()), audio);
        writeAtomically(dir.resolve(note.id() + ".json"), mapper.writeValueAsBytes(note));
        return note;
    }

    @Override
    public List<VoiceNote> list() throws IOException {
        List<VoiceNote> notes = new ArrayList<>();
        try (Stream<Path> files = Files.list(folder())) {
            for (Path file : files.filter(f -> f.getFileName().toString().endsWith(".json")).toList()) {
                read(file).ifPresent(notes::add);
            }
        }
        notes.sort(Comparator.comparing(VoiceNote::createdAt).reversed());
        return notes;
    }

    @Override
    public Optional<StoredAudio> audio(String id) throws IOException {
        if (!VoiceNote.isValidId(id)) {
            return Optional.empty();
        }
        Optional<VoiceNote> note = read(folder().resolve(id + ".json"));
        if (note.isEmpty()) {
            return Optional.empty();
        }
        Path file = folder().resolve(id + "." + note.get().type().extension());
        return Files.exists(file)
                ? Optional.of(new StoredAudio(Files.readAllBytes(file), note.get().contentType()))
                : Optional.empty();
    }

    @Override
    public boolean delete(String id) throws IOException {
        if (!VoiceNote.isValidId(id)) {
            return false;
        }
        Path dir = folder();
        boolean found = Files.deleteIfExists(dir.resolve(id + ".json"));
        for (AudioType type : AudioType.values()) {
            found |= Files.deleteIfExists(dir.resolve(id + "." + type.extension()));
        }
        return found;
    }

    /** Convenience for the clock this store was built with. */
    public int purgeExpired() throws IOException {
        return purgeExpired(clock.instant());
    }

    private Optional<VoiceNote> read(Path file) {
        if (!Files.exists(file)) {
            return Optional.empty();
        }
        try {
            return Optional.of(mapper.readValue(file.toFile(), VoiceNote.class));
        } catch (RuntimeException e) {
            log.warn("Skipping unreadable voice note details: {}", file.getFileName());
            return Optional.empty();
        }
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
