package es.uclm.esibuy.backend.productos.application.service;

import es.uclm.esibuy.backend.categorias.application.port.out.CategoriaRepositoryPort;
import es.uclm.esibuy.backend.categorias.domain.exception.CategoriaNoEncontradaException;
import es.uclm.esibuy.backend.categorias.domain.model.EstadoCategoria;
import es.uclm.esibuy.backend.productos.application.port.in.CrearProductoCommand;
import es.uclm.esibuy.backend.productos.application.port.in.GestionProductosUseCase;
import es.uclm.esibuy.backend.productos.application.port.in.ModificarProductoCommand;
import es.uclm.esibuy.backend.productos.application.port.out.AlertasFavoritosPort;
import es.uclm.esibuy.backend.productos.application.port.out.AnalisisImagenPort;
import es.uclm.esibuy.backend.productos.application.port.out.ProductoRepositoryPort;
import es.uclm.esibuy.backend.productos.application.port.out.ResultadoAnalisis;
import es.uclm.esibuy.backend.productos.application.port.out.UsuarioEnSesionPort;
import es.uclm.esibuy.backend.productos.domain.exception.ImagenNoSeguraException;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoDuplicadoException;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoNoEncontradoException;
import es.uclm.esibuy.backend.productos.domain.exception.ProductoInvalidoException;
import es.uclm.esibuy.backend.productos.domain.exception.StockCambiadoException;
import es.uclm.esibuy.backend.productos.domain.model.DatosProducto;
import es.uclm.esibuy.backend.productos.domain.model.Producto;
import org.springframework.security.access.prepost.PreAuthorize;
import es.uclm.esibuy.backend.shared.seguridad.Permisos;

public class GestionProductosService implements GestionProductosUseCase {

    private final ProductoRepositoryPort productoRepository;
    private final CategoriaRepositoryPort categoriaRepository;
    private final UsuarioEnSesionPort usuarioEnSesion;
    private final AnalisisImagenPort analisisImagen;
    private final AlertasFavoritosPort alertas;

    public GestionProductosService(ProductoRepositoryPort productoRepository, CategoriaRepositoryPort categoriaRepository,
            UsuarioEnSesionPort usuarioEnSesion, AnalisisImagenPort analisisImagen, AlertasFavoritosPort alertas) {
        this.productoRepository = productoRepository;
        this.categoriaRepository = categoriaRepository;
        this.usuarioEnSesion = usuarioEnSesion;
        this.analisisImagen = analisisImagen;
        this.alertas = alertas;
    }

    @PreAuthorize(Permisos.SOLO_VENDEDOR_PROPIO_EN_COMANDO)
    @Override
    public Producto crear(CrearProductoCommand comando) {
        String vendedorId = usuarioEnSesion.idPorCorreo(comando.emailVendedor());
        validarCategoriaActiva(comando.categoriaId());

        // Las reglas del producto se validan en el dominio: si algo está mal, el
        // constructor de Producto lanza
        // la excepción y no se guarda nada. No se comprueba que el vendedor exista: el
        // correo viene de la sesión.
        Producto producto = new Producto(
                null,
                new DatosProducto(
                        new DatosProducto.DatosBasicos(
                                vendedorId,
                                comando.nombre(),
                                comando.descripcion(),
                                comando.precio(),
                                comando.stock(),
                                comando.categoriaId(),
                                comando.imagen()),
                        new DatosProducto.Configuracion(
                                comando.disponible(),
                                comando.descuento(),
                                comando.descuentoPremium()),
                        new DatosProducto.Valoraciones(null, 0)));
        // Comprobación previa para dar el 409 en el caso normal; el índice único de
        // MongoDB cubre la carrera.
        if (productoRepository.existePorVendedorYNombre(vendedorId, producto.getNombre())) {
            throw new ProductoDuplicadoException();
        }
        Producto guardado = productoRepository.guardar(conImagenAnalizada(producto));
        // Alertas de las categorías favoritas (AB#530): un producto creado activo es nuevo en el catálogo
        if (guardado.isDisponible()) {
            alertas.notificarActivacion(guardado);
        }
        return guardado;
    }

    // Decisión del equipo (AB#530): se avisa de producto nuevo cada vez que se activa, recién creado o no
    private void avisarSiSeHaActivado(Producto antes, Producto despues) {
        if (!antes.isDisponible() && despues.isDisponible()) {
            alertas.notificarActivacion(despues);
        }
    }


    private static void exigirStockEsperado(Producto actual, Integer stockEsperado) {
        if (stockEsperado != null && actual.getStock() != stockEsperado) {
            throw new StockCambiadoException();
        }
    }

    private void validarCategoriaActiva(String categoriaId) {
        if (categoriaId == null || categoriaId.isBlank()) {
            throw new ProductoInvalidoException("La categoría es obligatoria");
        }
        boolean activa = categoriaRepository.buscarPorId(categoriaId)
                .map(categoria -> categoria.estado() == EstadoCategoria.ACTIVA)
                .orElse(false);
        if (!activa) {
            throw new CategoriaNoEncontradaException();
        }
    }

    // Antivirus de la URL de la imagen (HU31, T397), decisión del equipo: una
    // imagen maliciosa no se guarda y, si el
    // antivirus no da resultado, el producto se guarda sin imagen. Sin imagen,
    // Producto la deja vacía ("") y no se
    // analiza nada.
    // PENDIENTE DE DECIDIR (equipo, frontend): avisar al vendedor de que su imagen
    // se ha descartado; hoy solo lo ve
    // porque la respuesta trae la imagen vacía.
    private Producto conImagenAnalizada(Producto producto) {
        if (producto.getImagen().isEmpty()) {
            return producto;
        }
        ResultadoAnalisis resultado = analisisImagen.analizar(producto.getImagen());
        if (resultado == ResultadoAnalisis.MALICIOSA) {
            throw new ImagenNoSeguraException();
        }
        return resultado == ResultadoAnalisis.SIN_RESULTADO ? producto.sinImagen() : producto;
    }

    @PreAuthorize(Permisos.SOLO_VENDEDOR_PROPIO)
    @Override
    public Producto consultarMiProducto(String emailVendedor, String productoId) {
        String vendedorId = usuarioEnSesion.idPorCorreo(emailVendedor);
        // Un producto de otro vendedor se trata igual que uno inexistente, para no
        // revelar que existe.
        return productoRepository.buscarPorId(productoId)
                .filter(producto -> producto.getVendedorId().equals(vendedorId))
                .orElseThrow(ProductoNoEncontradoException::new);
    }

    @PreAuthorize(Permisos.SOLO_VENDEDOR_PROPIO_EN_COMANDO)
    @Override
    public Producto modificarMiProducto(ModificarProductoCommand comando) {
        Producto actual = consultarMiProducto(comando.emailVendedor(), comando.productoId());
        // Decisión del equipo: si el stock ya no es el que vio el vendedor (p. ej. ha habido una compra), no se guarda,
        // para no recuperar stock ya vendido; el formulario le avisa para que lo recargue
        exigirStockEsperado(actual, comando.stockEsperado());
        validarCategoriaActiva(comando.categoriaId());
        // El id y el vendedor se conservan: así se actualiza el mismo documento y sigue
        // siendo del mismo vendedor.
        Producto modificado = new Producto(
                actual.getId(),
                new DatosProducto(
                        new DatosProducto.DatosBasicos(
                                actual.getVendedorId(),
                                comando.nombre(),
                                comando.descripcion(),
                                comando.precio(),
                                comando.stock(),
                                comando.categoriaId(),
                                comando.imagen()),
                        new DatosProducto.Configuracion(
                                comando.disponible(),
                                comando.descuento(),
                                comando.descuentoPremium()),
                        new DatosProducto.Valoraciones(
                                actual.getValoracionMedia(),
                                actual.getNumeroValoraciones())));
        // Solo se comprueba si cambia el nombre: si no, el repositorio encontraría el
        // propio producto. Como el índice
        // único, no se distinguen mayúsculas; la carrera con otra modificación la sigue
        // cubriendo ese índice.
        boolean cambiaElNombre = !modificado.getNombre().equalsIgnoreCase(actual.getNombre());
        if (cambiaElNombre
                && productoRepository.existePorVendedorYNombre(modificado.getVendedorId(), modificado.getNombre())) {
            throw new ProductoDuplicadoException();
        }
        // La imagen solo se analiza si cambia: la que ya estaba guardada pasó el
        // antivirus al guardarla (decisión del
        // equipo, para no gastar la cuota de VirusTotal en cada modificación)
        boolean cambiaLaImagen = !modificado.getImagen().equals(actual.getImagen());
        Producto aGuardar = cambiaLaImagen ? conImagenAnalizada(modificado) : modificado;
        // Con stock esperado, la condición se repite al guardar, en la misma operación: cubre una compra hecha entre la
        // lectura de arriba y el guardado
        Producto guardado = comando.stockEsperado() == null
                ? productoRepository.guardar(aGuardar)
                : productoRepository.modificarSiStockEs(aGuardar, comando.stockEsperado())
                        .orElseThrow(StockCambiadoException::new);
        // Alertas de los favoritos (AB#529): bajada de precio o vuelta a estar disponible
        alertas.notificarCambio(actual, guardado);
        // Editar no avisa de producto nuevo, salvo que la edición active el producto (AB#530)
        avisarSiSeHaActivado(actual, guardado);
        return guardado;
    }

    @PreAuthorize(Permisos.SOLO_VENDEDOR_PROPIO)
    @Override
    public void eliminarMiProducto(String emailVendedor, String productoId) {
        // Si el producto no existe o es de otro vendedor, consultarMiProducto lanza la
        // excepción y no se borra nada.
        Producto propio = consultarMiProducto(emailVendedor, productoId);
        productoRepository.eliminar(propio.getId());
    }

    @PreAuthorize(Permisos.SOLO_VENDEDOR_PROPIO)
    @Override
    public Producto cambiarDisponibilidadMiProducto(String emailVendedor, String productoId, boolean disponible) {
        Producto propio = consultarMiProducto(emailVendedor, productoId);
        // Solo cambia la disponibilidad, en una sola operación: no pisa el stock de una compra que ocurra a la vez, y
        // las alertas se calculan con el producto como estaba de verdad (dos activaciones a la vez avisan una vez)
        Producto antes = productoRepository.cambiarDisponibilidad(propio.getId(), disponible)
                .orElseThrow(ProductoNoEncontradoException::new);
        Producto despues = antes.conDisponibilidad(disponible);
        // Alertas de los favoritos (AB#529): un producto activado puede volver a estar disponible
        alertas.notificarCambio(antes, despues);
        // Y de las categorías favoritas (AB#530): un producto activado es nuevo en el catálogo
        avisarSiSeHaActivado(antes, despues);
        return despues;
    }
}
