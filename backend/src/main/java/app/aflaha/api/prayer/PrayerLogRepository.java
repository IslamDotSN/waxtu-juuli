package app.aflaha.api.prayer;

import app.aflaha.api.domain.Prayer;
import app.aflaha.api.domain.PrayerStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class PrayerLogRepository {

    public record Entry(LocalDate day, Prayer prayer, PrayerStatus status) {}

    private final JdbcClient jdbc;

    public PrayerLogRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void put(UUID user, Entry e) {
        jdbc.sql("""
                insert into prayer_log (user_id, day, prayer, status) values (:user, :day, :prayer, :status)
                on conflict (user_id, day, prayer) do update set status = excluded.status, updated_at = now()
                """)
                .param("user", user)
                .param("day", e.day())
                .param("prayer", e.prayer().id())
                .param("status", e.status().id())
                .update();
    }

    /** Pour l'import depuis le téléphone : n'écrase jamais ce qui est déjà sur le serveur. */
    public void putIfAbsent(UUID user, Entry e) {
        jdbc.sql("""
                insert into prayer_log (user_id, day, prayer, status) values (:user, :day, :prayer, :status)
                on conflict (user_id, day, prayer) do nothing
                """)
                .param("user", user)
                .param("day", e.day())
                .param("prayer", e.prayer().id())
                .param("status", e.status().id())
                .update();
    }

    public void delete(UUID user, LocalDate day, Prayer prayer) {
        jdbc.sql("delete from prayer_log where user_id = :user and day = :day and prayer = :prayer")
                .param("user", user)
                .param("day", day)
                .param("prayer", prayer.id())
                .update();
    }

    public List<Entry> findAll(UUID user) {
        return jdbc.sql("select day, prayer, status from prayer_log where user_id = :user order by day")
                .param("user", user)
                .query((rs, i) -> new Entry(
                        rs.getObject("day", LocalDate.class),
                        Prayer.parse(rs.getString("prayer")),
                        PrayerStatus.parse(rs.getString("status"))))
                .list();
    }
}
