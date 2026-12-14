package app.somethingnothing.journey;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Everything the site remembers about her visit, so it follows her between devices and
 * the certificate can quote what she actually did. Small and strictly bounded: it is
 * written by the browser, so nothing here is trusted beyond these limits.
 *
 * @param visited     section ids she has reached, e.g. {@code jar}
 * @param mood        the mood she picked (it tints the whole world), or empty
 * @param compliments how many compliments she pulled from the jar
 * @param roasts      how many roasts she asked for
 * @param sky         the constellation she made, if any
 * @param giftOpened  whether she has opened the gift
 * @param sealed      whether she sealed her certificate
 */
public record JourneyState(
        @NotNull @Size(max = 16) List<@Pattern(regexp = "^[a-z]{2,16}$") String> visited,
        @NotNull @Pattern(regexp = "^[a-z]{0,16}$") String mood,
        @Min(0) @Max(9999) int compliments,
        @Min(0) @Max(9999) int roasts,
        @Valid Sky sky,
        boolean giftOpened,
        boolean sealed) {

    public static final JourneyState EMPTY = new JourneyState(List.of(), "", 0, 0, null, false, false);

    /**
     * A constellation: up to a dozen stars on a unit square, and the name she gave it.
     */
    public record Sky(
            @NotNull @Size(max = 40) @Pattern(regexp = "^[^\\p{Cntrl}<>]*$") String name,
            @NotNull @Size(max = 12) List<@Valid @NotNull Star> stars) {
    }

    public record Star(
            @DecimalMin("0") @DecimalMax("1") double x,
            @DecimalMin("0") @DecimalMax("1") double y) {
    }
}
