package app.somethingnothing.voice;

import java.nio.file.Path;
import java.time.Clock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

import tools.jackson.databind.ObjectMapper;

/** Picks the voice-note storage from the configuration and turns on the retention schedule. */
@Configuration
@EnableScheduling
@EnableConfigurationProperties(VoiceNoteProperties.class)
public class VoiceNoteConfig {

    private static final Logger log = LoggerFactory.getLogger(VoiceNoteConfig.class);

    @Bean
    VoiceNoteStore voiceNoteStore(VoiceNoteProperties properties, ObjectMapper mapper, Clock clock) {
        VoiceNoteStore store = switch (properties.storage()) {
            case NONE -> new DisabledVoiceNoteStore();
            case LOCAL -> new LocalVoiceNoteStore(Path.of(properties.dir()), properties.retention(), mapper, clock);
            case IMAGEKIT -> new ImageKitVoiceNoteStore(
                    new HttpImageKitApi(properties.imagekit().privateKey(), mapper, clock),
                    properties.imagekit().folder(),
                    properties.retention(),
                    clock);
        };
        log.info("Voice-note storage: {}", properties.storage());
        if (properties.storage() == VoiceNoteProperties.Storage.IMAGEKIT && !properties.dir().isBlank()) {
            log.info("VOICE_NOTES_DIR is ignored because ImageKit is configured");
        }
        return store;
    }
}
