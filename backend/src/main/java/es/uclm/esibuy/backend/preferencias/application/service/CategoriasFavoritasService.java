package es.uclm.esibuy.backend.preferencias.application.service;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;

import es.uclm.esibuy.backend.preferencias.application.port.in.CategoriasFavoritasUseCase;
import es.uclm.esibuy.backend.preferencias.application.port.out.PreferenciasRepositoryPort;
import es.uclm.esibuy.backend.shared.seguridad.Permisos;

/** Clientes que tienen una categoría como favorita, para las alertas de producto nuevo (AB#530). */
public class CategoriasFavoritasService implements CategoriasFavoritasUseCase {

    private final PreferenciasRepositoryPort preferenciasRepository;

    public CategoriasFavoritasService(PreferenciasRepositoryPort preferenciasRepository) {
        this.preferenciasRepository = preferenciasRepository;
    }

    // Lo consulta el vendedor que activa su producto, al crearlo o después
    @PreAuthorize(Permisos.SOLO_VENDEDOR)
    @Override
    public List<String> clientesConCategoriaFavorita(String categoriaId) {
        return preferenciasRepository.clientesConCategoria(categoriaId);
    }
}
