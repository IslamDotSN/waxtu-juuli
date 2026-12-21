package app.aflaha.api.prayer;

import app.aflaha.api.domain.Days;
import app.aflaha.api.domain.Prayer;
import app.aflaha.api.domain.PrayerStatus;
import app.aflaha.api.treasure.TreasureService;
import app.aflaha.api.user.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Statut d'une prière : PUT pour l'indiquer ou le corriger, DELETE pour l'effacer. */
@RestController
@RequestMapping("/api/prayer-logs/{day}/{prayer}")
public class PrayerLogController {

    public record StatusBody(@NotBlank String status) {}

    private final PrayerLogRepository logs;
    private final TreasureService treasures;

    public PrayerLogController(PrayerLogRepository logs, TreasureService treasures) {
        this.logs = logs;
        this.treasures = treasures;
    }

    @PutMapping
    public ResponseEntity<Void> put(
            CurrentUser user,
            @PathVariable String day,
            @PathVariable String prayer,
            @Valid @RequestBody StatusBody body,
            @RequestHeader(value = "X-Aflaha-Today", required = false) String today) {
        logs.put(user.id(), new PrayerLogRepository.Entry(Days.parse(day), Prayer.parse(prayer), PrayerStatus.parse(body.status())));
        evaluate(user, today);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> delete(
            CurrentUser user,
            @PathVariable String day,
            @PathVariable String prayer,
            @RequestHeader(value = "X-Aflaha-Today", required = false) String today) {
        logs.delete(user.id(), Days.parse(day), Prayer.parse(prayer));
        evaluate(user, today);
        return ResponseEntity.noContent().build();
    }

    private void evaluate(CurrentUser user, String today) {
        if (today != null && !today.isBlank()) treasures.evaluate(user.id(), Days.parse(today));
    }
}
