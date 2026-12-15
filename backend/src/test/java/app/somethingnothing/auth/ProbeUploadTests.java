package app.somethingnothing.auth;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class ProbeUploadTests {
    @LocalServerPort
    int port;
    final HttpClient http = HttpClient.newHttpClient();

    static String cookie(HttpResponse<?> r, String name) {
        return r.headers().allValues("Set-Cookie").stream().filter(c -> c.startsWith(name + "="))
                .map(c -> c.split(";", 2)[0].substring(name.length() + 1)).filter(v -> !v.isEmpty()).findFirst().orElse(null);
    }

    HttpResponse<String> post(String path, String type, String body, String session, String csrf) throws Exception {
        String cookies = "XSRF-TOKEN=" + csrf + (session == null ? "" : "; sn_session=" + session);
        return http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", type).header("Cookie", cookies).header("X-XSRF-TOKEN", csrf)
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void probe() throws Exception {
        var s = http.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/session")).build(),
                HttpResponse.BodyHandlers.ofString());
        String csrf = cookie(s, "XSRF-TOKEN");
        var login = post("/api/auth/login", "application/json", "{\"username\":\"tester\",\"password\":\"open sesame\"}", null, csrf);
        String session = cookie(login, "sn_session");
        csrf = cookie(login, "XSRF-TOKEN");
        String b = "XyZb";
        String multipart = "--" + b + "\r\nContent-Disposition: form-data; name=\"audio\"; filename=\"v.webm\"\r\nContent-Type: audio/webm\r\n\r\n"
                + "\u001aEß£abcdefgh\r\n--" + b + "\r\nContent-Disposition: form-data; name=\"durationSeconds\"\r\n\r\n6.0\r\n--" + b + "--\r\n";
        var up = post("/api/voice-notes", "multipart/form-data; boundary=" + b, multipart, session, csrf);
        System.out.println("PROBE visitor upload: " + login.statusCode() + " -> " + up.statusCode() + " " + up.body());
        var act = post("/api/activity", "application/json", "{\"visit\":\"abcdefgh\",\"events\":[{\"kind\":\"ping\",\"ago\":0}]}", session, csrf);
        System.out.println("PROBE visitor activity: " + act.statusCode());
        var owner = post("/api/admin/login", "application/json", "{\"username\":\"owner\",\"password\":\"Correct Horse Battery\"}", session, csrf);
        String session2 = cookie(owner, "sn_session");
        String csrf2 = cookie(owner, "XSRF-TOKEN");
        var up2 = post("/api/voice-notes", "multipart/form-data; boundary=" + b, multipart, session2 == null ? session : session2, csrf2 == null ? csrf : csrf2);
        System.out.println("PROBE after owner login in same browser: " + owner.statusCode() + " -> " + up2.statusCode());
    }
}
