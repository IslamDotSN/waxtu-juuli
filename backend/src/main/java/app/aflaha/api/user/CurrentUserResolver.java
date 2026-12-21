package app.aflaha.api.user;

import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

/**
 * Fournit {@link CurrentUser} aux contrôleurs et crée la ligne du compte en base au premier passage.
 * Les comptes déjà vus depuis le démarrage ne sont pas réécrits à chaque requête.
 */
@Component
public class CurrentUserResolver implements HandlerMethodArgumentResolver {

    private final UserRepository users;
    private final AdminBootstrap admins;
    private final Set<UUID> known = ConcurrentHashMap.newKeySet();

    public CurrentUserResolver(UserRepository users, AdminBootstrap admins) {
        this.users = users;
        this.admins = admins;
    }

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.getParameterType().equals(CurrentUser.class);
    }

    @Override
    public CurrentUser resolveArgument(
            MethodParameter parameter,
            ModelAndViewContainer mav,
            NativeWebRequest request,
            WebDataBinderFactory binders) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof Jwt jwt)) {
            throw new IllegalStateException("Route /api sans jeton : vérifier SecurityConfig");
        }
        var user = new CurrentUser(UUID.fromString(jwt.getSubject()), jwt.getClaimAsString("email"));
        if (known.add(user.id())) {
            try {
                users.upsert(user.id(), user.email());
                admins.promoteIfConfigured(user);
            } catch (RuntimeException e) {
                known.remove(user.id());
                throw e;
            }
        }
        return user;
    }

    /** À appeler quand le compte est supprimé, pour qu'il soit recréé s'il revient. */
    public void forget(UUID id) {
        known.remove(id);
    }
}
