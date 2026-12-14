package app.somethingnothing.admin;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import app.somethingnothing.activity.ActivityRepository;
import app.somethingnothing.activity.ActivityRepository.Entry;

/** Owner only: read the activity log, newest first, or clear it. */
@RestController
@RequestMapping("/api/admin/activity")
public class AdminActivityController {

    static final int MAX_LIMIT = 5000;

    public record ActivityResponse(long total, List<Entry> events) {
    }

    private final ActivityRepository repository;

    public AdminActivityController(ActivityRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ActivityResponse list(@RequestParam(defaultValue = "2000") int limit) {
        int bounded = Math.max(1, Math.min(limit, MAX_LIMIT));
        return new ActivityResponse(repository.count(), repository.recent(bounded));
    }

    @DeleteMapping
    public ResponseEntity<Void> clear() {
        repository.clear();
        return ResponseEntity.noContent().build();
    }
}
