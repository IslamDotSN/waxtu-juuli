package app.aflaha.api.state;

import app.aflaha.api.domain.Days;
import app.aflaha.api.domain.PrayerStatus;
import app.aflaha.api.domain.Prayer;
import app.aflaha.api.prayer.PrayerLogRepository;
import app.aflaha.api.reflection.ReflectionController.ReflectionBody;
import app.aflaha.api.reflection.ReflectionRepository;
import app.aflaha.api.settings.SettingsService;
import app.aflaha.api.web.InvalidInputException;
import java.time.LocalDate;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StateService {

    /** Dix ans de prières, largement assez pour un import depuis le téléphone. */
    static final int MAX_DAYS = 3700;

    private final PrayerLogRepository logs;
    private final ReflectionRepository reflections;
    private final SettingsService settings;

    public StateService(PrayerLogRepository logs, ReflectionRepository reflections, SettingsService settings) {
        this.logs = logs;
        this.reflections = reflections;
        this.settings = settings;
    }

    @Transactional(readOnly = true)
    public AppState load(UUID user) {
        Map<String, Map<String, String>> log = new TreeMap<>();
        for (var e : logs.findAll(user)) {
            log.computeIfAbsent(e.day().toString(), k -> new TreeMap<>()).put(e.prayer().id(), e.status().id());
        }
        Map<String, Map<String, ReflectionBody>> refl = new TreeMap<>();
        for (var e : reflections.findAll(user)) {
            var body = new ReflectionBody(
                    e.place() == null ? null : e.place().id(), e.khushu() == null ? null : e.khushu().toJson());
            refl.computeIfAbsent(e.day().toString(), k -> new TreeMap<>()).put(e.prayer().id(), body);
        }
        return new AppState(log, refl, settings.data(user).orElse(null), settings.place(user).orElse(null));
    }

    /**
     * Ajoute les données du téléphone au compte, sans écraser ce que le serveur a déjà :
     * c'est ce qui se passe à la première connexion, quand la personne avait déjà utilisé l'app sans compte.
     * Tout ou rien : une donnée invalide annule l'import.
     */
    @Transactional
    public AppState importState(UUID user, AppState incoming) {
        if (incoming.log() != null) {
            checkSize(incoming.log());
            incoming.log().forEach((day, prayers) -> {
                LocalDate d = Days.parse(day);
                if (prayers == null) return;
                prayers.forEach((prayer, status) -> logs.putIfAbsent(
                        user, new PrayerLogRepository.Entry(d, Prayer.parse(prayer), PrayerStatus.parse(status))));
            });
        }
        if (incoming.reflections() != null) {
            checkSize(incoming.reflections());
            incoming.reflections().forEach((day, prayers) -> {
                LocalDate d = Days.parse(day);
                if (prayers == null) return;
                prayers.forEach((prayer, body) -> {
                    if (body == null) return;
                    var entry = body.toEntry(d, Prayer.parse(prayer));
                    if (entry.place() != null || entry.khushu() != null) reflections.putIfAbsent(user, entry);
                });
            });
        }
        if (incoming.settings() != null) settings.putData(user, incoming.settings(), false);
        if (incoming.place() != null) settings.putPlace(user, incoming.place(), false);
        return load(user);
    }

    private static void checkSize(Map<String, ?> byDay) {
        if (byDay.size() > MAX_DAYS) throw new InvalidInputException("Trop de jours à importer");
    }
}
