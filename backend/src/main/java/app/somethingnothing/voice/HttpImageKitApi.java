package app.somethingnothing.voice;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * ImageKit over plain HTTPS, using the private key ({@code VOICE_NOTES_IMAGEKIT_PRIVATE_KEY})
 * with HTTP Basic auth, as ImageKit's server-side APIs expect. No SDK needed.
 *
 * <ul>
 *   <li>Upload: {@code POST https://upload.imagekit.io/api/v1/files/upload} (multipart)</li>
 *   <li>List: {@code GET https://api.imagekit.io/v1/files?path=...}</li>
 *   <li>Delete: {@code DELETE https://api.imagekit.io/v1/files/{fileId}}</li>
 *   <li>Download: the file's own URL, signed for a minute ({@code ik-t}, {@code ik-s}),
 *       because private files can't be fetched any other way.</li>
 * </ul>
 *
 * The key and the signed URLs are never logged, and signed URLs never leave the server.
 */
public class HttpImageKitApi implements ImageKitApi {

    private static final URI UPLOAD = URI.create("https://upload.imagekit.io/api/v1/files/upload");
    private static final String API = "https://api.imagekit.io/v1/files";
    /** How long a download URL stays valid. It is used straight away, server-side. */
    private static final Duration SIGNED_URL_LIFETIME = Duration.ofSeconds(60);
    private static final Duration TIMEOUT = Duration.ofSeconds(30);

    private final HttpClient http;
    private final String privateKey;
    private final String authorization;
    private final ObjectMapper mapper;
    private final Clock clock;

    public HttpImageKitApi(String privateKey, ObjectMapper mapper, Clock clock) {
        this.http = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
        this.privateKey = privateKey;
        // Basic auth: the private key as the user name, no password.
        this.authorization = "Basic " + Base64.getEncoder()
                .encodeToString((privateKey + ":").getBytes(StandardCharsets.UTF_8));
        this.mapper = mapper;
        this.clock = clock;
    }

    @Override
    public void upload(String folder, String fileName, byte[] bytes, String contentType, List<String> tags)
            throws IOException {
        Multipart form = new Multipart()
                .field("fileName", fileName)
                .field("folder", folder)
                .field("isPrivateFile", "true")
                // Keep the exact name (it carries the note's id), and never replace a file.
                .field("useUniqueFileName", "false")
                .field("overwriteFile", "false")
                .field("tags", String.join(",", tags))
                .file("file", fileName, contentType, bytes);
        HttpRequest request = HttpRequest.newBuilder(UPLOAD)
                .timeout(TIMEOUT)
                .header("Authorization", authorization)
                .header("Content-Type", form.contentType())
                .POST(HttpRequest.BodyPublishers.ofByteArray(form.build()))
                .build();
        expectSuccess(send(request, HttpResponse.BodyHandlers.discarding()), "upload");
    }

    @Override
    public List<StoredFile> list(String folder) throws IOException {
        URI uri = URI.create(API + "?type=file&sort=DESC_CREATED&limit=1000&path="
                + URLEncoder.encode(folder, StandardCharsets.UTF_8));
        HttpResponse<byte[]> response = send(
                HttpRequest.newBuilder(uri).timeout(TIMEOUT).header("Authorization", authorization).GET().build(),
                HttpResponse.BodyHandlers.ofByteArray());
        expectSuccess(response, "list");
        List<StoredFile> files = new ArrayList<>();
        for (JsonNode item : mapper.readTree(response.body())) {
            List<String> tags = new ArrayList<>();
            item.path("tags").forEach(tag -> tags.add(tag.asString()));
            files.add(new StoredFile(
                    item.path("fileId").asString(),
                    item.path("name").asString(),
                    item.path("filePath").asString(),
                    item.path("url").asString(),
                    Instant.parse(item.path("createdAt").asString()),
                    item.path("size").asLong(),
                    tags));
        }
        return files;
    }

    @Override
    public byte[] download(StoredFile file) throws IOException {
        URI signed = URI.create(signedUrl(file.url(), file.filePath(), privateKey,
                clock.instant().plus(SIGNED_URL_LIFETIME).getEpochSecond()));
        HttpResponse<byte[]> response = send(
                HttpRequest.newBuilder(signed).timeout(TIMEOUT).GET().build(),
                HttpResponse.BodyHandlers.ofByteArray());
        expectSuccess(response, "download");
        return response.body();
    }

    @Override
    public void delete(String fileId) throws IOException {
        URI uri = URI.create(API + "/" + URLEncoder.encode(fileId, StandardCharsets.UTF_8));
        HttpResponse<Void> response = send(
                HttpRequest.newBuilder(uri).timeout(TIMEOUT).header("Authorization", authorization).DELETE().build(),
                HttpResponse.BodyHandlers.discarding());
        // Already gone counts as deleted.
        if (response.statusCode() != 404) {
            expectSuccess(response, "delete");
        }
    }

    /**
     * Signs a delivery URL the way ImageKit documents it: HMAC-SHA1, keyed with the private
     * key, over the path after the URL endpoint followed by the expiry (epoch seconds), as
     * lowercase hex.
     *
     * @param url      the file's URL, e.g. {@code https://ik.imagekit.io/demo/voice/a.webm}
     * @param filePath its path in the library, e.g. {@code /voice/a.webm}; the URL must end with it
     */
    static String signedUrl(String url, String filePath, String privateKey, long expiresAt) {
        if (filePath.isEmpty() || !url.endsWith(filePath)) {
            throw new IllegalArgumentException("Unexpected ImageKit file URL");
        }
        String path = filePath.substring(1);
        try {
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(privateKey.getBytes(StandardCharsets.UTF_8), "HmacSHA1"));
            String signature = HexFormat.of().formatHex(
                    mac.doFinal((path + expiresAt).getBytes(StandardCharsets.UTF_8)));
            return url + "?ik-t=" + expiresAt + "&ik-s=" + signature;
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA1 is unavailable", e);
        }
    }

    private <T> HttpResponse<T> send(HttpRequest request, HttpResponse.BodyHandler<T> handler) throws IOException {
        try {
            return http.send(request, handler);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Interrupted while talking to ImageKit", e);
        }
    }

    private static void expectSuccess(HttpResponse<?> response, String action) throws IOException {
        if (response.statusCode() / 100 != 2) {
            // Status only: response bodies may echo request details.
            throw new IOException("ImageKit " + action + " failed with HTTP " + response.statusCode());
        }
    }

    /** A minimal multipart/form-data body. */
    private static final class Multipart {

        private final String boundary = "sn-" + UUID.randomUUID();
        private final ByteArrayOutputStream body = new ByteArrayOutputStream();

        Multipart field(String name, String value) {
            write("--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + name + "\"\r\n\r\n"
                    + value + "\r\n");
            return this;
        }

        Multipart file(String name, String fileName, String contentType, byte[] bytes) {
            write("--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + name + "\"; filename=\""
                    + fileName + "\"\r\nContent-Type: " + contentType + "\r\n\r\n");
            body.writeBytes(bytes);
            write("\r\n");
            return this;
        }

        String contentType() {
            return "multipart/form-data; boundary=" + boundary;
        }

        byte[] build() {
            write("--" + boundary + "--\r\n");
            return body.toByteArray();
        }

        private void write(String text) {
            body.writeBytes(text.getBytes(StandardCharsets.UTF_8));
        }
    }
}
