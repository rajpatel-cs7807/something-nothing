package app.somethingnothing.journey;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** Saving her journey and issuing the certificate, through the real security chain. */
@SpringBootTest
@AutoConfigureMockMvc
class JourneyApiTests {

    private static final RequestPostProcessor VISITOR = user("visitor").roles("VISITOR");
    private static final RequestPostProcessor OWNER = user("owner").roles("OWNER");

    private static final String STATE = """
            {"visited":["arrival","jar"],"theme":"sunset","notes":4,
             "sky":{"name":"Chai Major","stars":[{"x":0.2,"y":0.3},{"x":0.5,"y":0.6}]},
             "giftOpened":true,"sealed":false}""";

    @Autowired
    private MockMvc mvc;

    @BeforeEach
    void startFresh() throws Exception {
        mvc.perform(delete("/api/admin/journey").with(OWNER).with(csrf())).andExpect(status().isNoContent());
    }

    @Test
    void needsAVisitorSession() throws Exception {
        mvc.perform(get("/api/journey")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/journey").with(OWNER)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/journey").with(VISITOR)).andExpect(status().isForbidden());
    }

    @Test
    void startsEmptyAndRemembersWhatIsSaved() throws Exception {
        mvc.perform(get("/api/journey").with(VISITOR))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state.visited").isEmpty())
                .andExpect(jsonPath("$.certificate").doesNotExist());

        mvc.perform(put("/api/journey").with(VISITOR).contentType(MediaType.APPLICATION_JSON).content(STATE))
                .andExpect(status().isForbidden()); // no CSRF token
        mvc.perform(put("/api/journey").with(VISITOR).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(STATE))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/journey").with(VISITOR))
                .andExpect(jsonPath("$.state.theme").value("sunset"))
                .andExpect(jsonPath("$.state.sky.name").value("Chai Major"))
                .andExpect(jsonPath("$.state.sky.stars.length()").value(2));
    }

    @Test
    void aFreshVisitAddsToWhatIsSavedInsteadOfErasingIt() throws Exception {
        mvc.perform(put("/api/journey").with(VISITOR).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(STATE))
                .andExpect(status().isNoContent());
        String freshVisit = """
                {"visited":["arrival"],"theme":"","notes":1,"sky":null,"giftOpened":false,"sealed":false}
                """;
        mvc.perform(put("/api/journey").with(VISITOR).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(freshVisit))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/journey").with(VISITOR))
                .andExpect(jsonPath("$.state.theme").value("sunset"))
                .andExpect(jsonPath("$.state.notes").value(4))
                .andExpect(jsonPath("$.state.sky.name").value("Chai Major"));
    }

    @Test
    void refusesOutOfBoundsState() throws Exception {
        String badStar = STATE.replace("\"x\":0.2", "\"x\":7");
        String badName = STATE.replace("Chai Major", "<script>");
        for (String body : new String[] {badStar, badName, "{}"}) {
            mvc.perform(put("/api/journey").with(VISITOR).with(csrf())
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest());
        }
    }

    @Test
    void issuesTheCertificateOnlyOnce() throws Exception {
        String first = mvc.perform(post("/api/journey/certificate").with(VISITOR).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(org.hamcrest.Matchers.matchesPattern("SN-\\d{4}-[2-9A-Z]{4}-[2-9A-Z]{4}")))
                .andReturn().getResponse().getContentAsString();

        mvc.perform(post("/api/journey/certificate").with(VISITOR).with(csrf()))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().json(first));
        mvc.perform(get("/api/admin/journey").with(OWNER)).andExpect(jsonPath("$.certificate.id").exists());
    }
}
