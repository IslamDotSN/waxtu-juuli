package app.aflaha.api.stats;

import static app.aflaha.api.domain.PrayerStatus.EXCUSED;
import static app.aflaha.api.domain.PrayerStatus.LATE;
import static app.aflaha.api.domain.PrayerStatus.MISSED;
import static app.aflaha.api.domain.PrayerStatus.ON_TIME;
import static org.assertj.core.api.Assertions.assertThat;

import app.aflaha.api.domain.Prayer;
import app.aflaha.api.domain.PrayerStatus;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;

/** Mêmes cas que apps/mobile/__tests__/streaks.test.ts. */
class StreaksTest {

    static final LocalDate TODAY = LocalDate.of(2026, 12, 19);

    static Map<Prayer, PrayerStatus> day(PrayerStatus... s) {
        var m = new EnumMap<Prayer, PrayerStatus>(Prayer.class);
        for (int i = 0; i < s.length; i++) m.put(Prayer.values()[i], s[i]);
        return m;
    }

    static final Map<Prayer, PrayerStatus> ALL = day(ON_TIME, ON_TIME, ON_TIME, ON_TIME, ON_TIME);
    static final Map<Prayer, PrayerStatus> ONE_LATE = day(ON_TIME, ON_TIME, LATE, ON_TIME, ON_TIME);
    static final Map<Prayer, PrayerStatus> TWO_LATE = day(ON_TIME, ON_TIME, LATE, ON_TIME, LATE);
    static final Map<Prayer, PrayerStatus> ONE_MISSED = day(MISSED, ON_TIME, ON_TIME, ON_TIME, ON_TIME);
    static final Map<Prayer, PrayerStatus> ALL_EXCUSED = day(EXCUSED, EXCUSED, EXCUSED, EXCUSED, EXCUSED);
    static final Map<Prayer, PrayerStatus> MIXED_EXCUSED = day(ON_TIME, ON_TIME, EXCUSED, EXCUSED, EXCUSED);

    @SafeVarargs
    static TreeMap<LocalDate, Map<Prayer, PrayerStatus>> log(Object... offsetThenDay) {
        var log = new TreeMap<LocalDate, Map<Prayer, PrayerStatus>>();
        for (int i = 0; i < offsetThenDay.length; i += 2) {
            @SuppressWarnings("unchecked")
            var d = (Map<Prayer, PrayerStatus>) offsetThenDay[i + 1];
            log.put(TODAY.plusDays((Integer) offsetThenDay[i]), d);
        }
        return log;
    }

    static List<Integer> current(TreeMap<LocalDate, Map<Prayer, PrayerStatus>> log) {
        return List.of(Streaks.current(log, TODAY, Streaks::complete), Streaks.current(log, TODAY, Streaks::regular));
    }

    static List<Integer> best(TreeMap<LocalDate, Map<Prayer, PrayerStatus>> log) {
        return List.of(Streaks.best(log, TODAY, Streaks::complete), Streaks.best(log, TODAY, Streaks::regular));
    }

    @Test
    void historiqueVide() {
        assertThat(current(log())).containsExactly(0, 0);
    }

    @Test
    void joursConsecutifsSansPenaliserLaJourneeEnCours() {
        assertThat(current(log(-3, ALL, -2, ALL, -1, ALL, 0, day(ON_TIME)))).containsExactly(3, 3);
        assertThat(current(log(-1, ALL, 0, ALL))).containsExactly(2, 2);
    }

    @Test
    void retards() {
        assertThat(current(log(-1, ALL, 0, ONE_LATE))).containsExactly(2, 2);
        assertThat(current(log(-1, ALL, 0, TWO_LATE))).containsExactly(2, 1);
        assertThat(current(log(-3, ALL, -2, TWO_LATE, -1, ALL, 0, ALL))).containsExactly(4, 3);
    }

    @Test
    void premierJourRateDeLaSemaineCouvertParLaGrace() {
        assertThat(current(log(-1, ALL, 0, ONE_MISSED))).containsExactly(1, 1);
        assertThat(current(log(-2, ALL, -1, ONE_MISSED, 0, ALL))).containsExactly(2, 2);
        assertThat(current(log(-3, ALL, -1, ALL))).containsExactly(2, 2);
    }

    @Test
    void deuxiemeJourRateDansLaSemaineCasseLaSerie() {
        assertThat(current(log(-4, ALL, -3, ONE_MISSED, -2, ALL, -1, ONE_MISSED))).containsExactly(0, 0);
        assertThat(current(log(-3, ALL))).containsExactly(0, 0);
    }

    @Test
    void laGraceRevientLeLundi() {
        // TODAY est un samedi : -6 est le dimanche précédent, -5 le lundi.
        assertThat(current(log(-7, ALL, -6, ONE_MISSED, -5, ONE_MISSED, -4, ALL, -3, ALL, -2, ALL, -1, ALL)).getFirst())
                .isEqualTo(5);
    }

    @Test
    void jourRateSansSerieNUtilisePasLaGrace() {
        assertThat(current(log(-5, ONE_MISSED, -4, ALL, -3, ONE_MISSED, -2, ALL, -1, ALL)).getFirst()).isEqualTo(3);
    }

    @Test
    void jourDesTresorsExigeLesCinqAHeure() {
        assertThat(Streaks.treasure(ALL, true)).isEqualTo(Streaks.DayResult.OK);
        assertThat(Streaks.treasure(ONE_LATE, true)).isEqualTo(Streaks.DayResult.BROKEN);
        assertThat(Streaks.treasure(ALL_EXCUSED, true)).isEqualTo(Streaks.DayResult.EXCUSED);
        assertThat(Streaks.treasure(MIXED_EXCUSED, true)).isEqualTo(Streaks.DayResult.EXCUSED);
    }

    @Test
    void dispenseMetLaSerieEnPauseSansLaCasser() {
        assertThat(current(log(-2, ALL, -1, ALL_EXCUSED, 0, ALL))).containsExactly(2, 2);
        assertThat(current(log(-2, ALL, -1, MIXED_EXCUSED, 0, ALL))).containsExactly(2, 2);
        assertThat(current(log(-1, ALL, 0, ALL_EXCUSED))).containsExactly(1, 1);
        assertThat(current(log(-1, ALL_EXCUSED, 0, ONE_MISSED))).containsExactly(0, 0);
        assertThat(best(log(-3, ALL, -2, ALL_EXCUSED, -1, ALL, 0, ALL))).containsExactly(3, 3);
    }

    @Test
    void paliers() {
        assertThat(Streaks.progress(0)).isEqualTo(new Streaks.GoalProgress(3, 0, 0));
        assertThat(Streaks.progress(3)).isEqualTo(new Streaks.GoalProgress(5, 3, 0));
        assertThat(Streaks.progress(10).target()).isEqualTo(15);
        assertThat(Streaks.progress(10).reached()).isEqualTo(7);
        assertThat(Streaks.progress(400)).isEqualTo(new Streaks.GoalProgress(365, 365, 1));
    }

    @Test
    void meilleureSerie() {
        assertThat(best(log(-6, ALL, -5, ALL, -4, ALL, -3, ONE_MISSED, -2, ALL, -1, TWO_LATE))).containsExactly(5, 4);
        assertThat(best(log(-5, ALL, -3, ALL, -1, ONE_LATE))).containsExactly(2, 2);
    }

    @Test
    void serieDeBilans() {
        assertThat(Streaks.reflectionStreak(List.of(TODAY.minusDays(1), TODAY.minusDays(2)), TODAY)).isEqualTo(2);
        assertThat(Streaks.reflectionStreak(List.of(TODAY, TODAY.minusDays(2)), TODAY)).isEqualTo(1);
    }

    @Test
    void semaineCommenceLeLundi() {
        assertThat(Streaks.weekStart(LocalDate.of(2026, 12, 20))).isEqualTo(LocalDate.of(2026, 12, 14));
        assertThat(Streaks.weekStart(LocalDate.of(2026, 12, 14))).isEqualTo(LocalDate.of(2026, 12, 14));
    }
}
