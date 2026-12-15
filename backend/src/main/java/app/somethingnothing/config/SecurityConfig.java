package app.somethingnothing.config;

import java.time.Clock;
import java.time.Duration;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.web.header.writers.CacheControlHeadersWriter;
import org.springframework.security.web.header.writers.DelegatingRequestMatcherHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import app.somethingnothing.auth.Credentials;
import app.somethingnothing.auth.LoginAttemptLimiter;
import app.somethingnothing.auth.LoginManagers;
import app.somethingnothing.auth.OwnerProperties;
import app.somethingnothing.auth.VisitorProperties;

/**
 * Security for a site with one visitor and one owner.
 *
 * <ul>
 *   <li><b>Roles.</b> The visitor ({@code VISITOR}) can read the site content and send a
 *       voice note. The owner ({@code OWNER}) can only review and delete voice notes. Each
 *       role is refused the other's API, unless one browser has passed both logins: then
 *       its session keeps both roles (see SessionLogin).</li>
 *   <li><b>Errors.</b> Unauthenticated API calls get a plain 401 and wrong-role calls a 403,
 *       with no redirects or login pages.</li>
 *   <li><b>CSRF.</b> The cookie-to-header pattern for SPAs: {@code XSRF-TOKEN} cookie and
 *       {@code X-XSRF-TOKEN} header. Both logins are CSRF-protected too.</li>
 *   <li><b>CORS.</b> Closed: the site is same-origin. Extra origins can be allowed with
 *       {@code CORS_ALLOWED_ORIGINS}, but normally none should be.</li>
 *   <li><b>Headers.</b> Strict: a same-origin-only Content Security Policy, {@code noindex},
 *       and HSTS on HTTPS.</li>
 * </ul>
 */
@Configuration
@EnableConfigurationProperties({VisitorProperties.class, OwnerProperties.class})
public class SecurityConfig {

    private static final Logger LOG = LoggerFactory.getLogger(SecurityConfig.class);

    static final String CONTENT_SECURITY_POLICY = String.join("; ",
            "default-src 'self'",
            "script-src 'self'",
            "style-src 'self'",
            "img-src 'self' data: blob:",
            "media-src 'self' blob:",
            "font-src 'self'",
            "connect-src 'self'",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'");

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CookieCsrfTokenRepository csrfTokenRepository,
            SecurityContextRepository securityContextRepository,
            CorsConfigurationSource corsConfigurationSource) throws Exception {
        http
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/actuator/health",
                                "/api/auth/session", "/api/auth/login", "/api/auth/logout",
                                "/api/admin/session", "/api/admin/login").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("OWNER")
                        .requestMatchers("/api/**").hasRole("VISITOR")
                        // Static frontend files: the app shell is public, its data is not.
                        .anyRequest().permitAll())
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .csrf(csrf -> csrf.spa().csrfTokenRepository(csrfTokenRepository))
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT))
                        .deleteCookies("sn_session"))
                .headers(headers -> headers
                        // API responses are never cached. Static files set their own caching
                        // (see FrontendConfig, or nginx in Docker), so the default is scoped to /api.
                        .cacheControl(cache -> cache.disable())
                        .addHeaderWriter(new DelegatingRequestMatcherHeaderWriter(
                                PathPatternRequestMatcher.withDefaults().matcher("/api/**"),
                                new CacheControlHeadersWriter()))
                        .contentSecurityPolicy(csp -> csp.policyDirectives(CONTENT_SECURITY_POLICY))
                        .referrerPolicy(referrer -> referrer.policy(ReferrerPolicy.SAME_ORIGIN))
                        .httpStrictTransportSecurity(hsts -> hsts.maxAgeInSeconds(Duration.ofDays(365).toSeconds()))
                        .addHeaderWriter(new StaticHeadersWriter(
                                "Permissions-Policy", "camera=(), geolocation=(), microphone=(self)"))
                        // A private site: keep it out of search engines, even if a link leaks.
                        .addHeaderWriter(new StaticHeadersWriter("X-Robots-Tag", "noindex, nofollow")))
                .requestCache(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable);
        return http.build();
    }

    /**
     * Cross-origin access. Empty by default, which refuses every cross-origin request;
     * same-origin requests (the site itself) are unaffected.
     */
    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins:}") List<String> allowedOrigins) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins.stream().filter(origin -> !origin.isBlank()).toList());
        config.setAllowedMethods(List.of("GET", "POST", "DELETE"));
        config.setAllowedHeaders(List.of("Content-Type", "Accept", "X-XSRF-TOKEN"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    /** Readable by page scripts (that's the point of the pattern); SameSite + Secure like the session. */
    @Bean
    CookieCsrfTokenRepository csrfTokenRepository(@Value("${app.cookies.secure}") boolean secure) {
        CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repository.setCookieCustomizer(cookie -> cookie.path("/").sameSite("Strict").secure(secure));
        return repository;
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    /** On login: rotate the session id and issue a new CSRF token. */
    @Bean
    SessionAuthenticationStrategy sessionAuthenticationStrategy(CookieCsrfTokenRepository csrfTokenRepository) {
        return new CompositeSessionAuthenticationStrategy(List.of(
                new ChangeSessionIdAuthenticationStrategy(),
                new CsrfAuthenticationStrategy(csrfTokenRepository)));
    }

    /** The visitor and owner credential checks, kept apart (see LoginManagers). */
    @Bean
    LoginManagers loginManagers(VisitorProperties visitor, OwnerProperties owner) {
        // Says only whether it is on, so a deploy log shows if the variables were picked up.
        LOG.info("Owner login (/admin) is {}", owner.configured()
                ? "on"
                : "off: set OWNER_USERNAME and OWNER_PASSWORD_HASH to turn it on");
        AuthenticationManager ownerManager = owner.configured()
                ? managerFor(Credentials.normalize(owner.username()), owner.passwordHash(), "OWNER")
                : authentication -> {
                    throw new BadCredentialsException("Owner login is not configured");
                };
        return new LoginManagers(
                managerFor(Credentials.normalize(visitor.username()), visitor.passwordHash(), "VISITOR"),
                ownerManager);
    }

    /**
     * Deliberately empty. There's no global login (form login and HTTP Basic are off):
     * every login goes through its own controller and LoginManagers. Declaring this also
     * stops Spring Boot from creating its default user with a generated password.
     */
    @Bean
    UserDetailsService noGlobalUsers() {
        return new InMemoryUserDetailsManager();
    }

    private static AuthenticationManager managerFor(String username, String bcryptHash, String role) {
        var users = new InMemoryUserDetailsManager(User
                .withUsername(username)
                .password("{bcrypt}" + bcryptHash)
                .roles(role)
                .build());
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(PasswordEncoderFactories.createDelegatingPasswordEncoder());
        return new ProviderManager(provider);
    }

    /** Generous: the visitor's entry screen is a puzzle, and guessing is part of it. */
    @Bean
    LoginAttemptLimiter visitorLoginLimiter(
            @Value("${app.login.max-failures}") int maxFailures,
            @Value("${app.login.failure-window}") Duration window,
            Clock clock) {
        return new LoginAttemptLimiter(maxFailures, window, clock);
    }

    /** Strict: the owner has nothing to guess. */
    @Bean
    LoginAttemptLimiter ownerLoginLimiter(
            @Value("${app.owner-login.max-failures}") int maxFailures,
            @Value("${app.owner-login.failure-window}") Duration window,
            Clock clock) {
        return new LoginAttemptLimiter(maxFailures, window, clock);
    }

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
