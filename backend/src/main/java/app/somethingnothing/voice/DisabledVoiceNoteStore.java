package app.somethingnothing.voice;

import java.util.List;
import java.util.Optional;

/** Used when no storage is configured: holds nothing and accepts nothing. */
public class DisabledVoiceNoteStore implements VoiceNoteStore {

    @Override
    public boolean enabled() {
        return false;
    }

    @Override
    public VoiceNote save(byte[] audio, AudioType type, double durationSec) {
        throw new IllegalStateException("Voice notes are not configured");
    }

    @Override
    public List<VoiceNote> list() {
        return List.of();
    }

    @Override
    public Optional<StoredAudio> audio(String id) {
        return Optional.empty();
    }

    @Override
    public boolean delete(String id) {
        return false;
    }
}
