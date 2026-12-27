package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.model.Aventure;
import aventure.solo.port.AventureRepository;
import aventure.solo.moteur.oracle.persistence.entity.AventureEntity;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
@Transactional
public class JpaAventureRepository implements AventureRepository {

    private final SpringDataAventureRepository repo;

    public JpaAventureRepository(SpringDataAventureRepository repo) {
        this.repo = repo;
    }

    @Override
    public Optional<Aventure> findById(UUID id) {
        return repo.findById(id)
                .map(AventureMapper::toDomain);
    }

    @Override
    public boolean delete(UUID id) {
        boolean result = repo.existsById(id);
        repo.deleteById(id);
        return result;
    }

    @Override
    public UUID save(Aventure aventure) {
        var personnages = aventure.getPersonnages();
        AventureEntity aventureEntity = repo.save(AventureMapper.toEntity(aventure));
        // Le mapping préserve l'ordre de la liste de l'agrégat lors de cette sauvegarde.
        // Restituer les identifiants générés sans rechercher un personnage par son nom.
        for (int i = 0; i < personnages.size(); i++) {
            if (personnages.get(i).getId() == null) {
                personnages.get(i).setId(aventureEntity.getPersonnages().get(i).getId());
            }
        }
        return  aventureEntity.getId();
    }

    @Override
    public List<Aventure> list() {
        List<Aventure> result = new ArrayList<>();
        repo.findAll().forEach(aventureEntity -> result.add(AventureMapper.toDomain(aventureEntity)));
        return result;
    }
}
