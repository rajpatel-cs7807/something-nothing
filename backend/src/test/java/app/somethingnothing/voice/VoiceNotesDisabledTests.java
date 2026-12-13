package app.somethingnothing.voice;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

/** With no storage folder configured, nothing is accepted and the site is told so. */
@SpringBootTest
@AutoConfigureMockMvc
class VoiceNotesDisabledTests {

    @Autowired
    private MockMvc mvc;

    @Test
    @WithMockUser(roles = "VISITOR")
    void saysSendingIsNotSetUp() throws Exception {
        mvc.perform(get("/api/voice-notes/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));

        mvc.perform(multipart("/api/voice-notes")
                        .file(new MockMultipartFile("audio", "note", "audio/webm", VoiceNoteControllerTests.WEBM))
                        .param("durationSeconds", "5")
                        .with(csrf()))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value("not_configured"));
    }
}
