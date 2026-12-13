package app.somethingnothing.voice;

import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.S3Object;
import tools.jackson.databind.ObjectMapper;

/**
 * Keeps voice notes in a private S3-compatible bucket (Cloudflare R2, AWS S3, MinIO…).
 *
 * <ul>
 *   <li>The bucket must not be public. The app never creates public or pre-signed URLs:
 *       audio is fetched server-side and streamed only to the logged-in owner.</li>
 *   <li>Give the access key the least privilege it needs: read, write, list and delete
 *       on this one bucket (or prefix), nothing else.</li>
 * </ul>
 */
public class S3VoiceNoteStore implements VoiceNoteStore {

    private static final Logger log = LoggerFactory.getLogger(S3VoiceNoteStore.class);

    private final S3Client s3;
    private final String bucket;
    private final String prefix;
    private final Duration retention;
    private final ObjectMapper mapper;
    private final Clock clock;

    public S3VoiceNoteStore(
            S3Client s3, String bucket, String prefix, Duration retention, ObjectMapper mapper, Clock clock) {
        this.s3 = s3;
        this.bucket = bucket;
        this.prefix = prefix == null ? "" : prefix;
        this.retention = retention;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Override
    public boolean enabled() {
        return true;
    }

    private String key(String id, String extension) {
        return prefix + id + "." + extension;
    }

    @Override
    public VoiceNote save(byte[] audio, AudioType type, double durationSec) {
        VoiceNote note = VoiceNote.create(clock, retention, type, audio.length, durationSec);
        s3.putObject(
                put -> put.bucket(bucket).key(key(note.id(), type.extension())).contentType(type.mimeType()),
                RequestBody.fromBytes(audio));
        s3.putObject(
                put -> put.bucket(bucket).key(key(note.id(), "json")).contentType("application/json"),
                RequestBody.fromBytes(mapper.writeValueAsBytes(note)));
        return note;
    }

    @Override
    public List<VoiceNote> list() {
        List<VoiceNote> notes = new ArrayList<>();
        for (S3Object object : s3.listObjectsV2Paginator(list -> list.bucket(bucket).prefix(prefix)).contents()) {
            if (object.key().endsWith(".json")) {
                readDetails(object.key()).ifPresent(notes::add);
            }
        }
        notes.sort(Comparator.comparing(VoiceNote::createdAt).reversed());
        return notes;
    }

    @Override
    public Optional<StoredAudio> audio(String id) {
        if (!VoiceNote.isValidId(id)) {
            return Optional.empty();
        }
        return readDetails(key(id, "json")).flatMap(note -> {
            try {
                byte[] bytes = s3.getObjectAsBytes(get -> get.bucket(bucket).key(key(id, note.type().extension())))
                        .asByteArray();
                return Optional.of(new StoredAudio(bytes, note.contentType()));
            } catch (NoSuchKeyException e) {
                return Optional.empty();
            }
        });
    }

    @Override
    public boolean delete(String id) {
        if (!VoiceNote.isValidId(id)) {
            return false;
        }
        Optional<VoiceNote> note = readDetails(key(id, "json"));
        // Delete the details first: from then on the note no longer "exists", even if the
        // audio deletion below were interrupted.
        s3.deleteObject(delete -> delete.bucket(bucket).key(key(id, "json")));
        for (AudioType type : AudioType.values()) {
            s3.deleteObject(delete -> delete.bucket(bucket).key(key(id, type.extension())));
        }
        return note.isPresent();
    }

    private Optional<VoiceNote> readDetails(String key) {
        try {
            byte[] json = s3.getObjectAsBytes(get -> get.bucket(bucket).key(key)).asByteArray();
            return Optional.of(mapper.readValue(json, VoiceNote.class));
        } catch (NoSuchKeyException e) {
            return Optional.empty();
        } catch (RuntimeException e) {
            log.warn("Skipping unreadable voice note details: {}", key);
            return Optional.empty();
        }
    }

    /** Convenience for the clock this store was built with. */
    public int purgeExpired() throws IOException {
        return purgeExpired(clock.instant());
    }
}
