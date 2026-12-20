package app.aflaha.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SecurityTest extends ApiTest {

    private final UUID user = UUID.randomUUID();

    @Test
    void santePublique() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void refuseSansJeton() throws Exception {
        mvc.perform(get("/api/state")).andExpect(status().isUnauthorized());
    }

    @Test
    void accepteUnJetonSupabaseValide() throws Exception {
        mvc.perform(get("/api/state").header("Authorization", token(user))).andExpect(status().isOk());
    }

    @Test
    void refuseLaCleAnonDeSupabase() throws Exception {
        String anon = token(user, c -> c.subject(null).audience((String) null).claim("role", "anon"));
        mvc.perform(get("/api/state").header("Authorization", anon)).andExpect(status().isUnauthorized());
    }

    @Test
    void refuseUnRoleNonConnecte() throws Exception {
        String t = token(user, c -> c.claim("role", "service_role"));
        mvc.perform(get("/api/state").header("Authorization", t)).andExpect(status().isUnauthorized());
    }

    @Test
    void refuseUnAutreProjet() throws Exception {
        String t = token(user, c -> c.issuer("https://autre.supabase.co/auth/v1"));
        mvc.perform(get("/api/state").header("Authorization", t)).andExpect(status().isUnauthorized());
    }

    @Test
    void refuseUnJetonExpire() throws Exception {
        String t = token(user, c -> c.expirationTime(Date.from(Instant.now().minusSeconds(600))));
        mvc.perform(get("/api/state").header("Authorization", t)).andExpect(status().isUnauthorized());
    }

    @Test
    void refuseUneMauvaiseSignature() throws Exception {
        String t = token(user, "un-autre-secret-qui-fait-au-moins-32-octets", c -> {});
        mvc.perform(get("/api/state").header("Authorization", t)).andExpect(status().isUnauthorized());
    }

    @Test
    void refuseUnJetonIllisible() throws Exception {
        mvc.perform(get("/api/state").header("Authorization", "Bearer pas.un.jeton"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void routesInconnuesFermees() throws Exception {
        mvc.perform(get("/actuator/env")).andExpect(status().is4xxClientError());
    }
}
