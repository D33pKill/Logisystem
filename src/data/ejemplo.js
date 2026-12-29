import { fechaHoy } from '../utils/fecha'
import { datosPago } from '../utils/gastos'

// Con "?ejemplo" en la dirección la app abre con datos inventados. Se guardan aparte
// (otras claves y otra base de fotos), así que nunca se mezclan con los reales.
export const EJEMPLO = new URLSearchParams(window.location.search).has('ejemplo')

const hace = (dias) => { const d = new Date(); d.setDate(d.getDate() - dias); return fechaHoy(d) }
const creado = { is_deleted: false, creadoPor: 'Ejemplo', creadoEn: new Date().toISOString() }

const camiones = [
    [1, 'ABCD-12', 'Volvo FH'], [2, 'WXYZ-98', 'Scania R500'], [3, 'KXPL-21', 'Mercedes Actros'], [4, 'RTPL-40', 'Volvo FM'],
].map(([id, patente, modelo]) => ({ id, patente, modelo, tipo: id === 4 ? 'subcontratado' : 'propio', proveedor: null, is_deleted: false }))

const empleados = [
    [1, 'Pedro González', '12.345.678-9', 'Chofer'], [2, 'Juan Pérez', '13.456.789-0', 'Chofer'], [3, 'Marcela Soto', '14.567.890-1', 'Chofer'],
    [4, 'Luis Rojas', '15.678.901-2', 'Pioneta'], [5, 'Diego Vera', '16.789.012-3', 'Pioneta'],
].map(([id, nombre, rut, cargo]) => ({
    id, nombre, rut, cargo, telefono: '', email: '', estado: 'disponible', tipoContrato: 'planta',
    fechaIngreso: '2025-03-01', vencimientoLicencia: '', notas: '', is_deleted: false,
}))

const nombre = (id) => empleados.find(e => e.id === id)?.nombre || null
const patente = (id) => camiones.find(c => c.id === id).patente

// Viajes que vinieron con bultos dañados: { ID de viaje: [cantidad, información] }
const danos = {
    70116: [2, 'Dos cajas de cerámica rotas en la descarga'],
    70110: [1, 'Televisor con la pantalla trizada'],
    70103: [1, 'Silla con una pata quebrada'],
}

// [hace cuántos días, camión, chofer, pioneta, tipo de operación, neto, con IVA, proforma, factura, pagado]
const fletes = [
    [1, 1, 1, 5, 1, 180000, true, '', '', false],
    [4, 3, 3, 4, 4, 195000, true, '', '', false],
    [5, 2, 2, 5, 3, 210000, true, '', '', false],
    [7, 1, 1, 4, 1, 180000, true, '4530', '', false],
    [8, 4, 2, null, 2, 220000, true, '4530', '', false],
    [9, 3, 3, 5, 4, 195000, true, '4530', '', false],
    [10, 2, 2, 4, 3, 210000, true, '4512', '', false],
    [11, 1, 1, 5, 1, 180000, true, '4512', '', false],
    [12, 4, 1, null, 2, 220000, true, '4512', '', false],
    [12, 3, 3, 4, 4, 195000, true, '4512', '', false],
    [13, 2, 2, 5, 3, 210000, true, '4512', '', false],
    [13, 1, 1, 4, 1, 180000, true, '4512', '', false],
    [19, 4, 2, null, 2, 120000, false, '', '', true],
    [23, 1, 1, 4, 1, 180000, true, '4488', '881', true],
    [24, 3, 3, null, 4, 195000, true, '4488', '881', true],
    [25, 2, 2, 5, 3, 210000, true, '4488', '881', true],
    [26, 1, 1, 4, 1, 180000, true, '4488', '881', true],
].map(([dias, camionId, empleadoId, pionetaId, tipoOperacionId, neto, aplicarIva, proforma, factura, pagado], i, lista) => {
    const iva = aplicarIva ? Math.round(neto * 0.19) : 0
    const folio = String(70101 + lista.length - 1 - i)
    const [cantidadDano, detalleDano] = danos[folio] || [null, '']
    return {
        id: 1000 + lista.length - i, fecha: hace(dias), camionId, patente: patente(camionId),
        empleadoId, nombreEmpleado: nombre(empleadoId), pionetaId, nombrePioneta: nombre(pionetaId),
        folio, bultoDanado: folio in danos, cantidadDano, detalleDano, montoCliente: neto, tipoOperacionId, aplicarIva,
        montoBase: neto, iva, montoTotal: neto + iva, proforma, factura, numFotos: 0,
        pagado, fechaPago: pagado ? creado.creadoEn : null, tarifaCamion: null, utilidad: null, descripcion: '', ...creado,
    }
})

// el pago diario va como [días trabajados, valor del día]
const montoDe = (monto) => Array.isArray(monto) ? { dias: monto[0], valorDia: monto[1], monto: monto[0] * monto[1] } : { monto }

// [hace cuántos días, camión, categoría, trabajador, [ID de viaje, orden, referencia], banco, monto, comentario, pagado]
const gastos = [
    [0, null, 101, 4, [], null, [1, 35000], 'Día completo', false],
    [1, null, 101, 5, [], null, [1, 35000], 'Día completo', false],
    [2, null, 101, 4, [], null, [1, 35000], 'Día completo', false],
    [3, 1, 1, null, [], 1, 85000, 'Petróleo', true],
    [4, 3, 102, 3, ['70116', '88231', ''], null, 68000, 'Caja de cerámica rota en la descarga', false],
    [5, null, 101, 5, [], 4, [3, 35000], 'Tres días seguidos', true],
    [6, 2, 104, 2, ['70111', '', 'R-4471'], null, 45000, 'Devolución entregada dos días tarde', false],
    [9, 3, 3, null, [], 2, 140000, 'Cambio de aceite', true],
    [15, 4, 103, 2, ['70105', '87950', 'R-4390'], 1, 90000, 'Mueble perdido', true],
    [18, 2, 2, null, [], 4, 22000, 'Peajes ruta 5', true],
].map(([dias, camionId, categoriaId, empleadoId, [idViaje = '', orden = '', referencia = ''], bancoId, monto, descripcion, pagado], i, lista) => ({
    id: 2000 + lista.length - i, fecha: hace(dias), camionId, patente: camionId ? patente(camionId) : '', categoriaId,
    empleadoId, nombreEmpleado: nombre(empleadoId), idViaje, orden, referencia, bancoId, ...montoDe(monto), descripcion, numFotos: 0, pagado, fechaPago: pagado ? creado.creadoEn : null, ...creado,
}))

// Pagos anotados junto con el viaje: [ID de viaje, puesto, monto, pagado]
const pagos = [
    ['70117', 'chofer', 40000, false], ['70117', 'pioneta', 25000, false], ['70116', 'chofer', 45000, false],
    ['70113', 'camion', 160000, false], ['70112', 'pioneta', 25000, true], ['70109', 'camion', 160000, true],
].map(([folio, rol, monto, pagado], i) => ({
    id: 2101 + i, ...datosPago(fletes.find(f => f.folio === folio), rol), categoriaId: rol === 'camion' ? 106 : 105, orden: '', referencia: '', bancoId: pagado ? 1 : null,
    monto, descripcion: '', numFotos: 0, pagado, fechaPago: pagado ? creado.creadoEn : null, ...creado,
}))

const abonos = [[1, 60000], [2, 40000], [4, 30000]].map(([empleadoId, monto], i) => {
    const fecha = hace(12)
    return { id: 3001 + i, empleadoId, nombreEmpleado: nombre(empleadoId), monto, fecha, descripcion: 'Adelanto', mes: fecha.slice(0, 7), ...creado }
})

export const datosEjemplo = { camiones, empleados, fletes, gastos: [...gastos, ...pagos], abonos }
