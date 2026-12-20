package app.aflaha.api.auth;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jwt.JWTParser;
import java.nio.charset.StandardCharsets;
import java.text.ParseException;
import java.util.ArrayList;
import java.util.List;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

/**
 * Vérifie les jetons d'accès émis par Supabase Auth.
 *
 * <p>Les projets Supabase récents signent avec des clés asymétriques (ES256 ou RS256) publiées en JWKS ;
 * les anciens signent avec un secret partagé (HS256). On choisit le bon vérificateur selon l'en-tête du jeton.
 * Dans les deux cas on exige un utilisateur connecté : `aud` = authenticated, `role` = authenticated et un `sub`.
 * La clé « anon » de Supabase, qui est aussi un JWT, est donc refusée.
 */
public class SupabaseJwtDecoder implements JwtDecoder {

    static final String AUDIENCE = "authenticated";

    private final JwtDecoder asymmetric;
    private final JwtDecoder shared;

    public SupabaseJwtDecoder(AuthProperties props) {
        if (!props.hasSupabaseUrl() && !props.hasJwtSecret()) {
            throw new IllegalStateException(
                    "Configurer SUPABASE_URL (et SUPABASE_JWT_SECRET pour un ancien projet) pour vérifier les jetons");
        }
        OAuth2TokenValidator<Jwt> validator = validator(props);
        if (props.hasSupabaseUrl()) {
            NimbusJwtDecoder d = NimbusJwtDecoder.withJwkSetUri(props.jwksUri())
                    .jwsAlgorithm(SignatureAlgorithm.ES256)
                    .jwsAlgorithm(SignatureAlgorithm.RS256)
                    .build();
            d.setJwtValidator(validator);
            asymmetric = d;
        } else {
            asymmetric = null;
        }
        if (props.hasJwtSecret()) {
            var key = new SecretKeySpec(props.jwtSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            NimbusJwtDecoder d = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
            d.setJwtValidator(validator);
            shared = d;
        } else {
            shared = null;
        }
    }

    /** Pour les tests : vérificateurs déjà construits. */
    SupabaseJwtDecoder(JwtDecoder asymmetric, JwtDecoder shared) {
        this.asymmetric = asymmetric;
        this.shared = shared;
    }

    @Override
    public Jwt decode(String token) throws JwtException {
        JwtDecoder decoder = isHs256(token) ? shared : asymmetric;
        if (decoder == null) throw new BadJwtException("Type de jeton non accepté");
        return decoder.decode(token);
    }

    private static boolean isHs256(String token) {
        try {
            return JWSAlgorithm.HS256.getName().equals(JWTParser.parse(token).getHeader().getAlgorithm().getName());
        } catch (ParseException | RuntimeException e) {
            throw new BadJwtException("Jeton illisible", e);
        }
    }

    static OAuth2TokenValidator<Jwt> validator(AuthProperties props) {
        List<OAuth2TokenValidator<Jwt>> list = new ArrayList<>();
        list.add(new JwtTimestampValidator());
        if (props.hasSupabaseUrl()) list.add(new JwtIssuerValidator(props.issuer()));
        list.add(SupabaseJwtDecoder::checkUser);
        return new DelegatingOAuth2TokenValidator<>(list);
    }

    private static OAuth2TokenValidatorResult checkUser(Jwt jwt) {
        boolean audience = jwt.getAudience() != null && jwt.getAudience().contains(AUDIENCE);
        boolean role = AUDIENCE.equals(jwt.getClaimAsString("role"));
        boolean subject = jwt.getSubject() != null && isUuid(jwt.getSubject());
        if (audience && role && subject) return OAuth2TokenValidatorResult.success();
        return OAuth2TokenValidatorResult.failure(
                new OAuth2Error("invalid_token", "Jeton d'un utilisateur connecté attendu", null));
    }

    private static boolean isUuid(String s) {
        try {
            java.util.UUID.fromString(s);
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
