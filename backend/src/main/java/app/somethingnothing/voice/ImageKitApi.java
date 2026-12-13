package app.somethingnothing.voice;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

/**
 * The few ImageKit calls the voice-note store needs. Kept as an interface so the store's
 * logic can be tested without the network; {@link HttpImageKitApi} is the real thing.
 */
public interface ImageKitApi {

    /**
     * One stored file, as the ImageKit list API describes it.
     *
     * @param fileId   ImageKit's id, used to delete it
     * @param name     file name, e.g. {@code <uuid>.webm}
     * @param filePath path inside the media library, e.g. {@code /voice-notes/<uuid>.webm}
     * @param url      its delivery URL (unusable without a signature, as the file is private)
     */
    record StoredFile(
            String fileId, String name, String filePath, String url, Instant createdAt, long size, List<String> tags) {
    }

    /** Uploads a private file. Fails if a file with the same name already exists there. */
    void upload(String folder, String fileName, byte[] bytes, String contentType, List<String> tags)
            throws IOException;

    /** Every file directly inside {@code folder}. */
    List<StoredFile> list(String folder) throws IOException;

    /** Downloads a private file through a short-lived signed URL. */
    byte[] download(StoredFile file) throws IOException;

    void delete(String fileId) throws IOException;
}
