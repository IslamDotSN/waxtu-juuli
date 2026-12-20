package app.aflaha.api.state;

import app.aflaha.api.reflection.ReflectionController.ReflectionBody;
import app.aflaha.api.settings.SettingsRepository.Place;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

/**
 * Tout ce que le serveur garde pour un compte, dans la forme de l'app :
 * {@code log} et {@code reflections} sont indexés par jour (AAAA-MM-JJ) puis par prière.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AppState(
        Map<String, Map<String, String>> log,
        Map<String, Map<String, ReflectionBody>> reflections,
        Map<String, Object> settings,
        Place place) {

    /** Vrai si rien n'a encore été enregistré pour ce compte. */
    public boolean isEmpty() {
        return (log == null || log.isEmpty())
                && (reflections == null || reflections.isEmpty())
                && settings == null
                && place == null;
    }
}
