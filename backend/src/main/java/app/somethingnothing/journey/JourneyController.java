package app.somethingnothing.journey;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.ZoneOffset;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

/**
 * Her journey, saved on the server so it follows her from phone to laptop (visitor only):
 * <ul>
 *   <li>{@code GET  /api/journey}: the saved state and the certificate, if issued</li>
 *   <li>{@code PUT  /api/journey}: folds this visit into the saved state (validated,
 *       size-bounded; see {@link JourneyState#mergedWith})</li>
 *   <li>{@code POST /api/journey/certificate}: issues the certificate number once; later
 *       calls return the same one, so every device prints the same certificate</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/journey")
public class JourneyController {

    /** Unambiguous characters only: no 0/O or 1/I. */
    private static final String ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

    public record JourneyResponse(JourneyState state, JourneyRepository.Certificate certificate) {
    }

    private final JourneyRepository repository;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public JourneyController(JourneyRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @GetMapping
    public JourneyResponse get() {
        return new JourneyResponse(repository.state(), repository.certificate().orElse(null));
    }

    @PutMapping
    public ResponseEntity<Void> save(@Valid @RequestBody JourneyState state) {
        repository.save(repository.state().mergedWith(state), clock.instant());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/certificate")
    public JourneyRepository.Certificate certificate() {
        return repository.certificate().orElseGet(() -> repository.issueCertificate(newId(), clock.instant()));
    }

    private String newId() {
        StringBuilder id = new StringBuilder("SN-").append(clock.instant().atZone(ZoneOffset.UTC).getYear());
        for (int group = 0; group < 2; group++) {
            id.append('-');
            for (int i = 0; i < 4; i++) {
                id.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
            }
        }
        return id.toString();
    }
}
