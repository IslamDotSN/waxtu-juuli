package app.aflaha.api.treasure;

import app.aflaha.api.domain.Days;
import app.aflaha.api.user.CurrentUser;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Collection personnelle : jamais le catalogue caché. */
@RestController
public class TreasureController {

    public record FavoriteBody(boolean favorite) {}

    private final TreasureService treasures;

    public TreasureController(TreasureService treasures) {
        this.treasures = treasures;
    }

    @GetMapping("/api/treasures")
    public TreasureService.Collection list(CurrentUser user, @RequestParam String today) {
        return treasures.load(user.id(), Days.parse(today));
    }

    @GetMapping("/api/treasures/chests/{chestId}")
    public TreasureService.ChestCard chest(CurrentUser user, @PathVariable UUID chestId) {
        return treasures.chest(user.id(), chestId);
    }

    @PostMapping("/api/treasures/gifts/{giftId}/open")
    public TreasureService.GiftCard open(CurrentUser user, @PathVariable UUID giftId) {
        return treasures.open(user.id(), giftId);
    }

    @PostMapping("/api/treasures/gifts/{giftId}/read")
    public ResponseEntity<Void> read(CurrentUser user, @PathVariable UUID giftId) {
        treasures.markRead(user.id(), giftId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/treasures/gifts/{giftId}")
    public Map<String, Object> reading(CurrentUser user, @PathVariable UUID giftId) {
        return treasures.reading(user.id(), giftId);
    }

    @PutMapping("/api/treasures/gifts/{giftId}/favorite")
    public ResponseEntity<Void> favorite(CurrentUser user, @PathVariable UUID giftId, @RequestBody FavoriteBody body) {
        treasures.favorite(user.id(), giftId, body.favorite());
        return ResponseEntity.noContent().build();
    }
}
