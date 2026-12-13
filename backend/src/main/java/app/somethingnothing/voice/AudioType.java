package app.somethingnothing.voice;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/**
 * The audio containers browsers' {@code MediaRecorder} produces, and nothing else.
 *
 * <p>An upload is accepted only if its declared content type and its first bytes
 * agree on one of these. That way a renamed file of another kind is refused.
 */
public enum AudioType {
    /** Chrome, Edge, Firefox. EBML header. */
    WEBM("audio/webm", "webm"),
    /** Firefox (older). "OggS". */
    OGG("audio/ogg", "ogg"),
    /** Safari. An ISO base media file: "ftyp" at byte 4. */
    MP4("audio/mp4", "m4a");

    private final String mimeType;
    private final String extension;

    AudioType(String mimeType, String extension) {
        this.mimeType = mimeType;
        this.extension = extension;
    }

    public String mimeType() {
        return mimeType;
    }

    public String extension() {
        return extension;
    }

    /** Matches a declared content type, ignoring parameters such as {@code ;codecs=opus}. */
    public static Optional<AudioType> fromContentType(String contentType) {
        if (contentType == null) {
            return Optional.empty();
        }
        String base = contentType.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
        return Arrays.stream(values()).filter(type -> type.mimeType.equals(base)).findFirst();
    }

    /** Matches a stored file's extension, e.g. {@code webm}. */
    public static Optional<AudioType> fromExtension(String extension) {
        return Arrays.stream(values()).filter(type -> type.extension.equalsIgnoreCase(extension)).findFirst();
    }

    /** True if {@code head} (the first bytes of the file) looks like this container. */
    public boolean matches(byte[] head) {
        return switch (this) {
            case WEBM -> startsWith(head, 0, 0x1A, 0x45, 0xDF, 0xA3);
            case OGG -> startsWith(head, 0, 'O', 'g', 'g', 'S');
            case MP4 -> startsWith(head, 4, 'f', 't', 'y', 'p');
        };
    }

    private static boolean startsWith(byte[] data, int offset, int... expected) {
        if (data.length < offset + expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if ((data[offset + i] & 0xFF) != expected[i]) {
                return false;
            }
        }
        return true;
    }
}
