package app.somethingnothing.activity;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/** The activity log: what happened on the site, and when. */
@Repository
public class ActivityRepository {

    /** One thing she did. {@code visit} is null for events from before she got in. */
    public record Entry(long id, String visit, String kind, String detail, Instant at) {
    }

    /** An event about to be stored. */
    public record NewEntry(String visit, String kind, String detail, Instant at) {
    }

    /** The log never grows past this many rows: the oldest are dropped first. */
    static final int MAX_ROWS = 20_000;

    private final JdbcClient jdbc;

    public ActivityRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public void addAll(List<NewEntry> entries) {
        for (NewEntry entry : entries) {
            jdbc.sql("""
                    INSERT INTO activity (visit, kind, detail, created_at)
                    VALUES (:visit, :kind, :detail, :at)""")
                    .param("visit", entry.visit())
                    .param("kind", entry.kind())
                    .param("detail", entry.detail())
                    .param("at", Timestamp.from(entry.at()))
                    .update();
        }
        trim();
    }

    /** The newest {@code limit} events, newest first. */
    public List<Entry> recent(int limit) {
        return jdbc.sql("""
                SELECT id, visit, kind, detail, created_at FROM activity
                ORDER BY created_at DESC, id DESC LIMIT :limit""")
                .param("limit", limit)
                .query((rs, row) -> new Entry(
                        rs.getLong(1),
                        rs.getString(2),
                        rs.getString(3),
                        rs.getString(4),
                        rs.getTimestamp(5).toInstant()))
                .list();
    }

    public long count() {
        return jdbc.sql("SELECT COUNT(*) FROM activity").query(Long.class).single();
    }

    /** Forgets everything (used by the owner, e.g. after testing the site yourself). */
    public void clear() {
        jdbc.sql("DELETE FROM activity").update();
    }

    private void trim() {
        jdbc.sql("""
                DELETE FROM activity WHERE id <= (
                    SELECT id FROM activity ORDER BY id DESC OFFSET :keep ROWS FETCH FIRST 1 ROW ONLY)""")
                .param("keep", MAX_ROWS)
                .update();
    }
}
