// montoCliente es lo que se anota (neto). Si aplica IVA, se SUMA el 19%.
export const calcularMontos = (montoCliente, aplicarIva) => {
    const neto = Number(montoCliente) || 0
    const iva = aplicarIva ? Math.round(neto * 0.19) : 0
    return { neto, iva, total: neto + iva }
}

// Los registros anteriores no tienen estos campos: se consideran pagados
// y el monto anotado era ya el total.
export const estaPagado = (f) => f.pagado !== false
export const totalViaje = (f) => f.montoTotal ?? f.montoCliente ?? 0
