package app.somethingnothing.voice;

import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Keeps voice notes as private files in an ImageKit media library folder.
 *
 * <ul>
 *   <li>Each note is one private file, {@code <id>.<ext>}. A private file can't be
 *       opened from its URL without a signature, and the app never hands one out: the
 *       backend downloads the audio itself and streams it only to the logged-in owner.</li>
 *   <li>A note's other details travel as ImageKit tags, so nothing has to be set up in
 *       the ImageKit dashboard first: {@code sn-voice-note}, {@code ms-<duration in ms>}
 *       and {@code exp-<expiry, epoch seconds>}. The creation time and size come from
 *       ImageKit itself.</li>
 *   <li>Every operation starts with one listing of the folder. With at most a few dozen
 *       notes that is cheap, and it means no id mapping has to be stored anywhere.</li>
 * </ul>
 */
public class ImageKitVoiceNoteStore implements VoiceNoteStore {

    static final String MARKER_TAG = "sn-voice-note";
    private static final String DURATION_TAG = "ms-";
    private static final String EXPIRY_TAG = "exp-";

    private final ImageKitApi api;
    private final String folder;
    private final Duration retention;
    private final Clock clock;

    public ImageKitVoiceNoteStore(ImageKitApi api, String folder, Duration retention, Clock clock) {
        this.api = api;
        this.folder = folder;
        this.retention = retention;
        this.clock = clock;
    }

    @Override
    public boolean enabled() {
        return true;
    }

    @Override
    public VoiceNote save(byte[] audio, AudioType type, double durationSec) throws IOException {
        VoiceNote note = VoiceNote.create(clock, retention, type, audio.length, durationSec);
        api.upload(folder, fileName(note.id(), type), audio, type.mimeType(), List.of(
                MARKER_TAG,
                DURATION_TAG + Math.round(durationSec * 1000),
                EXPIRY_TAG + note.expiresAt().getEpochSecond()));
        return note;
    }

    @Override
    public List<VoiceNote> list() throws IOException {
        List<VoiceNote> notes = new ArrayList<>();
        for (ImageKitApi.StoredFile file : api.list(folder)) {
            toNote(file).ifPresent(notes::add);
        }
        notes.sort(Comparator.comparing(VoiceNote::createdAt).reversed());
        return notes;
    }

    @Override
    public Optional<StoredAudio> audio(String id) throws IOException {
        Optional<ImageKitApi.StoredFile> file = find(id);
        if (file.isEmpty()) {
            return Optional.empty();
        }
        AudioType type = typeOf(file.get().name()).orElseThrow();
        return Optional.of(new StoredAudio(api.download(file.get()), type.mimeType()));
    }

    @Override
    public boolean delete(String id) throws IOException {
        Optional<ImageKitApi.StoredFile> file = find(id);
        if (file.isEmpty()) {
            return false;
        }
        api.delete(file.get().fileId());
        return true;
    }

    private Optional<ImageKitApi.StoredFile> find(String id) throws IOException {
        if (!VoiceNote.isValidId(id)) {
            return Optional.empty();
        }
        return api.list(folder).stream()
                .filter(file -> toNote(file).map(note -> note.id().equals(id)).orElse(false))
                .findFirst();
    }

    /** A file counts as a note only if it has our tag and a name we could have made. */
    private Optional<VoiceNote> toNote(ImageKitApi.StoredFile file) {
        if (!file.tags().contains(MARKER_TAG)) {
            return Optional.empty();
        }
        int dot = file.name().lastIndexOf('.');
        if (dot < 0 || !VoiceNote.isValidId(file.name().substring(0, dot))) {
            return Optional.empty();
        }
        return typeOf(file.name()).map(type -> new VoiceNote(
                file.name().substring(0, dot),
                file.createdAt(),
                tagValue(file, EXPIRY_TAG).map(Instant::ofEpochSecond)
                        .orElse(file.createdAt().plus(retention)),
                type.mimeType(),
                file.size(),
                tagValue(file, DURATION_TAG).orElse(0L) / 1000.0));
    }

    private static Optional<AudioType> typeOf(String fileName) {
        String extension = fileName.substring(fileName.lastIndexOf('.') + 1);
        return AudioType.fromExtension(extension);
    }

    private static Optional<Long> tagValue(ImageKitApi.StoredFile file, String prefix) {
        return file.tags().stream()
                .filter(tag -> tag.startsWith(prefix))
                .map(tag -> tag.substring(prefix.length()))
                .filter(value -> value.matches("\\d{1,15}"))
                .map(Long::parseLong)
                .findFirst();
    }

    private static String fileName(String id, AudioType type) {
        return id + "." + type.extension();
    }
}
