package app.aflaha.api.reflection;

import app.aflaha.api.domain.Days;
import app.aflaha.api.domain.Khushu;
import app.aflaha.api.domain.PrayPlace;
import app.aflaha.api.domain.Prayer;
import app.aflaha.api.user.CurrentUser;
import java.time.LocalDate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Bilan après la prière (lieu, khushu). Un bilan vide revient à l'effacer. */
@RestController
@RequestMapping("/api/reflections/{day}/{prayer}")
public class ReflectionController {

    /** Corps JSON : {"place":"mosque","khushu":{"start":4,"middle":3,"end":5}} ou "khushu":"unsure". */
    public record ReflectionBody(String place, Object khushu) {

        public ReflectionRepository.Entry toEntry(LocalDate day, Prayer prayer) {
            return new ReflectionRepository.Entry(
                    day, prayer, place == null ? null : PrayPlace.parse(place), Khushu.fromJson(khushu));
        }
    }

    private final ReflectionRepository reflections;

    public ReflectionController(ReflectionRepository reflections) {
        this.reflections = reflections;
    }

    @PutMapping
    public ResponseEntity<Void> put(
            CurrentUser user, @PathVariable String day, @PathVariable String prayer, @RequestBody ReflectionBody body) {
        LocalDate d = Days.parse(day);
        Prayer p = Prayer.parse(prayer);
        var entry = body.toEntry(d, p);
        if (entry.place() == null && entry.khushu() == null) reflections.delete(user.id(), d, p);
        else reflections.put(user.id(), entry);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> delete(CurrentUser user, @PathVariable String day, @PathVariable String prayer) {
        reflections.delete(user.id(), Days.parse(day), Prayer.parse(prayer));
        return ResponseEntity.noContent().build();
    }
}
