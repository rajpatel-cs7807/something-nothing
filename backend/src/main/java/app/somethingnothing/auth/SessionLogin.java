package app.somethingnothing.auth;

import java.time.Duration;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * The login steps shared by the visitor and owner logins:
 * <ol>
 *   <li>refuse with 429 + {@code Retry-After} while a client is rate-limited</li>
 *   <li>check the credentials; one generic 401 for every failure</li>
 *   <li>on success: rotate the session id (no session fixation), store the security
 *       context, and issue a fresh CSRF token cookie</li>
 * </ol>
 * A session that already passed the other login keeps that role too. The owner often
 * opens {@code /admin} in the same browser as the site; without this, signing in there
 * would turn the site's session into an owner one, and its next upload would get a 403.
 * Nothing typed is ever logged.
 */
@Component
public class SessionLogin {

    private static final Logger log = LoggerFactory.getLogger(SessionLogin.class);

    private final SecurityContextRepository securityContextRepository;
    private final SessionAuthenticationStrategy sessionStrategy;
    private final SecurityContextHolderStrategy contextHolder = SecurityContextHolder.getContextHolderStrategy();

    public SessionLogin(
            SecurityContextRepository securityContextRepository, SessionAuthenticationStrategy sessionStrategy) {
        this.securityContextRepository = securityContextRepository;
        this.sessionStrategy = sessionStrategy;
    }

    /** True if the current session belongs to someone with {@code role} (e.g. "VISITOR"). */
    public static boolean hasRole(Authentication authentication, String role) {
        return authentication != null
                && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)
                && authentication.getAuthorities().stream()
                        .anyMatch(authority -> ("ROLE_" + role).equals(authority.getAuthority()));
    }

    public ResponseEntity<?> login(
            AuthenticationManager manager,
            LoginAttemptLimiter limiter,
            String username,
            String password,
            String who,
            HttpServletRequest request,
            HttpServletResponse response) {
        String client = request.getRemoteAddr();

        Optional<Duration> wait = limiter.retryAfter(client);
        if (wait.isPresent()) {
            long seconds = Math.max(1, wait.get().toSeconds());
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(seconds))
                    .body(Map.of("error", "too_many_attempts", "retryAfterSeconds", seconds));
        }

        Authentication authentication;
        try {
            authentication = manager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(username, password));
        } catch (AuthenticationException e) {
            limiter.recordFailure(client);
            log.info("Failed {} login attempt", who);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "invalid_credentials"));
        }

        limiter.reset(client);
        authentication = keepingEarlierRoles(authentication, contextHolder.getContext().getAuthentication());
        sessionStrategy.onAuthentication(authentication, request, response);
        SecurityContext context = contextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        contextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);
        // The strategy above swapped in a new (lazy) CSRF token; load it now so its cookie
        // goes out with this response and the frontend's next POST just works.
        CsrfToken rotated = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        if (rotated != null) {
            rotated.getToken();
        }
        log.info("{} logged in", who);
        return ResponseEntity.noContent().build();
    }

    /**
     * The new login's roles plus any role the session already proved (visitor and
     * owner in one browser). Only roles from a real, earlier login carry over.
     */
    static Authentication keepingEarlierRoles(Authentication fresh, Authentication earlier) {
        if (earlier == null || !earlier.isAuthenticated() || earlier instanceof AnonymousAuthenticationToken) {
            return fresh;
        }
        Set<GrantedAuthority> roles = new LinkedHashSet<>(fresh.getAuthorities());
        if (!roles.addAll(earlier.getAuthorities())) {
            return fresh;
        }
        return UsernamePasswordAuthenticationToken.authenticated(fresh.getPrincipal(), null, roles);
    }
}
