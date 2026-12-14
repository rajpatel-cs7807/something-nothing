package app.somethingnothing.admin;

import java.time.Clock;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.somethingnothing.journey.JourneyController.JourneyResponse;
import app.somethingnothing.journey.JourneyRepository;

/**
 * Owner only: see where her journey stands, or wipe it, e.g. after testing the site
 * yourself before sending her the link.
 */
@RestController
@RequestMapping("/api/admin/journey")
public class AdminJourneyController {

    private final JourneyRepository repository;
    private final Clock clock;

    public AdminJourneyController(JourneyRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @GetMapping
    public JourneyResponse get() {
        return new JourneyResponse(repository.state(), repository.certificate().orElse(null));
    }

    @DeleteMapping
    public ResponseEntity<Void> reset() {
        repository.reset(clock.instant());
        return ResponseEntity.noContent().build();
    }
}
