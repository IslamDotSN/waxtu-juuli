package app.aflaha.api.user;

import java.time.OffsetDateTime;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me")
public class MeController {

    public record Me(UUID id, String email, OffsetDateTime createdAt, String role) {}

    private final UserRepository users;
    private final CurrentUserResolver resolver;
    private final SupabaseAdmin supabase;

    public MeController(UserRepository users, CurrentUserResolver resolver, SupabaseAdmin supabase) {
        this.users = users;
        this.resolver = resolver;
        this.supabase = supabase;
    }

    @GetMapping
    public Me me(CurrentUser user) {
        return new Me(user.id(), user.email(), users.createdAt(user.id()).orElse(null), users.role(user.id()));
    }

    /** Supprime le compte et toutes ses données (exigé par l'App Store), puis le compte Supabase si possible. */
    @DeleteMapping
    public ResponseEntity<Void> delete(CurrentUser user) {
        users.delete(user.id());
        resolver.forget(user.id());
        supabase.deleteUser(user.id());
        return ResponseEntity.noContent().build();
    }
}
