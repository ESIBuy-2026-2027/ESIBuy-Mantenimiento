package es.uclm.esibuy.backend.estadisticas.domain.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Predicate;

/** Rankings globales de ventas y valoraciones para el panel del administrador. */
public record EstadisticasAdministrador(List<ProductoMasVendido> productosMasVendidos,
        List<ValoracionProducto> productosMejorValorados, List<VendedorMasValorado> vendedoresMejorValorados,
        int pedidos, int unidadesVendidas, BigDecimal ingresos, List<EvolucionVentaAdministrador> evolucionVentas,
        Double valoracionMedia, int numeroValoraciones, List<DistribucionValoracion> distribucionValoraciones,
        int productos, int sinStock, int stockBajo, int noDisponibles,
        List<ProductoInventariado> productosStockBajo, List<ProductoInventariado> productosSinStock) {

    private static final int MAXIMO_RESULTADOS = 10;
    private static final int UMBRAL_STOCK_BAJO = 5;

    public static EstadisticasAdministrador calcular(List<VentaRegistrada> ventas, List<ProductoValorado> productos,
            ResumenValoracionesPlataforma valoraciones, LocalDate hoy, ZoneId zonaHoraria) {
        List<ProductoMasVendido> productosMasVendidos = calcularProductosMasVendidos(ventas, productos);
        List<ProductoValorado> valorados = productos.stream()
                .filter(producto -> producto.numeroValoraciones() > 0 && producto.valoracionMedia() != null)
                .toList();
        List<ValoracionProducto> productosMejorValorados = productosMejorValorados(valorados);
        List<VendedorMasValorado> vendedoresMejorValorados = vendedoresMejorValorados(valorados);
        List<ProductoInventariado> inventario = productos.stream()
                .map(EstadisticasAdministrador::productoInventariado)
                .toList();

        return new EstadisticasAdministrador(productosMasVendidos, productosMejorValorados,
                vendedoresMejorValorados, pedidos(ventas), unidadesVendidas(ventas), ingresos(ventas),
                evolucionVentas(ventas, hoy, zonaHoraria), valoraciones.media(), valoraciones.total(),
                valoraciones.distribucion(), inventario.size(), contar(inventario, producto -> producto.stock() == 0),
                contar(inventario, producto -> producto.stock() > 0 && producto.stock() <= UMBRAL_STOCK_BAJO),
                contar(inventario, producto -> !producto.disponible()), productosStockBajo(inventario),
                productosSinStock(inventario));
    }

    public static List<ProductoMasVendido> calcularProductosMasVendidos(List<VentaRegistrada> ventas,
            List<ProductoValorado> productos) {
        Map<String, String> imagenes = new HashMap<>();
        productos.forEach(producto -> imagenes.put(producto.productoId(), producto.imagen()));
        return productosMasVendidos(ventas, imagenes);
    }

    public static List<ProductoMasVendido> calcularProductosMasVendidosPublicos(
            List<VentaPublicaRegistrada> ventas, List<ProductoPublicoRanking> productos) {
        Map<String, String> imagenes = new HashMap<>();
        Set<String> idsDisponibles = new HashSet<>();
        productos.forEach(producto -> {
            imagenes.put(producto.productoId(), producto.imagen());
            idsDisponibles.add(producto.productoId());
        });
        List<VentaRegistrada> ventasDisponibles = ventas.stream()
                .filter(venta -> idsDisponibles.contains(venta.productoId()))
                .map(venta -> new VentaRegistrada("", venta.productoId(), venta.nombreProducto(), venta.unidades(),
                        BigDecimal.ZERO))
                .toList();
        return productosMasVendidos(ventasDisponibles, imagenes);
    }

    private static List<ProductoMasVendido> productosMasVendidos(List<VentaRegistrada> ventas,
            Map<String, String> imagenes) {
        Map<String, ProductoMasVendido> porProducto = new LinkedHashMap<>();
        for (VentaRegistrada venta : ventas) {
            String imagen = imagenes.getOrDefault(venta.productoId(), "");
            porProducto.merge(venta.productoId(),
                    new ProductoMasVendido(venta.productoId(), venta.nombreProducto(), venta.unidades(),
                            venta.importe(), imagen),
                    (acumulado, nueva) -> new ProductoMasVendido(acumulado.productoId(), acumulado.nombre(),
                            acumulado.unidades() + nueva.unidades(), acumulado.ingresos().add(nueva.ingresos()),
                            acumulado.imagen()));
        }
        return porProducto.values().stream()
                .sorted(Comparator.comparingInt(ProductoMasVendido::unidades).reversed()
                        .thenComparing(Comparator.comparing(ProductoMasVendido::ingresos).reversed())
                        .thenComparing(ProductoMasVendido::nombre, String.CASE_INSENSITIVE_ORDER))
                .limit(MAXIMO_RESULTADOS)
                .toList();
    }

    private static List<ValoracionProducto> productosMejorValorados(List<ProductoValorado> productos) {
        return productos.stream()
                .map(producto -> new ValoracionProducto(producto.productoId(), producto.nombre(),
                        producto.valoracionMedia(), producto.numeroValoraciones(), producto.imagen()))
                .sorted(Comparator.comparingDouble(ValoracionProducto::media).reversed()
                        .thenComparing(Comparator.comparingInt(ValoracionProducto::numero).reversed())
                        .thenComparing(ValoracionProducto::nombre, String.CASE_INSENSITIVE_ORDER))
                .limit(MAXIMO_RESULTADOS)
                .toList();
    }

    private static List<VendedorMasValorado> vendedoresMejorValorados(List<ProductoValorado> productos) {
        Map<String, ValoracionesVendedor> porVendedor = new LinkedHashMap<>();
        for (ProductoValorado producto : productos) {
            porVendedor.merge(producto.vendedorId(),
                    new ValoracionesVendedor(producto.valoracionMedia() * producto.numeroValoraciones(),
                            producto.numeroValoraciones()),
                    (acumulado, nuevas) -> new ValoracionesVendedor(
                            acumulado.sumaPonderada() + nuevas.sumaPonderada(),
                            acumulado.numeroValoraciones() + nuevas.numeroValoraciones()));
        }
        return porVendedor.entrySet().stream()
                .map(entrada -> new VendedorMasValorado(entrada.getKey(),
                        entrada.getValue().sumaPonderada() / entrada.getValue().numeroValoraciones(),
                        entrada.getValue().numeroValoraciones()))
                .sorted(Comparator.comparingDouble(VendedorMasValorado::media).reversed()
                        .thenComparing(Comparator.comparingInt(VendedorMasValorado::numeroValoraciones).reversed())
                        .thenComparing(VendedorMasValorado::vendedorId))
                .limit(MAXIMO_RESULTADOS)
                .toList();
    }

    private static int pedidos(List<VentaRegistrada> ventas) {
        return Math.toIntExact(ventas.stream().map(VentaRegistrada::pedidoId).distinct().count());
    }

    private static ProductoInventariado productoInventariado(ProductoValorado producto) {
        return new ProductoInventariado(producto.productoId(), producto.nombre(), producto.imagen(), producto.stock(),
                producto.disponible(), producto.valoracionMedia(), producto.numeroValoraciones());
    }

    private static int contar(List<ProductoInventariado> productos, Predicate<ProductoInventariado> condicion) {
        return Math.toIntExact(productos.stream().filter(condicion).count());
    }

    private static List<ProductoInventariado> productosStockBajo(List<ProductoInventariado> productos) {
        return productos.stream()
                .filter(producto -> producto.stock() > 0 && producto.stock() <= UMBRAL_STOCK_BAJO)
                .sorted(Comparator.comparingInt(ProductoInventariado::stock)
                        .thenComparing(ProductoInventariado::nombre, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    private static List<ProductoInventariado> productosSinStock(List<ProductoInventariado> productos) {
        return productos.stream()
                .filter(producto -> producto.stock() == 0)
                .sorted(Comparator.comparing(ProductoInventariado::nombre, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    private static int unidadesVendidas(List<VentaRegistrada> ventas) {
        return ventas.stream().mapToInt(VentaRegistrada::unidades).reduce(0, Math::addExact);
    }

    private static BigDecimal ingresos(List<VentaRegistrada> ventas) {
        return ventas.stream().map(VentaRegistrada::importe).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static List<EvolucionVentaAdministrador> evolucionVentas(List<VentaRegistrada> ventas, LocalDate hoy,
            ZoneId zonaHoraria) {
        Map<LocalDate, AcumuladoDia> porFecha = new LinkedHashMap<>();
        for (int diasAtras = 6; diasAtras >= 0; diasAtras--) {
            porFecha.put(hoy.minusDays(diasAtras), new AcumuladoDia());
        }
        for (VentaRegistrada venta : ventas) {
            if (venta.fechaPedido() == null) {
                continue;
            }
            LocalDate fecha = venta.fechaPedido().atZone(zonaHoraria).toLocalDate();
            AcumuladoDia acumulado = porFecha.get(fecha);
            if (acumulado != null) {
                acumulado.agregar(venta);
            }
        }
        return porFecha.entrySet().stream()
                .map(entrada -> new EvolucionVentaAdministrador(entrada.getKey(), entrada.getValue().pedidos.size(),
                        entrada.getValue().unidades, entrada.getValue().ingresos))
                .toList();
    }

    private record ValoracionesVendedor(double sumaPonderada, int numeroValoraciones) {
    }

    private static final class AcumuladoDia {
        private final Set<String> pedidos = new HashSet<>();
        private int unidades;
        private BigDecimal ingresos = BigDecimal.ZERO;

        private void agregar(VentaRegistrada venta) {
            pedidos.add(venta.pedidoId());
            unidades = Math.addExact(unidades, venta.unidades());
            ingresos = ingresos.add(venta.importe());
        }
    }
}
