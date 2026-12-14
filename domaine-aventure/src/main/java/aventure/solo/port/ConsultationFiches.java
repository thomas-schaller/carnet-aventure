package aventure.solo.port;

import aventure.solo.model.FichePersonnage;
import aventure.solo.model.ReferenceFiche;

public interface ConsultationFiches {
    FichePersonnage consulter(ReferenceFiche reference);
}
