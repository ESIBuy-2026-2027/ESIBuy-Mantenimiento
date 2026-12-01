package es.uclm.esibuy.backend.alertas.infrastructure.adapter.out.persistence;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import es.uclm.esibuy.backend.alertas.application.port.out.AlertaRepositoryPort;
import es.uclm.esibuy.backend.alertas.domain.model.Alerta;
import es.uclm.esibuy.backend.alertas.domain.model.AlertaPage;
import es.uclm.esibuy.backend.alertas.domain.model.TipoAlerta;

/** Adaptador de salida que implementa el repositorio de alertas con Spring Data MongoDB (AB#529). */
public class AlertaMongoAdapter implements AlertaRepositoryPort {

    private final AlertaMongoRepository repository;
    private final AlertaDocumentMapper mapper;

    public AlertaMongoAdapter(AlertaMongoRepository repository, AlertaDocumentMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public void guardarTodas(List<Alerta> alertas) {
        repository.saveAll(alertas.stream().map(mapper::aDocumento).toList());
    }

    @Override
    public Set<String> clientesConAlerta(String productoId, TipoAlerta tipo) {
        return repository.findByProductoIdAndTipo(productoId, tipo.name()).stream()
                .map(AlertaDocument::getClienteId)
                .collect(Collectors.toSet());
    }

    @Override
    public Set<String> clientesConAlertaSinLeer(String productoId, TipoAlerta tipo) {
        return repository.findByProductoIdAndTipoAndLeidaFalse(productoId, tipo.name()).stream()
                .map(AlertaDocument::getClienteId)
                .collect(Collectors.toSet());
    }

    @Override
    public AlertaPage buscarPorCliente(String clienteId, int pagina, int tamano) {
        Page<AlertaDocument> documentos = repository.findByClienteIdOrderByFechaDesc(clienteId,
                PageRequest.of(pagina, tamano));
        return new AlertaPage(documentos.stream().map(mapper::aDominio).toList(), pagina, tamano,
                documentos.getTotalElements());
    }

    @Override
    public long contarSinLeer(String clienteId) {
        return repository.countByClienteIdAndLeidaFalse(clienteId);
    }

    @Override
    public Optional<Alerta> buscarPorIdYCliente(String alertaId, String clienteId) {
        return repository.findByIdAndClienteId(alertaId, clienteId).map(mapper::aDominio);
    }

    @Override
    public Alerta guardar(Alerta alerta) {
        AlertaDocument documento = mapper.aDocumento(alerta);
        if (alerta.getId() != null) {
            // Actualización: se conserva la fecha de creación del documento guardado
            repository.findById(alerta.getId())
                    .ifPresent(guardado -> documento.setCreatedAt(guardado.getCreatedAt()));
        }
        return mapper.aDominio(repository.save(documento));
    }

    @Override
    public long marcarTodasComoLeidas(String clienteId) {
        return repository.marcarLeidasPorCliente(clienteId);
    }

    @Override
    public boolean eliminarPorIdYCliente(String alertaId, String clienteId) {
        return repository.deleteByIdAndClienteId(alertaId, clienteId) > 0;
    }
}
