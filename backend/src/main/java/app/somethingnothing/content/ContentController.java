package app.somethingnothing.content;

import java.io.IOException;
import java.io.InputStream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Serves the site's editable copy ({@code content/site-content.json}).
 *
 * <p>The copy lives on the server rather than in the JavaScript bundle so that
 * it is only readable after login (access rules are added with authentication).
 * The file is parsed once at startup, so a typo in the JSON fails the boot
 * instead of breaking the site for the visitor.
 */
@RestController
@RequestMapping("/api/content")
public class ContentController {

    private final JsonNode content;

    public ContentController(
            ObjectMapper mapper,
            @Value("classpath:content/site-content.json") Resource contentFile) throws IOException {
        try (InputStream in = contentFile.getInputStream()) {
            this.content = mapper.readTree(in);
        }
    }

    @GetMapping
    public ResponseEntity<JsonNode> getContent() {
        // Private content: never let browsers or proxies keep a copy.
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .contentType(MediaType.APPLICATION_JSON)
                .body(content);
    }
}
