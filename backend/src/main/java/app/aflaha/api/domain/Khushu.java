package app.aflaha.api.domain;

import app.aflaha.api.web.InvalidInputException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Khushu d'une prière : trois notes de 1 à 5, ou « unsure » quand la personne ne se souvient plus.
 * En JSON : {"start":4,"middle":3,"end":5} ou "unsure".
 */
public sealed interface Khushu {

    String UNSURE = "unsure";

    record Score(int start, int middle, int end) implements Khushu {
        public Score {
            for (int v : new int[] {start, middle, end}) {
                if (v < 1 || v > 5) throw new InvalidInputException("Note de khushu entre 1 et 5 attendue");
            }
        }
    }

    record Unsure() implements Khushu {}

    /** Valeur JSON renvoyée à l'app. */
    default Object toJson() {
        if (this instanceof Score s) {
            Map<String, Integer> m = new LinkedHashMap<>();
            m.put("start", s.start());
            m.put("middle", s.middle());
            m.put("end", s.end());
            return m;
        }
        return UNSURE;
    }

    /** Lit la valeur JSON envoyée par l'app (déjà décodée en Map ou String). Null reste null. */
    static Khushu fromJson(Object value) {
        if (value == null) return null;
        if (UNSURE.equals(value)) return new Unsure();
        if (value instanceof Map<?, ?> m) {
            return new Score(note(m.get("start")), note(m.get("middle")), note(m.get("end")));
        }
        throw new InvalidInputException("Khushu invalide");
    }

    private static int note(Object v) {
        if (v instanceof Number n && n.doubleValue() == Math.rint(n.doubleValue())) return n.intValue();
        throw new InvalidInputException("Note de khushu entre 1 et 5 attendue");
    }
}
