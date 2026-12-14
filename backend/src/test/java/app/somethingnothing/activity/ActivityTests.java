package app.somethingnothing.activity;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** The activity log: the visitor writes to it, only the owner reads it. */
@SpringBootTest
@AutoConfigureMockMvc
class ActivityTests {

    private static final RequestPostProcessor VISITOR = user("visitor").roles("VISITOR");
    private static final RequestPostProcessor OWNER = user("owner").roles("OWNER");

    @Autowired
    private MockMvc mvc;

    @BeforeEach
    void startFresh() throws Exception {
        mvc.perform(delete("/api/admin/activity").with(OWNER).with(csrf())).andExpect(status().isNoContent());
    }

    private static RequestBuilder batch(RequestPostProcessor who, String json) {
        return post("/api/activity").with(who).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json);
    }

    @Test
    void storesHerEventsForTheOwnerOnly() throws Exception {
        mvc.perform(batch(VISITOR, """
                {"visit":"abc12345-visit","events":[
                    {"kind":"section","detail":"The jar","ago":5000},
                    {"kind":"jar-note","detail":"  a note\\u0007 ","ago":0}]}"""))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/admin/activity").with(VISITOR)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/activity").with(OWNER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.events[0].kind").value("jar-note"))
                .andExpect(jsonPath("$.events[0].detail").value("a note"))
                .andExpect(jsonPath("$.events[0].visit").value("abc12345-visit"))
                .andExpect(jsonPath("$.events[1].kind").value("section"));
    }

    @Test
    void refusesBadBatches() throws Exception {
        mvc.perform(batch(VISITOR, "{\"visit\":\"abc12345\",\"events\":[{\"kind\":\"Bad Kind\",\"ago\":0}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(batch(VISITOR, "{\"visit\":\"<x>\",\"events\":[{\"kind\":\"ok\",\"ago\":0}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(batch(VISITOR, "{\"visit\":\"abc12345\",\"events\":[]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(batch(OWNER, "{\"visit\":\"abc12345\",\"events\":[{\"kind\":\"ok\",\"ago\":0}]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void logsWrongAnswersAtTheRiddleWithoutWhatWasTyped() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"tester\",\"password\":\"a wrong guess\"}"))
                .andExpect(status().isUnauthorized());

        mvc.perform(get("/api/admin/activity").with(OWNER))
                .andExpect(jsonPath("$.events[0].kind").value("riddle-wrong"))
                .andExpect(jsonPath("$.events[0].detail").value(""))
                .andExpect(jsonPath("$.events[0].visit").doesNotExist());
    }
}
