package es.uclm.esibuy.backend.preferencias.infrastructure.adapter.out.persistence;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface PreferenciasMongoRepository extends MongoRepository<PreferenciasDocument, String> {

    Optional<PreferenciasDocument> findByClienteId(String clienteId);

    void deleteByClienteId(String clienteId);

    // Sobre un array, MongoDB busca la categoría entre sus elementos; usa el índice por categorías (AB#530)
    List<PreferenciasDocument> findByCategorias(String categoriaId);
}
