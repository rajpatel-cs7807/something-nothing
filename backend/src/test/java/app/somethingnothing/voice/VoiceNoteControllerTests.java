package app.somethingnothing.voice;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
class VoiceNoteControllerTests {

    @TempDir
    static Path storage;

    @DynamicPropertySource
    static void voiceNotes(DynamicPropertyRegistry registry) {
        registry.add("app.voice-notes.dir", storage::toString);
        registry.add("app.voice-notes.max-size", () -> "2KB");
        registry.add("app.voice-notes.max-seconds", () -> "60");
        registry.add("app.voice-notes.max-count", () -> "2");
        registry.add("app.voice-notes.retention", () -> "30d");
    }

    /** The first bytes of a WebM file (EBML header), padded to a plausible size. */
    static final byte[] WEBM = Arrays.copyOf(new byte[] {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3}, 512);

    @Autowired
    private MockMvc mvc;

    @BeforeEach
    void emptyStorage() throws IOException {
        try (var files = Files.list(storage)) {
            for (Path file : files.toList()) {
                Files.delete(file);
            }
        }
    }

    private static MockMultipartHttpServletRequestBuilder upload(byte[] bytes, String type, String seconds) {
        var request = multipart("/api/voice-notes")
                .file(new MockMultipartFile("audio", "note", type, bytes));
        request.param("durationSeconds", seconds);
        return request;
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void reportsItsLimits() throws Exception {
        mvc.perform(get("/api/voice-notes/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.maxSeconds").value(60))
                .andExpect(jsonPath("$.maxBytes").value(2048))
                .andExpect(jsonPath("$.retentionDays").value(30));
    }

    @Test
    void requiresLogin() throws Exception {
        mvc.perform(get("/api/voice-notes/config")).andExpect(status().isUnauthorized());
        mvc.perform(upload(WEBM, "audio/webm", "5").with(csrf())).andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void requiresCsrfToken() throws Exception {
        mvc.perform(upload(WEBM, "audio/webm", "5")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void storesAValidRecordingWithItsDetails() throws Exception {
        mvc.perform(upload(WEBM, "audio/webm;codecs=opus", "12.5").with(csrf()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isString());

        try (var files = Files.list(storage)) {
            var names = files.map(f -> f.getFileName().toString()).sorted().toList();
            assertThat(names).hasSize(2);
            assertThat(names.get(0)).endsWith(".json");
            assertThat(names.get(1)).endsWith(".webm");
            String details = Files.readString(storage.resolve(names.get(0)));
            assertThat(details).contains("\"contentType\":\"audio/webm\"", "\"sizeBytes\":512", "\"durationSec\":12.5");
        }
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void refusesAFileThatIsNotTheAudioItClaims() throws Exception {
        byte[] png = Arrays.copyOf(new byte[] {(byte) 0x89, 'P', 'N', 'G'}, 64);
        mvc.perform(upload(png, "audio/webm", "5").with(csrf()))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.error").value("unsupported_type"));
        mvc.perform(upload(WEBM, "application/octet-stream", "5").with(csrf()))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void refusesBadDurations() throws Exception {
        for (String seconds : new String[] {"0", "-3", "63", "NaN"}) {
            mvc.perform(upload(WEBM, "audio/webm", seconds).with(csrf()))
                    .andExpect(status().isBadRequest());
        }
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void refusesOversizedRecordings() throws Exception {
        byte[] big = Arrays.copyOf(WEBM, 4096);
        mvc.perform(upload(big, "audio/webm", "5").with(csrf()))
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.error").value("too_large"));
    }

    @Test
    @WithMockUser(roles = "VISITOR")
    void stopsAcceptingOnceTheLimitIsReached() throws Exception {
        mvc.perform(upload(WEBM, "audio/webm", "5").with(csrf())).andExpect(status().isCreated());
        mvc.perform(upload(WEBM, "audio/webm", "5").with(csrf())).andExpect(status().isCreated());
        mvc.perform(upload(WEBM, "audio/webm", "5").with(csrf()))
                .andExpect(status().isInsufficientStorage())
                .andExpect(jsonPath("$.error").value("storage_full"));
    }
}
