package app.aflaha.api.domain;

import app.aflaha.api.web.InvalidInputException;
import java.util.Arrays;

/** Les cinq prières, avec les identifiants utilisés par l'app. */
public enum Prayer {
    FADJR, TISBAR, TAKUSSAN, TIMIS, GUEWE;

    public String id() {
        return name().toLowerCase();
    }

    public static Prayer parse(String id) {
        return Arrays.stream(values())
                .filter(p -> p.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new InvalidInputException("Prière inconnue : " + id));
    }
}
