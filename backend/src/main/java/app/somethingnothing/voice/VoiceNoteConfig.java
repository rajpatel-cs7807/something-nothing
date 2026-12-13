package app.somethingnothing.voice;

import java.net.URI;
import java.nio.file.Path;
import java.time.Clock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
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
            case S3 -> new S3VoiceNoteStore(
                    s3Client(properties.s3()),
                    properties.s3().bucket(),
                    properties.s3().prefix(),
                    properties.retention(),
                    mapper,
                    clock);
        };
        log.info("Voice-note storage: {}", properties.storage());
        return store;
    }

    private static S3Client s3Client(VoiceNoteProperties.S3 s3) {
        var builder = S3Client.builder()
                .httpClient(UrlConnectionHttpClient.create())
                .region(Region.of(s3.region()));
        if (!s3.endpoint().isBlank()) {
            // R2, MinIO and friends: custom endpoint, path-style addressing.
            builder.endpointOverride(URI.create(s3.endpoint())).forcePathStyle(true);
        }
        if (!s3.accessKeyId().isBlank()) {
            builder.credentialsProvider(StaticCredentialsProvider.create(
                    AwsBasicCredentials.create(s3.accessKeyId(), s3.secretAccessKey())));
        } else {
            builder.credentialsProvider(DefaultCredentialsProvider.builder().build());
        }
        return builder.build();
    }
}
