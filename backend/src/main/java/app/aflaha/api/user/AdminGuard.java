package app.aflaha.api.user;

import app.aflaha.api.web.ForbiddenException;
import org.springframework.stereotype.Component;

/** Vérifie le rôle en base : un jeton ou des métadonnées client ne suffisent pas. */
@Component
public class AdminGuard {

    private final UserRepository users;

    public AdminGuard(UserRepository users) {
        this.users = users;
    }

    public void requireAdmin(CurrentUser user) {
        if (!"admin".equals(users.role(user.id()))) {
            throw new ForbiddenException("Réservé aux administrateurs");
        }
    }
}
