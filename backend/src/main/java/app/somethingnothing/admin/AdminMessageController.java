package app.somethingnothing.admin;

import java.util.List;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.somethingnothing.journey.JourneyRepository;
import app.somethingnothing.message.MessageRepository;
import app.somethingnothing.message.MessageRepository.Message;

/**
 * Owner only:
 * <ul>
 *   <li>{@code GET    /api/admin/messages}: her written messages and the "say hi" count.</li>
 *   <li>{@code DELETE /api/admin/messages/{id}}: deletes one message.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/admin/messages")
public class AdminMessageController {

    public record Overview(List<Message> messages, JourneyRepository.Hellos hellos) {
    }

    private final MessageRepository messages;
    private final JourneyRepository journey;

    public AdminMessageController(MessageRepository messages, JourneyRepository journey) {
        this.messages = messages;
        this.journey = journey;
    }

    @GetMapping
    public ResponseEntity<Overview> list() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new Overview(messages.list(), journey.hellos()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id) {
        return messages.delete(id) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }
}
