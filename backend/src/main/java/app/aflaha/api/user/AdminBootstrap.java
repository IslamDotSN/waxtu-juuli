package app.aflaha.api.user;

import java.util.Arrays;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Promeut le premier administrateur à partir de la configuration serveur.
 * Les identifiants viennent de ADMIN_USER_IDS ou ADMIN_EMAILS, jamais d'une inscription publique.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository users;
    private final String userIds;
    private final String emails;

    public AdminBootstrap(
            UserRepository users,
            @Value("${aflaha.admin.user-ids:}") String userIds,
            @Value("${aflaha.admin.emails:}") String emails) {
        this.users = users;
        this.userIds = userIds;
        this.emails = emails;
    }

    @Override
    public void run(ApplicationArguments args) {
        Arrays.stream(userIds.split(",")).map(String::strip).filter(s -> !s.isEmpty()).forEach(id -> {
            try {
                UUID uuid = UUID.fromString(id);
                users.upsert(uuid, null);
                users.setRole(uuid, "admin");
                log.info("Administrateur promu par identifiant");
            } catch (IllegalArgumentException e) {
                log.warn("ADMIN_USER_IDS contient un identifiant invalide");
            }
        });
        Arrays.stream(emails.split(",")).map(String::strip).filter(s -> !s.isEmpty()).forEach(email -> {
            users.findIdByEmail(email).ifPresentOrElse(
                    id -> {
                        users.setRole(id, "admin");
                        log.info("Administrateur promu par e-mail");
                    },
                    () -> log.warn("Aucun compte pour un e-mail ADMIN_EMAILS : la personne doit d'abord se connecter"));
        });
    }

    /** Après la première connexion, pour ne pas attendre un redémarrage de l'API. */
    public void promoteIfConfigured(CurrentUser user) {
        boolean byId = Arrays.stream(userIds.split(",")).map(String::strip).anyMatch(id -> id.equalsIgnoreCase(user.id().toString()));
        boolean byEmail = user.email() != null
                && Arrays.stream(emails.split(",")).map(String::strip).anyMatch(email -> email.equalsIgnoreCase(user.email()));
        if (byId || byEmail) users.setRole(user.id(), "admin");
    }
}
