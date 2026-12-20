package app.aflaha.api.settings;

import app.aflaha.api.web.InvalidInputException;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Les réglages sont gardés tels que l'app les envoie (un objet JSON) : l'app reste maîtresse de leur forme,
 * et une nouvelle option côté app ne demande pas de migration côté serveur.
 */
@Service
public class SettingsService {

    /** Les réglages actuels font moins de 2 Ko ; au-delà de 32 Ko c'est une erreur ou un abus. */
    static final int MAX_BYTES = 32 * 1024;

    private static final TypeReference<Map<String, Object>> MAP = new TypeReference<>() {};

    private final SettingsRepository repo;
    private final JsonMapper json;

    public SettingsService(SettingsRepository repo, JsonMapper json) {
        this.repo = repo;
        this.json = json;
    }

    public Optional<Map<String, Object>> data(UUID user) {
        return repo.find(user).map(SettingsRepository.Row::data).map(this::parse);
    }

    public Optional<SettingsRepository.Place> place(UUID user) {
        return repo.find(user).map(SettingsRepository.Row::place);
    }

    public void putData(UUID user, Map<String, Object> data, boolean overwrite) {
        if (data == null) throw new InvalidInputException("Réglages attendus");
        String raw = json.writeValueAsString(data);
        if (raw.length() > MAX_BYTES) throw new InvalidInputException("Réglages trop volumineux");
        repo.putData(user, raw, overwrite);
    }

    public void putPlace(UUID user, SettingsRepository.Place place, boolean overwrite) {
        if (place == null) throw new InvalidInputException("Position attendue");
        if (Math.abs(place.latitude()) > 90 || Math.abs(place.longitude()) > 180) {
            throw new InvalidInputException("Position invalide");
        }
        String city = place.city() == null ? null : place.city().strip();
        if (city != null && city.length() > 120) city = city.substring(0, 120);
        repo.putPlace(user, new SettingsRepository.Place(place.latitude(), place.longitude(), city), overwrite);
    }

    private Map<String, Object> parse(String raw) {
        return raw == null ? null : json.readValue(raw, MAP);
    }
}
