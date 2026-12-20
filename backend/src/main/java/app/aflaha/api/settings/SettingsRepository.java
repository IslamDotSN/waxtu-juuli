package app.aflaha.api.settings;

import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class SettingsRepository {

    /** Position connue de la personne. */
    public record Place(double latitude, double longitude, String city) {}

    /** `data` : réglages de l'app en JSON brut, ou null si jamais envoyés. */
    public record Row(String data, Place place) {}

    private final JdbcClient jdbc;

    public SettingsRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Row> find(UUID user) {
        return jdbc.sql("select data::text as data, latitude, longitude, city from user_settings where user_id = :user")
                .param("user", user)
                .query((rs, i) -> new Row(
                        rs.getString("data"),
                        rs.getObject("latitude") == null
                                ? null
                                : new Place(rs.getDouble("latitude"), rs.getDouble("longitude"), rs.getString("city"))))
                .optional();
    }

    public void putData(UUID user, String json, boolean overwrite) {
        jdbc.sql("""
                insert into user_settings (user_id, data) values (:user, cast(:data as jsonb))
                on conflict (user_id) do update set data = %s, updated_at = now()
                """.formatted(overwrite ? "excluded.data" : "coalesce(user_settings.data, excluded.data)"))
                .param("user", user)
                .param("data", json)
                .update();
    }

    public void putPlace(UUID user, Place place, boolean overwrite) {
        String keep = overwrite ? "false" : "user_settings.latitude is not null";
        jdbc.sql("""
                insert into user_settings (user_id, latitude, longitude, city) values (:user, :lat, :lng, :city)
                on conflict (user_id) do update set
                  latitude = case when %1$s then user_settings.latitude else excluded.latitude end,
                  longitude = case when %1$s then user_settings.longitude else excluded.longitude end,
                  city = case when %1$s then user_settings.city else excluded.city end,
                  updated_at = now()
                """.formatted(keep))
                .param("user", user)
                .param("lat", place.latitude())
                .param("lng", place.longitude())
                .param("city", place.city())
                .update();
    }
}
