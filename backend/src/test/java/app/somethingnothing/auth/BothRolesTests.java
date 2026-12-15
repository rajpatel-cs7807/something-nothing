package app.somethingnothing.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;

/**
 * The owner signing in at /admin in the browser that is already on the site must not
 * take the site's session away: its next upload used to get a 403. Real server, real
 * cookies and CSRF tokens, like a browser.
 */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class BothRolesTests {

    @LocalServerPort
    private int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private String session;
    private String csrf;

    private HttpResponse<String> send(String method, String path, String type, String body) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Cookie", "XSRF-TOKEN=" + csrf + (session == null ? "" : "; sn_session=" + session))
                .header("X-XSRF-TOKEN", csrf)
                .method(method, body == null
                        ? HttpRequest.BodyPublishers.noBody()
                        : HttpRequest.BodyPublishers.ofString(body));
        if (type != null) {
            request.header("Content-Type", type);
        }
        HttpResponse<String> response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        session = cookie(response, "sn_session", session);
        csrf = cookie(response, "XSRF-TOKEN", csrf);
        return response;
    }

    private static String cookie(HttpResponse<?> response, String name, String fallback) {
        return response.headers().allValues("Set-Cookie").stream()
                .filter(c -> c.startsWith(name + "="))
                .map(c -> c.split(";", 2)[0].substring(name.length() + 1))
                .filter(value -> !value.isEmpty())
                .findFirst()
                .orElse(fallback);
    }

    @Test
    void signingInAsTheOwnerKeepsTheVisitorsSession() throws Exception {
        csrf = "";
        send("GET", "/api/auth/session", null, null);
        assertThat(send("POST", "/api/auth/login", "application/json",
                "{\"username\":\"tester\",\"password\":\"open sesame\"}").statusCode()).isEqualTo(204);
        assertThat(send("POST", "/api/admin/login", "application/json",
                "{\"username\":\"owner\",\"password\":\"Correct Horse Battery\"}").statusCode()).isEqualTo(204);

        // Both sides still work from the one session.
        assertThat(send("POST", "/api/hello", null, null).statusCode()).isEqualTo(200);
        assertThat(send("GET", "/api/admin/activity", null, null).statusCode()).isEqualTo(200);
    }

    @Test
    void anOwnerOnlySessionStillCantUseTheSite() throws Exception {
        csrf = "";
        send("GET", "/api/auth/session", null, null);
        assertThat(send("POST", "/api/admin/login", "application/json",
                "{\"username\":\"owner\",\"password\":\"Correct Horse Battery\"}").statusCode()).isEqualTo(204);
        assertThat(send("POST", "/api/hello", null, null).statusCode()).isEqualTo(403);
    }
}
