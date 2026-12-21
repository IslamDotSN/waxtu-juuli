package app.aflaha.api.domain;

import app.aflaha.api.web.InvalidInputException;
import java.util.Arrays;

/** Ce que la personne a indiqué pour une prière. */
public enum PrayerStatus {
    ON_TIME, LATE, MISSED, EXCUSED;

    public String id() {
        return name().toLowerCase();
    }

    /** Prière accomplie, à l'heure ou en retard. */
    public boolean done() {
        return this == ON_TIME || this == LATE;
    }

    public static PrayerStatus parse(String id) {
        return Arrays.stream(values())
                .filter(s -> s.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new InvalidInputException("Statut inconnu : " + id));
    }
}
