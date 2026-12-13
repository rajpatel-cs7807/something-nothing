package app.somethingnothing.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class AuthFlowTests {

    @Autowired
    private MockMvc mvc;

    @Autowired
    @Qualifier("visitorLoginLimiter")
    private LoginAttemptLimiter limiter;

    @BeforeEach
    void clearRateLimit() {
        limiter.reset("127.0.0.1");
    }

    private static String body(String username, String password) {
        return """
                {"username": "%s", "password": "%s"}""".formatted(username, password);
    }

    private MvcResult login(String username, String password, MockHttpSession session) throws Exception {
        var request = post("/api/auth/login")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(username, password));
        if (session != null) {
            request.session(session);
        }
        return mvc.perform(request).andReturn();
    }

    @Test
    void anonymousSessionReportsLoggedOut() throws Exception {
        mvc.perform(get("/api/auth/session"))
                .andExpect(status().isOk())
                // (The CSRF cookie itself is checked against a real server in SessionCookieTests.)
                .andExpect(jsonPath("$.authenticated").value(false));
    }

    @Test
    void privateContentRequiresLogin() throws Exception {
        mvc.perform(get("/api/content")).andExpect(status().isUnauthorized());
    }

    @Test
    void loginWithoutCsrfTokenIsRejected() throws Exception {
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body("tester", "open sesame")))
                .andExpect(status().isForbidden());
    }

    @Test
    void wrongPasswordGetsGenericError() throws Exception {
        MvcResult result = login("tester", "close sesame", null);
        assertThat(result.getResponse().getStatus()).isEqualTo(401);
        assertThat(result.getResponse().getContentAsString()).contains("invalid_credentials");
    }

    @Test
    void unknownUserGetsTheSameGenericError() throws Exception {
        MvcResult result = login("someone-else", "open sesame", null);
        assertThat(result.getResponse().getStatus()).isEqualTo(401);
        assertThat(result.getResponse().getContentAsString()).contains("invalid_credentials");
    }

    @Test
    void blankFieldsAreRejectedAsBadRequest() throws Exception {
        assertThat(login("", "", null).getResponse().getStatus()).isEqualTo(400);
    }

    @Test
    void correctLoginIsCaseAndSpaceInsensitiveAndUnlocksContent() throws Exception {
        MockHttpSession session = new MockHttpSession();

        MvcResult result = login("  TESTER ", "Open Sesame", session);
        assertThat(result.getResponse().getStatus()).isEqualTo(204);

        mvc.perform(get("/api/auth/session").session(session))
                .andExpect(jsonPath("$.authenticated").value(true));
        mvc.perform(get("/api/content").session(session)).andExpect(status().isOk());
    }

    @Test
    void logoutEndsTheSession() throws Exception {
        MockHttpSession session = new MockHttpSession();
        login("tester", "open sesame", session);

        mvc.perform(post("/api/auth/logout").with(csrf()).session(session))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/content").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void repeatedFailuresAreRateLimited() throws Exception {
        for (int i = 0; i < 3; i++) {
            assertThat(login("tester", "nope " + i, null).getResponse().getStatus()).isEqualTo(401);
        }

        // Even the right password waits once the limit is hit.
        MvcResult limited = login("tester", "open sesame", null);
        assertThat(limited.getResponse().getStatus()).isEqualTo(429);
        assertThat(limited.getResponse().getHeader("Retry-After")).isNotBlank();
    }

    @Test
    void securityHeadersArePresent() throws Exception {
        mvc.perform(get("/api/auth/session"))
                .andExpect(header().string("Content-Security-Policy",
                        org.hamcrest.Matchers.containsString("default-src 'self'")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "same-origin"))
                .andExpect(header().string("Permissions-Policy",
                        org.hamcrest.Matchers.containsString("microphone=(self)")));
    }
}
