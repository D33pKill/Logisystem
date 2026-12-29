import { estaPagado, filtrarLista, limpiar } from './viajes'

// Tipos de gasto que piden algo más que el monto.
// 'orden': número de referencia o de orden, y patente. 'trabajador': a quién se le paga y cuántos días.
// 'viaje': a quién se le paga por un viaje. En los dos pagos la patente es opcional.
// 'camion': el pago a un camión externo por un viaje; lo que importa es la patente.
const TIPOS = [
    { id: 101, nombre: 'Pago diario', pide: 'trabajador' },
    { id: 102, nombre: 'Daños', pide: 'orden' },
    { id: 103, nombre: 'Indemnizaciones', pide: 'orden' },
    { id: 104, nombre: 'Atrasos por devoluciones', pide: 'orden' },
    { id: 105, nombre: 'Pago por viaje', pide: 'viaje' },
    { id: 106, nombre: 'Pago a camión externo', pide: 'camion' },
]

// Las categorías quedan guardadas en cada equipo: a las que ya existen se les suman estas.
// Si ya había una con el mismo nombre se usa esa, y la que se eliminó en Ajustes no vuelve.
export const conTiposNuevos = (categorias) => {
    const mismoNombre = (a, b) => limpiar(a.nombre) === limpiar(b.nombre)
    const actuales = categorias.map(c => ({ ...c, ...(!c.pide && { pide: TIPOS.find(t => mismoNombre(t, c))?.pide }) }))
    const faltan = TIPOS.filter(t => !actuales.some(c => c.id === t.id || (!c.is_deleted && mismoNombre(t, c))))
    return [...actuales, ...faltan.map(t => ({ ...t, is_deleted: false }))]
}

// Lo que un pago toma del viaje. rol: 'chofer', 'pioneta' o 'camion' (externo).
export const datosPago = (viaje, rol) => ({
    viajeId: viaje.id,
    rol,
    fecha: viaje.fecha,
    camionId: viaje.camionId,
    patente: viaje.patente,
    idViaje: viaje.folio,
    empleadoId: { chofer: viaje.empleadoId, pioneta: viaje.pionetaId }[rol] || null,
    nombreEmpleado: { chofer: viaje.nombreEmpleado, pioneta: viaje.nombrePioneta }[rol] || null,
})

// A quién se le paga: al camión externo o al trabajador
export const aQuien = (pago) => pago.rol === 'camion' ? pago.camionId : pago.empleadoId

// Los pagos que se anotaron junto con el viaje para ese puesto: el que está por pagar
// y el que ya se le pagó a ese mismo trabajador o camión.
export const pagosDelPuesto = (gastos, viajeId, rol, quien) => {
    const suyos = gastos.filter(g => !g.is_deleted && g.viajeId === viajeId && g.rol === rol)
    return { porPagar: suyos.find(g => !estaPagado(g)), pagado: suyos.find(g => estaPagado(g) && aQuien(g) === quien) }
}

// Cómo quedan los gastos por pagar después de anotar o modificar un viaje. montos: { chofer, pioneta, camion }
// Devuelve sólo los que cambian: sin id son nuevos, y con is_deleted se quitan. Un pago ya hecho no se toca.
export const pagosAlGuardar = (gastos, viaje, montos) => ['chofer', 'pioneta', 'camion'].flatMap(rol => {
    const datos = datosPago(viaje, rol)
    const { porPagar, pagado } = pagosDelPuesto(gastos, viaje.id, rol, aQuien(datos))
    const monto = Number(montos[rol])
    if (aQuien(datos) && !pagado && monto > 0) return [{ ...porPagar, ...datos, monto }]
    return porPagar ? [{ ...porPagar, is_deleted: true }] : []
})

// Pagos de un trabajador en un mes ('AAAA-MM'): días y viajes, lo ya pagado y lo que queda por pagar.
// Los pagos diarios anotados antes de que existieran los días cuentan como uno.
export const pagosDelMes = (gastos, categorias, empleadoId, mes) => {
    const pide = (g) => categorias.find(c => c.id === g.categoriaId)?.pide
    const suyos = gastos.filter(g => !g.is_deleted && g.empleadoId === empleadoId && ['trabajador', 'viaje'].includes(pide(g)) && g.fecha?.startsWith(mes))
    const sumar = (lista, valor) => lista.reduce((s, g) => s + valor(g), 0)
    return {
        dias: sumar(suyos.filter(g => pide(g) === 'trabajador'), g => g.dias || 1),
        viajes: suyos.filter(g => pide(g) === 'viaje').length,
        pagado: sumar(suyos.filter(estaPagado), g => g.monto || 0),
        porPagar: sumar(suyos.filter(g => !estaPagado(g)), g => g.monto || 0),
    }
}

// Un gasto es de un viaje si se anotó junto con él o si tiene su mismo ID.
// Como un ID puede repetirse, en ese caso la patente también debe calzar.
export const viajesConId = (viajes, idViaje) => {
    const id = limpiar(idViaje)
    return id ? viajes.filter(v => !v.is_deleted && limpiar(v.folio) === id) : []
}
export const gastosDelViaje = (gastos, viaje) => gastos.filter(g =>
    !g.is_deleted && (g.viajeId ? g.viajeId === viaje.id
        : (!g.patente || g.patente === viaje.patente) && viajesConId([viaje], g.idViaje).length > 0))

// Búsqueda por ID de viaje, número de orden o referencia, tipo de gasto, trabajador, patente o comentario,
// con los mismos filtros de los viajes más el de trabajadores.
export const buscarGastos = (gastos, { trabajadores = [], ...filtro }, nombreTipo) => filtrarLista(
    gastos.filter(g => !trabajadores.length || trabajadores.includes(g.empleadoId)),
    filtro,
    g => [g.idViaje, g.orden, g.referencia, nombreTipo(g), g.nombreEmpleado, g.patente, g.descripcion]
)
