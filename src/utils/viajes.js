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

// Montos de un viaje nuevo o modificado. Si no cambió ni el monto ni el IVA se
// respetan los guardados: los registros antiguos traían el IVA ya incluido.
export const montosDe = (data, previo) => {
    const igual = previo && Number(data.montoCliente) === previo.montoCliente && !!data.aplicarIva === !!previo.aplicarIva
    if (!igual) return calcularMontos(data.montoCliente, data.aplicarIva)
    const total = totalViaje(previo)
    const neto = previo.montoBase ?? total
    return { neto, iva: previo.iva ?? total - neto, total }
}

// La tarifa queda fija al anotar el viaje; sólo se vuelve a buscar si cambia el camión o el tipo.
export const tarifaDe = (data, previo, buscarTarifa) => {
    const igual = previo && previo.camionId === data.camionId && previo.tipoOperacionId === data.tipoOperacionId
    return (igual ? previo.tarifaCamion : null) ?? buscarTarifa(data.camionId, data.tipoOperacionId)
}

// Búsqueda por ID de viaje (folio), proforma, factura o patente, dentro de un rango de fechas
// y, si se eligieron, sólo de esas patentes.
// Ignora espacios, guiones, puntos y mayúsculas. Lo que calza exacto va primero.
const limpiar = (t) => String(t ?? '').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '')
export const buscarViajes = (viajes, { texto = '', desde = '', hasta = '', patentes = [] }) => {
    const buscado = limpiar(texto)
    // si las fechas vienen al revés, se dan vuelta
    const [inicio, fin] = desde && hasta && desde > hasta ? [hasta, desde] : [desde, hasta]
    const claves = (v) => [v.folio, v.proforma, v.factura, v.patente].map(limpiar)
    const exacto = (v) => claves(v).includes(buscado)
    const lista = viajes.filter(v =>
        (!inicio || v.fecha >= inicio) && (!fin || v.fecha <= fin) &&
        (!patentes.length || patentes.includes(v.patente)) &&
        (!buscado || claves(v).some(c => c.includes(buscado))))
    return buscado ? lista.sort((a, b) => exacto(b) - exacto(a)) : lista
}
