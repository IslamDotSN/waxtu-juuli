package app.aflaha.api.treasure;

import app.aflaha.api.web.InvalidInputException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Blocs éditoriaux d'un cadeau : validation et dérivation des champs hérités. */
@Component
public class TreasureBlocks {

    public static final Set<String> TYPES = Set.of(
            "heading",
            "paragraph",
            "quran_verse",
            "hadith",
            "dua",
            "reflection",
            "practical_action",
            "image");

    private static final Set<String> RELIGIOUS_GIFTS = Set.of("quran", "hadith", "dua");
    private static final Set<String> RELIGIOUS_BLOCKS = Set.of("quran_verse", "hadith", "dua");
    private static final TypeReference<List<Map<String, Object>>> BLOCKS = new TypeReference<>() {};

    private final JsonMapper json;

    public TreasureBlocks(JsonMapper json) {
        this.json = json;
    }

    public List<Map<String, Object>> parse(String raw) {
        if (raw == null || raw.isBlank() || "null".equals(raw)) return List.of();
        try {
            List<Map<String, Object>> blocks = json.readValue(raw, BLOCKS);
            return blocks == null ? List.of() : blocks;
        } catch (Exception e) {
            throw new InvalidInputException("Blocs de contenu illisibles");
        }
    }

    public String write(List<Map<String, Object>> blocks) {
        try {
            return json.writeValueAsString(blocks == null ? List.of() : blocks);
        } catch (Exception e) {
            throw new InvalidInputException("Blocs de contenu illisibles");
        }
    }

    public List<Map<String, Object>> normalize(List<Map<String, Object>> incoming, TreasureRepository.Gift fallback) {
        List<Map<String, Object>> source = incoming;
        if (source == null || source.isEmpty()) {
            source = fromLegacy(fallback);
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> raw : source) {
            if (raw == null) throw new InvalidInputException("Bloc de contenu manquant");
            String type = text(raw.get("type"));
            if (type == null || !TYPES.contains(type)) {
                throw new InvalidInputException("Type de bloc inconnu");
            }
            Map<String, Object> block = new LinkedHashMap<>();
            block.put("type", type);
            put(block, "text", raw.get("text"));
            put(block, "arabic", raw.get("arabic"));
            put(block, "translation", raw.get("translation"));
            put(block, "source", raw.get("source"));
            put(block, "sourceReference", raw.get("sourceReference"));
            put(block, "imagePath", raw.get("imagePath"));
            if ("image".equals(type) && text(block.get("imagePath")) == null) {
                throw new InvalidInputException("Un bloc image doit indiquer une illustration");
            }
            if (!"image".equals(type) && text(block.get("text")) == null && text(block.get("arabic")) == null) {
                throw new InvalidInputException("Un bloc de texte ne peut pas être vide");
            }
            out.add(block);
        }
        if (out.isEmpty()) throw new InvalidInputException("Ajoute au moins un bloc de contenu");
        return out;
    }

    public List<Map<String, Object>> fromLegacy(TreasureRepository.Gift gift) {
        if (gift == null || gift.content() == null || gift.content().isBlank()) return List.of();
        Map<String, Object> block = new LinkedHashMap<>();
        block.put(
                "type",
                switch (gift.contentType() == null ? "" : gift.contentType()) {
                    case "quran" -> "quran_verse";
                    case "hadith" -> "hadith";
                    case "dua" -> "dua";
                    default -> "paragraph";
                });
        put(block, "text", gift.content());
        put(block, "arabic", gift.arabicContent());
        put(block, "translation", gift.translation());
        put(block, "source", gift.source());
        put(block, "sourceReference", gift.sourceReference());
        return List.of(block);
    }

    public void requirePublishable(String contentType, String source, boolean sourceVerified, List<Map<String, Object>> blocks) {
        boolean religious = RELIGIOUS_GIFTS.contains(contentType)
                || blocks.stream().anyMatch(b -> RELIGIOUS_BLOCKS.contains(text(b.get("type"))));
        if (!religious) return;
        if (!sourceVerified) {
            throw new InvalidInputException("Vérifie la source avant de publier une citation religieuse");
        }
        boolean hasSource = source != null && !source.isBlank()
                || blocks.stream().anyMatch(b -> text(b.get("source")) != null || text(b.get("sourceReference")) != null);
        if (!hasSource) {
            throw new InvalidInputException("Indique une source avant de publier une citation religieuse");
        }
    }

    public String flatten(List<Map<String, Object>> blocks, String field) {
        List<String> parts = new ArrayList<>();
        for (Map<String, Object> block : blocks) {
            String value = text(block.get(field));
            if (value != null) parts.add(value);
        }
        return parts.isEmpty() ? null : String.join("\n\n", parts);
    }

    public String flattenContent(List<Map<String, Object>> blocks) {
        String content = flatten(blocks, "text");
        if (content != null) return content;
        return flatten(blocks, "arabic");
    }

    private static void put(Map<String, Object> block, String key, Object value) {
        String text = text(value);
        if (text != null) block.put(key, text);
    }

    static String text(Object value) {
        if (value == null) return null;
        String s = String.valueOf(value).strip();
        return s.isEmpty() || "null".equals(s) ? null : s;
    }
}
