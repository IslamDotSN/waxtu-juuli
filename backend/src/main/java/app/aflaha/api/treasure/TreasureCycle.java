package app.aflaha.api.treasure;

import app.aflaha.api.domain.Prayer;
import app.aflaha.api.domain.PrayerStatus;
import app.aflaha.api.stats.Streaks;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;

/**
 * Découpe l'historique en cycles de N jours à l'heure. Les jours dispensés sont sautés.
 * Les cycles déjà clos (attribués ou en attente) ne sont pas recalculés.
 */
public final class TreasureCycle {

    public record Closed(LocalDate start, LocalDate end, int days) {}

    public record Walk(List<Closed> newlyClosed, int currentValidated, LocalDate currentStart) {}

    private TreasureCycle() {}

    public static Walk walk(
            NavigableMap<LocalDate, Map<Prayer, PrayerStatus>> log,
            LocalDate today,
            int cycleDays,
            LocalDate after) {
        List<Closed> closed = new ArrayList<>();
        int count = 0;
        LocalDate start = null;
        LocalDate from = after == null ? (log.isEmpty() ? today : log.firstKey()) : after.plusDays(1);
        if (from.isAfter(today)) return new Walk(closed, 0, null);
        for (LocalDate cursor = from; !cursor.isAfter(today); cursor = cursor.plusDays(1)) {
            boolean past = cursor.isBefore(today);
            var result = Streaks.treasure(log.get(cursor), past);
            if (result == Streaks.DayResult.EXCUSED || result == Streaks.DayResult.PENDING) continue;
            if (result == Streaks.DayResult.BROKEN) {
                count = 0;
                start = null;
                continue;
            }
            if (count == 0) start = cursor;
            count++;
            if (count >= cycleDays) {
                closed.add(new Closed(start, cursor, cycleDays));
                count = 0;
                start = null;
            }
        }
        return new Walk(closed, count, start);
    }
}
