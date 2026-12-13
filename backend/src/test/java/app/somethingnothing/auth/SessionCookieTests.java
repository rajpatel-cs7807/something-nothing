package app.somethingnothing.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;

/**
 * Runs against a real embedded server, because MockMvc doesn't produce the
 * container's session cookie. Verifies the cookies the browser actually gets.
 */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class SessionCookieTests {

    @LocalServerPort
    private int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }

    /** Extracts "name=value" of a Set-Cookie header. */
    private static String pair(String setCookie) {
        return setCookie.split(";", 2)[0];
    }

    @Test
    void loginSetsAHardenedSessionCookie() throws Exception {
        HttpResponse<String> session = http.send(
                HttpRequest.newBuilder(uri("/api/auth/session")).GET().build(),
                HttpResponse.BodyHandlers.ofString());

        String csrfCookie = session.headers().allValues("Set-Cookie").stream()
                .filter(c -> c.startsWith("XSRF-TOKEN="))
                .findFirst()
                .orElseThrow();
        assertThat(csrfCookie).contains("SameSite=Strict").contains("Secure").doesNotContain("HttpOnly");
        String csrfValue = pair(csrfCookie).substring("XSRF-TOKEN=".length());

        HttpResponse<String> login = http.send(
                HttpRequest.newBuilder(uri("/api/auth/login"))
                        .header("Content-Type", "application/json")
                        .header("Cookie", pair(csrfCookie))
                        .header("X-XSRF-TOKEN", csrfValue)
                        .POST(HttpRequest.BodyPublishers.ofString(
                                "{\"username\":\"tester\",\"password\":\"open sesame\"}"))
                        .build(),
                HttpResponse.BodyHandlers.ofString());

        assertThat(login.statusCode()).isEqualTo(204);
        List<String> cookies = login.headers().allValues("Set-Cookie");
        String sessionCookie = cookies.stream()
                .filter(c -> c.startsWith("sn_session="))
                .findFirst()
                .orElseThrow();
        assertThat(sessionCookie).contains("HttpOnly").contains("Secure").contains("SameSite=Strict");
        // A fresh, non-empty CSRF token is issued right away, so the next POST works.
        assertThat(findCookie(login, "XSRF-TOKEN")).isNotBlank().isNotEqualTo(csrfValue);
    }

    @Test
    void loggingInWithAnExistingSessionRotatesItsId() throws Exception {
        String csrf = findCookie(http.send(
                HttpRequest.newBuilder(uri("/api/auth/session")).GET().build(),
                HttpResponse.BodyHandlers.ofString()), "XSRF-TOKEN");

        HttpResponse<String> first = postLogin(csrf, null);
        String firstSession = findCookie(first, "sn_session");
        String newCsrf = findCookie(first, "XSRF-TOKEN");

        // Log in again while presenting the first session: the id must not be reused
        // (this is what stops a planted session id from being "upgraded" by a login).
        HttpResponse<String> second = postLogin(newCsrf, firstSession);
        assertThat(second.statusCode()).isEqualTo(204);
        assertThat(findCookie(second, "sn_session")).isNotEqualTo(firstSession);
    }

    /**
     * Value of the named cookie from a response's Set-Cookie headers. When a cookie is
     * set more than once (e.g. cleared, then re-issued), the last one wins, as in browsers.
     */
    private static String findCookie(HttpResponse<?> response, String name) {
        return response.headers().allValues("Set-Cookie").stream()
                .filter(c -> c.startsWith(name + "="))
                .map(c -> pair(c).substring(name.length() + 1))
                .reduce((first, last) -> last)
                .orElseThrow(() -> new AssertionError("No " + name + " cookie"));
    }

    private HttpResponse<String> postLogin(String csrf, String sessionId) throws Exception {
        String cookies = "XSRF-TOKEN=" + csrf + (sessionId == null ? "" : "; sn_session=" + sessionId);
        return http.send(
                HttpRequest.newBuilder(uri("/api/auth/login"))
                        .header("Content-Type", "application/json")
                        .header("Cookie", cookies)
                        .header("X-XSRF-TOKEN", csrf)
                        .POST(HttpRequest.BodyPublishers.ofString(
                                "{\"username\":\"tester\",\"password\":\"open sesame\"}"))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
    }
}
