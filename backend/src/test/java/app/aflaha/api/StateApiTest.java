package app.aflaha.api;

import static org.hamcrest.Matchers.aMapWithSize;
import static org.hamcrest.Matchers.anEmptyMap;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class StateApiTest extends ApiTest {

    private final UUID user = UUID.randomUUID();
    private final String auth = token(user);

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder req, String json)
            throws Exception {
        return mvc.perform(req.header("Authorization", auth).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void enregistreEtRelitToutLeCompte() throws Exception {
        send(put("/api/prayer-logs/2026-12-18/fadjr"), "{\"status\":\"on_time\"}").andExpect(status().isNoContent());
        send(put("/api/prayer-logs/2026-12-18/guewe"), "{\"status\":\"late\"}").andExpect(status().isNoContent());
        // Correction d'un statut : le dernier gagne.
        send(put("/api/prayer-logs/2026-12-18/guewe"), "{\"status\":\"on_time\"}").andExpect(status().isNoContent());
        send(put("/api/prayer-logs/2026-12-18/tisbar"), "{\"status\":\"excused\"}").andExpect(status().isNoContent());
        send(put("/api/reflections/2026-12-18/fadjr"), "{\"place\":\"mosque\",\"khushu\":{\"start\":4,\"middle\":3,\"end\":5}}")
                .andExpect(status().isNoContent());
        send(put("/api/reflections/2026-12-18/guewe"), "{\"khushu\":\"unsure\"}").andExpect(status().isNoContent());
        send(put("/api/settings"), "{\"onboarded\":true,\"names\":\"wolof\",\"mosque\":{\"weeklyGoal\":5}}")
                .andExpect(status().isNoContent());
        send(put("/api/place"), "{\"latitude\":14.69,\"longitude\":-17.44,\"city\":\"Dakar\"}")
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/state").header("Authorization", auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.log['2026-12-18'].fadjr").value("on_time"))
                .andExpect(jsonPath("$.log['2026-12-18'].tisbar").value("excused"))
                .andExpect(jsonPath("$.log['2026-12-18'].guewe").value("on_time"))
                .andExpect(jsonPath("$.reflections['2026-12-18'].fadjr.place").value("mosque"))
                .andExpect(jsonPath("$.reflections['2026-12-18'].fadjr.khushu.middle").value(3))
                .andExpect(jsonPath("$.reflections['2026-12-18'].guewe.khushu").value("unsure"))
                .andExpect(jsonPath("$.reflections['2026-12-18'].guewe.place").doesNotExist())
                .andExpect(jsonPath("$.settings.onboarded").value(true))
                .andExpect(jsonPath("$.settings.mosque.weeklyGoal").value(5))
                .andExpect(jsonPath("$.place.city").value("Dakar"));

        mvc.perform(delete("/api/prayer-logs/2026-12-18/fadjr").header("Authorization", auth))
                .andExpect(status().isNoContent());
        send(put("/api/reflections/2026-12-18/fadjr"), "{}").andExpect(status().isNoContent());
        mvc.perform(get("/api/state").header("Authorization", auth))
                .andExpect(jsonPath("$.log['2026-12-18']", aMapWithSize(2)))
                .andExpect(jsonPath("$.reflections['2026-12-18']", aMapWithSize(1)));
    }

    @Test
    void chacunNeVoitQueSesDonnees() throws Exception {
        send(put("/api/prayer-logs/2026-12-18/fadjr"), "{\"status\":\"on_time\"}").andExpect(status().isNoContent());
        String other = token(UUID.randomUUID());
        mvc.perform(get("/api/state").header("Authorization", other))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.log", anEmptyMap()))
                .andExpect(jsonPath("$.settings").doesNotExist());
    }

    @Test
    void importNEcrasePasLeServeur() throws Exception {
        send(put("/api/prayer-logs/2026-12-18/fadjr"), "{\"status\":\"late\"}").andExpect(status().isNoContent());
        send(put("/api/settings"), "{\"names\":\"arabe\"}").andExpect(status().isNoContent());
        send(post("/api/state/import"), """
                {"log":{"2026-12-18":{"fadjr":"on_time","tisbar":"on_time"},"2026-12-17":{}},
                 "reflections":{"2026-12-18":{"fadjr":{"place":"alone"}}},
                 "settings":{"names":"wolof"},
                 "place":{"latitude":48.85,"longitude":2.35,"city":"Paris"}}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.log['2026-12-18'].fadjr").value("late"))
                .andExpect(jsonPath("$.log['2026-12-18'].tisbar").value("on_time"))
                .andExpect(jsonPath("$.reflections['2026-12-18'].fadjr.place").value("alone"))
                .andExpect(jsonPath("$.settings.names").value("arabe"))
                .andExpect(jsonPath("$.place.city").value("Paris"));
    }

    @Test
    void importInvalideNeLaisseRien() throws Exception {
        send(post("/api/state/import"), "{\"log\":{\"2026-12-18\":{\"fadjr\":\"on_time\",\"tisbar\":\"bof\"}}}")
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/state").header("Authorization", auth)).andExpect(jsonPath("$.log", anEmptyMap()));
    }

    @Test
    void refuseLesDonneesInvalides() throws Exception {
        send(put("/api/prayer-logs/2026-12-18/maghrib"), "{\"status\":\"on_time\"}").andExpect(status().isBadRequest());
        send(put("/api/prayer-logs/2026-12-18/fadjr"), "{\"status\":\"peut-etre\"}").andExpect(status().isBadRequest());
        send(put("/api/prayer-logs/hier/fadjr"), "{\"status\":\"on_time\"}").andExpect(status().isBadRequest());
        String future = LocalDate.now().plusDays(10).toString();
        send(put("/api/prayer-logs/" + future + "/fadjr"), "{\"status\":\"on_time\"}").andExpect(status().isBadRequest());
        send(put("/api/reflections/2026-12-18/fadjr"), "{\"khushu\":{\"start\":6,\"middle\":3,\"end\":5}}")
                .andExpect(status().isBadRequest());
        send(put("/api/reflections/2026-12-18/fadjr"), "{\"place\":\"plage\"}").andExpect(status().isBadRequest());
        send(put("/api/place"), "{\"latitude\":120,\"longitude\":0}").andExpect(status().isBadRequest());
        send(put("/api/settings"), "{\"x\":\"" + "a".repeat(40_000) + "\"}").andExpect(status().isBadRequest());
    }

    @Test
    void calculeLesSeries() throws Exception {
        for (String day : new String[] {"2026-12-16", "2026-12-17", "2026-12-18"}) {
            for (String p : new String[] {"fadjr", "tisbar", "takussan", "timis", "guewe"}) {
                send(put("/api/prayer-logs/" + day + "/" + p), "{\"status\":\"on_time\"}").andExpect(status().isNoContent());
            }
        }
        send(put("/api/prayer-logs/2026-12-18/timis"), "{\"status\":\"late\"}").andExpect(status().isNoContent());
        send(put("/api/prayer-logs/2026-12-18/guewe"), "{\"status\":\"late\"}").andExpect(status().isNoContent());
        send(put("/api/reflections/2026-12-18/fadjr"), "{\"place\":\"mosque\",\"khushu\":\"unsure\"}")
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/stats").param("today", "2026-12-19").header("Authorization", auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.streaks.complete").value(3))
                .andExpect(jsonPath("$.streaks.regular").value(0))
                .andExpect(jsonPath("$.best.regular").value(2))
                .andExpect(jsonPath("$.progress.complete.reached").value(3))
                .andExpect(jsonPath("$.progress.complete.target").value(5))
                .andExpect(jsonPath("$.reflectionStreak").value(1))
                .andExpect(jsonPath("$.mosque.thisWeek").value(1));
    }

    @Test
    void supprimeLeCompte() throws Exception {
        send(put("/api/prayer-logs/2026-12-18/fadjr"), "{\"status\":\"on_time\"}").andExpect(status().isNoContent());
        mvc.perform(get("/api/me").header("Authorization", auth))
                .andExpect(jsonPath("$.id").value(user.toString()))
                .andExpect(jsonPath("$.email").value("test@example.com"));
        mvc.perform(delete("/api/me").header("Authorization", auth)).andExpect(status().isNoContent());
        mvc.perform(get("/api/state").header("Authorization", auth)).andExpect(jsonPath("$.log", anEmptyMap()));
    }
}
