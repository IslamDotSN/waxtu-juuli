package app.aflaha.api.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Réglages de la vérification des jetons Supabase.
 *
 * @param supabaseUrl adresse du projet (https://xxxx.supabase.co), sans barre finale
 * @param jwtSecret   ancien secret partagé HS256, facultatif
 * @param required    si faux, l'API démarre sans Supabase et refuse tous les jetons
 */
@ConfigurationProperties("aflaha.auth")
public record AuthProperties(String supabaseUrl, String jwtSecret, Boolean required) {

    public AuthProperties {
        supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.strip().replaceAll("/+$", "");
        jwtSecret = jwtSecret == null ? "" : jwtSecret.strip();
        required = required == null || required;
    }

    public boolean hasSupabaseUrl() {
        return !supabaseUrl.isEmpty();
    }

    public boolean hasJwtSecret() {
        return !jwtSecret.isEmpty();
    }

    public boolean configured() {
        return hasSupabaseUrl() || hasJwtSecret();
    }

    /** Émetteur écrit par Supabase dans le champ `iss` des jetons. */
    public String issuer() {
        return supabaseUrl + "/auth/v1";
    }

    public String jwksUri() {
        return supabaseUrl + "/auth/v1/.well-known/jwks.json";
    }
}
