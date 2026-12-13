package app.somethingnothing.voice;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Consumer;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.pagination.sync.SdkIterable;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Request;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Response;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Object;
import software.amazon.awssdk.services.s3.paginators.ListObjectsV2Iterable;
import tools.jackson.databind.json.JsonMapper;

/** The S3 store against an in-memory fake bucket (no network). */
@SuppressWarnings("unchecked")
class S3VoiceNoteStoreTests {

    private final Map<String, byte[]> bucket = new HashMap<>();
    private final S3Client s3 = mock(S3Client.class);
    private final Instant start = Instant.parse("2026-01-01T00:00:00Z");
    private S3VoiceNoteStore store;

    @BeforeEach
    void fakeBucket() {
        store = storeAt(start);

        when(s3.putObject(any(Consumer.class), any(RequestBody.class))).thenAnswer(call -> {
            var builder = PutObjectRequest.builder();
            ((Consumer<PutObjectRequest.Builder>) call.getArgument(0)).accept(builder);
            var request = builder.build();
            assertThat(request.bucket()).isEqualTo("notes");
            try (var in = ((RequestBody) call.getArgument(1)).contentStreamProvider().newStream()) {
                bucket.put(request.key(), in.readAllBytes());
            }
            return null;
        });
        when(s3.getObjectAsBytes(any(Consumer.class))).thenAnswer(call -> {
            var builder = GetObjectRequest.builder();
            ((Consumer<GetObjectRequest.Builder>) call.getArgument(0)).accept(builder);
            byte[] bytes = bucket.get(builder.build().key());
            if (bytes == null) {
                throw NoSuchKeyException.builder().build();
            }
            return ResponseBytes.fromByteArray(GetObjectResponse.builder().build(), bytes);
        });
        when(s3.deleteObject(any(Consumer.class))).thenAnswer(call -> {
            var builder = DeleteObjectRequest.builder();
            ((Consumer<DeleteObjectRequest.Builder>) call.getArgument(0)).accept(builder);
            bucket.remove(builder.build().key());
            return null;
        });
        when(s3.listObjectsV2Paginator(any(Consumer.class))).thenAnswer(call -> {
            var listing = mock(ListObjectsV2Iterable.class);
            when(listing.contents()).thenAnswer(ignored -> {
                var objects = bucket.keySet().stream().map(key -> S3Object.builder().key(key).build()).toList();
                return (SdkIterable<S3Object>) objects::iterator;
            });
            return listing;
        });
    }

    private S3VoiceNoteStore storeAt(Instant now) {
        return new S3VoiceNoteStore(s3, "notes", "voice-notes/", Duration.ofDays(30),
                JsonMapper.builder().build(), Clock.fixed(now, ZoneOffset.UTC));
    }

    @Test
    void storesAudioAndDetailsUnderThePrefix() {
        VoiceNote note = store.save(VoiceNoteControllerTests.WEBM, AudioType.WEBM, 9);

        assertThat(bucket).containsOnlyKeys("voice-notes/" + note.id() + ".webm", "voice-notes/" + note.id() + ".json");
        assertThat(store.list()).containsExactly(note);
        assertThat(store.audio(note.id())).hasValueSatisfying(audio ->
                assertThat(audio.bytes()).isEqualTo(VoiceNoteControllerTests.WEBM));
    }

    @Test
    void deletesBothObjects() {
        VoiceNote note = store.save(VoiceNoteControllerTests.WEBM, AudioType.WEBM, 9);

        assertThat(store.delete(note.id())).isTrue();
        assertThat(bucket).isEmpty();
        assertThat(store.delete(note.id())).isFalse();
    }

    @Test
    void neverTouchesTheBucketForIdsItDidNotMake() {
        assertThat(store.delete("../../other-bucket-object")).isFalse();
        assertThat(store.audio("x")).isEmpty();
        verify(s3, never()).deleteObject(any(Consumer.class));
        verify(s3, never()).getObjectAsBytes(any(Consumer.class));
    }

    @Test
    void purgesOnlyExpiredNotes() throws Exception {
        store.save(VoiceNoteControllerTests.WEBM, AudioType.WEBM, 9);

        assertThat(storeAt(start.plus(Duration.ofDays(29))).purgeExpired()).isZero();
        assertThat(storeAt(start.plus(Duration.ofDays(30))).purgeExpired()).isEqualTo(1);
        assertThat(bucket).isEmpty();
        verify(s3, times(1 + 3)).deleteObject(any(Consumer.class));
        ArgumentCaptor<Consumer<ListObjectsV2Request.Builder>> listing = ArgumentCaptor.forClass(Consumer.class);
        verify(s3, times(2)).listObjectsV2Paginator(listing.capture());
        var builder = ListObjectsV2Request.builder();
        listing.getValue().accept(builder);
        assertThat(builder.build().prefix()).isEqualTo("voice-notes/");
        assertThat(ListObjectsV2Response.builder().build()).isNotNull();
    }
}
