package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.persistence;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.data.mongodb.repository.Update;

public interface AlertaMongoRepository extends MongoRepository<AlertaDocument, String> {

    // Usa el índice cliente_fecha de AlertaDocument; la página trae también el total de alertas del cliente
    Page<AlertaDocument> findByClienteIdOrderByFechaDesc(String clienteId, Pageable pagina);

    // Las sin leer del cliente, en todas las páginas (contador de la campanita)
    long countByClienteIdAndLeidaFalse(String clienteId);

    // Usa el índice producto_tipo de AlertaDocument (AB#530)
    List<AlertaDocument> findByProductoIdAndTipo(String productoId, String tipo);

    // Las sin leer de ese producto y ese tipo (AB#529), por el mismo índice producto_tipo
    List<AlertaDocument> findByProductoIdAndTipoAndLeidaFalse(String productoId, String tipo);

    // Por id y cliente a la vez: una alerta de otro cliente no se encuentra (AB#531)
    Optional<AlertaDocument> findByIdAndClienteId(String id, String clienteId);

    // Marca como leídas las no leídas del cliente en una sola operación (AB#530); la fecha de modificación se pone a
    // mano porque la auditoría de Spring Data solo actúa al guardar documentos. Devuelve cuántas ha cambiado
    @Query("{ 'clienteId': ?0, 'leida': false }")
    @Update("{ '$set': { 'leida': true }, '$currentDate': { 'updatedAt': true } }")
    long marcarLeidasPorCliente(String clienteId);

    // Borra por id y cliente en una sola consulta: una alerta de otro cliente no se borra (AB#532). Devuelve cuántas
    // ha borrado (0 o 1)
    long deleteByIdAndClienteId(String id, String clienteId);
}
