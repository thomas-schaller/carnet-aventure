package aventure.solo.port;

import java.util.Optional;

public interface ConfigurationGenerateurMotsRepository {
    Optional<String> lireUrl();
    void enregistrerUrl(String url);
}
