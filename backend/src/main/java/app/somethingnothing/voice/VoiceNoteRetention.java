package app.somethingnothing.voice;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Enforces the retention period ({@code VOICE_NOTES_RETENTION}): at startup and
 * then every hour, recordings past their expiry date are deleted.
 */
@Component
public class VoiceNoteRetention {

    private static final Logger log = LoggerFactory.getLogger(VoiceNoteRetention.class);

    private final VoiceNoteStore store;

    public VoiceNoteRetention(VoiceNoteStore store) {
        this.store = store;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(fixedDelayString = "PT1H", initialDelayString = "PT1H")
    public void purge() {
        if (!store.enabled()) {
            return;
        }
        try {
            int removed = store.purgeExpired();
            if (removed > 0) {
                log.info("Deleted {} expired voice note(s)", removed);
            }
        } catch (IOException | RuntimeException e) {
            log.warn("Voice note clean-up failed; will retry later", e);
        }
    }
}
