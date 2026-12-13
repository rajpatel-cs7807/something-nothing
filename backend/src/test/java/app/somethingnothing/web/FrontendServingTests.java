package app.somethingnothing.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Serving the built frontend (test copies live in src/test/resources/static), plus the
 * site-wide headers and the closed CORS policy.
 */
@SpringBootTest
@AutoConfigureMockMvc
class FrontendServingTests {

    @Autowired
    private MockMvc mvc;

    @Test
    void appRoutesFallBackToTheSinglePageApp() throws Exception {
        for (String path : new String[] {"/space", "/hello/welcome", "/finale", "/admin"}) {
            mvc.perform(get(path))
                    .andExpect(status().isOk())
                    .andExpect(content().string(org.hamcrest.Matchers.containsString("test shell")))
                    .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-cache"));
        }
    }

    @Test
    void unknownApiPathsStay404() throws Exception {
        mvc.perform(get("/api/nope").with(
                        org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors
                                .user("v").roles("VISITOR")))
                .andExpect(status().isNotFound());
    }

    @Test
    void missingFilesAreNotReplacedByTheApp() throws Exception {
        mvc.perform(get("/assets/missing-123.js")).andExpect(status().isNotFound());
        mvc.perform(get("/actuator/env")).andExpect(status().isNotFound());
    }

    @Test
    void hashedAssetsAreCachedForAYearAndTheShellIsRevalidated() throws Exception {
        mvc.perform(get("/assets/app-abc123.js"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable"));
        mvc.perform(get("/index.html"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "no-cache"));
    }

    @Test
    void everyResponseCarriesTheSecurityHeaders() throws Exception {
        mvc.perform(get("/index.html"))
                .andExpect(header().string("X-Robots-Tag", "noindex, nofollow"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.containsString("default-src 'self'")));
    }

    @Test
    void crossOriginRequestsAreRefused() throws Exception {
        mvc.perform(options("/api/auth/login")
                        .header(HttpHeaders.ORIGIN, "https://elsewhere.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
        mvc.perform(get("/api/auth/session").header(HttpHeaders.ORIGIN, "https://elsewhere.example"))
                .andExpect(status().isForbidden());
    }

    @Test
    void sameOriginRequestsWithAnOriginHeaderStillWork() throws Exception {
        mvc.perform(get("/api/auth/session").header(HttpHeaders.ORIGIN, "http://localhost"))
                .andExpect(status().isOk());
    }
}
