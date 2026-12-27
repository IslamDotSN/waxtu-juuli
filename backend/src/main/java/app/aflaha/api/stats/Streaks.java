package app.aflaha.api.stats;

import app.aflaha.api.domain.PrayPlace;
import app.aflaha.api.domain.Prayer;
import app.aflaha.api.domain.PrayerStatus;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Objects;

/**
 * Calcul des séries, identique à celui de l'app (apps/mobile/src/lib/streaks.ts et habits.ts).
 * Les deux doivent rester d'accord : les tests reprennent les mêmes cas.
 */
public final class Streaks {

    /** Paliers successifs, en jours. */
    public static final List<Integer> GOALS = List.of(3, 5, 7, 15, 30, 45, 90, 180, 365);

    /** Deux prières en retard dans une journée font sauter la série « régularité ». */
    public static final int LATE_LIMIT_PER_DAY = 2;

    public enum DayResult { PENDING, OK, EXCUSED, BROKEN }

    /** Règle d'une série : résultat d'une journée, `past` vrai si la journée est terminée. */
    @FunctionalInterface
    public interface Rule {
        DayResult apply(Map<Prayer, PrayerStatus> day, boolean past);
    }

    public record GoalProgress(int target, int reached, double ratio) {}

    private Streaks() {}

    /**
     * Série 5/5 : les 5 prières faites (à l'heure ou en retard).
     * Une dispense n'est pas un échec : si le jour est entièrement renseigné, sans prière manquée,
     * et qu'au moins une prière est dispensée, la journée est mise en pause.
     */
    public static DayResult complete(Map<Prayer, PrayerStatus> day, boolean past) {
        Map<Prayer, PrayerStatus> d = day == null ? Map.of() : day;
        if (d.containsValue(PrayerStatus.MISSED)) return DayResult.BROKEN;
        boolean allFilled = true;
        boolean anyExcused = false;
        boolean allDone = true;
        for (Prayer p : Prayer.values()) {
            PrayerStatus s = d.get(p);
            if (s == null) {
                allFilled = false;
                allDone = false;
            } else if (s == PrayerStatus.EXCUSED) {
                anyExcused = true;
                allDone = false;
            } else if (!s.done()) {
                allDone = false;
            }
        }
        if (allDone) return DayResult.OK;
        if (allFilled && anyExcused) return DayResult.EXCUSED;
        return past ? DayResult.BROKEN : DayResult.PENDING;
    }

    /** Série régularité : les 5 prières faites, et moins de LATE_LIMIT_PER_DAY prières en retard. */
    public static DayResult regular(Map<Prayer, PrayerStatus> day, boolean past) {
        long late = day == null ? 0 : day.values().stream().filter(s -> s == PrayerStatus.LATE).count();
        if (late >= LATE_LIMIT_PER_DAY) return DayResult.BROKEN;
        return complete(day, past);
    }

    /**
     * Jour des Trésors : les 5 prières à l'heure. Un retard ou un oubli casse le cycle.
     * Une dispense met le jour en pause, sans le compter ni le casser.
     */
    public static DayResult treasure(Map<Prayer, PrayerStatus> day, boolean past) {
        Map<Prayer, PrayerStatus> d = day == null ? Map.of() : day;
        if (d.containsValue(PrayerStatus.MISSED) || d.containsValue(PrayerStatus.LATE)) return DayResult.BROKEN;
        boolean allFilled = true;
        boolean anyExcused = false;
        boolean allOnTime = true;
        for (Prayer p : Prayer.values()) {
            PrayerStatus s = d.get(p);
            if (s == null) {
                allFilled = false;
                allOnTime = false;
            } else if (s == PrayerStatus.EXCUSED) {
                anyExcused = true;
                allOnTime = false;
            } else if (s != PrayerStatus.ON_TIME) {
                allOnTime = false;
            }
        }
        if (allOnTime) return DayResult.OK;
        if (allFilled && anyExcused) return DayResult.EXCUSED;
        return past ? DayResult.BROKEN : DayResult.PENDING;
    }

    private record Walk(int current, int best) {}

    /**
     * Parcourt l'historique du premier jour connu jusqu'à aujourd'hui. Aujourd'hui compte s'il est validé
     * et ne casse rien s'il est en cours.
     *
     * <p>Jour de grâce : le premier jour raté de chaque semaine (du lundi au dimanche) met la série en pause
     * au lieu de la casser. Il ne compte pas dans la série. Une série encore vide n'utilise pas la grâce.
     */
    private static Walk walk(NavigableMap<LocalDate, Map<Prayer, PrayerStatus>> log, LocalDate today, Rule rule) {
        if (log.isEmpty()) return new Walk(0, 0);
        int best = 0;
        int run = 0;
        LocalDate graceWeek = null;
        for (LocalDate cursor = log.firstKey(); !cursor.isAfter(today); cursor = cursor.plusDays(1)) {
            DayResult r = rule.apply(log.get(cursor), !cursor.equals(today));
            if (r == DayResult.OK) {
                run++;
                best = Math.max(best, run);
            } else if (r == DayResult.BROKEN) {
                LocalDate week = weekStart(cursor);
                if (run > 0 && !week.equals(graceWeek)) {
                    graceWeek = week;
                } else {
                    run = 0;
                }
            }
        }
        return new Walk(run, best);
    }

    /** Série en cours, en jours, jusqu'à aujourd'hui. */
    public static int current(NavigableMap<LocalDate, Map<Prayer, PrayerStatus>> log, LocalDate today, Rule rule) {
        return walk(log, today, rule).current();
    }

    /** Plus longue série jamais atteinte, jusqu'à aujourd'hui inclus. */
    public static int best(NavigableMap<LocalDate, Map<Prayer, PrayerStatus>> log, LocalDate today, Rule rule) {
        return walk(log, today, rule).best();
    }

    public static GoalProgress progress(int streak) {
        int reached = GOALS.reversed().stream().filter(g -> streak >= g).findFirst().orElse(0);
        int target = GOALS.stream().filter(g -> g > streak).findFirst().orElse(GOALS.getLast());
        double ratio = target == reached ? 1 : (double) (streak - reached) / (target - reached);
        return new GoalProgress(target, reached, Math.min(1, Math.max(0, ratio)));
    }

    /** Jours consécutifs avec au moins un bilan de khushu (« je ne sais plus » compte). */
    public static int reflectionStreak(Collection<LocalDate> daysWithKhushu, LocalDate today) {
        var days = new java.util.HashSet<>(daysWithKhushu);
        int n = days.contains(today) ? 1 : 0;
        for (LocalDate cursor = today.minusDays(1); days.contains(cursor); cursor = cursor.minusDays(1)) n++;
        return n;
    }

    /** Lundi de la semaine de `date`. */
    public static LocalDate weekStart(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /** Prières de la semaine faites dans l'un des lieux donnés. */
    public static int weekCount(
            NavigableMap<LocalDate, Map<Prayer, PrayPlace>> places, LocalDate date, Collection<PrayPlace> counted) {
        LocalDate monday = weekStart(date);
        return (int) places.subMap(monday, true, monday.plusDays(6), true).values().stream()
                .flatMap(m -> m.values().stream())
                .filter(Objects::nonNull)
                .filter(counted::contains)
                .count();
    }

    /** Semaines terminées d'affilée à l'objectif, juste avant la semaine de `today`. */
    public static int weeksAtGoal(
            NavigableMap<LocalDate, Map<Prayer, PrayPlace>> places, LocalDate today, int goal, Collection<PrayPlace> counted) {
        if (places.isEmpty()) return 0;
        LocalDate first = weekStart(places.firstKey());
        int n = 0;
        for (LocalDate cursor = weekStart(today).minusWeeks(1);
                !cursor.isBefore(first) && weekCount(places, cursor, counted) >= goal;
                cursor = cursor.minusWeeks(1)) {
            n++;
        }
        return n;
    }

    /** Pour une femme, toute prière en groupe compte aussi. */
    public static List<PrayPlace> countedPlaces(String gender) {
        return "f".equals(gender) ? List.of(PrayPlace.MOSQUE, PrayPlace.GROUP) : List.of(PrayPlace.MOSQUE);
    }
}
