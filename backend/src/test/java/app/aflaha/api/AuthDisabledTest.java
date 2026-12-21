package app.aflaha.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/** L'API démarre sans projet Supabase : la santé reste publique, les routes /api restent fermées. */
@SpringBootTest(properties = {
        "aflaha.auth.required=false",
        "aflaha.auth.supabase-url=",
        "aflaha.auth.jwt-secret="
})
class AuthDisabledTest extends ApiTest {

    @Test
    void santePublique() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void apiFermeeSansJeton() throws Exception {
        mvc.perform(get("/api/state")).andExpect(status().isUnauthorized());
    }

    @Test
    void refuseUnJetonMemeBienForme() throws Exception {
        mvc.perform(get("/api/state").header("Authorization", token(UUID.randomUUID())))
                .andExpect(status().isUnauthorized());
    }
}
