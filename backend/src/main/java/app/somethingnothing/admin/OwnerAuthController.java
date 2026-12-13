package app.somethingnothing.admin;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import app.somethingnothing.auth.AuthController.LoginRequest;
import app.somethingnothing.auth.AuthController.SessionResponse;
import app.somethingnothing.auth.Credentials;
import app.somethingnothing.auth.LoginAttemptLimiter;
import app.somethingnothing.auth.LoginManagers;
import app.somethingnothing.auth.SessionLogin;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

/**
 * The owner's own login, separate from the visitor's.
 *
 * <ul>
 *   <li>Different credentials, and a strict rate limit of its own.</li>
 *   <li>The password is case-sensitive and checked exactly as typed.</li>
 *   <li>Never linked or hinted anywhere on the visitor's side of the site.</li>
 * </ul>
 *
 * <ul>
 *   <li>{@code GET  /api/admin/session}: am I logged in as the owner? Also issues the CSRF cookie.</li>
 *   <li>{@code POST /api/admin/login}: JSON username/password.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/admin")
public class OwnerAuthController {

    private final AuthenticationManager ownerAuthentication;
    private final LoginAttemptLimiter ownerLimiter;
    private final SessionLogin sessionLogin;

    public OwnerAuthController(
            LoginManagers managers,
            @Qualifier("ownerLoginLimiter") LoginAttemptLimiter ownerLimiter,
            SessionLogin sessionLogin) {
        this.ownerAuthentication = managers.owner();
        this.ownerLimiter = ownerLimiter;
        this.sessionLogin = sessionLogin;
    }

    @GetMapping("/session")
    public SessionResponse session(Authentication authentication, CsrfToken csrfToken) {
        csrfToken.getToken();
        return new SessionResponse(SessionLogin.hasRole(authentication, "OWNER"));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
        return sessionLogin.login(
                ownerAuthentication,
                ownerLimiter,
                Credentials.normalize(body.username()),
                body.password(),
                "Owner",
                request,
                response);
    }
}
