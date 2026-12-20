package app.aflaha.api.state;

import app.aflaha.api.user.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/state")
public class StateController {

    private final StateService state;

    public StateController(StateService state) {
        this.state = state;
    }

    /** Tout le compte, à l'ouverture de l'app. */
    @GetMapping
    public AppState get(CurrentUser user) {
        return state.load(user.id());
    }

    /** Fusionne les données du téléphone dans le compte (sans rien écraser) et renvoie le résultat. */
    @PostMapping("/import")
    public AppState importState(CurrentUser user, @RequestBody AppState incoming) {
        return state.importState(user.id(), incoming);
    }
}
