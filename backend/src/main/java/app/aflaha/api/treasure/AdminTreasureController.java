package app.aflaha.api.treasure;

import app.aflaha.api.user.AdminGuard;
import app.aflaha.api.user.CurrentUser;
import app.aflaha.api.web.InvalidInputException;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin")
public class AdminTreasureController {

    private static final Pattern HEX = Pattern.compile("^#?[0-9A-Fa-f]{6}$");

    public record ChestBody(
            String slug,
            String title,
            String arabicTitle,
            String description,
            String coverImageUrl,
            String quranReference,
            String completionContent,
            String status,
            Boolean distributionEnabled,
            Double distributionWeight,
            String primaryColor,
            String secondaryColor,
            String backgroundColor,
            String closedImagePath,
            String openedImagePath,
            String completedImagePath,
            String backgroundImagePath) {}

    public record GiftBody(
            UUID chestId,
            String title,
            String contentType,
            String content,
            String arabicContent,
            String translation,
            String source,
            String sourceReference,
            String sourceUrl,
            Integer pedagogicalOrder,
            String status,
            String excerpt,
            List<Map<String, Object>> contentBlocks,
            String illustrationPath,
            Boolean sourceVerified) {}

    public record SettingsBody(
            Boolean distributionEnabled,
            Integer cycleDays,
            String suspendFrom,
            String suspendUntil,
            String weightsJson,
            Integer awardBatchLimit) {}

    public record OrderBody(List<UUID> giftIds) {}

    private final AdminGuard admin;
    private final TreasureRepository treasures;
    private final TreasureBlocks blocks;
    private final TreasureStorage storage;
    private final TreasureService treasureService;

    public AdminTreasureController(
            AdminGuard admin,
            TreasureRepository treasures,
            TreasureBlocks blocks,
            TreasureStorage storage,
            TreasureService treasureService) {
        this.admin = admin;
        this.treasures = treasures;
        this.blocks = blocks;
        this.storage = storage;
        this.treasureService = treasureService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(CurrentUser user) {
        admin.requireAdmin(user);
        var row = new LinkedHashMap<>(treasures.dashboard());
        var settings = treasures.settings();
        row.put("distribution_open", TreasureService.distributionOpen(settings));
        return row;
    }

    @GetMapping("/chests")
    public List<Map<String, Object>> chests(CurrentUser user) {
        admin.requireAdmin(user);
        return treasures.allChests().stream().map(this::chestView).toList();
    }

    @GetMapping("/chests/{id}")
    public Map<String, Object> chest(CurrentUser user, @PathVariable UUID id) {
        admin.requireAdmin(user);
        var chest = treasures.chest(id).orElseThrow(() -> new InvalidInputException("Coffret inconnu"));
        return Map.of(
                "chest", chestView(chest),
                "gifts", treasures.giftsOf(id).stream().map(this::giftView).toList(),
                "used", treasures.chestUsed(id),
                "stats", treasures.chestStats(id));
    }

    @PostMapping("/chests")
    public Map<String, UUID> createChest(CurrentUser user, @RequestBody ChestBody body) {
        admin.requireAdmin(user);
        UUID id = treasures.insertChest(from(null, body));
        treasures.audit(user.id(), "create", "chest", id.toString(), "{}");
        return Map.of("id", id);
    }

    @PutMapping("/chests/{id}")
    public void updateChest(CurrentUser user, @PathVariable UUID id, @RequestBody ChestBody body) {
        admin.requireAdmin(user);
        var current = treasures.chest(id).orElseThrow(() -> new InvalidInputException("Coffret inconnu"));
        boolean used = current.compositionFrozen() || treasures.chestUsed(id);
        if (used && body.status() != null && ("draft".equals(body.status()) || "disabled".equals(body.status()))) {
            throw new InvalidInputException("Un coffret déjà attribué ne peut plus être retiré du catalogue");
        }
        treasures.updateChest(from(id, body));
        treasures.audit(user.id(), "update", "chest", id.toString(), "{}");
    }

    @PostMapping("/chests/{id}/suspend")
    public void suspend(CurrentUser user, @PathVariable UUID id) {
        admin.requireAdmin(user);
        var c = treasures.chest(id).orElseThrow(() -> new InvalidInputException("Coffret inconnu"));
        treasures.updateChest(copy(c, c.status(), false));
        treasures.audit(user.id(), "suspend", "chest", id.toString(), "{}");
    }

    @PostMapping("/chests/{id}/resume")
    public void resume(CurrentUser user, @PathVariable UUID id) {
        admin.requireAdmin(user);
        var c = treasures.chest(id).orElseThrow(() -> new InvalidInputException("Coffret inconnu"));
        treasures.updateChest(copy(c, c.status(), true));
        treasures.audit(user.id(), "resume", "chest", id.toString(), "{}");
    }

    @DeleteMapping("/chests/{id}")
    public ResponseEntity<Void> deleteChest(CurrentUser user, @PathVariable UUID id) {
        admin.requireAdmin(user);
        var c = treasures.chest(id).orElseThrow(() -> new InvalidInputException("Coffret inconnu"));
        if (treasures.chestUsed(id) || c.compositionFrozen()) {
            throw new InvalidInputException("Un coffret déjà attribué ne peut pas être supprimé");
        }
        if (!"draft".equals(c.status()) && !"disabled".equals(c.status())) {
            throw new InvalidInputException("Seul un brouillon ou un coffret désactivé jamais utilisé peut être supprimé");
        }
        treasures.deleteChest(id);
        treasures.audit(user.id(), "delete", "chest", id.toString(), "{}");
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/chests/{id}/order")
    public void order(CurrentUser user, @PathVariable UUID id, @RequestBody OrderBody body) {
        admin.requireAdmin(user);
        var chest = treasures.chest(id).orElseThrow(() -> new InvalidInputException("Coffret inconnu"));
        if (chest.compositionFrozen()) throw new InvalidInputException("La composition de ce coffret est figée");
        int i = 0;
        for (UUID giftId : body.giftIds()) {
            var g = treasures.gift(giftId).orElseThrow(() -> new InvalidInputException("Cadeau inconnu"));
            treasures.updateGift(new TreasureRepository.Gift(
                    g.id(),
                    g.chestId(),
                    g.title(),
                    g.contentType(),
                    g.content(),
                    g.arabicContent(),
                    g.translation(),
                    g.source(),
                    g.sourceReference(),
                    g.sourceUrl(),
                    i++,
                    g.status(),
                    g.excerpt(),
                    g.contentBlocksJson(),
                    g.illustrationPath(),
                    g.sourceVerified()));
        }
        treasures.audit(user.id(), "reorder", "chest", id.toString(), "{}");
    }

    @GetMapping("/gifts")
    public List<Map<String, Object>> gifts(CurrentUser user) {
        admin.requireAdmin(user);
        return treasures.allGifts().stream().map(this::giftView).toList();
    }

    @GetMapping("/gifts/{id}")
    public Map<String, Object> gift(CurrentUser user, @PathVariable UUID id) {
        admin.requireAdmin(user);
        return giftView(treasures.gift(id).orElseThrow(() -> new InvalidInputException("Cadeau inconnu")));
    }

    @PostMapping("/gifts")
    public Map<String, UUID> createGift(CurrentUser user, @RequestBody GiftBody body) {
        admin.requireAdmin(user);
        var chest = treasures.chest(body.chestId()).orElseThrow(() -> new InvalidInputException("Coffret inconnu"));
        if (chest.compositionFrozen()) throw new InvalidInputException("La composition de ce coffret est figée");
        UUID id = treasures.insertGift(fromGift(null, body));
        treasures.audit(user.id(), "create", "gift", id.toString(), "{}");
        return Map.of("id", id);
    }

    @PutMapping("/gifts/{id}")
    public void updateGift(CurrentUser user, @PathVariable UUID id, @RequestBody GiftBody body) {
        admin.requireAdmin(user);
        var gift = treasures.gift(id).orElseThrow(() -> new InvalidInputException("Cadeau inconnu"));
        var chest = treasures.chest(gift.chestId()).orElseThrow();
        if (chest.compositionFrozen()) throw new InvalidInputException("La composition de ce coffret est figée");
        treasures.updateGift(fromGift(id, body));
        treasures.audit(user.id(), "update", "gift", id.toString(), "{}");
    }

    @DeleteMapping("/gifts/{id}")
    public ResponseEntity<Void> deleteGift(CurrentUser user, @PathVariable UUID id) {
        admin.requireAdmin(user);
        if (treasures.giftUsed(id)) throw new InvalidInputException("Un cadeau déjà attribué ne peut pas être supprimé");
        var gift = treasures.gift(id).orElseThrow(() -> new InvalidInputException("Cadeau inconnu"));
        if (treasures.chest(gift.chestId()).orElseThrow().compositionFrozen()) {
            throw new InvalidInputException("La composition de ce coffret est figée");
        }
        treasures.deleteGift(id);
        treasures.audit(user.id(), "delete", "gift", id.toString(), "{}");
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/uploads", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> upload(CurrentUser user, @RequestPart("file") MultipartFile file) {
        admin.requireAdmin(user);
        var stored = storage.upload(file);
        treasures.audit(user.id(), "upload", "asset", stored.get("path"), "{}");
        return stored;
    }

    @GetMapping("/awards")
    public List<Map<String, Object>> awards(CurrentUser user) {
        admin.requireAdmin(user);
        return treasures.awardHistory();
    }

    @GetMapping("/settings")
    public TreasureRepository.Settings settings(CurrentUser user) {
        admin.requireAdmin(user);
        return treasures.settings();
    }

    @PutMapping("/settings")
    public void updateSettings(CurrentUser user, @RequestBody SettingsBody body) {
        admin.requireAdmin(user);
        var current = treasures.settings();
        int cycleDays = body.cycleDays() == null ? current.cycleDays() : body.cycleDays();
        if (cycleDays < 1) throw new InvalidInputException("La durée du cycle doit être d'au moins un jour");
        Integer limit = current.awardBatchLimit();
        if (body.awardBatchLimit() != null) {
            // 0 depuis le back-office signifie « pas de limite ».
            if (body.awardBatchLimit() == 0) {
                limit = null;
            } else if (body.awardBatchLimit() < 1) {
                throw new InvalidInputException("La limite de reprise doit être d'au moins un cadeau");
            } else {
                limit = body.awardBatchLimit();
            }
        }
        treasures.updateSettings(new TreasureRepository.Settings(
                body.distributionEnabled() == null ? current.distributionEnabled() : body.distributionEnabled(),
                cycleDays,
                body.suspendFrom() == null ? current.suspendFrom() : parseTime(body.suspendFrom()),
                body.suspendUntil() == null ? current.suspendUntil() : parseTime(body.suspendUntil()),
                body.weightsJson() == null ? current.weightsJson() : body.weightsJson(),
                limit));
        treasures.audit(user.id(), "update", "settings", "1", "{}");
    }

    @GetMapping("/audit")
    public List<Map<String, Object>> audit(CurrentUser user) {
        admin.requireAdmin(user);
        return treasures.auditLog();
    }

    private Map<String, Object> chestView(TreasureRepository.Chest c) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", c.id());
        row.put("slug", c.slug());
        row.put("title", c.title());
        row.put("arabicTitle", c.arabicTitle());
        row.put("description", c.description());
        row.put("coverImageUrl", storage.resolve(first(c.closedImagePath(), c.coverImageUrl())));
        row.put("quranReference", c.quranReference());
        row.put("completionContent", c.completionContent());
        row.put("status", c.status());
        row.put("distributionEnabled", c.distributionEnabled());
        row.put("distributionWeight", c.distributionWeight());
        row.put("compositionFrozen", c.compositionFrozen());
        row.put("publishedAt", c.publishedAt());
        row.put("primaryColor", c.primaryColor());
        row.put("secondaryColor", c.secondaryColor());
        row.put("backgroundColor", c.backgroundColor());
        row.put("closedImagePath", c.closedImagePath());
        row.put("openedImagePath", c.openedImagePath());
        row.put("completedImagePath", c.completedImagePath());
        row.put("backgroundImagePath", c.backgroundImagePath());
        row.put("closedImageUrl", storage.resolve(first(c.closedImagePath(), c.coverImageUrl())));
        row.put("openedImageUrl", storage.resolve(c.openedImagePath()));
        row.put("completedImageUrl", storage.resolve(c.completedImagePath()));
        row.put("backgroundImageUrl", storage.resolve(c.backgroundImagePath()));
        return row;
    }

    private Map<String, Object> giftView(TreasureRepository.Gift g) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", g.id());
        row.put("chestId", g.chestId());
        row.put("title", g.title());
        row.put("contentType", g.contentType());
        row.put("content", g.content());
        row.put("arabicContent", g.arabicContent());
        row.put("translation", g.translation());
        row.put("source", g.source());
        row.put("sourceReference", g.sourceReference());
        row.put("sourceUrl", g.sourceUrl());
        row.put("pedagogicalOrder", g.pedagogicalOrder());
        row.put("status", g.status());
        row.put("excerpt", g.excerpt());
        row.put("contentBlocks", treasureService.giftBlocks(g));
        row.put("illustrationPath", g.illustrationPath());
        row.put("illustrationUrl", storage.resolve(g.illustrationPath()));
        row.put("sourceVerified", g.sourceVerified());
        return row;
    }

    private static OffsetDateTime parseTime(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return OffsetDateTime.parse(value);
        } catch (DateTimeException ignored) {
            // datetime-local du back-office, sans fuseau.
        }
        try {
            return Instant.parse(value).atOffset(ZoneOffset.UTC);
        } catch (DateTimeException ignored) {
            // suite
        }
        try {
            return LocalDateTime.parse(value).atOffset(ZoneOffset.UTC);
        } catch (DateTimeException ignored) {
            // suite
        }
        try {
            return LocalDate.parse(value).atStartOfDay().atOffset(ZoneOffset.UTC);
        } catch (DateTimeException e) {
            throw new InvalidInputException("Date invalide : " + value);
        }
    }

    private TreasureRepository.Chest from(UUID id, ChestBody b) {
        var current = id == null ? null : treasures.chest(id).orElse(null);
        String closed = pick(b.closedImagePath(), current == null ? null : current.closedImagePath());
        if (closed == null) closed = pick(b.coverImageUrl(), current == null ? null : current.coverImageUrl());
        String cover = pick(b.coverImageUrl(), closed);
        return new TreasureRepository.Chest(
                id,
                req(b.slug(), current == null ? null : current.slug()),
                req(b.title(), current == null ? null : current.title()),
                b.arabicTitle() != null ? b.arabicTitle() : current == null ? null : current.arabicTitle(),
                b.description() != null ? b.description() : current == null ? "" : current.description(),
                cover,
                b.quranReference() != null ? b.quranReference() : current == null ? null : current.quranReference(),
                b.completionContent() != null ? b.completionContent() : current == null ? null : current.completionContent(),
                b.status() != null ? b.status() : current == null ? "draft" : current.status(),
                b.distributionEnabled() != null ? b.distributionEnabled() : current == null || current.distributionEnabled(),
                b.distributionWeight() != null ? b.distributionWeight() : current == null ? 1 : current.distributionWeight(),
                current != null && current.compositionFrozen(),
                current == null ? null : current.publishedAt(),
                color(b.primaryColor(), current == null ? null : current.primaryColor()),
                color(b.secondaryColor(), current == null ? null : current.secondaryColor()),
                color(b.backgroundColor(), current == null ? null : current.backgroundColor()),
                closed,
                pick(b.openedImagePath(), current == null ? null : current.openedImagePath()),
                pick(b.completedImagePath(), current == null ? null : current.completedImagePath()),
                pick(b.backgroundImagePath(), current == null ? null : current.backgroundImagePath()));
    }

    private static TreasureRepository.Chest copy(TreasureRepository.Chest c, String status, boolean dist) {
        return new TreasureRepository.Chest(
                c.id(),
                c.slug(),
                c.title(),
                c.arabicTitle(),
                c.description(),
                c.coverImageUrl(),
                c.quranReference(),
                c.completionContent(),
                status,
                dist,
                c.distributionWeight(),
                c.compositionFrozen(),
                c.publishedAt(),
                c.primaryColor(),
                c.secondaryColor(),
                c.backgroundColor(),
                c.closedImagePath(),
                c.openedImagePath(),
                c.completedImagePath(),
                c.backgroundImagePath());
    }

    private TreasureRepository.Gift fromGift(UUID id, GiftBody b) {
        var current = id == null ? null : treasures.gift(id).orElse(null);
        TreasureRepository.Gift draft = new TreasureRepository.Gift(
                id,
                b.chestId() != null ? b.chestId() : current == null ? null : current.chestId(),
                req(b.title(), current == null ? null : current.title()),
                req(b.contentType(), current == null ? null : current.contentType()),
                b.content() != null ? b.content() : current == null ? null : current.content(),
                b.arabicContent() != null ? b.arabicContent() : current == null ? null : current.arabicContent(),
                b.translation() != null ? b.translation() : current == null ? null : current.translation(),
                b.source() != null ? b.source() : current == null ? null : current.source(),
                b.sourceReference() != null ? b.sourceReference() : current == null ? null : current.sourceReference(),
                b.sourceUrl() != null ? b.sourceUrl() : current == null ? null : current.sourceUrl(),
                b.pedagogicalOrder() == null ? (current == null ? 0 : current.pedagogicalOrder()) : b.pedagogicalOrder(),
                b.status() == null ? (current == null ? "draft" : current.status()) : b.status(),
                b.excerpt() != null ? b.excerpt() : current == null ? null : current.excerpt(),
                current == null ? "[]" : current.contentBlocksJson(),
                b.illustrationPath() != null ? b.illustrationPath() : current == null ? null : current.illustrationPath(),
                b.sourceVerified() != null ? b.sourceVerified() : current != null && current.sourceVerified());
        var normalized = blocks.normalize(b.contentBlocks(), draft);
        String content = blocks.flattenContent(normalized);
        if (content == null || content.isBlank()) throw new InvalidInputException("Le contenu principal est obligatoire");
        if ("published".equals(draft.status())) {
            blocks.requirePublishable(draft.contentType(), draft.source(), draft.sourceVerified(), normalized);
        }
        return new TreasureRepository.Gift(
                draft.id(),
                draft.chestId(),
                draft.title(),
                draft.contentType(),
                content,
                firstNonBlank(blocks.flatten(normalized, "arabic"), draft.arabicContent()),
                firstNonBlank(blocks.flatten(normalized, "translation"), draft.translation()),
                draft.source(),
                draft.sourceReference(),
                draft.sourceUrl(),
                draft.pedagogicalOrder(),
                draft.status(),
                draft.excerpt(),
                blocks.write(normalized),
                draft.illustrationPath(),
                draft.sourceVerified());
    }

    private static String color(String incoming, String fallback) {
        String value = incoming != null ? incoming : fallback;
        if (value == null || value.isBlank()) return null;
        if (!HEX.matcher(value.strip()).matches()) throw new InvalidInputException("Couleur HEX invalide");
        String hex = value.strip();
        return hex.startsWith("#") ? hex.toUpperCase() : ("#" + hex).toUpperCase();
    }

    private static String pick(String incoming, String fallback) {
        if (incoming != null) return incoming.isBlank() ? null : incoming;
        return fallback;
    }

    private static String first(String a, String b) {
        return a != null && !a.isBlank() ? a : b;
    }

    private static String firstNonBlank(String a, String b) {
        return a != null && !a.isBlank() ? a : b;
    }

    private static String req(String value, String fallback) {
        String v = value != null ? value : fallback;
        if (v == null || v.isBlank()) throw new InvalidInputException("Champ obligatoire manquant");
        return v;
    }
}
