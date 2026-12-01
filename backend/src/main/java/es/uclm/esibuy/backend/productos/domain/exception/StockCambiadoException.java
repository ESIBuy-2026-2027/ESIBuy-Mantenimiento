package es.uclm.esibuy.backend.productos.domain.exception;

/**
 * El stock del producto ha cambiado desde que el vendedor abrió el formulario de edición (HU34), p. ej. por una compra:
 * no se guarda la modificación, para no recuperar stock ya vendido.
 */
public class StockCambiadoException extends RuntimeException {

    public StockCambiadoException() {
        super("El stock del producto ha cambiado desde que se abrió para editarlo");
    }
}
