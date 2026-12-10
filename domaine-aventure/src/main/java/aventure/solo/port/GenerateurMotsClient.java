package aventure.solo.port;

import java.util.List;

public interface GenerateurMotsClient extends WordProvider {
    List<String> listerTables(String url);
    String genererMot(String url, String category);
}
