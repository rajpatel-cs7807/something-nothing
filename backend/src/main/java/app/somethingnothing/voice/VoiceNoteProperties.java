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
import jakarta.validation.constraints.Pattern;

/**
 * Settings for optional voice notes ({@code app.voice-notes.*}).
 *
 * <p>Storage is chosen by what's configured:
 * <ul>
 *   <li>{@code imagekit.private-key} set: private files in an ImageKit folder (production)</li>
 *   <li>otherwise {@code dir} set: a private local folder (development)</li>
 *   <li>neither: voice notes are off. The site still lets her record and listen back
 *       locally, but says that sending isn't set up.</li>
 * </ul>
 * Setting both is refused at startup, so it's never unclear where recordings go.
 *
 * @param dir        local folder; keep it outside any web-served folder
 * @param imagekit   ImageKit settings
 * @param retention  how long a recording is kept before it is deleted automatically
 * @param maxSize    largest accepted recording
 * @param maxSeconds longest accepted recording; the recorder stops itself at this point
 * @param maxCount   most recordings kept at once, so a stuck client can't fill storage
 */
@Validated
@ConfigurationProperties("app.voice-notes")
public record VoiceNoteProperties(
        @DefaultValue("") String dir,
        @DefaultValue @Valid ImageKit imagekit,
        @DefaultValue("60d") @NotNull Duration retention,
        @DefaultValue("5MB") @NotNull DataSize maxSize,
        @DefaultValue("120") @Min(5) @Max(600) int maxSeconds,
        @DefaultValue("20") @Min(1) int maxCount) {

    public VoiceNoteProperties {
        if (!isBlank(dir) && imagekit != null && imagekit.configured()) {
            throw new IllegalArgumentException(
                    "Set either VOICE_NOTES_DIR or VOICE_NOTES_IMAGEKIT_PRIVATE_KEY, not both");
        }
    }

    /**
     * ImageKit (https://imagekit.io). Recordings are uploaded as private files.
     *
     * @param privateKey the account's private API key; blank means "not using ImageKit"
     * @param folder     media library folder for the recordings, e.g. {@code /something-nothing/voice-notes}
     */
    public record ImageKit(
            @DefaultValue("") String privateKey,
            @DefaultValue("/something-nothing/voice-notes")
            @Pattern(regexp = "^/[A-Za-z0-9_/-]*$", message = "VOICE_NOTES_IMAGEKIT_FOLDER must look like /a/b")
            String folder) {

        public boolean configured() {
            return !isBlank(privateKey);
        }

        @Override
        public String toString() {
            // Never print the key, even in a debug dump of the configuration.
            return "ImageKit[folder=%s, privateKey=<hidden>]".formatted(folder);
        }
    }

    /** Which storage is in use. */
    public enum Storage { NONE, LOCAL, IMAGEKIT }

    public Storage storage() {
        if (imagekit != null && imagekit.configured()) {
            return Storage.IMAGEKIT;
        }
        return isBlank(dir) ? Storage.NONE : Storage.LOCAL;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
