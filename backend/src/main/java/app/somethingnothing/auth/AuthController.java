package app.somethingnothing.auth;

import java.time.Clock;
import java.util.List;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import app.somethingnothing.activity.ActivityRepository;

/**
 * Session endpoints for the single visitor.
 *
 * <ul>
 *   <li>{@code GET  /api/auth/session}: am I logged in as the visitor? Also issues the CSRF cookie.</li>
 *   <li>{@code POST /api/auth/login}: JSON username/password; starts a session.</li>
 *   <li>{@code POST /api/auth/logout}: handled by Spring Security (see SecurityConfig); ends
 *       any session, visitor or owner.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager visitorAuthentication;
    private final LoginAttemptLimiter visitorLimiter;
    private final SessionLogin sessionLogin;
    private final ActivityRepository activity;
    private final Clock clock;

    public AuthController(
            LoginManagers managers,
            @Qualifier("visitorLoginLimiter") LoginAttemptLimiter visitorLimiter,
            SessionLogin sessionLogin,
            ActivityRepository activity,
            Clock clock) {
        this.visitorAuthentication = managers.visitor();
        this.visitorLimiter = visitorLimiter;
        this.sessionLogin = sessionLogin;
        this.activity = activity;
        this.clock = clock;
    }

    public record SessionResponse(boolean authenticated) {
    }

    public record LoginRequest(
            @NotBlank @Size(max = 100) String username,
            @NotBlank @Size(max = 128) String password) {
    }

    @GetMapping("/session")
    public SessionResponse session(Authentication authentication, CsrfToken csrfToken) {
        // Touching the token makes Spring write the XSRF-TOKEN cookie, so the
        // frontend has a token before its first POST (the login itself).
        csrfToken.getToken();
        return new SessionResponse(SessionLogin.hasRole(authentication, "VISITOR"));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
        // The visitor login is a puzzle: both fields are forgiving (see Credentials).
        ResponseEntity<?> result = sessionLogin.login(
                visitorAuthentication,
                visitorLimiter,
                Credentials.normalize(body.username()),
                Credentials.normalize(body.password()),
                "Visitor",
                request,
                response);
        noteAttempt(result.getStatusCode().value());
        return result;
    }

    /**
     * Wrong answers at the riddle go in the owner's activity log, as a count only:
     * what was typed is never stored. A right answer is logged by the browser, which
     * starts the visit.
     */
    private void noteAttempt(int status) {
        String kind = status == HttpStatus.UNAUTHORIZED.value()
                ? "riddle-wrong"
                : status == HttpStatus.TOO_MANY_REQUESTS.value() ? "riddle-locked" : null;
        if (kind != null) {
            activity.addAll(List.of(new ActivityRepository.NewEntry(null, kind, "", clock.instant())));
        }
    }
}
