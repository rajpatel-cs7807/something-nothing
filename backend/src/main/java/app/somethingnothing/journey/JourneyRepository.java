package app.somethingnothing.journey;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import tools.jackson.databind.ObjectMapper;

/** The single journey row (id 1, created by the first migration). */
@Repository
public class JourneyRepository {

    private static final Logger log = LoggerFactory.getLogger(JourneyRepository.class);

    /** Certificate metadata, once issued. */
    public record Certificate(String id, Instant issuedAt) {
    }

    private final JdbcClient jdbc;
    private final ObjectMapper mapper;

    public JourneyRepository(JdbcClient jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    public JourneyState state() {
        String json = jdbc.sql("SELECT state FROM journey WHERE id = 1").query(String.class).single();
        if (json.equals("{}")) {
            return JourneyState.EMPTY;
        }
        try {
            return mapper.readValue(json, JourneyState.class);
        } catch (RuntimeException e) {
            // Only reachable if the stored shape changed incompatibly; start fresh rather than fail.
            log.warn("Stored journey could not be read; starting from an empty one");
            return JourneyState.EMPTY;
        }
    }

    public void save(JourneyState state, Instant now) {
        jdbc.sql("UPDATE journey SET state = :state, updated_at = :now WHERE id = 1")
                .param("state", mapper.writeValueAsString(state))
                .param("now", Timestamp.from(now))
                .update();
    }

    public Optional<Certificate> certificate() {
        return jdbc.sql("SELECT certificate_id, certificate_issued_at FROM journey WHERE id = 1")
                .query((rs, row) -> rs.getString(1) == null
                        ? null
                        : new Certificate(rs.getString(1), rs.getTimestamp(2).toInstant()))
                .optional();
    }

    /** Stores the certificate unless one exists already. Returns whichever is stored. */
    public Certificate issueCertificate(String id, Instant now) {
        jdbc.sql("""
                UPDATE journey SET certificate_id = :id, certificate_issued_at = :now
                WHERE id = 1 AND certificate_id IS NULL""")
                .param("id", id)
                .param("now", Timestamp.from(now))
                .update();
        return certificate().orElseThrow();
    }

    /** Forgets everything (used by the owner to let her start over). */
    public void reset(Instant now) {
        jdbc.sql("""
                UPDATE journey SET state = '{}', certificate_id = NULL, certificate_issued_at = NULL,
                updated_at = :now WHERE id = 1""")
                .param("now", Timestamp.from(now))
                .update();
    }
}
