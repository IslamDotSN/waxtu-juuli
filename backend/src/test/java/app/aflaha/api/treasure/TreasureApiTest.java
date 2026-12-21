package app.aflaha.api.treasure;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.aflaha.api.ApiTest;
import app.aflaha.api.user.UserRepository;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;

class TreasureApiTest extends ApiTest {

    @Autowired
    UserRepository users;

    @Autowired
    TreasureRepository treasures;

    @Test
    void troisJoursAttribuentUnCadeauSansRevelerLeCatalogue() throws Exception {
        UUID admin = UUID.randomUUID();
        UUID user = UUID.randomUUID();
        users.upsert(admin, "admin@example.com");
        users.setRole(admin, "admin");
        String adminAuth = token(admin);
        String userAuth = token(user);

        String chestId = createPublishedChest(adminAuth, "test-khushu-" + admin, "[TEST] Humilité");
        createPublishedGift(adminAuth, chestId, "[TEST] Cadeau A", "Contenu de test A", 1);
        createPublishedGift(adminAuth, chestId, "[TEST] Cadeau B", "Contenu de test B", 2);
        isolateCatalog(adminAuth, chestId);

        mvc.perform(get("/api/treasures?today=2026-12-18").header("Authorization", userAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.chests", hasSize(0)));

        completeDays(userAuth, "2026-12-18", "2026-12-16", "2026-12-17", "2026-12-18");

        MvcResult collection = mvc.perform(get("/api/treasures?today=2026-12-18").header("Authorization", userAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unopened", hasSize(1)))
                .andExpect(jsonPath("$.chests", hasSize(1)))
                .andExpect(jsonPath("$.chests[0].title").value("[TEST] Humilité"))
                .andExpect(jsonPath("$.chests[0].gifts[?(@.locked==true)]", hasSize(1)))
                .andExpect(jsonPath("$.chests[0].gifts[?(@.title != null)]", hasSize(0)))
                .andReturn();
        String giftId = collection.getResponse().getContentAsString().replaceAll(".*\"giftId\":\"([^\"]+)\".*", "$1");
        mvc.perform(put("/api/treasures/gifts/" + giftId + "/favorite")
                        .header("Authorization", userAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"favorite\":true}"))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/admin/chests").header("Authorization", userAuth)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/gifts").header("Authorization", userAuth)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/chests/" + chestId).header("Authorization", adminAuth))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unUtilisateurNeLitPasUnCadeauNonAcquis() throws Exception {
        UUID user = UUID.randomUUID();
        mvc.perform(get("/api/treasures/gifts/" + UUID.randomUUID()).header("Authorization", token(user)))
                .andExpect(status().isForbidden());
    }

    @Test
    void ouvrirPuisLireUnCadeauEstIdempotent() throws Exception {
        UUID admin = UUID.randomUUID();
        UUID user = UUID.randomUUID();
        users.upsert(admin, "admin-read@example.com");
        users.setRole(admin, "admin");
        String adminAuth = token(admin);
        String userAuth = token(user);

        String chestId = createPublishedChest(adminAuth, "test-lecture-" + admin, "[TEST] Lecture");
        createPublishedGift(adminAuth, chestId, "[TEST] Cadeau lecture", "Contenu de lecture", 1);
        isolateCatalog(adminAuth, chestId);
        completeDays(userAuth, "2026-12-18", "2026-12-16", "2026-12-17", "2026-12-18");

        MvcResult collection = mvc.perform(get("/api/treasures?today=2026-12-18").header("Authorization", userAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unopened", hasSize(1)))
                .andReturn();
        String giftId = collection.getResponse().getContentAsString().replaceAll(".*\"giftId\":\"([^\"]+)\".*", "$1");

        mvc.perform(get("/api/treasures/gifts/" + giftId).header("Authorization", userAuth))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/treasures/gifts/" + giftId + "/read").header("Authorization", userAuth))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/treasures/gifts/" + giftId + "/open").header("Authorization", userAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("[TEST] Cadeau lecture"))
                .andExpect(jsonPath("$.opened").value(true))
                .andExpect(jsonPath("$.read").value(false))
                .andExpect(jsonPath("$.contentBlocks", hasSize(1)));

        mvc.perform(get("/api/treasures/gifts/" + giftId).header("Authorization", userAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("[TEST] Cadeau lecture"))
                .andExpect(jsonPath("$.read").value(false))
                .andExpect(jsonPath("$.content").value("Contenu de lecture"));

        mvc.perform(post("/api/treasures/gifts/" + giftId + "/read").header("Authorization", userAuth))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/treasures/gifts/" + giftId + "/read").header("Authorization", userAuth))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/treasures/gifts/" + giftId).header("Authorization", userAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));
        mvc.perform(get("/api/treasures?today=2026-12-18").header("Authorization", userAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.chests[0].gifts[0].read").value(true));
    }

    @Test
    void publicationRefuseeSansSourceVerifiee() throws Exception {
        UUID admin = UUID.randomUUID();
        users.upsert(admin, "admin-source@example.com");
        users.setRole(admin, "admin");
        String adminAuth = token(admin);
        String chestId = createPublishedChest(adminAuth, "test-source-" + admin, "[TEST] Source");

        mvc.perform(post("/api/admin/gifts")
                        .header("Authorization", adminAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"chestId":"%s","title":"[TEST] Verset","contentType":"quran",
                                 "content":"[TEST] Texte de développement","status":"published",
                                 "source":"[TEST] source","sourceVerified":false}
                                """.formatted(chestId)))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/admin/gifts")
                        .header("Authorization", adminAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"chestId":"%s","title":"[TEST] Verset","contentType":"quran",
                                 "content":"[TEST] Texte de développement","status":"published",
                                 "source":"[TEST] source","sourceVerified":true}
                                """.formatted(chestId)))
                .andExpect(status().isOk());
    }

    @Test
    void limiteDeRepriseAttribueParLots() throws Exception {
        UUID admin = UUID.randomUUID();
        UUID user = UUID.randomUUID();
        users.upsert(admin, "admin-limit@example.com");
        users.setRole(admin, "admin");
        String adminAuth = token(admin);
        String userAuth = token(user);

        String chestId = createPublishedChest(adminAuth, "test-limite-" + admin, "[TEST] Limite");
        createPublishedGift(adminAuth, chestId, "[TEST] Lot A", "Contenu lot A", 1);
        createPublishedGift(adminAuth, chestId, "[TEST] Lot B", "Contenu lot B", 2);
        createPublishedGift(adminAuth, chestId, "[TEST] Lot C", "Contenu lot C", 3);
        isolateCatalog(adminAuth, chestId);

        mvc.perform(put("/api/admin/settings")
                        .header("Authorization", adminAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"awardBatchLimit\":1}"))
                .andExpect(status().isOk());
        try {
            // Sans en-tête today : l'attribution n'a lieu qu'au chargement de la collection.
            completeDays(
                    userAuth,
                    null,
                    "2026-12-13",
                    "2026-12-14",
                    "2026-12-15",
                    "2026-12-16",
                    "2026-12-17",
                    "2026-12-18");
            mvc.perform(get("/api/treasures?today=2026-12-18").header("Authorization", userAuth))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.unopened", hasSize(1)));
            mvc.perform(get("/api/treasures?today=2026-12-18").header("Authorization", userAuth))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.unopened", hasSize(2)));
        } finally {
            mvc.perform(put("/api/admin/settings")
                            .header("Authorization", adminAuth)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"awardBatchLimit\":0}"))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void uploadRefuseSansCleServeur() throws Exception {
        UUID admin = UUID.randomUUID();
        users.upsert(admin, "admin-upload@example.com");
        users.setRole(admin, "admin");
        MockMultipartFile file = new MockMultipartFile("file", "coffret.png", "image/png", new byte[] {1, 2, 3, 4});
        mvc.perform(multipart("/api/admin/uploads").file(file).header("Authorization", token(admin)))
                .andExpect(status().isBadRequest());
    }

    private void isolateCatalog(String adminAuth, String keepId) throws Exception {
        MvcResult list = mvc.perform(get("/api/admin/chests").header("Authorization", adminAuth))
                .andExpect(status().isOk())
                .andReturn();
        Matcher ids = Pattern.compile("\"id\":\"([^\"]+)\"").matcher(list.getResponse().getContentAsString());
        while (ids.find()) {
            String id = ids.group(1);
            if (!keepId.equals(id)) {
                mvc.perform(post("/api/admin/chests/" + id + "/suspend").header("Authorization", adminAuth))
                        .andExpect(status().isOk());
            }
        }
        mvc.perform(post("/api/admin/chests/" + keepId + "/resume").header("Authorization", adminAuth))
                .andExpect(status().isOk());
    }

    private String createPublishedChest(String adminAuth, String slug, String title) throws Exception {
        MvcResult chest = mvc.perform(post("/api/admin/chests")
                        .header("Authorization", adminAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"slug":"%s","title":"%s","description":"Coffret de test",
                                 "status":"published","distributionEnabled":true}
                                """.formatted(slug, title)))
                .andExpect(status().isOk())
                .andReturn();
        return chest.getResponse().getContentAsString().replaceAll(".*\"id\":\"([^\"]+)\".*", "$1");
    }

    private void createPublishedGift(String adminAuth, String chestId, String title, String content, int order)
            throws Exception {
        mvc.perform(post("/api/admin/gifts")
                        .header("Authorization", adminAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"chestId":"%s","title":"%s","contentType":"reminder",
                                 "content":"%s","status":"published","pedagogicalOrder":%d}
                                """.formatted(chestId, title, content, order)))
                .andExpect(status().isOk());
    }

    private void completeDays(String userAuth, String today, String... days) throws Exception {
        for (String day : days) {
            for (String p : new String[] {"fadjr", "tisbar", "takussan", "timis", "guewe"}) {
                var request = put("/api/prayer-logs/" + day + "/" + p)
                        .header("Authorization", userAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"on_time\"}");
                if (today != null) request = request.header("X-Aflaha-Today", today);
                mvc.perform(request).andExpect(status().isNoContent());
            }
        }
    }
}
