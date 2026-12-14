package app.somethingnothing.message;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

/** Her written messages, newest first. */
@Repository
public class MessageRepository {

    public record Message(long id, String text, Instant createdAt) {
    }

    private final JdbcClient jdbc;

    public MessageRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public long add(String text, Instant now) {
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.sql("INSERT INTO message (body, created_at) VALUES (:body, :now)")
                .param("body", text)
                .param("now", Timestamp.from(now))
                .update(key, "id");
        return key.getKeyAs(Long.class);
    }

    public long count() {
        return jdbc.sql("SELECT COUNT(*) FROM message").query(Long.class).single();
    }

    public List<Message> list() {
        return jdbc.sql("SELECT id, body, created_at FROM message ORDER BY created_at DESC, id DESC")
                .query((rs, row) -> new Message(rs.getLong(1), rs.getString(2), rs.getTimestamp(3).toInstant()))
                .list();
    }

    public boolean delete(long id) {
        return jdbc.sql("DELETE FROM message WHERE id = :id").param("id", id).update() > 0;
    }
}
