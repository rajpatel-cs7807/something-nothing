package app.somethingnothing.voice;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.util.unit.DataSize;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Settings for optional voice notes ({@code app.voice-notes.*}).
 *
 * @param dir        folder where recordings are kept. Blank turns voice notes off: the
 *                   site then still lets her record and listen back locally, but says
 *                   that sending isn't set up. Keep it outside any web-served folder.
 * @param retention  how long a recording is kept before it is deleted automatically
 * @param maxSize    largest accepted recording
 * @param maxSeconds longest accepted recording; the recorder stops itself at this point
 * @param maxCount   most recordings kept at once, so a stuck client can't fill the disk
 */
@Validated
@ConfigurationProperties("app.voice-notes")
public record VoiceNoteProperties(
        @DefaultValue("") String dir,
        @DefaultValue("60d") @NotNull Duration retention,
        @DefaultValue("5MB") @NotNull DataSize maxSize,
        @DefaultValue("120") @Min(5) @Max(600) int maxSeconds,
        @DefaultValue("20") @Min(1) int maxCount) {

    /** True when a storage folder is configured. */
    public boolean enabled() {
        return dir != null && !dir.isBlank();
    }
}
