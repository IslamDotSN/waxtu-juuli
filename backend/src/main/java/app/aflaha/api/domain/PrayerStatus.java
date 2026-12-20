package app.aflaha.api.domain;

import app.aflaha.api.web.InvalidInputException;
import java.util.Arrays;

/** Ce que la personne a indiqué pour une prière. */
public enum PrayerStatus {
    ON_TIME, LATE, MISSED;

    public String id() {
        return name().toLowerCase();
    }

    public boolean done() {
        return this != MISSED;
    }

    public static PrayerStatus parse(String id) {
        return Arrays.stream(values())
                .filter(s -> s.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new InvalidInputException("Statut inconnu : " + id));
    }
}
