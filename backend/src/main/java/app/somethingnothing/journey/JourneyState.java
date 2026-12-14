package app.somethingnothing.journey;

import java.util.LinkedHashSet;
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
 * @param visited    section ids she has reached, e.g. {@code jar}
 * @param theme      the look she picked for the whole site, e.g. {@code midnight}, or empty
 * @param notes      how many notes she has pulled from the jar
 * @param sky        the constellation she made, if any
 * @param giftOpened whether she has opened the gift
 * @param sealed     whether she sealed her certificate
 */
public record JourneyState(
        @NotNull @Size(max = 16) List<@Pattern(regexp = "^[a-z]{2,16}$") String> visited,
        @NotNull @Pattern(regexp = "^[a-z]{0,16}$") String theme,
        @Min(0) @Max(9999) int notes,
        @Valid Sky sky,
        boolean giftOpened,
        boolean sealed) {

    public static final JourneyState EMPTY = new JourneyState(List.of(), "", 0, null, false, false);

    /**
     * Folds a new visit into what is stored. Each visit starts fresh in the browser, so
     * a save must never wipe out an earlier visit: sections and flags accumulate, the
     * note count keeps its highest value, and the newest theme and constellation win.
     */
    public JourneyState mergedWith(JourneyState next) {
        LinkedHashSet<String> allVisited = new LinkedHashSet<>(visited);
        allVisited.addAll(next.visited());
        List<String> merged = allVisited.stream().limit(16).toList();
        return new JourneyState(
                merged,
                next.theme().isEmpty() ? theme : next.theme(),
                Math.max(notes, next.notes()),
                next.sky() != null ? next.sky() : sky,
                giftOpened || next.giftOpened(),
                sealed || next.sealed());
    }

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
