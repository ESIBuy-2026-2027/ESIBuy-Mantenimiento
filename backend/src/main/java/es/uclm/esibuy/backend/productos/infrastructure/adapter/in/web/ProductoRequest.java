package es.uclm.esibuy.backend.productos.infrastructure.adapter.in.web;

import java.math.BigDecimal;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import es.uclm.esibuy.backend.productos.application.port.in.CrearProductoCommand;
import es.uclm.esibuy.backend.productos.application.port.in.ModificarProductoCommand;

/**
 * Cuerpo del alta (HU31) y de la modificación (HU34) de un producto. No lleva vendedor: sale de la sesión.
 * {@code stockEsperado} solo cuenta al modificar: el stock que vio el vendedor al abrir el formulario (opcional).
 */
public record ProductoRequest(
        @NotBlank @Size(max = 100) String nombre,
        @Size(max = 1000) String descripcion,
        @NotNull @DecimalMin(value = "0", inclusive = false) @Digits(integer = 18, fraction = 2) BigDecimal precio,
        @NotNull @Min(0) Integer stock,
        @NotBlank String categoriaId,
        @Pattern(regexp = "(?i)(https?://\\S+|/api/product-images/[a-f0-9]{24})?") String imagen,
        @NotNull Boolean disponible,
        @NotNull @Valid DescuentoDto descuento,
        @NotNull @Valid DescuentoDto descuentoPremium,
        @Min(0) Integer stockEsperado
) {

    CrearProductoCommand aComando(String emailVendedor) {
        return new CrearProductoCommand(emailVendedor, nombre, descripcion, precio, stock, categoriaId, imagen,
                disponible, descuento.aDominio(), descuentoPremium.aDominio());
    }

    ModificarProductoCommand aComandoModificacion(String emailVendedor, String productoId) {
        return new ModificarProductoCommand(emailVendedor, productoId, nombre, descripcion, precio, stock, categoriaId,
                imagen, disponible, descuento.aDominio(), descuentoPremium.aDominio(), stockEsperado);
    }
}
