package app.aflaha.api.user;

import java.util.UUID;

/** Personne connectée, lue dans le jeton Supabase. À mettre en paramètre d'une méthode de contrôleur. */
public record CurrentUser(UUID id, String email) {}
