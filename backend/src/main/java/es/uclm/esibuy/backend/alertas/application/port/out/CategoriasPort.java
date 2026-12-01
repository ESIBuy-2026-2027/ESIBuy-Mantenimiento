package es.uclm.esibuy.backend.alertas.application.port.out;

import java.util.Map;

/** Lo que las alertas necesitan de las categorías del catálogo (módulo de categorías, AB#530). */
public interface CategoriasPort {

    /** Nombre actual de cada categoría activa, por su id. */
    Map<String, String> nombresDeActivas();
}
