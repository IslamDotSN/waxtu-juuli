package app.aflaha.api.treasure;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class TreasureRepository {

    public record Settings(
            boolean distributionEnabled,
            int cycleDays,
            OffsetDateTime suspendFrom,
            OffsetDateTime suspendUntil,
            String weightsJson,
            Integer awardBatchLimit) {}

    public record Cycle(
            UUID id, UUID userId, LocalDate startDay, LocalDate endDay, int validatedDays, String status) {}

    public record Chest(
            UUID id,
            String slug,
            String title,
            String arabicTitle,
            String description,
            String coverImageUrl,
            String quranReference,
            String completionContent,
            String status,
            boolean distributionEnabled,
            double distributionWeight,
            boolean compositionFrozen,
            OffsetDateTime publishedAt,
            String primaryColor,
            String secondaryColor,
            String backgroundColor,
            String closedImagePath,
            String openedImagePath,
            String completedImagePath,
            String backgroundImagePath) {}

    public record Gift(
            UUID id,
            UUID chestId,
            String title,
            String contentType,
            String content,
            String arabicContent,
            String translation,
            String source,
            String sourceReference,
            String sourceUrl,
            int pedagogicalOrder,
            String status,
            String excerpt,
            String contentBlocksJson,
            String illustrationPath,
            boolean sourceVerified) {}

    public record OwnedGift(
            UUID id,
            UUID giftId,
            UUID chestId,
            OffsetDateTime awardedAt,
            OffsetDateTime openedAt,
            OffsetDateTime readAt,
            boolean favorite) {}

    public record OwnedChest(UUID chestId, OffsetDateTime discoveredAt, OffsetDateTime completedAt) {}

    private final JdbcClient jdbc;

    public TreasureRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void lockUser(UUID user) {
        jdbc.sql("select id from app_user where id = :id for update").param("id", user).query(UUID.class).single();
    }

    public Settings settings() {
        return jdbc.sql("""
                select distribution_enabled, cycle_days, suspend_from, suspend_until, weights::text,
                       award_batch_limit
                from treasure_settings where id = 1
                """)
                .query((rs, i) -> new Settings(
                        rs.getBoolean("distribution_enabled"),
                        rs.getInt("cycle_days"),
                        rs.getObject("suspend_from", OffsetDateTime.class),
                        rs.getObject("suspend_until", OffsetDateTime.class),
                        rs.getString("weights"),
                        rs.getObject("award_batch_limit", Integer.class)))
                .single();
    }

    public void updateSettings(Settings s) {
        jdbc.sql("""
                update treasure_settings set
                  distribution_enabled = :dist, cycle_days = :days,
                  suspend_from = :from, suspend_until = :until, weights = :weights::jsonb,
                  award_batch_limit = :limit, updated_at = now()
                where id = 1
                """)
                .param("dist", s.distributionEnabled())
                .param("days", s.cycleDays())
                .param("from", s.suspendFrom())
                .param("until", s.suspendUntil())
                .param("weights", s.weightsJson())
                .param("limit", s.awardBatchLimit())
                .update();
    }

    public Optional<LocalDate> lastClosedEnd(UUID user) {
        return jdbc.sql("""
                select max(end_day) from treasure_reward_cycle
                where user_id = :user and status in ('awaiting_award', 'awarded')
                """)
                .param("user", user)
                .query(LocalDate.class)
                .optional();
    }

    public void insertClosedCycle(UUID user, LocalDate start, LocalDate end, int days) {
        jdbc.sql("""
                insert into treasure_reward_cycle (user_id, start_day, end_day, validated_days, status, completed_at)
                values (:user, :start, :end, :days, 'awaiting_award', now())
                """)
                .param("user", user)
                .param("start", start)
                .param("end", end)
                .param("days", days)
                .update();
    }

    public void upsertProgress(UUID user, LocalDate start, int validated) {
        if (start == null) {
            jdbc.sql("delete from treasure_reward_cycle where user_id = :user and status = 'in_progress'")
                    .param("user", user)
                    .update();
            return;
        }
        int updated = jdbc.sql("""
                update treasure_reward_cycle
                set start_day = :start, validated_days = :validated, end_day = null
                where user_id = :user and status = 'in_progress'
                """)
                .param("user", user)
                .param("start", start)
                .param("validated", validated)
                .update();
        if (updated == 0) {
            jdbc.sql("""
                    insert into treasure_reward_cycle (user_id, start_day, validated_days, status)
                    values (:user, :start, :validated, 'in_progress')
                    """)
                    .param("user", user)
                    .param("start", start)
                    .param("validated", validated)
                    .update();
        }
    }

    public List<Cycle> awaiting(UUID user) {
        return jdbc.sql("""
                select id, user_id, start_day, end_day, validated_days, status
                from treasure_reward_cycle
                where user_id = :user and status = 'awaiting_award'
                order by end_day
                """)
                .param("user", user)
                .query((rs, i) -> new Cycle(
                        rs.getObject("id", UUID.class),
                        rs.getObject("user_id", UUID.class),
                        rs.getObject("start_day", LocalDate.class),
                        rs.getObject("end_day", LocalDate.class),
                        rs.getInt("validated_days"),
                        rs.getString("status")))
                .list();
    }

    public Optional<Cycle> inProgress(UUID user) {
        return jdbc.sql("""
                select id, user_id, start_day, end_day, validated_days, status
                from treasure_reward_cycle where user_id = :user and status = 'in_progress'
                """)
                .param("user", user)
                .query((rs, i) -> new Cycle(
                        rs.getObject("id", UUID.class),
                        rs.getObject("user_id", UUID.class),
                        rs.getObject("start_day", LocalDate.class),
                        rs.getObject("end_day", LocalDate.class),
                        rs.getInt("validated_days"),
                        rs.getString("status")))
                .optional();
    }

    public void markAwarded(UUID cycleId) {
        jdbc.sql("update treasure_reward_cycle set status = 'awarded', awarded_at = now() where id = :id")
                .param("id", cycleId)
                .update();
    }

    public List<TreasureDraw.Candidate> eligible(UUID user) {
        return jdbc.sql("""
                select g.id as gift_id, c.id as chest_id, c.distribution_weight,
                       exists(select 1 from user_treasure_chest uc where uc.user_id = :user and uc.chest_id = c.id) as discovered,
                       (select count(*) from treasure_gift g2
                          where g2.chest_id = c.id and g2.status = 'published'
                            and not exists (select 1 from user_treasure_gift ug where ug.user_id = :user and ug.gift_id = g2.id)
                       ) as remaining,
                       (select count(*) from treasure_gift g3 where g3.chest_id = c.id and g3.status = 'published') as total
                from treasure_gift g
                join treasure_chest c on c.id = g.chest_id
                where c.status = 'published' and c.distribution_enabled
                  and g.status = 'published'
                  and not exists (select 1 from user_treasure_gift ug where ug.user_id = :user and ug.gift_id = g.id)
                  and not exists (
                    select 1 from user_treasure_chest uc
                    where uc.user_id = :user and uc.chest_id = c.id and uc.completed_at is not null)
                """)
                .param("user", user)
                .query((rs, i) -> new TreasureDraw.Candidate(
                        rs.getObject("gift_id", UUID.class),
                        rs.getObject("chest_id", UUID.class),
                        rs.getDouble("distribution_weight"),
                        rs.getBoolean("discovered"),
                        rs.getInt("remaining"),
                        rs.getInt("total")))
                .list();
    }

    public Optional<UUID> lastAwardedChest(UUID user) {
        return jdbc.sql("""
                select g.chest_id from user_treasure_gift ug
                join treasure_gift g on g.id = ug.gift_id
                where ug.user_id = :user
                order by ug.awarded_at desc limit 1
                """)
                .param("user", user)
                .query(UUID.class)
                .optional();
    }

    public void award(UUID user, UUID giftId, UUID cycleId) {
        jdbc.sql("""
                insert into user_treasure_gift (user_id, gift_id, reward_cycle_id)
                values (:user, :gift, :cycle)
                """)
                .param("user", user)
                .param("gift", giftId)
                .param("cycle", cycleId)
                .update();
        UUID chestId = gift(giftId).orElseThrow().chestId();
        jdbc.sql("""
                insert into user_treasure_chest (user_id, chest_id) values (:user, :chest)
                on conflict do nothing
                """)
                .param("user", user)
                .param("chest", chestId)
                .update();
        jdbc.sql("update treasure_chest set composition_frozen = true, updated_at = now() where id = :id")
                .param("id", chestId)
                .update();
        int remaining = jdbc.sql("""
                select count(*) from treasure_gift g
                where g.chest_id = :chest and g.status = 'published'
                  and not exists (select 1 from user_treasure_gift ug where ug.user_id = :user and ug.gift_id = g.id)
                """)
                .param("chest", chestId)
                .param("user", user)
                .query(Integer.class)
                .single();
        if (remaining == 0) {
            jdbc.sql("""
                    update user_treasure_chest set completed_at = now()
                    where user_id = :user and chest_id = :chest and completed_at is null
                    """)
                    .param("user", user)
                    .param("chest", chestId)
                    .update();
        }
        markAwarded(cycleId);
    }

    public Optional<Gift> gift(UUID id) {
        return jdbc.sql("select * from treasure_gift where id = :id")
                .param("id", id)
                .query(this::mapGift)
                .optional();
    }

    public Optional<Chest> chest(UUID id) {
        return jdbc.sql("select * from treasure_chest where id = :id")
                .param("id", id)
                .query(this::mapChest)
                .optional();
    }

    public List<OwnedGift> ownedGifts(UUID user) {
        return jdbc.sql("""
                select ug.id, ug.gift_id, g.chest_id, ug.awarded_at, ug.opened_at, ug.read_at, ug.is_favorite
                from user_treasure_gift ug join treasure_gift g on g.id = ug.gift_id
                where ug.user_id = :user order by ug.awarded_at
                """)
                .param("user", user)
                .query((rs, i) -> new OwnedGift(
                        rs.getObject("id", UUID.class),
                        rs.getObject("gift_id", UUID.class),
                        rs.getObject("chest_id", UUID.class),
                        rs.getObject("awarded_at", OffsetDateTime.class),
                        rs.getObject("opened_at", OffsetDateTime.class),
                        rs.getObject("read_at", OffsetDateTime.class),
                        rs.getBoolean("is_favorite")))
                .list();
    }

    public List<OwnedChest> ownedChests(UUID user) {
        return jdbc.sql("select chest_id, discovered_at, completed_at from user_treasure_chest where user_id = :user")
                .param("user", user)
                .query((rs, i) -> new OwnedChest(
                        rs.getObject("chest_id", UUID.class),
                        rs.getObject("discovered_at", OffsetDateTime.class),
                        rs.getObject("completed_at", OffsetDateTime.class)))
                .list();
    }

    public Optional<OwnedGift> ownedGift(UUID user, UUID giftId) {
        return ownedGifts(user).stream().filter(g -> g.giftId().equals(giftId)).findFirst();
    }

    public void open(UUID user, UUID giftId) {
        jdbc.sql("""
                update user_treasure_gift set opened_at = coalesce(opened_at, now())
                where user_id = :user and gift_id = :gift
                """)
                .param("user", user)
                .param("gift", giftId)
                .update();
    }

    public void markRead(UUID user, UUID giftId) {
        jdbc.sql("""
                update user_treasure_gift set read_at = coalesce(read_at, now())
                where user_id = :user and gift_id = :gift and opened_at is not null
                """)
                .param("user", user)
                .param("gift", giftId)
                .update();
    }

    public void favorite(UUID user, UUID giftId, boolean favorite) {
        jdbc.sql("update user_treasure_gift set is_favorite = :fav where user_id = :user and gift_id = :gift")
                .param("fav", favorite)
                .param("user", user)
                .param("gift", giftId)
                .update();
    }

    public List<Gift> giftsOf(UUID chestId) {
        return jdbc.sql("select * from treasure_gift where chest_id = :id order by pedagogical_order, created_at")
                .param("id", chestId)
                .query(this::mapGift)
                .list();
    }

    public List<Chest> allChests() {
        return jdbc.sql("select * from treasure_chest order by created_at desc").query(this::mapChest).list();
    }

    public List<Gift> allGifts() {
        return jdbc.sql("select * from treasure_gift order by created_at desc").query(this::mapGift).list();
    }

    public UUID insertChest(Chest c) {
        return jdbc.sql("""
                insert into treasure_chest (slug, title, arabic_title, description, cover_image_url, quran_reference,
                  completion_content, status, distribution_enabled, distribution_weight, published_at,
                  primary_color, secondary_color, background_color, closed_image_path, opened_image_path,
                  completed_image_path, background_image_path)
                values (:slug, :title, :arabic, :description, :cover, :quran, :completion, :status, :dist, :weight,
                  case when :status = 'published' then now() else null end,
                  :primary, :secondary, :background, :closed, :opened, :completed, :bgImage)
                returning id
                """)
                .param("slug", c.slug())
                .param("title", c.title())
                .param("arabic", c.arabicTitle())
                .param("description", c.description())
                .param("cover", c.coverImageUrl())
                .param("quran", c.quranReference())
                .param("completion", c.completionContent())
                .param("status", c.status())
                .param("dist", c.distributionEnabled())
                .param("weight", c.distributionWeight())
                .param("primary", c.primaryColor())
                .param("secondary", c.secondaryColor())
                .param("background", c.backgroundColor())
                .param("closed", c.closedImagePath())
                .param("opened", c.openedImagePath())
                .param("completed", c.completedImagePath())
                .param("bgImage", c.backgroundImagePath())
                .query(UUID.class)
                .single();
    }

    public void updateChest(Chest c) {
        jdbc.sql("""
                update treasure_chest set slug = :slug, title = :title, arabic_title = :arabic, description = :description,
                  cover_image_url = :cover, quran_reference = :quran, completion_content = :completion, status = :status,
                  distribution_enabled = :dist, distribution_weight = :weight, updated_at = now(),
                  published_at = case when :status = 'published' then coalesce(published_at, now()) else published_at end,
                  primary_color = :primary, secondary_color = :secondary, background_color = :background,
                  closed_image_path = :closed, opened_image_path = :opened, completed_image_path = :completed,
                  background_image_path = :bgImage
                where id = :id
                """)
                .param("id", c.id())
                .param("slug", c.slug())
                .param("title", c.title())
                .param("arabic", c.arabicTitle())
                .param("description", c.description())
                .param("cover", c.coverImageUrl())
                .param("quran", c.quranReference())
                .param("completion", c.completionContent())
                .param("status", c.status())
                .param("dist", c.distributionEnabled())
                .param("weight", c.distributionWeight())
                .param("primary", c.primaryColor())
                .param("secondary", c.secondaryColor())
                .param("background", c.backgroundColor())
                .param("closed", c.closedImagePath())
                .param("opened", c.openedImagePath())
                .param("completed", c.completedImagePath())
                .param("bgImage", c.backgroundImagePath())
                .update();
    }

    public Map<String, Object> chestStats(UUID chestId) {
        return jdbc.sql("""
                select
                  (select count(*) from treasure_gift where chest_id = :id) as gifts,
                  (select count(*) from treasure_gift where chest_id = :id and status = 'published') as published_gifts,
                  (select count(*) from user_treasure_chest where chest_id = :id) as discovered,
                  (select count(*) from user_treasure_chest where chest_id = :id and completed_at is not null) as completed,
                  (select count(*) from user_treasure_gift ug join treasure_gift g on g.id = ug.gift_id where g.chest_id = :id) as awarded
                """)
                .param("id", chestId)
                .query()
                .singleRow();
    }

    public boolean chestUsed(UUID chestId) {
        return jdbc.sql("""
                select exists(select 1 from user_treasure_gift ug join treasure_gift g on g.id = ug.gift_id where g.chest_id = :id)
                """)
                .param("id", chestId)
                .query(Boolean.class)
                .single();
    }

    public void deleteChest(UUID id) {
        jdbc.sql("delete from treasure_gift where chest_id = :id").param("id", id).update();
        jdbc.sql("delete from treasure_chest where id = :id").param("id", id).update();
    }

    public UUID insertGift(Gift g) {
        return jdbc.sql("""
                insert into treasure_gift (chest_id, title, content_type, content, arabic_content, translation,
                  source, source_reference, source_url, pedagogical_order, status, excerpt, content_blocks,
                  illustration_path, source_verified)
                values (:chest, :title, :type, :content, :arabic, :translation, :source, :ref, :url, :ord, :status,
                  :excerpt, :blocks::jsonb, :illustration, :verified)
                returning id
                """)
                .param("chest", g.chestId())
                .param("title", g.title())
                .param("type", g.contentType())
                .param("content", g.content())
                .param("arabic", g.arabicContent())
                .param("translation", g.translation())
                .param("source", g.source())
                .param("ref", g.sourceReference())
                .param("url", g.sourceUrl())
                .param("ord", g.pedagogicalOrder())
                .param("status", g.status())
                .param("excerpt", g.excerpt())
                .param("blocks", g.contentBlocksJson() == null ? "[]" : g.contentBlocksJson())
                .param("illustration", g.illustrationPath())
                .param("verified", g.sourceVerified())
                .query(UUID.class)
                .single();
    }

    public void updateGift(Gift g) {
        jdbc.sql("""
                update treasure_gift set chest_id = :chest, title = :title, content_type = :type, content = :content,
                  arabic_content = :arabic, translation = :translation, source = :source, source_reference = :ref,
                  source_url = :url, pedagogical_order = :ord, status = :status, excerpt = :excerpt,
                  content_blocks = :blocks::jsonb, illustration_path = :illustration, source_verified = :verified,
                  updated_at = now()
                where id = :id
                """)
                .param("id", g.id())
                .param("chest", g.chestId())
                .param("title", g.title())
                .param("type", g.contentType())
                .param("content", g.content())
                .param("arabic", g.arabicContent())
                .param("translation", g.translation())
                .param("source", g.source())
                .param("ref", g.sourceReference())
                .param("url", g.sourceUrl())
                .param("ord", g.pedagogicalOrder())
                .param("status", g.status())
                .param("excerpt", g.excerpt())
                .param("blocks", g.contentBlocksJson() == null ? "[]" : g.contentBlocksJson())
                .param("illustration", g.illustrationPath())
                .param("verified", g.sourceVerified())
                .update();
    }

    public void deleteGift(UUID id) {
        jdbc.sql("delete from treasure_gift where id = :id").param("id", id).update();
    }

    public boolean giftUsed(UUID giftId) {
        return jdbc.sql("select exists(select 1 from user_treasure_gift where gift_id = :id)")
                .param("id", giftId)
                .query(Boolean.class)
                .single();
    }

    public void audit(UUID admin, String action, String entityType, String entityId, String changesJson) {
        jdbc.sql("""
                insert into treasure_audit (admin_id, action, entity_type, entity_id, changes)
                values (:admin, :action, :type, :entity, :changes::jsonb)
                """)
                .param("admin", admin)
                .param("action", action)
                .param("type", entityType)
                .param("entity", entityId)
                .param("changes", changesJson == null ? "{}" : changesJson)
                .update();
    }

    public List<Map<String, Object>> auditLog() {
        return jdbc.sql("""
                select id, admin_id, action, entity_type, entity_id, changes::text as changes, created_at
                from treasure_audit order by created_at desc limit 200
                """)
                .query()
                .listOfRows();
    }

    public Map<String, Object> dashboard() {
        return jdbc.sql("""
                select
                  (select count(*) from treasure_chest) as chests,
                  (select count(*) from treasure_chest where status = 'published') as published_chests,
                  (select count(*) from treasure_gift where status = 'published') as published_gifts,
                  (select count(*) from user_treasure_gift) as awarded,
                  (select count(*) from user_treasure_chest) as discovered,
                  (select count(*) from user_treasure_chest where completed_at is not null) as completed,
                  (select count(*) from user_treasure_gift where awarded_at::date = current_date) as awarded_today
                """)
                .query()
                .singleRow();
    }

    public List<Map<String, Object>> awardHistory() {
        return jdbc.sql("""
                select ug.id, ug.user_id, ug.gift_id, g.title as gift_title, g.chest_id, c.title as chest_title,
                       ug.awarded_at, ug.opened_at, ug.read_at
                from user_treasure_gift ug
                join treasure_gift g on g.id = ug.gift_id
                join treasure_chest c on c.id = g.chest_id
                order by ug.awarded_at desc limit 200
                """)
                .query()
                .listOfRows();
    }

    private Chest mapChest(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Chest(
                rs.getObject("id", UUID.class),
                rs.getString("slug"),
                rs.getString("title"),
                rs.getString("arabic_title"),
                rs.getString("description"),
                rs.getString("cover_image_url"),
                rs.getString("quran_reference"),
                rs.getString("completion_content"),
                rs.getString("status"),
                rs.getBoolean("distribution_enabled"),
                rs.getDouble("distribution_weight"),
                rs.getBoolean("composition_frozen"),
                rs.getObject("published_at", OffsetDateTime.class),
                rs.getString("primary_color"),
                rs.getString("secondary_color"),
                rs.getString("background_color"),
                rs.getString("closed_image_path"),
                rs.getString("opened_image_path"),
                rs.getString("completed_image_path"),
                rs.getString("background_image_path"));
    }

    private Gift mapGift(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Gift(
                rs.getObject("id", UUID.class),
                rs.getObject("chest_id", UUID.class),
                rs.getString("title"),
                rs.getString("content_type"),
                rs.getString("content"),
                rs.getString("arabic_content"),
                rs.getString("translation"),
                rs.getString("source"),
                rs.getString("source_reference"),
                rs.getString("source_url"),
                rs.getInt("pedagogical_order"),
                rs.getString("status"),
                rs.getString("excerpt"),
                rs.getString("content_blocks"),
                rs.getString("illustration_path"),
                rs.getBoolean("source_verified"));
    }
}
