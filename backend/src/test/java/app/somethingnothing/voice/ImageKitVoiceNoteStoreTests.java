package app.somethingnothing.voice;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

/** The ImageKit store against an in-memory fake of the API (no network). */
class ImageKitVoiceNoteStoreTests {

    private static final Instant NOW = Instant.parse("2026-12-01T10:00:00Z");
    private static final String FOLDER = "/sn/voice";

    /** A fake media library: file id → file, plus each file's bytes. */
    private static final class FakeImageKit implements ImageKitApi {
        final Map<String, StoredFile> files = new LinkedHashMap<>();
        final Map<String, byte[]> bytes = new LinkedHashMap<>();
        Instant clock = NOW;

        @Override
        public void upload(String folder, String fileName, byte[] data, String contentType, List<String> tags) {
            String id = "file" + files.size();
            files.put(id, new StoredFile(id, fileName, folder + "/" + fileName,
                    "https://ik.imagekit.io/demo" + folder + "/" + fileName, clock, data.length, tags));
            bytes.put(id, data);
        }

        @Override
        public List<StoredFile> list(String folder) {
            return new ArrayList<>(files.values());
        }

        @Override
        public byte[] download(StoredFile file) {
            return bytes.get(file.fileId());
        }

        @Override
        public void delete(String fileId) {
            files.remove(fileId);
            bytes.remove(fileId);
        }
    }

    private final FakeImageKit api = new FakeImageKit();

    private ImageKitVoiceNoteStore storeAt(Instant now) {
        return new ImageKitVoiceNoteStore(api, FOLDER, Duration.ofDays(30), Clock.fixed(now, ZoneOffset.UTC));
    }

    @Test
    void savesListsPlaysAndDeletesANote() throws Exception {
        ImageKitVoiceNoteStore store = storeAt(NOW);
        VoiceNote saved = store.save(new byte[] {1, 2, 3}, AudioType.WEBM, 12.4);

        assertThat(api.files.values()).singleElement().satisfies(file -> {
            assertThat(file.name()).isEqualTo(saved.id() + ".webm");
            assertThat(file.tags()).contains("sn-voice-note", "ms-12400");
        });
        assertThat(store.list()).singleElement().satisfies(note -> {
            assertThat(note.id()).isEqualTo(saved.id());
            assertThat(note.durationSec()).isEqualTo(12.4);
            assertThat(note.expiresAt()).isEqualTo(NOW.plus(Duration.ofDays(30)));
            assertThat(note.contentType()).isEqualTo("audio/webm");
        });
        assertThat(store.audio(saved.id())).hasValueSatisfying(audio -> {
            assertThat(audio.bytes()).containsExactly(1, 2, 3);
            assertThat(audio.contentType()).isEqualTo("audio/webm");
        });

        assertThat(store.delete(saved.id())).isTrue();
        assertThat(store.list()).isEmpty();
        assertThat(store.delete(saved.id())).isFalse();
    }

    @Test
    void ignoresOtherFilesInTheFolder() throws Exception {
        api.upload(FOLDER, "holiday.jpg", new byte[1], "image/jpeg", List.of());
        api.upload(FOLDER, "not-an-id.webm", new byte[1], "audio/webm", List.of("sn-voice-note"));

        assertThat(storeAt(NOW).list()).isEmpty();
        assertThat(storeAt(NOW).delete("not-an-id")).isFalse();
        assertThat(api.files).hasSize(2);
    }

    @Test
    void purgesOnlyExpiredNotes() throws Exception {
        VoiceNote old = storeAt(NOW).save(new byte[1], AudioType.OGG, 3);
        api.clock = NOW.plus(Duration.ofDays(20));
        VoiceNote fresh = storeAt(api.clock).save(new byte[1], AudioType.MP4, 3);

        assertThat(storeAt(NOW.plus(Duration.ofDays(31))).purgeExpired(NOW.plus(Duration.ofDays(31)))).isEqualTo(1);
        assertThat(storeAt(NOW).list()).extracting(VoiceNote::id).containsExactly(fresh.id()).doesNotContain(old.id());
    }

    @Test
    void signsDownloadUrlsTheWayImageKitDocumentsIt() {
        // HMAC-SHA1("private_key_test", "voice/a.webm" + "9999999999"), lowercase hex.
        String url = HttpImageKitApi.signedUrl(
                "https://ik.imagekit.io/demo/voice/a.webm", "/voice/a.webm", "private_key_test", 9999999999L);

        assertThat(url).startsWith("https://ik.imagekit.io/demo/voice/a.webm?ik-t=9999999999&ik-s=")
                .matches(".*ik-s=[0-9a-f]{40}$");
        assertThatThrownBy(() -> HttpImageKitApi.signedUrl("https://elsewhere/x", "/voice/a.webm", "k", 1))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
