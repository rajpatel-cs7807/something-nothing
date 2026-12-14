package app.somethingnothing.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import app.somethingnothing.auth.LoginAttemptLimiter;
import tools.jackson.databind.json.JsonMapper;

/**
 * The owner login and the admin API, end to end through the real security chain:
 * who can reach what, and what the owner can do with a voice note.
 */
@SpringBootTest
@AutoConfigureMockMvc
class OwnerAccessTests {

    /** The first bytes of a WebM file (EBML header), padded to a plausible size. */
    private static final byte[] WEBM = java.util.Arrays.copyOf(new byte[] {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3}, 512);

    @TempDir
    static Path storage;

    @DynamicPropertySource
    static void voiceNotes(DynamicPropertyRegistry registry) {
        registry.add("app.voice-notes.dir", storage::toString);
    }

    @Autowired
    private MockMvc mvc;

    @Autowired
    @Qualifier("ownerLoginLimiter")
    private LoginAttemptLimiter ownerLimiter;

    @Autowired
    @Qualifier("visitorLoginLimiter")
    private LoginAttemptLimiter visitorLimiter;

    @BeforeEach
    void reset() throws IOException {
        ownerLimiter.reset("127.0.0.1");
        visitorLimiter.reset("127.0.0.1");
        try (var files = Files.list(storage)) {
            for (Path file : files.toList()) {
                Files.delete(file);
            }
        }
    }

    private static String credentials(String username, String password) {
        return """
                {"username": "%s", "password": "%s"}""".formatted(username, password);
    }

    private int login(String path, String username, String password, MockHttpSession session) throws Exception {
        return mvc.perform(post(path).with(csrf()).session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(username, password)))
                .andReturn().getResponse().getStatus();
    }

    private MockHttpSession owner() throws Exception {
        var session = new MockHttpSession();
        assertThat(login("/api/admin/login", "owner", "Correct Horse Battery", session)).isEqualTo(204);
        return session;
    }

    private MockHttpSession visitor() throws Exception {
        var session = new MockHttpSession();
        assertThat(login("/api/auth/login", "tester", "open sesame", session)).isEqualTo(204);
        return session;
    }

    /** Uploads a note as the visitor and returns its id. */
    private String uploadNote() throws Exception {
        String body = mvc.perform(multipart("/api/voice-notes")
                        .file(new MockMultipartFile("audio", "n", "audio/webm", WEBM))
                        .param("durationSeconds", "3")
                        .session(visitor())
                        .with(csrf()))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonMapper.builder().build().readTree(body).get("id").asString();
    }

    @Test
    void ownerPasswordIsCaseSensitiveButUsernameIsNot() throws Exception {
        assertThat(login("/api/admin/login", "owner", "correct horse battery", new MockHttpSession())).isEqualTo(401);
        assertThat(login("/api/admin/login", "  OWNER ", "Correct Horse Battery", new MockHttpSession())).isEqualTo(204);
    }

    @Test
    void eachLoginOnlyAcceptsItsOwnCredentials() throws Exception {
        assertThat(login("/api/admin/login", "tester", "open sesame", new MockHttpSession())).isEqualTo(401);
        assertThat(login("/api/auth/login", "owner", "Correct Horse Battery", new MockHttpSession())).isEqualTo(401);
    }

    @Test
    void sessionEndpointsReportTheRightRole() throws Exception {
        var owner = owner();
        mvc.perform(get("/api/admin/session").session(owner)).andExpect(jsonPath("$.authenticated").value(true));
        mvc.perform(get("/api/auth/session").session(owner)).andExpect(jsonPath("$.authenticated").value(false));

        var visitor = visitor();
        mvc.perform(get("/api/admin/session").session(visitor)).andExpect(jsonPath("$.authenticated").value(false));
        mvc.perform(get("/api/auth/session").session(visitor)).andExpect(jsonPath("$.authenticated").value(true));
    }

    @Test
    void ownerLoginHasAStrictRateLimit() throws Exception {
        for (int i = 0; i < 3; i++) {
            login("/api/admin/login", "owner", "guess " + i, new MockHttpSession());
        }
        mvc.perform(post("/api/admin/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("owner", "Correct Horse Battery")))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER));
    }

    @Test
    void rolesCannotReachEachOthersApi() throws Exception {
        mvc.perform(get("/api/admin/voice-notes")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/voice-notes").session(visitor())).andExpect(status().isForbidden());
        mvc.perform(get("/api/content").session(owner())).andExpect(status().isForbidden());
        mvc.perform(multipart("/api/voice-notes")
                        .file(new MockMultipartFile("audio", "n", "audio/webm", WEBM))
                        .param("durationSeconds", "3")
                        .session(owner())
                        .with(csrf()))
                .andExpect(status().isForbidden());
    }

    @Test
    void anExpiredSessionLosesAccess() throws Exception {
        var session = visitor();
        mvc.perform(get("/api/content").session(session)).andExpect(status().isOk());

        // What the servlet container does when the session timeout passes.
        session.invalidate();
        mvc.perform(get("/api/content").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void ownerListsPlaysAndDeletesVoiceNotes() throws Exception {
        String id = uploadNote();
        var owner = owner();

        mvc.perform(get("/api/admin/voice-notes").session(owner))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(jsonPath("$.storage").value("local"))
                .andExpect(jsonPath("$.retentionDays").value(365))
                .andExpect(jsonPath("$.notes[0].id").value(id))
                .andExpect(jsonPath("$.notes[0].durationSec").value(3.0));

        mvc.perform(get("/api/admin/voice-notes/{id}/audio", id).session(owner))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "audio/webm"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-store"))
                .andExpect(content().bytes(WEBM));

        // The audio player asks for byte ranges when seeking.
        mvc.perform(get("/api/admin/voice-notes/{id}/audio", id).session(owner).header(HttpHeaders.RANGE, "bytes=0-3"))
                .andExpect(status().isPartialContent())
                .andExpect(content().bytes(new byte[] {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3}));

        mvc.perform(delete("/api/admin/voice-notes/{id}", id).session(owner)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/voice-notes/{id}", id).session(owner).with(csrf()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/voice-notes/{id}/audio", id).session(owner)).andExpect(status().isNotFound());
        try (var files = Files.list(storage)) {
            assertThat(files).isEmpty();
        }
    }

    @Test
    void unknownOrMalformedIdsAreNotFound() throws Exception {
        var owner = owner();
        mvc.perform(get("/api/admin/voice-notes/{id}/audio", "00000000-0000-0000-0000-000000000000").session(owner))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/admin/voice-notes/{id}", "not-a-real-id").session(owner).with(csrf()))
                .andExpect(status().isNotFound());
        // Encoded path tricks don't even reach the controller: the firewall refuses them.
        mvc.perform(delete("/api/admin/voice-notes/..%2F..%2Fetc").session(owner).with(csrf()))
                .andExpect(status().isBadRequest());
    }
}
