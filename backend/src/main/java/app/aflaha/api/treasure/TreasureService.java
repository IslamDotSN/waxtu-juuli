package app.aflaha.api.treasure;

import app.aflaha.api.domain.Prayer;
import app.aflaha.api.domain.PrayerStatus;
import app.aflaha.api.prayer.PrayerLogRepository;
import app.aflaha.api.web.ForbiddenException;
import app.aflaha.api.web.InvalidInputException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TreasureService {

    public record Progress(int validatedDays, int cycleDays, boolean awaitingGift) {}

    public record GiftCard(
            UUID id,
            String title,
            String contentType,
            String content,
            String arabicContent,
            String translation,
            String source,
            String sourceReference,
            String sourceUrl,
            int pedagogicalOrder,
            boolean opened,
            boolean favorite,
            boolean locked,
            boolean read,
            String excerpt,
            List<Map<String, Object>> contentBlocks,
            String illustrationUrl) {}

    public record ChestCard(
            UUID id,
            String title,
            String arabicTitle,
            String description,
            String coverImageUrl,
            String quranReference,
            String completionContent,
            int owned,
            int total,
            boolean completed,
            String discoveredAt,
            List<GiftCard> gifts,
            String primaryColor,
            String secondaryColor,
            String backgroundColor,
            String closedImageUrl,
            String openedImageUrl,
            String completedImageUrl,
            String backgroundImageUrl,
            int unopened) {}

    public record Unopened(UUID giftId, UUID ownedId) {}

    public record Collection(Progress progress, List<Unopened> unopened, List<ChestCard> chests) {}

    private final TreasureRepository treasures;
    private final PrayerLogRepository logs;
    private final TreasureBlocks blocks;
    private final TreasureStorage storage;

    public TreasureService(
            TreasureRepository treasures, PrayerLogRepository logs, TreasureBlocks blocks, TreasureStorage storage) {
        this.treasures = treasures;
        this.logs = logs;
        this.blocks = blocks;
        this.storage = storage;
    }

    @Transactional
    public Collection load(UUID user, LocalDate today) {
        evaluate(user, today);
        return snapshot(user);
    }

    @Transactional
    public void evaluate(UUID user, LocalDate today) {
        treasures.lockUser(user);
        var settings = treasures.settings();

        TreeMap<LocalDate, Map<Prayer, PrayerStatus>> log = new TreeMap<>();
        for (var e : logs.findAll(user)) {
            log.computeIfAbsent(e.day(), k -> new EnumMap<>(Prayer.class)).put(e.prayer(), e.status());
        }
        LocalDate after = treasures.lastClosedEnd(user).orElse(null);
        var walk = TreasureCycle.walk(log, today, settings.cycleDays(), after);
        for (var closed : walk.newlyClosed()) {
            treasures.insertClosedCycle(user, closed.start(), closed.end(), closed.days());
        }
        treasures.upsertProgress(user, walk.currentStart(), walk.currentValidated());
        awardPending(user, settings);
    }

    @Transactional
    public GiftCard open(UUID user, UUID giftId) {
        treasures.ownedGift(user, giftId).orElseThrow(() -> new ForbiddenException("Cadeau introuvable"));
        treasures.open(user, giftId);
        return giftCard(user, treasures.gift(giftId).orElseThrow(), true);
    }

    @Transactional
    public void markRead(UUID user, UUID giftId) {
        var owned = treasures.ownedGift(user, giftId).orElseThrow(() -> new ForbiddenException("Cadeau introuvable"));
        if (owned.openedAt() == null) throw new InvalidInputException("Ouvre d'abord ce cadeau");
        treasures.markRead(user, giftId);
    }

    @Transactional
    public void favorite(UUID user, UUID giftId, boolean favorite) {
        treasures.ownedGift(user, giftId).orElseThrow(() -> new ForbiddenException("Cadeau introuvable"));
        treasures.favorite(user, giftId, favorite);
    }

    public ChestCard chest(UUID user, UUID chestId) {
        boolean discovered = treasures.ownedChests(user).stream().anyMatch(c -> c.chestId().equals(chestId));
        if (!discovered) throw new ForbiddenException("Coffret introuvable");
        return chestCard(user, treasures.chest(chestId).orElseThrow(), treasures.ownedChests(user).stream()
                .filter(c -> c.chestId().equals(chestId))
                .findFirst()
                .orElseThrow());
    }

    private void awardPending(UUID user, TreasureRepository.Settings settings) {
        if (!distributionOpen(settings)) return;
        var weights = parseWeights(settings.weightsJson());
        int awarded = 0;
        Integer limit = settings.awardBatchLimit();
        for (var cycle : treasures.awaiting(user)) {
            if (limit != null && awarded >= limit) return;
            var eligible = treasures.eligible(user);
            if (eligible.isEmpty()) return;
            var pick = TreasureDraw.pick(
                    eligible, weights, treasures.lastAwardedChest(user).orElse(null), ThreadLocalRandom.current());
            if (pick == null) return;
            treasures.award(user, pick.giftId(), cycle.id());
            awarded += 1;
        }
    }

    static boolean distributionOpen(TreasureRepository.Settings s) {
        if (!s.distributionEnabled()) return false;
        OffsetDateTime now = OffsetDateTime.now();
        if (s.suspendFrom() != null && !now.isBefore(s.suspendFrom())) {
            if (s.suspendUntil() == null || now.isBefore(s.suspendUntil())) return false;
        }
        return true;
    }

    private Collection snapshot(UUID user) {
        var settings = treasures.settings();
        var progress = treasures.inProgress(user);
        boolean awaiting = !treasures.awaiting(user).isEmpty();
        var ownedGifts = treasures.ownedGifts(user);
        List<Unopened> unopened = ownedGifts.stream()
                .filter(g -> g.openedAt() == null)
                .map(g -> new Unopened(g.giftId(), g.id()))
                .toList();
        List<ChestCard> chests = new ArrayList<>();
        for (var owned : treasures.ownedChests(user)) {
            treasures.chest(owned.chestId()).ifPresent(c -> chests.add(chestCard(user, c, owned)));
        }
        chests.sort((a, b) -> b.discoveredAt().compareTo(a.discoveredAt()));
        return new Collection(
                new Progress(
                        progress.map(TreasureRepository.Cycle::validatedDays).orElse(0),
                        settings.cycleDays(),
                        awaiting || !unopened.isEmpty()),
                unopened,
                chests);
    }

    private ChestCard chestCard(UUID user, TreasureRepository.Chest chest, TreasureRepository.OwnedChest owned) {
        var ownedIds = treasures.ownedGifts(user).stream()
                .filter(g -> g.chestId().equals(chest.id()))
                .toList();
        var gifts = treasures.giftsOf(chest.id()).stream()
                .filter(g -> "published".equals(g.status()) || ownedIds.stream().anyMatch(o -> o.giftId().equals(g.id())))
                .toList();
        boolean completed = owned.completedAt() != null;
        List<GiftCard> cards = new ArrayList<>();
        int unopened = 0;
        for (var gift : gifts) {
            var mine = ownedIds.stream().filter(o -> o.giftId().equals(gift.id())).findFirst();
            if (mine.isPresent()) {
                if (mine.get().openedAt() == null) unopened += 1;
                cards.add(giftCard(user, gift, mine.get().openedAt() != null));
            } else {
                cards.add(lockedCard(gift));
            }
        }
        String closed = firstUrl(chest.closedImagePath(), chest.coverImageUrl());
        return new ChestCard(
                chest.id(),
                chest.title(),
                chest.arabicTitle(),
                chest.description(),
                closed,
                chest.quranReference(),
                completed ? chest.completionContent() : null,
                ownedIds.size(),
                gifts.size(),
                completed,
                owned.discoveredAt().toString(),
                cards,
                chest.primaryColor(),
                chest.secondaryColor(),
                chest.backgroundColor(),
                closed,
                storage.resolve(chest.openedImagePath()),
                storage.resolve(chest.completedImagePath()),
                storage.resolve(chest.backgroundImagePath()),
                unopened);
    }

    private GiftCard lockedCard(TreasureRepository.Gift gift) {
        return new GiftCard(
                gift.id(),
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                gift.pedagogicalOrder(),
                false,
                false,
                true,
                false,
                null,
                null,
                null);
    }

    private GiftCard giftCard(UUID user, TreasureRepository.Gift gift, boolean opened) {
        var owned = treasures.ownedGift(user, gift.id()).orElseThrow();
        boolean read = owned.readAt() != null;
        if (!opened) {
            return new GiftCard(
                    gift.id(),
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    gift.pedagogicalOrder(),
                    false,
                    owned.favorite(),
                    false,
                    false,
                    null,
                    null,
                    null);
        }
        var parsed = giftBlocks(gift);
        return new GiftCard(
                gift.id(),
                gift.title(),
                gift.contentType(),
                gift.content(),
                gift.arabicContent(),
                gift.translation(),
                gift.source(),
                gift.sourceReference(),
                gift.sourceUrl(),
                gift.pedagogicalOrder(),
                true,
                owned.favorite(),
                false,
                read,
                gift.excerpt(),
                parsed,
                storage.resolve(gift.illustrationPath()));
    }

    static TreasureDraw.Weights parseWeights(String json) {
        var d = TreasureDraw.Weights.defaults();
        if (json == null || json.isBlank()) return d;
        return new TreasureDraw.Weights(
                num(json, "sameChestPenalty", d.sameChestPenalty()),
                num(json, "newChestBonus", d.newChestBonus()),
                num(json, "continueChestBonus", d.continueChestBonus()),
                num(json, "almostCompleteBonus", d.almostCompleteBonus()),
                (int) num(json, "almostCompleteRemaining", d.almostCompleteRemaining()));
    }

    private static double num(String json, String key, double fallback) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*([0-9.]+)").matcher(json);
        return m.find() ? Double.parseDouble(m.group(1)) : fallback;
    }

    public TreasureRepository.Gift requireOwnedOpened(UUID user, UUID giftId) {
        var owned = treasures.ownedGift(user, giftId).orElseThrow(() -> new ForbiddenException("Cadeau introuvable"));
        if (owned.openedAt() == null) throw new InvalidInputException("Ouvre d'abord ce cadeau");
        return treasures.gift(giftId).orElseThrow();
    }

    public Map<String, Object> reading(UUID user, UUID giftId) {
        var gift = requireOwnedOpened(user, giftId);
        var chest = treasures.chest(gift.chestId()).orElseThrow();
        var owned = treasures.ownedGift(user, giftId).orElseThrow();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", gift.id());
        body.put("title", gift.title());
        body.put("contentType", gift.contentType());
        body.put("content", gift.content());
        body.put("arabicContent", gift.arabicContent());
        body.put("translation", gift.translation());
        body.put("source", gift.source());
        body.put("sourceReference", gift.sourceReference());
        body.put("sourceUrl", gift.sourceUrl());
        body.put("favorite", owned.favorite());
        body.put("read", owned.readAt() != null);
        body.put("excerpt", gift.excerpt());
        body.put("contentBlocks", giftBlocks(gift));
        body.put("illustrationUrl", storage.resolve(gift.illustrationPath()));
        body.put("chestId", chest.id());
        body.put("chestTitle", chest.title());
        body.put("chestDescription", chest.description());
        return body;
    }

    List<Map<String, Object>> giftBlocks(TreasureRepository.Gift gift) {
        var parsed = blocks.parse(gift.contentBlocksJson());
        return parsed.isEmpty() ? blocks.fromLegacy(gift) : parsed;
    }

    private String firstUrl(String path, String fallback) {
        String resolved = storage.resolve(path);
        return resolved != null ? resolved : storage.resolve(fallback);
    }
}
