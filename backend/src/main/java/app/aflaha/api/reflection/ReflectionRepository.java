package app.aflaha.api.reflection;

import app.aflaha.api.domain.Khushu;
import app.aflaha.api.domain.PrayPlace;
import app.aflaha.api.domain.Prayer;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class ReflectionRepository {

    /** Bilan d'une prière. `place` et `khushu` peuvent manquer, mais pas les deux. */
    public record Entry(LocalDate day, Prayer prayer, PrayPlace place, Khushu khushu) {}

    private static final String INSERT = """
            insert into reflection (user_id, day, prayer, place, khushu_unsure, khushu_start, khushu_middle, khushu_end)
            values (:user, :day, :prayer, :place, :unsure, :start, :middle, :end)
            """;

    private final JdbcClient jdbc;

    public ReflectionRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void put(UUID user, Entry e) {
        bind(INSERT + """
                on conflict (user_id, day, prayer) do update set
                  place = excluded.place, khushu_unsure = excluded.khushu_unsure,
                  khushu_start = excluded.khushu_start, khushu_middle = excluded.khushu_middle,
                  khushu_end = excluded.khushu_end, updated_at = now()
                """, user, e).update();
    }

    public void putIfAbsent(UUID user, Entry e) {
        bind(INSERT + " on conflict (user_id, day, prayer) do nothing", user, e).update();
    }

    public void delete(UUID user, LocalDate day, Prayer prayer) {
        jdbc.sql("delete from reflection where user_id = :user and day = :day and prayer = :prayer")
                .param("user", user)
                .param("day", day)
                .param("prayer", prayer.id())
                .update();
    }

    public List<Entry> findAll(UUID user) {
        return jdbc.sql("""
                select day, prayer, place, khushu_unsure, khushu_start, khushu_middle, khushu_end
                from reflection where user_id = :user order by day
                """)
                .param("user", user)
                .query((rs, i) -> map(rs))
                .list();
    }

    private JdbcClient.StatementSpec bind(String sql, UUID user, Entry e) {
        Khushu.Score score = e.khushu() instanceof Khushu.Score s ? s : null;
        return jdbc.sql(sql)
                .param("user", user)
                .param("day", e.day())
                .param("prayer", e.prayer().id())
                .param("place", e.place() == null ? null : e.place().id())
                .param("unsure", e.khushu() instanceof Khushu.Unsure)
                .param("start", score == null ? null : (short) score.start())
                .param("middle", score == null ? null : (short) score.middle())
                .param("end", score == null ? null : (short) score.end());
    }

    private static Entry map(ResultSet rs) throws SQLException {
        String place = rs.getString("place");
        Khushu khushu = null;
        if (rs.getBoolean("khushu_unsure")) {
            khushu = new Khushu.Unsure();
        } else if (rs.getObject("khushu_start") != null) {
            khushu = new Khushu.Score(rs.getInt("khushu_start"), rs.getInt("khushu_middle"), rs.getInt("khushu_end"));
        }
        return new Entry(
                rs.getObject("day", LocalDate.class),
                Prayer.parse(rs.getString("prayer")),
                place == null ? null : PrayPlace.parse(place),
                khushu);
    }
}
