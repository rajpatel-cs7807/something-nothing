package app.somethingnothing.voice;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.util.unit.DataSize;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Settings for optional voice notes ({@code app.voice-notes.*}).
 *
 * <p>Storage is chosen by what's configured:
 * <ul>
 *   <li>{@code s3.bucket} set: a private S3-compatible bucket (production)</li>
 *   <li>otherwise {@code dir} set: a private local folder (development)</li>
 *   <li>neither: voice notes are off. The site still lets her record and listen back
 *       locally, but says that sending isn't set up.</li>
 * </ul>
 * Setting both is refused at startup, so it's never unclear where recordings go.
 *
 * @param dir        local folder; keep it outside any web-served folder
 * @param s3         bucket settings
 * @param retention  how long a recording is kept before it is deleted automatically
 * @param maxSize    largest accepted recording
 * @param maxSeconds longest accepted recording; the recorder stops itself at this point
 * @param maxCount   most recordings kept at once, so a stuck client can't fill storage
 */
@Validated
@ConfigurationProperties("app.voice-notes")
public record VoiceNoteProperties(
        @DefaultValue("") String dir,
        @DefaultValue @Valid S3 s3,
        @DefaultValue("60d") @NotNull Duration retention,
        @DefaultValue("5MB") @NotNull DataSize maxSize,
        @DefaultValue("120") @Min(5) @Max(600) int maxSeconds,
        @DefaultValue("20") @Min(1) int maxCount) {

    public VoiceNoteProperties {
        if (!isBlank(dir) && s3 != null && s3.configured()) {
            throw new IllegalArgumentException(
                    "Set either VOICE_NOTES_DIR or VOICE_NOTES_S3_BUCKET, not both");
        }
    }

    /**
     * A private S3-compatible bucket.
     *
     * @param bucket          bucket name; blank means "not using S3"
     * @param endpoint        e.g. {@code https://<account>.r2.cloudflarestorage.com}; blank for AWS
     * @param region          {@code auto} for R2
     * @param accessKeyId     leave blank to use the standard AWS credential chain
     * @param secretAccessKey see {@code accessKeyId}
     * @param prefix          folder-like prefix for all keys
     */
    public record S3(
            @DefaultValue("") String bucket,
            @DefaultValue("") String endpoint,
            @DefaultValue("auto") String region,
            @DefaultValue("") String accessKeyId,
            @DefaultValue("") String secretAccessKey,
            @DefaultValue("voice-notes/") String prefix) {

        public boolean configured() {
            return !isBlank(bucket);
        }

        @Override
        public String toString() {
            // Never print the secret, even in a debug dump of the configuration.
            return "S3[bucket=%s, endpoint=%s, region=%s, prefix=%s]".formatted(bucket, endpoint, region, prefix);
        }
    }

    /** Which storage is in use. */
    public enum Storage { NONE, LOCAL, S3 }

    public Storage storage() {
        if (s3 != null && s3.configured()) {
            return Storage.S3;
        }
        return isBlank(dir) ? Storage.NONE : Storage.LOCAL;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
