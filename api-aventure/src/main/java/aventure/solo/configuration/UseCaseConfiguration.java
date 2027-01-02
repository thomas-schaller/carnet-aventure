package aventure.solo.configuration;


import aventure.solo.application.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.moteur.oracle.port.FateOracle;
import aventure.solo.moteur.oracle.port.RandomEventGenerator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class UseCaseConfiguration {
    @Bean
    public GererIdentitesNarrativesUseCase gererIdentitesNarrativesUseCase(aventure.solo.port.UniversRepository univers, aventure.solo.port.IdentiteNarrativeRepository personnages) {
        return new GererIdentitesNarrativesUseCase(univers, personnages);
    }

    @Bean
    public GererLieuxUseCase gererLieuxUseCase(aventure.solo.port.UniversRepository univers, aventure.solo.port.LieuRepository lieux) {
        return new GererLieuxUseCase(univers, lieux);
    }

    @Bean
    public GererEncyclopedieUseCase gererEncyclopedieUseCase(aventure.solo.port.UniversRepository univers, aventure.solo.port.EncyclopedieRepository encyclopedie) {
        return new GererEncyclopedieUseCase(univers, encyclopedie);
    }

    @Bean
    public GererUniversUseCase gererUniversUseCase(aventure.solo.port.UniversRepository univers, AventureRepository aventures) {
        return new GererUniversUseCase(univers, aventures);
    }

    @Bean
    public ModifierInformationsPersonnageUseCase modifierInformationsPersonnageUseCase(AventureRepository repository) {
        return new ModifierInformationsPersonnageUseCase(repository);
    }

    @Bean
    public GenerateurMotsUseCase generateurMotsUseCase(aventure.solo.port.ConfigurationGenerateurMotsRepository configuration,
            aventure.solo.port.GenerateurMotsClient provider,
            @org.springframework.beans.factory.annotation.Value("${generateur.mot.url:http://localhost:8080}") String url) {
        return new GenerateurMotsUseCase(configuration, provider, url);
    }
    @Bean
    public JournalUseCase journalUseCase(AventureRepository repository, FateOracle oracle, RandomEventGenerator evenements, GenerateurMotsUseCase mots, aventure.solo.port.TestsPersonnages tests, aventure.solo.port.LanceurDes des) {
        return new JournalUseCase(repository, oracle, evenements, mots).avecTestsPersonnages(tests).avecLanceurDes(des);
    }


    @Bean
    public GenererRandomEventUseCase genererRandomEventUseCase(@Autowired AventureRepository aventureRepository,
                                                               @Autowired  RandomEventGenerator generator) {
        return new GenererRandomEventUseCase(aventureRepository,generator);
    }

    @Bean
    public PoserQuestionUseCase poserQuestionUseCase(AventureRepository aventureRepository, FateOracle oracle)
    {
        return new PoserQuestionUseCase(aventureRepository,oracle);
    }

    @Bean
    public ModifierImageCommunauteUseCase modifierImageCommunauteUseCase(AventureRepository repository) {
        return new ModifierImageCommunauteUseCase(repository);
    }

    @Bean
    public ModifierImagePersonnageUseCase modifierImagePersonnageUseCase(AventureRepository repository) {
        return new ModifierImagePersonnageUseCase(repository);
    }

    @Bean
    public ModifierTypePersonnageUseCase modifierTypePersonnageUseCase(AventureRepository repository) {
        return new ModifierTypePersonnageUseCase(repository);
    }

    @Bean
    public GererFichesPersonnageUseCase gererFichesPersonnageUseCase(AventureRepository repository) {
        return new GererFichesPersonnageUseCase(repository);
    }

    @Bean
    public ModifierCommunauteUseCase modifierCommunauteUseCase(AventureRepository repository) {
        return new ModifierCommunauteUseCase(repository);
    }

    @Bean
    public AjoutCommunauteUseCase ajoutCommunauteUseCase(AventureRepository repository) {
        return new AjoutCommunauteUseCase(repository);
    }

    @Bean
    public AjoutPersonnageUseCase ajouterPersonnageUseCase(AventureRepository aventureRepository)
    {
        return new AjoutPersonnageUseCase(aventureRepository);
    }

    @Bean
    public ModifierPonderationUseCase modifierPonderationUseCase(AventureRepository repository) {
        return new ModifierPonderationUseCase(repository);
    }

    @Bean
    public ModifierObjectifUseCase modifierObjectifUseCase(AventureRepository repository) {
        return new ModifierObjectifUseCase(repository);
    }

    @Bean
    public AjoutObjectifUseCase ajouterObjectifUseCase(AventureRepository aventureRepository)
    {
        return new AjoutObjectifUseCase(aventureRepository);
    }

    @Bean
    public ModifierSceneUseCase modifierSceneUseCase(AventureRepository aventureRepository) {
        return new ModifierSceneUseCase(aventureRepository);
    }

    @Bean
    public AjoutSceneUseCase ajoutSceneUseCase(AventureRepository aventureRepository)
    {
        return new AjoutSceneUseCase(aventureRepository);
    }
    @Bean
    public ListerAventureUseCase listerAventureUseCase(AventureRepository aventureRepository)
    {
        return new ListerAventureUseCase(aventureRepository);
    }

    @Bean
    public SupprimerAventureUseCase supprimerAventureUseCase(AventureRepository aventureRepository){
        return new SupprimerAventureUseCase(aventureRepository);
    }

    @Bean
    public CreerAventureUseCase creerAventureUseCase(AventureRepository aventureRepository, GererUniversUseCase univers)
    {
        return new CreerAventureUseCase(aventureRepository, univers);
    }

}

