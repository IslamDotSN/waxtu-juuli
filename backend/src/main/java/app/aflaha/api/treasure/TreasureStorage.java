package app.aflaha.api.treasure;

import app.aflaha.api.auth.AuthProperties;
import app.aflaha.api.web.InvalidInputException;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

/** Illustrations des coffrets et cadeaux, stockées dans Supabase Storage. La clé service_role reste sur le serveur. */
@Component
public class TreasureStorage {

    static final long MAX_BYTES = 2 * 1024 * 1024;

    private final AuthProperties props;
    private final String serviceKey;
    private final String bucket;
    private final RestClient http = RestClient.create();

    public TreasureStorage(
            AuthProperties props,
            @Value("${aflaha.auth.service-role-key:}") String serviceKey,
            @Value("${aflaha.storage.bucket:treasures}") String bucket) {
        this.props = props;
        this.serviceKey = serviceKey == null ? "" : serviceKey.strip();
        this.bucket = bucket == null || bucket.isBlank() ? "treasures" : bucket.strip();
    }

    public Map<String, String> upload(MultipartFile file) {
        if (serviceKey.isEmpty() || !props.hasSupabaseUrl()) {
            throw new InvalidInputException(
                    "Configurer SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY pour importer une illustration");
        }
        if (file == null || file.isEmpty()) throw new InvalidInputException("Fichier manquant");
        if (file.getSize() > MAX_BYTES) throw new InvalidInputException("L’illustration dépasse 2 Mo");
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        String ext = extension(file.getOriginalFilename(), contentType);
        if (ext == null) throw new InvalidInputException("Seuls les fichiers PNG et WebP sont acceptés");
        String path = "uploads/" + UUID.randomUUID() + "." + ext;
        try {
            http.post()
                    .uri(props.supabaseUrl() + "/storage/v1/object/{bucket}/{path}", bucket, path)
                    .header("apikey", serviceKey)
                    .header("Authorization", "Bearer " + serviceKey)
                    .contentType(MediaType.parseMediaType("webp".equals(ext) ? "image/webp" : "image/png"))
                    .body(file.getBytes())
                    .retrieve()
                    .toBodilessEntity();
        } catch (InvalidInputException e) {
            throw e;
        } catch (Exception e) {
            throw new InvalidInputException("Import de l’illustration impossible");
        }
        return Map.of("path", path, "url", resolve(path));
    }

    /** URL lisible par l’app. Un chemin déjà absolu est renvoyé tel quel. */
    public String resolve(String path) {
        if (path == null || path.isBlank()) return null;
        String value = path.strip();
        if (value.startsWith("http://") || value.startsWith("https://")) return value;
        if (!props.hasSupabaseUrl()) return value;
        if (!serviceKey.isEmpty()) {
            try {
                @SuppressWarnings("unchecked")
                Map<String, Object> signed = http.post()
                        .uri(props.supabaseUrl() + "/storage/v1/object/sign/{bucket}/{path}", bucket, value)
                        .header("apikey", serviceKey)
                        .header("Authorization", "Bearer " + serviceKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("expiresIn", 86_400))
                        .retrieve()
                        .body(Map.class);
                if (signed != null && signed.get("signedURL") instanceof String signedPath) {
                    if (signedPath.startsWith("http")) return signedPath;
                    return props.supabaseUrl() + "/storage/v1" + (signedPath.startsWith("/") ? signedPath : "/" + signedPath);
                }
            } catch (RuntimeException ignored) {
                // Repli : URL publique du bucket, si le projet l’autorise.
            }
        }
        return props.supabaseUrl() + "/storage/v1/object/public/" + bucket + "/" + value;
    }

    private static String extension(String filename, String contentType) {
        String name = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
        if (contentType.contains("png") || name.endsWith(".png")) return "png";
        if (contentType.contains("webp") || name.endsWith(".webp")) return "webp";
        return null;
    }
}
