import { estaPagado, filtrarLista, limpiar } from './viajes'

// Tipos de gasto que piden algo más que el monto.
// 'orden': número de referencia o de orden, y patente. 'trabajador': a quién se le paga; la patente es opcional.
const TIPOS = [
    { id: 101, nombre: 'Pago diario', pide: 'trabajador' },
    { id: 102, nombre: 'Daños', pide: 'orden' },
    { id: 103, nombre: 'Indemnizaciones', pide: 'orden' },
    { id: 104, nombre: 'Atrasos por devoluciones', pide: 'orden' },
]

// Las categorías quedan guardadas en cada equipo: a las que ya existen se les suman estas.
// Si ya había una con el mismo nombre se usa esa, y la que se eliminó en Ajustes no vuelve.
export const conTiposNuevos = (categorias) => {
    const mismoNombre = (a, b) => limpiar(a.nombre) === limpiar(b.nombre)
    const actuales = categorias.map(c => ({ ...c, ...(!c.pide && { pide: TIPOS.find(t => mismoNombre(t, c))?.pide }) }))
    const faltan = TIPOS.filter(t => !actuales.some(c => c.id === t.id || (!c.is_deleted && mismoNombre(t, c))))
    return [...actuales, ...faltan.map(t => ({ ...t, is_deleted: false }))]
}

// Pago diario de un trabajador en un mes ('AAAA-MM'): días, lo ya pagado y lo que queda por pagar.
// Los anotados antes de que existieran los días cuentan como uno.
export const pagoDiarioDelMes = (gastos, categorias, empleadoId, mes) => {
    const tipos = categorias.filter(c => c.pide === 'trabajador').map(c => c.id)
    const suyos = gastos.filter(g => !g.is_deleted && g.empleadoId === empleadoId && tipos.includes(g.categoriaId) && g.fecha?.startsWith(mes))
    const sumar = (lista, valor) => lista.reduce((s, g) => s + valor(g), 0)
    return {
        dias: sumar(suyos, g => g.dias || 1),
        pagado: sumar(suyos.filter(estaPagado), g => g.monto || 0),
        porPagar: sumar(suyos.filter(g => !estaPagado(g)), g => g.monto || 0),
    }
}

// Un gasto es de un viaje si tiene su mismo ID. Como un ID puede repetirse, la patente también debe calzar.
export const viajesConId = (viajes, idViaje) => {
    const id = limpiar(idViaje)
    return id ? viajes.filter(v => !v.is_deleted && limpiar(v.folio) === id) : []
}
export const gastosDelViaje = (gastos, viaje) => gastos.filter(g =>
    !g.is_deleted && (!g.patente || g.patente === viaje.patente) && viajesConId([viaje], g.idViaje).length > 0)

// Búsqueda por ID de viaje, número de orden o referencia, tipo de gasto, trabajador, patente o comentario,
// con los mismos filtros de los viajes más el de trabajadores.
export const buscarGastos = (gastos, { trabajadores = [], ...filtro }, nombreTipo) => filtrarLista(
    gastos.filter(g => !trabajadores.length || trabajadores.includes(g.empleadoId)),
    filtro,
    g => [g.idViaje, g.orden, g.referencia, nombreTipo(g), g.nombreEmpleado, g.patente, g.descripcion]
)
