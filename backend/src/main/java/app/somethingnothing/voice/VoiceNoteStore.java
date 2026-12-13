package app.somethingnothing.voice;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Where voice notes live. Implementations: {@link LocalVoiceNoteStore} (a private
 * folder), {@link ImageKitVoiceNoteStore} (private ImageKit files) and
 * {@link DisabledVoiceNoteStore}. Each implementation describes how it keeps a note's
 * details next to its audio.
 */
public interface VoiceNoteStore {

    /** The audio bytes of one note, with its content type. */
    record StoredAudio(byte[] bytes, String contentType) {
    }

    boolean enabled();

    /** Stores a recording that has already been validated. */
    VoiceNote save(byte[] audio, AudioType type, double durationSec) throws IOException;

    /** All complete notes, newest first. */
    List<VoiceNote> list() throws IOException;

    Optional<StoredAudio> audio(String id) throws IOException;

    /** Deletes a note's audio and details. Returns false if there was no such note. */
    boolean delete(String id) throws IOException;

    default long count() throws IOException {
        return list().size();
    }

    /** Deletes every note past its retention date. Returns how many were removed. */
    default int purgeExpired(Instant now) throws IOException {
        int removed = 0;
        for (VoiceNote note : list()) {
            if (!note.expiresAt().isAfter(now) && delete(note.id())) {
                removed++;
            }
        }
        return removed;
    }
}
