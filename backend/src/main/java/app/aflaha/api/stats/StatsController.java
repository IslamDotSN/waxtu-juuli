package app.aflaha.api.stats;

import app.aflaha.api.domain.Days;
import app.aflaha.api.domain.PrayPlace;
import app.aflaha.api.domain.Prayer;
import app.aflaha.api.domain.PrayerStatus;
import app.aflaha.api.prayer.PrayerLogRepository;
import app.aflaha.api.reflection.ReflectionRepository;
import app.aflaha.api.settings.SettingsService;
import app.aflaha.api.user.CurrentUser;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Séries et objectifs calculés sur le serveur. `today` est le jour du téléphone (AAAA-MM-JJ),
 * parce que le serveur ne connaît pas le fuseau de la personne.
 */
@RestController
public class StatsController {

    public record Pair(int complete, int regular) {}

    public record Mosque(int thisWeek, int weeklyGoal, int weeksAtGoal) {}

    public record Stats(
            Pair streaks,
            Pair best,
            Map<String, Streaks.GoalProgress> progress,
            int reflectionStreak,
            Mosque mosque) {}

    private static final int DEFAULT_WEEKLY_GOAL = 3;

    private final PrayerLogRepository logs;
    private final ReflectionRepository reflections;
    private final SettingsService settings;

    public StatsController(PrayerLogRepository logs, ReflectionRepository reflections, SettingsService settings) {
        this.logs = logs;
        this.reflections = reflections;
        this.settings = settings;
    }

    @GetMapping("/api/stats")
    public Stats stats(CurrentUser user, @RequestParam String today) {
        LocalDate day = Days.parse(today);

        TreeMap<LocalDate, Map<Prayer, PrayerStatus>> log = new TreeMap<>();
        for (var e : logs.findAll(user.id())) {
            log.computeIfAbsent(e.day(), k -> new EnumMap<>(Prayer.class)).put(e.prayer(), e.status());
        }
        var streaks = new Pair(Streaks.current(log, day, Streaks::complete), Streaks.current(log, day, Streaks::regular));
        var best = new Pair(Streaks.best(log, day, Streaks::complete), Streaks.best(log, day, Streaks::regular));

        TreeMap<LocalDate, Map<Prayer, PrayPlace>> places = new TreeMap<>();
        List<LocalDate> khushuDays = new java.util.ArrayList<>();
        for (var r : reflections.findAll(user.id())) {
            places.computeIfAbsent(r.day(), k -> new HashMap<>()).put(r.prayer(), r.place());
            if (r.khushu() != null) khushuDays.add(r.day());
        }

        Map<String, Object> data = settings.data(user.id()).orElse(Map.of());
        String gender = data.get("gender") instanceof String g ? g : null;
        int goal = DEFAULT_WEEKLY_GOAL;
        if (data.get("mosque") instanceof Map<?, ?> m && m.get("weeklyGoal") instanceof Number n) goal = n.intValue();
        var counted = Streaks.countedPlaces(gender);

        return new Stats(
                streaks,
                best,
                Map.of("complete", Streaks.progress(streaks.complete()), "regular", Streaks.progress(streaks.regular())),
                Streaks.reflectionStreak(khushuDays, day),
                new Mosque(Streaks.weekCount(places, day, counted), goal, Streaks.weeksAtGoal(places, day, goal, counted)));
    }
}
