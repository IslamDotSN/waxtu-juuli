package app.aflaha.api.settings;

import app.aflaha.api.user.CurrentUser;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class SettingsController {

    private final SettingsService settings;

    public SettingsController(SettingsService settings) {
        this.settings = settings;
    }

    @GetMapping("/settings")
    public ResponseEntity<Map<String, Object>> get(CurrentUser user) {
        return settings.data(user.id()).map(ResponseEntity::ok).orElse(ResponseEntity.noContent().build());
    }

    /** Remplace tous les réglages par ceux envoyés. */
    @PutMapping("/settings")
    public ResponseEntity<Void> put(CurrentUser user, @RequestBody Map<String, Object> data) {
        settings.putData(user.id(), data, true);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/place")
    public ResponseEntity<Void> place(CurrentUser user, @RequestBody SettingsRepository.Place place) {
        settings.putPlace(user.id(), place, true);
        return ResponseEntity.noContent().build();
    }
}
