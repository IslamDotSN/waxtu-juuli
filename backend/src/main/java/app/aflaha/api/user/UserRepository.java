package app.aflaha.api.user;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {

    private final JdbcClient jdbc;

    public UserRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Crée le compte au premier appel, puis met à jour l'e-mail et la dernière visite. */
    public void upsert(UUID id, String email) {
        jdbc.sql("""
                insert into app_user (id, email) values (:id, :email)
                on conflict (id) do update
                  set email = coalesce(excluded.email, app_user.email), last_seen_at = now()
                """)
                .param("id", id)
                .param("email", email)
                .update();
    }

    public Optional<OffsetDateTime> createdAt(UUID id) {
        return jdbc.sql("select created_at from app_user where id = :id")
                .param("id", id)
                .query(OffsetDateTime.class)
                .optional();
    }

    /** Supprime le compte et, par cascade, toutes ses données. */
    public void delete(UUID id) {
        jdbc.sql("delete from app_user where id = :id").param("id", id).update();
    }
}
