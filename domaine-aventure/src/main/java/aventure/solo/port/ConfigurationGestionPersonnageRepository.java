package aventure.solo.port;
import java.util.Optional;
public interface ConfigurationGestionPersonnageRepository {
    Optional<String> lireUrl();
    void enregistrerUrl(String url);
}
