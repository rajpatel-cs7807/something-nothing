package app.somethingnothing.content;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ContentControllerTests {

    @Autowired
    private MockMvc mvc;

    @Test
    @WithMockUser(roles = "VISITOR")
    void servesContentFileAsUncachedJsonToTheVisitor() throws Exception {
        mvc.perform(get("/api/content"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(jsonPath("$.meta.recipientName").value("Aarti"))
                .andExpect(jsonPath("$.sections.length()").value(9));
    }

    @Test
    void refusesAnonymousVisitors() throws Exception {
        mvc.perform(get("/api/content")).andExpect(status().isUnauthorized());
    }
}
