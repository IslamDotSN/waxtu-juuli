package app.aflaha.api.user;

import app.aflaha.api.auth.AuthProperties;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Supprime le compte dans Supabase Auth quand la personne supprime son compte.
 * Il faut pour cela la clé « service_role » (SUPABASE_SERVICE_ROLE_KEY), qui ne doit jamais aller dans l'app.
 * Sans elle, seules les données du serveur Aflaha sont supprimées.
 */
@Component
public class SupabaseAdmin {

    private static final Logger log = LoggerFactory.getLogger(SupabaseAdmin.class);

    private final AuthProperties props;
    private final String serviceKey;
    private final RestClient http = RestClient.create();

    public SupabaseAdmin(AuthProperties props, @Value("${aflaha.auth.service-role-key:}") String serviceKey) {
        this.props = props;
        this.serviceKey = serviceKey == null ? "" : serviceKey.strip();
    }

    public void deleteUser(UUID id) {
        if (serviceKey.isEmpty() || !props.hasSupabaseUrl()) return;
        try {
            http.delete()
                    .uri(props.supabaseUrl() + "/auth/v1/admin/users/{id}", id)
                    .header("apikey", serviceKey)
                    .header("Authorization", "Bearer " + serviceKey)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RuntimeException e) {
            // Les données sont déjà supprimées ; le compte Supabase restant vide ne contient que l'e-mail.
            log.error("Suppression du compte {} dans Supabase impossible", id, e);
        }
    }
}
