package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.persistence;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface AlertaMongoRepository extends MongoRepository<AlertaDocument, String> {

    // Usa el índice cliente_fecha de AlertaDocument
    List<AlertaDocument> findByClienteIdOrderByFechaDesc(String clienteId);

    // Usa el índice producto_tipo de AlertaDocument (AB#530)
    List<AlertaDocument> findByProductoIdAndTipo(String productoId, String tipo);

    // Por id y cliente a la vez: una alerta de otro cliente no se encuentra (AB#531)
    Optional<AlertaDocument> findByIdAndClienteId(String id, String clienteId);

    // Borra por id y cliente en una sola consulta: una alerta de otro cliente no se borra (AB#532). Devuelve cuántas
    // ha borrado (0 o 1)
    long deleteByIdAndClienteId(String id, String clienteId);
}
