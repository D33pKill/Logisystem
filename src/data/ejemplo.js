import { fechaHoy } from '../utils/fecha'

// Con "?ejemplo" en la dirección la app abre con datos inventados. Se guardan aparte
// (otras claves y otra base de fotos), así que nunca se mezclan con los reales.
export const EJEMPLO = new URLSearchParams(window.location.search).has('ejemplo')

const hace = (dias) => { const d = new Date(); d.setDate(d.getDate() - dias); return fechaHoy(d) }
const creado = { is_deleted: false, creadoPor: 'Ejemplo', creadoEn: new Date().toISOString() }

const camiones = [
    [1, 'ABCD-12', 'Volvo FH'], [2, 'WXYZ-98', 'Scania R500'], [3, 'KXPL-21', 'Mercedes Actros'], [4, 'RTPL-40', 'Volvo FM'],
].map(([id, patente, modelo]) => ({ id, patente, modelo, tipo: 'propio', proveedor: null, is_deleted: false }))

const empleados = [
    [1, 'Pedro González', '12.345.678-9', 'Chofer'], [2, 'Juan Pérez', '13.456.789-0', 'Chofer'], [3, 'Marcela Soto', '14.567.890-1', 'Chofer'],
    [4, 'Luis Rojas', '15.678.901-2', 'Pioneta'], [5, 'Diego Vera', '16.789.012-3', 'Pioneta'],
].map(([id, nombre, rut, cargo]) => ({
    id, nombre, rut, cargo, telefono: '', email: '', estado: 'disponible', tipoContrato: 'planta',
    fechaIngreso: '2025-03-01', vencimientoLicencia: '', notas: '', is_deleted: false,
}))

const nombre = (id) => empleados.find(e => e.id === id)?.nombre || null
const patente = (id) => camiones.find(c => c.id === id).patente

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
    return {
        id: 1000 + lista.length - i, fecha: hace(dias), camionId, patente: patente(camionId),
        empleadoId, nombreEmpleado: nombre(empleadoId), pionetaId, nombrePioneta: nombre(pionetaId),
        folio: String(70101 + lista.length - 1 - i), montoCliente: neto, tipoOperacionId, aplicarIva,
        montoBase: neto, iva, montoTotal: neto + iva, proforma, factura, numFotos: 0,
        pagado, fechaPago: pagado ? creado.creadoEn : null, tarifaCamion: null, utilidad: null, descripcion: '', ...creado,
    }
})

// [hace cuántos días, camión, categoría, banco, monto, descripción]
const gastos = [
    [3, 1, 1, 1, 85000, 'Petróleo'],
    [9, 3, 3, 2, 140000, 'Cambio de aceite'],
    [18, 2, 2, 4, 22000, 'Peajes ruta 5'],
].map(([dias, camionId, categoriaId, bancoId, monto, descripcion], i) => ({
    id: 2003 - i, fecha: hace(dias), camionId, patente: patente(camionId), categoriaId, bancoId, monto, descripcion, ...creado,
}))

const abonos = [[1, 60000], [2, 40000], [4, 30000]].map(([empleadoId, monto], i) => {
    const fecha = hace(12)
    return { id: 3001 + i, empleadoId, nombreEmpleado: nombre(empleadoId), monto, fecha, descripcion: 'Adelanto', mes: fecha.slice(0, 7), ...creado }
})

export const datosEjemplo = { camiones, empleados, fletes, gastos, abonos }
