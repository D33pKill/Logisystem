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

// Los camiones de otros dueños: se les paga por cada viaje
export const esExterno = (camion) => camion?.tipo === 'subcontratado'

// Los viajes de un mes ('AAAA-MM') de un trabajador, como chofer o como pioneta.
// En un camión externo se le paga sólo al dueño, así que esos viajes van aparte y no se le suman al trabajador.
export const viajesDelTrabajador = (viajes, camiones, empleadoId, mes) => {
    const externos = new Set(camiones.filter(esExterno).map(c => c.id))
    const suyos = viajes.filter(v => !v.is_deleted && v.fecha?.startsWith(mes) && [v.empleadoId, v.pionetaId].includes(empleadoId))
    const propios = suyos.filter(v => !externos.has(v.camionId))
    return {
        chofer: propios.filter(v => v.empleadoId === empleadoId),
        pioneta: propios.filter(v => v.pionetaId === empleadoId),
        externos: suyos.filter(v => externos.has(v.camionId)),
    }
}

// La tarifa queda fija al anotar el viaje; sólo se vuelve a buscar si cambia el camión o el tipo.
export const tarifaDe = (data, previo, buscarTarifa) => {
    const igual = previo && previo.camionId === data.camionId && previo.tipoOperacionId === data.tipoOperacionId
    return (igual ? previo.tarifaCamion : null) ?? buscarTarifa(data.camionId, data.tipoOperacionId)
}

// Una proforma agrupa muchos viajes. Sólo se perdonan espacios y mayúsculas, porque con
// esto se decide de qué viajes se borra el número. En blanco no es una proforma.
const claveProforma = (p) => String(p ?? '').replace(/\s/g, '').toLowerCase()
export const mismaProforma = (a, b) => claveProforma(a) !== '' && claveProforma(a) === claveProforma(b)

// Proformas de una lista de viajes, con cuántos viajes tiene cada una.
export const proformasDe = (viajes) => {
    const grupos = new Map()
    viajes.forEach(({ proforma }) => {
        const clave = claveProforma(proforma)
        if (!clave) return
        const grupo = grupos.get(clave) || { numero: String(proforma).trim(), cantidad: 0 }
        grupo.cantidad++
        grupos.set(clave, grupo)
    })
    return [...grupos.values()]
}

// Filtro común de viajes y gastos: texto, rango de fechas y patentes. claves dice en qué datos
// se busca el texto. Ignora espacios, guiones, puntos, tildes y mayúsculas. Lo que calza exacto va primero.
export const limpiar = (t) => String(t ?? '').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '')
export const filtrarLista = (lista, { texto = '', desde = '', hasta = '', patentes = [] }, claves) => {
    const buscado = limpiar(texto)
    // si las fechas vienen al revés, se dan vuelta
    const [inicio, fin] = desde && hasta && desde > hasta ? [hasta, desde] : [desde, hasta]
    const textos = (x) => claves(x).map(limpiar)
    const exacto = (x) => textos(x).includes(buscado)
    const encontrados = lista.filter(x =>
        (!inicio || x.fecha >= inicio) && (!fin || x.fecha <= fin) &&
        (!patentes.length || patentes.includes(x.patente)) &&
        (!buscado || textos(x).some(c => c.includes(buscado))))
    return buscado ? encontrados.sort((a, b) => exacto(b) - exacto(a)) : encontrados
}

// Búsqueda por ID de viaje (folio), proforma, factura o patente y, si se eligió, sólo de una proforma.
// Una proforma que existe tal cual trae sólo sus viajes (la 12 no trae la 123); si no existe, sirve
// como parte del número. conDano deja sólo los que vienen con un bulto dañado.
export const buscarViajes = (viajes, { proforma = '', conDano = false, ...filtro }) => {
    const hayProforma = viajes.some(v => mismaProforma(v.proforma, proforma))
    const suyos = viajes.filter(v => (!conDano || v.bultoDanado) &&
        (hayProforma ? mismaProforma(v.proforma, proforma) : limpiar(v.proforma).includes(limpiar(proforma))))
    return filtrarLista(suyos, filtro, v => [v.folio, v.proforma, v.factura, v.patente])
}
