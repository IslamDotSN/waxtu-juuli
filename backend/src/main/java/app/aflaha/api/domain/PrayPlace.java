package app.aflaha.api.domain;

import app.aflaha.api.web.InvalidInputException;
import java.util.Arrays;

/** Où la prière a été faite. GROUP : en groupe ailleurs qu'à la mosquée. */
public enum PrayPlace {
    MOSQUE, GROUP, ALONE;

    public String id() {
        return name().toLowerCase();
    }

    public static PrayPlace parse(String id) {
        return Arrays.stream(values())
                .filter(p -> p.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new InvalidInputException("Lieu inconnu : " + id));
    }
}
