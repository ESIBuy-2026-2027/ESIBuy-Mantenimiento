package es.uclm.esibuy.backend.estadisticas.infrastructure.adapter.in.web;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import es.uclm.esibuy.backend.estadisticas.application.port.in.ProductosMasVendidosUseCase;

/** Adaptador público para el ranking de los productos más vendidos. */
@RestController
@RequestMapping("/api/products/mas-vendidos")
public class ProductosMasVendidosController {

    private final ProductosMasVendidosUseCase productosMasVendidos;

    public ProductosMasVendidosController(ProductosMasVendidosUseCase productosMasVendidos) {
        this.productosMasVendidos = productosMasVendidos;
    }

    @GetMapping
    public List<ProductoMasVendidoResponse> consultar() {
        return productosMasVendidos.consultar().stream()
                .map(ProductoMasVendidoResponse::desde)
                .toList();
    }
}
