import { filtrarLista, limpiar } from './viajes'

// Tipos de gasto que piden algo más que el monto.
// 'orden': número de orden y patente. 'trabajador': a quién se le paga; la patente es opcional.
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

// Búsqueda por número de orden, tipo de gasto, trabajador, patente o descripción,
// con los mismos filtros de los viajes más el de trabajadores.
export const buscarGastos = (gastos, { trabajadores = [], ...filtro }, nombreTipo) => filtrarLista(
    gastos.filter(g => !trabajadores.length || trabajadores.includes(g.empleadoId)),
    filtro,
    g => [g.orden, nombreTipo(g), g.nombreEmpleado, g.patente, g.descripcion]
)
