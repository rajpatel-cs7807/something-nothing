package app.somethingnothing.message;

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
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** Written messages and the "say hi" counter: who can do what, and what is stored. */
@SpringBootTest
@AutoConfigureMockMvc
class MessageAndHelloTests {

    private static final RequestPostProcessor VISITOR = user("visitor").roles("VISITOR");
    private static final RequestPostProcessor OWNER = user("owner").roles("OWNER");

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient jdbc;

    @BeforeEach
    void startFresh() throws Exception {
        jdbc.sql("DELETE FROM message").update();
        mvc.perform(delete("/api/admin/journey").with(OWNER).with(csrf())).andExpect(status().isNoContent());
    }

    private static RequestBuilder message(String json) {
        return post("/api/messages").with(VISITOR).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json);
    }

    @Test
    void storesHerMessageForTheOwnerOnly() throws Exception {
        mvc.perform(message("{\"text\":\"  hi there\\u0007 \\nbye  \"}")).andExpect(status().isCreated());

        mvc.perform(get("/api/admin/messages").with(VISITOR)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/messages").with(OWNER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.messages.length()").value(1))
                .andExpect(jsonPath("$.messages[0].text").value("hi there \nbye"));
    }

    @Test
    void refusesEmptyOrHugeMessages() throws Exception {
        mvc.perform(message("{\"text\":\"   \"}")).andExpect(status().isBadRequest());
        mvc.perform(message("{\"text\":\"" + "a".repeat(2001) + "\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/messages").with(OWNER).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"x\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void countsAHelloOnlyOnceInTenMinutes() throws Exception {
        mvc.perform(post("/api/hello").with(VISITOR).with(csrf())).andExpect(jsonPath("$.counted").value(true));
        mvc.perform(post("/api/hello").with(VISITOR).with(csrf())).andExpect(jsonPath("$.counted").value(false));

        mvc.perform(get("/api/admin/messages").with(OWNER))
                .andExpect(jsonPath("$.hellos.count").value(1))
                .andExpect(jsonPath("$.hellos.lastAt").exists());
    }
}
