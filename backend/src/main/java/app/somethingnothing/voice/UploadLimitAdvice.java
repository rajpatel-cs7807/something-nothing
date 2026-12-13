package app.somethingnothing.voice;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * Turns an upload that is over the servlet's hard multipart limit into the same
 * small JSON error the controller uses. Uploads that big are refused before any
 * controller runs, so this has to be application-wide.
 */
@RestControllerAdvice
public class UploadLimitAdvice {

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> tooLarge() {
        return VoiceNoteController.error(HttpStatus.CONTENT_TOO_LARGE, "too_large");
    }
}
