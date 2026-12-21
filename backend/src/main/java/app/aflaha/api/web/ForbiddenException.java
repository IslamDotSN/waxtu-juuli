package app.aflaha.api.web;

/** Accès refusé : le compte n'a pas le rôle demandé. */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
