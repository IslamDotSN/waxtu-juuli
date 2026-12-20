package app.aflaha.api.web;

/** Donnée envoyée par l'app qui ne respecte pas le format attendu : réponse 400. */
public class InvalidInputException extends RuntimeException {
    public InvalidInputException(String message) {
        super(message);
    }
}
