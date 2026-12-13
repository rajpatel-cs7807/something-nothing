package app.somethingnothing.voice;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Registers the voice-note settings and turns on the retention schedule. */
@Configuration
@EnableScheduling
@EnableConfigurationProperties(VoiceNoteProperties.class)
public class VoiceNoteConfig {
}
