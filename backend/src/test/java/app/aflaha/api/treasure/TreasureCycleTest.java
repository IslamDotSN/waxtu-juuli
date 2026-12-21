package app.aflaha.api.treasure;

import static app.aflaha.api.domain.PrayerStatus.EXCUSED;
import static app.aflaha.api.domain.PrayerStatus.LATE;
import static app.aflaha.api.domain.PrayerStatus.ON_TIME;
import static org.assertj.core.api.Assertions.assertThat;

import app.aflaha.api.domain.Prayer;
import app.aflaha.api.domain.PrayerStatus;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.Map;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;

class TreasureCycleTest {

    static final LocalDate TODAY = LocalDate.of(2026, 12, 21);

    static Map<Prayer, PrayerStatus> all(PrayerStatus s) {
        var m = new EnumMap<Prayer, PrayerStatus>(Prayer.class);
        for (Prayer p : Prayer.values()) m.put(p, s);
        return m;
    }

    static TreeMap<LocalDate, Map<Prayer, PrayerStatus>> log(int... offsets) {
        var log = new TreeMap<LocalDate, Map<Prayer, PrayerStatus>>();
        for (int o : offsets) log.put(TODAY.plusDays(o), all(ON_TIME));
        return log;
    }

    @Test
    void troisJoursDonnentUnCycle() {
        var walk = TreasureCycle.walk(log(-2, -1, 0), TODAY, 3, null);
        assertThat(walk.newlyClosed()).hasSize(1);
        assertThat(walk.currentValidated()).isZero();
    }

    @Test
    void sixJoursDonnentDeuxCycles() {
        var walk = TreasureCycle.walk(log(-5, -4, -3, -2, -1, 0), TODAY, 3, null);
        assertThat(walk.newlyClosed()).hasSize(2);
    }

    @Test
    void unRetardCasseLeCycle() {
        var days = log(-2, -1, 0);
        days.put(TODAY.minusDays(1), all(LATE));
        var walk = TreasureCycle.walk(days, TODAY, 3, null);
        assertThat(walk.newlyClosed()).isEmpty();
        assertThat(walk.currentValidated()).isEqualTo(1);
    }

    @Test
    void uneDispenseNeComptePasEtNeCassePas() {
        var days = log(-3, -2, 0);
        days.put(TODAY.minusDays(1), all(EXCUSED));
        var walk = TreasureCycle.walk(days, TODAY, 3, null);
        assertThat(walk.newlyClosed()).hasSize(1);
    }
}
