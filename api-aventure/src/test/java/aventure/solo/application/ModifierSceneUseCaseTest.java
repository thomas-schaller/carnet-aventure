package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.model.Scene;
import aventure.solo.value.MaitriseScene;
import aventure.solo.port.AventureRepository;
import org.junit.jupiter.api.Test;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ModifierSceneUseCaseTest {
    @Test
    void modifiesOnlyTheSelectedSceneAndPreservesItsIdentityAndNumber() {
        AventureRepository repository = mock(AventureRepository.class);
        Aventure aventure = new Aventure("Voyage", 5);
        UUID aventureId = UUID.randomUUID();
        Scene first = new Scene("Départ", "Village");
        first.setId(UUID.randomUUID());
        Scene second = new Scene("Arrivée", "Château");
        second.setId(UUID.randomUUID());
        second.setBilan(MaitriseScene.MAITRISEE, 6, 5);
        aventure.ajouterScene(first);
        aventure.ajouterScene(second);
        when(repository.findById(aventureId)).thenReturn(Optional.of(aventure));
        Scene modification = new Scene("Nouveau titre", "<p>Nouvelle description</p>");
        modification.setNumeroScene(99);
        new ModifierSceneUseCase(repository).execute(aventureId, second.getId(), modification);
        assertEquals(2, aventure.getScenes().size());
        assertSame(first, aventure.getScenes().getFirst());
        assertSame(modification, aventure.getScenes().get(1));
        assertEquals(second.getId(), modification.getId());
        assertEquals(2, modification.getNumeroScene());
        assertEquals(MaitriseScene.MAITRISEE, modification.getMaitrise());
        assertEquals(6, modification.getChaosAvant()); assertEquals(5, modification.getChaosApres());
        assertEquals(5, aventure.getChaosFactor());
        verify(repository).save(aventure);
    }

    @Test
    void rejectsASceneThatDoesNotBelongToTheAdventure() {
        AventureRepository repository = mock(AventureRepository.class);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(new Aventure("Voyage", 5)));
        assertThrows(NoSuchElementException.class, () -> new ModifierSceneUseCase(repository)
                .execute(id, UUID.randomUUID(), new Scene("Titre", "Description")));
        verify(repository, never()).save(any());
    }

    @Test
    void persistenceMappingPreservesTheSceneIdentifierAndNumber() {
        Scene scene = new Scene("Titre", "<p>Description</p><p><img src=\"data:image/png;base64,aW1hZ2U=\"></p>");
        scene.setId(UUID.randomUUID());
        scene.setNumeroScene(4);
        scene.setBilan(MaitriseScene.HORS_CONTROLE, 5, 6);
        var entity = aventure.solo.moteur.oracle.persistence.mapper.AventureMapper.toEntity(scene, null);
        Scene restored = aventure.solo.moteur.oracle.persistence.mapper.AventureMapper.toDomain(entity);
        assertEquals(scene.getId(), restored.getId());
        assertEquals(4, restored.getNumeroScene());
        assertEquals(scene.getDescription(), restored.getDescription());
        var mapper = new aventure.solo.mapper.SceneMapperImpl();
        assertEquals(scene.getDescription(), mapper.toDomain(mapper.toDTO(restored)).getDescription());
        assertEquals(MaitriseScene.HORS_CONTROLE, mapper.toDomain(mapper.toDTO(restored)).getMaitrise());
        assertEquals(6, mapper.toDomain(mapper.toDTO(restored)).getChaosApres());
        assertEquals(scene.getId(), new aventure.solo.mapper.SceneMapperImpl().toDTO(restored).getId());
    }
}
