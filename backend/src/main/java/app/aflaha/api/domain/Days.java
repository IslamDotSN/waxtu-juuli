package app.aflaha.api.domain;

import app.aflaha.api.web.InvalidInputException;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;

/** Jours au format AAAA-MM-JJ, tels que le téléphone les calcule dans son fuseau. */
public final class Days {

    /** Rien d'utile avant cette date : l'app n'existait pas. */
    static final LocalDate EARLIEST = LocalDate.of(2020, 1, 1);

    private Days() {}

    /**
     * Lit une clé de jour. On refuse les jours trop loin dans le futur ; un jour d'avance sur l'heure du serveur
     * reste possible à cause des fuseaux.
     */
    public static LocalDate parse(String key) {
        LocalDate day;
        try {
            day = LocalDate.parse(key);
        } catch (DateTimeParseException | NullPointerException e) {
            throw new InvalidInputException("Jour invalide : " + key);
        }
        LocalDate latest = LocalDate.now(ZoneOffset.UTC).plusDays(2);
        if (day.isBefore(EARLIEST) || day.isAfter(latest)) {
            throw new InvalidInputException("Jour hors limites : " + key);
        }
        return day;
    }
}
