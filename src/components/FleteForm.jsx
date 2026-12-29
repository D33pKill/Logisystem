import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, Truck, Calculator, Info } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import FotosViaje from './FotosViaje'
import OpcionesTrabajador, { CARGOS_CHOFER, CARGOS_PIONETA } from './OpcionesTrabajador'
import { esExterno, montosDe, tarifaDe } from '../utils/viajes'
import { guardarFotos } from '../utils/fotos'
import { fechaHoy } from '../utils/fecha'
import { pagosDelPuesto } from '../utils/gastos'

const fmt = (n) => `$${Number(n || 0).toLocaleString('es-CL')}`

const formVacio = () => ({
    fecha: fechaHoy(),
    camionId: '',
    empleadoId: '',
    pionetaId: '',
    folio: '',
    proforma: '',
    factura: '',
    montoCliente: '',
    tipoOperacionId: '',
    aplicarIva: false,
    descripcion: '',
})

const formDe = (viaje) => Object.fromEntries(
    Object.entries(formVacio()).map(([k, vacio]) => [k, viaje[k] ?? (k === 'fecha' ? '' : vacio)])
)

// Cuánto se le paga al chofer, al pioneta o al camión externo por el viaje. pagado: el pago ya hecho, que aquí no se cambia.
function PagoDelViaje({ rol, titulo, monto, pagado, nota, onChange }) {
    if (pagado) return <p className="mt-2 text-sm text-emerald-400">Ya le pagaste {fmt(pagado.monto)} por este viaje.</p>
    return (
        <div className="mt-3 pl-3 border-l-2 border-amber-500">
            <label htmlFor={`pago-${rol}`} className="block text-sm font-bold text-zinc-300 mb-2">{titulo} <span className="text-zinc-600 font-normal">(opcional)</span></label>
            <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-lg">$</span>
                <input id={`pago-${rol}`} type="number" inputMode="numeric" min="0" value={monto} onChange={e => onChange(e.target.value)} placeholder="0"
                    className="w-full h-14 pl-8 pr-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition-all text-base" />
            </div>
            <p className="mt-2 text-xs text-zinc-500">{nota}Pasa automáticamente a gastos por pagar.</p>
        </div>
    )
}

// Sin viaje: anota uno nuevo. Con viaje: lo modifica y avisa con onListo / onCancelar.
export default function FleteForm({ viaje, onListo, onCancelar }) {
    const { camiones, maestros, empleados, gastos, addFlete, updateFlete, editarFlete, guardarPagosViaje, isAdmin, getTarifaValor } = useApp()
    // lo eliminado no se ofrece, salvo que sea lo que ya tiene el viaje
    const disponibles = (lista, actual) => lista.filter(x => !x.is_deleted || (viaje && x.id === actual))
    const camionesActivos = disponibles(camiones, viaje?.camionId)
    const tiposOp = disponibles(maestros.tiposOperacion, viaje?.tipoOperacionId)
    const choferes = disponibles(empleados, viaje?.empleadoId)
    const pionetas = disponibles(empleados, viaje?.pionetaId)

    const [form, setForm] = useState(() => viaje ? formDe(viaje) : formVacio())
    const pagosDe = (rol, quien) => viaje && quien ? pagosDelPuesto(gastos, viaje.id, rol, Number(quien)) : {}
    // los que el viaje ya tenía por pagar. null: todavía no se escribe nada
    const [pagosPrevios] = useState(() => ({
        chofer: pagosDe('chofer', viaje?.empleadoId).porPagar?.monto ?? null,
        pioneta: pagosDe('pioneta', viaje?.pionetaId).porPagar?.monto ?? null,
        camion: pagosDe('camion', viaje?.camionId).porPagar?.monto ?? null,
    }))
    const [pagos, setPagos] = useState(pagosPrevios)
    const [saved, setSaved] = useState(null) // qué se guardó, mientras se muestra el aviso
    const [fotos, setFotos] = useState([])

    const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

    const camionSel = form.camionId ? camionesActivos.find(c => c.id === Number(form.camionId)) : null
    const tipoOpSel = form.tipoOperacionId ? tiposOp.find(t => t.id === Number(form.tipoOperacionId)) : null

    const tarifa = (camionSel && tipoOpSel)
        ? tarifaDe({ camionId: camionSel.id, tipoOperacionId: tipoOpSel.id }, viaje, getTarifaValor)
        : null

    // En un camión externo se le paga al camión, y no al chofer ni al pioneta. Un pago que el viaje ya tenía sigue a la vista.
    const externo = esExterno(camionSel)
    const mismoCamion = viaje && Number(form.camionId) === viaje.camionId
    const conPago = (rol) => (rol === 'camion' ? externo : !externo) || (mismoCamion && pagosPrevios[rol] !== null)
    // al camión externo se le propone su tarifa, salvo que el viaje ya estuviera anotado sin pago
    const sugerido = externo && !mismoCamion ? tarifa : null
    const montoPago = (rol) => pagos[rol] ?? (rol === 'camion' ? sugerido : null) ?? ''
    const pagoDe = (rol, quien, titulo) => conPago(rol) && quien && (
        <PagoDelViaje rol={rol} titulo={titulo} monto={montoPago(rol)} pagado={pagosDe(rol, quien).pagado}
            nota={rol === 'camion' && pagos.camion === null && sugerido ? 'Es la tarifa de este camión, la puedes cambiar. ' : ''}
            onChange={v => setPagos(p => ({ ...p, [rol]: v }))} />
    )

    const montoNum = Number(form.montoCliente) || 0
    const { neto: montoBase, iva, total } = montosDe({ montoCliente: montoNum, aplicarIva: form.aplicarIva }, viaje)
    const pagoCamion = externo ? pagosDe('camion', form.camionId).pagado?.monto || Number(montoPago('camion')) : 0
    const costo = pagoCamion > 0 ? pagoCamion : tarifa
    const utilidad = costo !== null ? montoBase - costo : null

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!form.camionId || !form.tipoOperacionId || !form.montoCliente || !form.fecha) {
            toast.error('Completa todos los campos obligatorios')
            return
        }
        const datos = {
            ...form,
            camionId: Number(form.camionId),
            tipoOperacionId: Number(form.tipoOperacionId),
            montoCliente: Number(form.montoCliente),
            empleadoId: form.empleadoId ? Number(form.empleadoId) : null,
            pionetaId: form.pionetaId ? Number(form.pionetaId) : null,
        }
        const montos = Object.fromEntries(Object.keys(pagos).map(rol => [rol, conPago(rol) ? montoPago(rol) : '']))
        if (viaje) {
            guardarPagosViaje(editarFlete(viaje.id, datos), montos)
            toast.success('Viaje modificado')
            onListo?.(datos)
            return
        }
        const nuevo = addFlete(datos)
        const conPagos = guardarPagosViaje(nuevo, montos).length
        if (fotos.length) {
            guardarFotos(nuevo.id, fotos)
                .then(() => updateFlete(nuevo.id, { numFotos: fotos.length }))
                .catch(() => toast.error('El viaje se guardó, pero las fotos no'))
        }
        toast.success('Viaje anotado en por cobrar')
        setSaved(`Quedó en viajes por cobrar.${conPagos ? ` ${conPagos === 1 ? 'El pago quedó' : 'Los 2 pagos quedaron'} en gastos por pagar.` : ''}`)
        setTimeout(() => { setSaved(null); setFotos([]); setPagos(pagosPrevios); setForm(formVacio()) }, 2000)
    }

    if (saved) {
        return (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
                    <CheckCircle className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-zinc-200 mb-1">¡Viaje Guardado!</h3>
                <p className="text-zinc-500 text-sm">{saved}</p>
            </motion.div>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {/* Fecha */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Fecha *</label>
                <input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-amber-500 transition-all text-base" required />
            </div>

            {/* Patente */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Camión / Patente *</label>
                <select value={form.camionId} onChange={e => { set('camionId', e.target.value); if (!viaje) set('tipoOperacionId', '') }}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-amber-500 transition-all text-base appearance-none" required>
                    <option value="">— Seleccionar camión —</option>
                    {camionesActivos.map(c => (
                        <option key={c.id} value={c.id}>{c.patente} · {c.modelo}{esExterno(c) ? ' · Externo' : ''}</option>
                    ))}
                </select>
            </div>

            {/* Tipo de Operación */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Tipo de Operación *</label>
                <select value={form.tipoOperacionId} onChange={e => set('tipoOperacionId', e.target.value)}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-amber-500 transition-all text-base appearance-none" required>
                    <option value="">— Seleccionar tipo —</option>
                    {tiposOp.map(t => (
                        <option key={t.id} value={t.id}>{t.nombre}</option>
                    ))}
                </select>
                {/* Tarifa encontrada */}
                {tarifa !== null && (
                    <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                        className="mt-2 flex items-center gap-2 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                        <Truck className="w-4 h-4 text-amber-400" />
                        <span className="text-xs text-amber-300">Tarifa camión: <strong>{fmt(tarifa)}</strong></span>
                    </motion.div>
                )}
                {(camionSel && tipoOpSel && tarifa === null) && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="mt-2 flex items-center gap-2 p-2.5 bg-zinc-800/60 border border-zinc-700 rounded-lg">
                        <Info className="w-4 h-4 text-zinc-500" />
                        <span className="text-xs text-zinc-500">Sin tarifa configurada para esta combinación.</span>
                    </motion.div>
                )}
                {pagoDe('camion', form.camionId, 'Pago al camión externo')}
            </div>

            {/* Chofer Asignado */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Chofer Asignado <span className="text-zinc-600 font-normal">(opcional)</span></label>
                <select value={form.empleadoId} onChange={e => { set('empleadoId', e.target.value); if (e.target.value === String(form.pionetaId)) set('pionetaId', '') }}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-amber-500 transition-all text-base appearance-none">
                    <option value="">— Sin chofer asignado —</option>
                    <OpcionesTrabajador lista={choferes} grupos={[['Choferes', CARGOS_CHOFER]]} />
                </select>
                {pagoDe('chofer', form.empleadoId, 'Pago para el chofer')}
                {externo && form.empleadoId && <p className="mt-2 text-xs text-zinc-500">El camión es externo: se le paga al dueño y este viaje no se le suma al chofer.</p>}
            </div>

            {/* Pioneta Asignado: no puede ser el mismo chofer */}
            <div>
                <label htmlFor="pioneta" className="block text-sm font-bold text-zinc-300 mb-2">Pioneta Asignado <span className="text-zinc-600 font-normal">(opcional)</span></label>
                <select id="pioneta" value={form.pionetaId} onChange={e => set('pionetaId', e.target.value)}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-amber-500 transition-all text-base appearance-none">
                    <option value="">— Sin pioneta asignado —</option>
                    <OpcionesTrabajador lista={pionetas.filter(e => String(e.id) !== String(form.empleadoId))} grupos={[['Pionetas', CARGOS_PIONETA]]} />
                </select>
                {pagoDe('pioneta', form.pionetaId, 'Pago para el pioneta')}
                {!pionetas.some(e => CARGOS_PIONETA.includes(e.cargo)) && (
                    <p className="mt-2 text-xs text-zinc-500">Para agregar uno nuevo: entra a Personal, toca Agregar y elige el cargo Pioneta.</p>
                )}
            </div>

            {/* Folio */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">ID de viaje <span className="text-zinc-600 font-normal">(folio o ruta)</span></label>
                <input type="text" value={form.folio} onChange={e => set('folio', e.target.value)}
                    placeholder="Ej: 001234"
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition-all text-base" />
            </div>

            {/* Proforma y Factura */}
            {[['proforma', 'Proforma'], ['factura', 'N° de Factura']].map(([campo, etiqueta]) => (
                <div key={campo}>
                    <label className="block text-sm font-bold text-zinc-300 mb-2">{etiqueta} <span className="text-zinc-600 font-normal">(opcional)</span></label>
                    <input type="text" value={form[campo]} onChange={e => set(campo, e.target.value)}
                        placeholder="Se puede completar después"
                        className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition-all text-base" />
                </div>
            ))}

            {/* Monto Cliente */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Monto del viaje (sin IVA) *</label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-lg">$</span>
                    <input type="number" value={form.montoCliente} onChange={e => set('montoCliente', e.target.value)}
                        placeholder="0"
                        className="w-full h-14 pl-8 pr-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition-all text-base" required />
                </div>
            </div>

            {/* Toggle IVA */}
            <div className="flex items-center justify-between p-4 glass-dark rounded-xl border border-dark-border">
                <div>
                    <p className="text-sm font-bold text-zinc-300">Aplicar IVA (19%)</p>
                    <p className="text-xs text-zinc-600">Suma el IVA al monto ingresado</p>
                </div>
                <button type="button" onClick={() => set('aplicarIva', !form.aplicarIva)}
                    className={`relative w-12 h-6 rounded-full transition-all duration-300 ${form.aplicarIva ? 'bg-amber-500' : 'bg-zinc-700'}`}>
                    <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all duration-300 ${form.aplicarIva ? 'left-6.5 translate-x-0.5' : 'left-0.5'}`} />
                </button>
            </div>

            {/* Preview cálculo (solo Admin) */}
            {isAdmin && montoNum > 0 && (
                <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-zinc-900/80 border border-zinc-700 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 mb-3">
                        <Calculator className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-bold text-amber-400">Calculadora</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-zinc-400">Monto del viaje</span>
                        <span className="text-zinc-200 font-semibold">{fmt(montoBase)}</span>
                    </div>
                    {form.aplicarIva && (
                        <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">IVA (19%)</span>
                            <span className="text-zinc-200 font-semibold">+{fmt(iva)}</span>
                        </div>
                    )}
                    {form.aplicarIva && (
                        <div className="flex justify-between text-sm">
                            <span className="text-zinc-200 font-bold">Total a cobrar</span>
                            <span className="text-zinc-100 font-bold">{fmt(total)}</span>
                        </div>
                    )}
                    {costo !== null && (
                        <>
                            <div className="flex justify-between text-sm">
                                <span className="text-zinc-400">{externo ? 'Pago al camión externo' : 'Tarifa Camión'}</span>
                                <span className="text-rose-400 font-semibold">-{fmt(costo)}</span>
                            </div>
                            <div className="flex justify-between text-sm pt-2 border-t border-zinc-700">
                                <span className="text-zinc-200 font-bold">Utilidad</span>
                                <span className={`font-bold text-base ${utilidad >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{fmt(utilidad)}</span>
                            </div>
                        </>
                    )}
                </motion.div>
            )}

            {/* Descripción */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Notas (opcional)</label>
                <textarea value={form.descripcion} onChange={e => set('descripcion', e.target.value)}
                    rows={2} placeholder="Observaciones adicionales..."
                    className="w-full px-4 py-3 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition-all text-sm resize-none" />
            </div>

            {/* Fotos: al modificar se manejan en la tarjeta del viaje */}
            {!viaje && <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Fotos <span className="text-zinc-600 font-normal">(opcional, máx. 4)</span></label>
                <FotosViaje fotos={fotos} onChange={setFotos} />
            </div>}

            {/* Botón Guardar */}
            <motion.button type="submit"
                className="w-full h-14 bg-amber-500 text-white rounded-xl font-bold text-lg">
                {viaje ? 'Guardar cambios' : 'Guardar viaje'}
            </motion.button>
            {viaje && (
                <button type="button" onClick={onCancelar} className="w-full h-12 rounded-xl border border-zinc-700 text-zinc-300 font-bold">
                    Cancelar
                </button>
            )}
        </form>
    )
}
