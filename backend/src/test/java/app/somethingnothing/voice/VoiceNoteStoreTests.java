package app.somethingnothing.voice;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import tools.jackson.databind.json.JsonMapper;

class VoiceNoteStoreTests {

    @TempDir
    Path storage;

    private LocalVoiceNoteStore store(Clock clock) {
        return new LocalVoiceNoteStore(storage, Duration.ofDays(30), JsonMapper.builder().build(), clock);
    }

    private static Clock at(Instant instant) {
        return Clock.fixed(instant, ZoneOffset.UTC);
    }

    @Test
    void savesListsAndDeletes() throws Exception {
        var store = store(Clock.systemUTC());
        VoiceNote note = store.save(VoiceNoteControllerTests.WEBM, AudioType.WEBM, 8);

        assertThat(store.list()).containsExactly(note);
        assertThat(store.audio(note.id())).hasValueSatisfying(audio -> {
            assertThat(audio.bytes()).isEqualTo(VoiceNoteControllerTests.WEBM);
            assertThat(audio.contentType()).isEqualTo("audio/webm");
        });
        assertThat(store.delete(note.id())).isTrue();
        assertThat(store.list()).isEmpty();
        try (var files = Files.list(storage)) {
            assertThat(files).isEmpty();
        }
    }

    @Test
    void refusesIdsThatAreNotItsOwn() throws Exception {
        var store = store(Clock.systemUTC());
        Files.writeString(storage.getParent().resolve("outside.json"), "{}");

        assertThat(store.delete("../outside")).isFalse();
        assertThat(storage.getParent().resolve("outside.json")).exists();
        Files.delete(storage.getParent().resolve("outside.json"));
    }

    @Test
    void deletesRecordingsOnlyOnceTheyExpire() throws Exception {
        Instant start = Instant.parse("2026-01-01T00:00:00Z");
        store(at(start)).save(VoiceNoteControllerTests.WEBM, AudioType.WEBM, 8);

        assertThat(store(at(start.plus(Duration.ofDays(29)))).purgeExpired()).isZero();
        assertThat(store(at(start.plus(Duration.ofDays(30)))).purgeExpired()).isEqualTo(1);
        try (var files = Files.list(storage)) {
            assertThat(files).isEmpty();
        }
    }

    @Test
    void recognisesEachContainerByItsFirstBytes() {
        assertThat(AudioType.WEBM.matches(VoiceNoteControllerTests.WEBM)).isTrue();
        assertThat(AudioType.OGG.matches("OggS....".getBytes())).isTrue();
        assertThat(AudioType.MP4.matches("\0\0\0\u0018ftypM4A ".getBytes())).isTrue();
        assertThat(AudioType.MP4.matches("ftyp".getBytes())).isFalse();
        assertThat(AudioType.fromContentType("Audio/MP4; codecs=mp4a")).contains(AudioType.MP4);
        assertThat(AudioType.fromContentType("video/webm")).isEmpty();
    }
}
