import { estaPagado, esExterno, filtrarLista, totalViaje, viajesDelTrabajador } from './viajes'
import { buscarGastos, pagosDelMes } from './gastos'
import { fechaHoy, verFecha } from './fecha'

// Lo que se puede descargar; cada parte es una hoja del Excel
export const PARTES = [['ingresos', 'Ingresos'], ['gastos', 'Gastos'], ['vueltas', 'Vueltas'], ['dias', 'Días trabajados']]

const porFecha = (a, b) => (a.fecha || '').localeCompare(b.fecha || '') || a.id - b.id
const diaDePago = (x) => estaPagado(x) && x.fechaPago ? fechaHoy(new Date(x.fechaPago)) : null

// Viajes y gastos que calzan con lo elegido. Un viaje es del trabajador si fue de chofer o de pioneta.
// Con varios trabajadores sale todo lo que hizo cada uno, no sólo lo que hicieron juntos.
export const elegirDatos = ({ fletes, gastos }, { desde, hasta, patentes, trabajadores }) => ({
    viajes: filtrarLista(
        fletes.filter(v => !v.is_deleted && (!trabajadores.length || trabajadores.some(id => id === v.empleadoId || id === v.pionetaId))),
        { desde, hasta, patentes }, () => []
    ).sort(porFecha),
    gastos: buscarGastos(gastos.filter(g => !g.is_deleted), { desde, hasta, patentes, trabajadores }, () => '').sort(porFecha),
})

// Una fila por trabajador, con las mismas cuentas de Liquidaciones. El mes va en blanco porque las fechas ya se filtraron.
const filasTrabajadores = ({ viajes, gastos }, { camiones, empleados, maestros }, elegidos) => {
    const conAlgo = new Map()
    viajes.forEach(v => { conAlgo.set(v.empleadoId, v.nombreEmpleado); conAlgo.set(v.pionetaId, v.nombrePioneta) })
    gastos.forEach(g => conAlgo.set(g.empleadoId, g.nombreEmpleado))
    return [...conAlgo]
        .filter(([id]) => id && (!elegidos.length || elegidos.includes(id)))
        .map(([id, guardado]) => {
            const { chofer, pioneta, externos } = viajesDelTrabajador(viajes, camiones, id, '')
            const suyos = [...chofer, ...pioneta, ...externos]
            const fechas = [...new Set(suyos.map(v => v.fecha))].sort()
            const pagos = pagosDelMes(gastos, maestros.categoriasGasto, id, '')
            const empleado = empleados.find(e => e.id === id)
            return [
                empleado?.nombre || guardado, empleado?.cargo, fechas.length, fechas.map(f => verFecha(f).slice(0, 5)).join(', '),
                chofer.length, pioneta.length, externos.length, [...new Set(suyos.map(v => v.patente))].sort().join(', '),
                pagos.dias, pagos.pagado, pagos.porPagar,
            ]
        })
        // el que sólo tiene otro gasto a su nombre, como un daño, no trabajó en esas fechas
        .filter(([, , dias, , , , , , diasPagados, pagado, porPagar]) => dias || diasPagados || pagado || porPagar)
        .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
}

const COLUMNAS = {
    viaje: [
        { titulo: 'Fecha', tipo: 'fecha', ancho: 12 }, { titulo: 'ID de viaje', tipo: 'texto' }, { titulo: 'Camión', tipo: 'texto', ancho: 12 },
        { titulo: 'Dueño', tipo: 'texto', ancho: 11 }, { titulo: 'Chofer', tipo: 'texto', ancho: 24 }, { titulo: 'Pioneta', tipo: 'texto', ancho: 24 },
        { titulo: 'Tipo de viaje', tipo: 'texto', ancho: 22 },
    ],
    cobro: [
        { titulo: 'Proforma', tipo: 'texto' }, { titulo: 'Factura', tipo: 'texto' }, { titulo: 'Neto', tipo: 'pesos', suma: true },
        { titulo: 'IVA', tipo: 'pesos', suma: true }, { titulo: 'Total', tipo: 'pesos', suma: true }, { titulo: 'Estado', tipo: 'texto', ancho: 13 },
        { titulo: 'Fecha de pago', tipo: 'fecha', ancho: 16 }, { titulo: 'Comentario', tipo: 'texto', ancho: 36 },
    ],
    gasto: [
        { titulo: 'Fecha', tipo: 'fecha', ancho: 12 }, { titulo: 'Tipo de gasto', tipo: 'texto', ancho: 26 }, { titulo: 'Trabajador', tipo: 'texto', ancho: 24 },
        { titulo: 'Camión', tipo: 'texto', ancho: 12 }, { titulo: 'ID de viaje', tipo: 'texto' }, { titulo: 'N° de orden', tipo: 'texto' },
        { titulo: 'Referencia', tipo: 'texto' }, { titulo: 'Días', tipo: 'numero', ancho: 9, suma: true }, { titulo: 'Valor del día', tipo: 'pesos', ancho: 15 },
        { titulo: 'Monto', tipo: 'pesos', suma: true }, { titulo: 'Estado', tipo: 'texto', ancho: 13 }, { titulo: 'Fecha de pago', tipo: 'fecha', ancho: 16 },
        { titulo: 'Banco', tipo: 'texto', ancho: 18 }, { titulo: 'Comentario', tipo: 'texto', ancho: 36 },
    ],
    trabajador: [
        { titulo: 'Trabajador', tipo: 'texto', ancho: 24 }, { titulo: 'Cargo', tipo: 'texto' }, { titulo: 'Días con vueltas', tipo: 'numero', ancho: 18, suma: true },
        { titulo: 'Qué días', tipo: 'texto', ancho: 40 }, { titulo: 'Vueltas como chofer', tipo: 'numero', ancho: 22, suma: true },
        { titulo: 'Vueltas como pioneta', tipo: 'numero', ancho: 23, suma: true }, { titulo: 'En camión externo', tipo: 'numero', ancho: 20, suma: true },
        { titulo: 'Camiones', tipo: 'texto', ancho: 26 }, { titulo: 'Días de pago diario', tipo: 'numero', ancho: 21, suma: true },
        { titulo: 'Ya pagado', tipo: 'pesos', suma: true }, { titulo: 'Por pagar', tipo: 'pesos', suma: true },
    ],
}

const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

// Las hojas para crearExcel. partes: las elegidas de PARTES
export const hojasInforme = (datos, contexto, filtro, partes) => {
    const { camiones, empleados, maestros } = contexto
    const { viajes, gastos } = datos
    const nombreDe = (lista, id) => lista.find(x => x.id === id)?.nombre
    const datosViaje = (v) => [
        v.fecha, v.folio, v.patente, esExterno(camiones.find(c => c.id === v.camionId)) ? 'Externo' : 'Propio',
        v.nombreEmpleado, v.nombrePioneta, nombreDe(maestros.tiposOperacion, v.tipoOperacionId),
    ]
    const nombres = filtro.trabajadores.map(id => nombreDe(empleados, id)).filter(Boolean)
    const elegido = [
        textoFechas(filtro),
        `Camiones: ${filtro.patentes.join(', ') || 'todos'}`,
        `Trabajadores: ${nombres.join(', ') || 'todos'}`,
    ].join('  |  ')
    const hojas = {
        ingresos: () => ({
            nota: cuantos(viajes.length, 'viaje', 'viajes'),
            columnas: [...COLUMNAS.viaje, ...COLUMNAS.cobro],
            filas: viajes.map(v => {
                // los viajes antiguos sólo tienen el total
                const total = totalViaje(v), neto = v.montoBase ?? total
                return [...datosViaje(v), v.proforma, v.factura, neto, v.iva ?? total - neto, total, estaPagado(v) ? 'Pagado' : 'Por cobrar', diaDePago(v), v.descripcion]
            }),
        }),
        gastos: () => ({
            nota: cuantos(gastos.length, 'gasto', 'gastos'),
            columnas: COLUMNAS.gasto,
            filas: gastos.map(g => [
                g.fecha, nombreDe(maestros.categoriasGasto, g.categoriaId) || 'Gasto', g.nombreEmpleado, g.patente, g.idViaje, g.orden, g.referencia,
                g.dias, g.valorDia, g.monto, estaPagado(g) ? 'Pagado' : 'Por pagar', diaDePago(g), nombreDe(maestros.bancos, g.bancoId), g.descripcion,
            ]),
        }),
        vueltas: () => ({ nota: cuantos(viajes.length, 'vuelta', 'vueltas'), columnas: COLUMNAS.viaje, filas: viajes.map(datosViaje) }),
        dias: () => {
            const filas = filasTrabajadores(datos, contexto, filtro.trabajadores)
            const aviso = filtro.patentes.length ? '  |  No incluye pagos anotados sin patente' : ''
            return { nota: cuantos(filas.length, 'trabajador', 'trabajadores') + aviso, columnas: COLUMNAS.trabajador, filas }
        },
    }
    return PARTES.filter(([id]) => partes.includes(id)).map(([id, nombre]) => {
        const hoja = hojas[id]()
        return { ...hoja, nombre, titulo: `Transportes López: ${nombre.toLowerCase()}`, nota: `${elegido}  |  ${hoja.nota}` }
    })
}

// 'Del 01-12-2026 al 31-12-2026'. Las fechas pueden venir al revés o faltar.
const textoFechas = ({ desde, hasta }) => {
    const [inicio, fin] = desde && hasta && desde > hasta ? [hasta, desde] : [desde, hasta]
    if (inicio && fin) return `Del ${verFecha(inicio)} al ${verFecha(fin)}`
    return inicio ? `Desde el ${verFecha(inicio)}` : fin ? `Hasta el ${verFecha(fin)}` : 'Todas las fechas'
}

export const nombreArchivo = (filtro, partes) => {
    const nombres = PARTES.filter(([id]) => partes.includes(id)).map(([, nombre]) => nombre)
    return `${nombres.length === PARTES.length ? 'Informe completo' : nombres.join(', ')} - ${textoFechas(filtro)}.xlsx`
}

// Primer y último día de un mes. atras: 0 este mes, 1 el mes pasado
export const mesCompleto = (atras = 0, hoy = new Date()) => ({
    desde: fechaHoy(new Date(hoy.getFullYear(), hoy.getMonth() - atras, 1)),
    hasta: fechaHoy(new Date(hoy.getFullYear(), hoy.getMonth() - atras + 1, 0)),
})
