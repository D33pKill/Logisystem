import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import FotosViaje from './FotosViaje'
import OpcionesTrabajador, { CARGOS_CHOFER, CARGOS_PIONETA } from './OpcionesTrabajador'
import { fechaHoy } from '../utils/fecha'
import { claveGasto, guardarFotos } from '../utils/fotos'
import { viajesConId } from '../utils/gastos'
import { estaPagado } from '../utils/viajes'

const fmt = (n) => `$${Number(n || 0).toLocaleString('es-CL')}`
const campo = 'w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-rose-500 transition-all text-base'

// pagado: null mientras no se elige, para que nadie guarde por error un gasto como pagado
const formVacio = () => ({
    fecha: fechaHoy(),
    categoriaId: '',
    referencia: '',
    orden: '',
    idViaje: '',
    camionId: '',
    empleadoId: '',
    monto: '',
    dias: 1,
    valorDia: '',
    pagado: null,
    bancoId: '',
    descripcion: '',
})

const formDe = (gasto) => ({
    ...Object.fromEntries(Object.entries(formVacio()).map(([k, vacio]) => [k, gasto[k] ?? (k === 'fecha' ? '' : vacio)])),
    dias: gasto.dias || 1,
    valorDia: gasto.valorDia || gasto.monto,
    pagado: estaPagado(gasto),
})

function Campo({ id, titulo, opcional, children }) {
    return (
        <div>
            <label htmlFor={id} className="block text-sm font-bold text-zinc-300 mb-2">
                {titulo} {opcional ? <span className="text-zinc-500 font-normal">(opcional)</span> : '*'}
            </label>
            {children}
        </div>
    )
}

// Sin gasto: anota uno nuevo. Con gasto: lo modifica y avisa con onListo / onCancelar.
export default function GastoForm({ gasto, onListo, onCancelar }) {
    const { camiones, maestros, empleados, fletes, addGasto, updateGasto, editarGasto } = useApp()
    // lo eliminado no se ofrece, salvo que sea lo que ya tiene el gasto
    const disponibles = (lista, actual) => lista.filter(x => !x.is_deleted || (gasto && x.id === actual))
    const categorias = disponibles(maestros.categoriasGasto, gasto?.categoriaId)
    const trabajadores = disponibles(empleados, gasto?.empleadoId)

    const [form, setForm] = useState(() => gasto ? formDe(gasto) : formVacio())
    const [guardado, setGuardado] = useState(null)
    const [fotos, setFotos] = useState([])
    const delViaje = useRef({}) // patente y conductor que se pusieron solos
    const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

    const pide = categorias.find(c => c.id === Number(form.categoriaId))?.pide
    const conOrden = pide === 'orden'
    const conDias = pide === 'trabajador'
    const esPago = conDias || pide === 'viaje'
    const viajes = viajesConId(fletes, form.idViaje)
    // el pago diario son los días trabajados por el valor del día
    const monto = conDias ? Number(form.dias) * Number(form.valorDia) : Number(form.monto)

    // Al terminar de escribir el ID, el viaje completa la patente y el conductor. Lo elegido a mano no se cambia.
    const completarConViaje = () => {
        if (viajes.length !== 1) return
        const [{ camionId, empleadoId }] = viajes
        const libre = (k) => !form[k] || form[k] === delViaje.current[k]
        const puesto = {
            ...(libre('camionId') && { camionId }),
            ...(conOrden && libre('empleadoId') && { empleadoId: empleadoId || '' }),
        }
        delViaje.current = { ...delViaje.current, ...puesto }
        setForm(prev => ({ ...prev, ...puesto }))
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!form.fecha || !form.categoriaId || !(monto > 0) || (!esPago && !form.camionId) || (esPago && !form.empleadoId) || (conOrden && !form.referencia.trim() && !form.orden.trim())) {
            toast.error(conOrden && !form.referencia.trim() && !form.orden.trim() ? 'Anota la referencia o el número de orden' : 'Completa todos los campos obligatorios')
            return
        }
        if (form.pagado === null) {
            toast.error('Elige si ya lo pagaste o queda por pagar')
            return
        }
        const datos = {
            ...form,
            categoriaId: Number(form.categoriaId),
            camionId: Number(form.camionId) || null,
            empleadoId: Number(form.empleadoId) || null,
            bancoId: form.pagado ? Number(form.bancoId) || null : null,
            monto,
            dias: conDias ? Number(form.dias) : null,
            valorDia: conDias ? Number(form.valorDia) : null,
        }
        if (gasto) {
            editarGasto(gasto.id, datos)
            toast.success('Gasto modificado')
            onListo?.()
            return
        }
        const nuevo = addGasto(datos)
        if (fotos.length) {
            guardarFotos(claveGasto(nuevo.id), fotos)
                .then(() => updateGasto(nuevo.id, { numFotos: fotos.length }))
                .catch(() => toast.error('El gasto se guardó, pero las fotos no'))
        }
        toast.success(form.pagado ? 'Gasto anotado' : 'Gasto anotado en por pagar')
        setGuardado(form.pagado ? 'Quedó en gastos.' : 'Quedó en gastos por pagar.')
        setTimeout(() => { setGuardado(null); setFotos([]); delViaje.current = {}; setForm(formVacio()) }, 2000)
    }

    if (guardado) {
        return (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
                    <CheckCircle className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-zinc-200 mb-1">¡Gasto Guardado!</h3>
                <p className="text-zinc-500 text-sm">{guardado}</p>
            </motion.div>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Campo id="gasto-fecha" titulo="Fecha">
                <input id="gasto-fecha" type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)} className={campo} required />
            </Campo>

            <Campo id="gasto-tipo" titulo="Tipo de gasto">
                <select id="gasto-tipo" value={form.categoriaId} onChange={e => set('categoriaId', e.target.value)} className={`${campo} appearance-none`} required>
                    <option value="">— Seleccionar tipo —</option>
                    {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
            </Campo>

            <div>
                <div className="grid grid-cols-2 gap-2">
                    {[['referencia', 'Referencia'], ['orden', 'N° de orden']].map(([k, titulo]) => (
                        <label key={k} className="min-w-0 text-sm font-bold text-zinc-300">{titulo}
                            <input id={`gasto-${k}`} type="text" autoComplete="off" value={form[k]} onChange={e => set(k, e.target.value)}
                                className={`${campo} mt-2 font-normal`} />
                        </label>
                    ))}
                </div>
                <p className="mt-2 text-xs text-zinc-500">{conOrden ? 'Anota al menos uno de los dos. *' : 'Opcionales.'}</p>
            </div>

            <Campo id="gasto-viaje" titulo="ID de viaje" opcional>
                <input id="gasto-viaje" type="text" autoComplete="off" value={form.idViaje} onChange={e => set('idViaje', e.target.value)} onBlur={completarConViaje}
                    placeholder="¿De qué viaje es?" className={campo} />
                {form.idViaje.trim() && (
                    <p className={`mt-2 text-xs ${viajes.length ? 'text-emerald-400' : 'text-zinc-500'}`}>
                        {viajes.length === 1 ? `Viaje del ${viajes[0].fecha} · ${viajes[0].patente}${viajes[0].nombreEmpleado ? ` · ${viajes[0].nombreEmpleado}` : ''}`
                            : viajes.length ? `Hay ${viajes.length} viajes con ese ID.`
                                : 'No hay un viaje anotado con ese ID. Se guarda igual.'}
                    </p>
                )}
            </Campo>

            <Campo id="gasto-camion" titulo="Camión / Patente" opcional={esPago}>
                <select id="gasto-camion" value={form.camionId ?? ''} onChange={e => set('camionId', e.target.value)} className={`${campo} appearance-none`} required={!esPago}>
                    <option value="">{esPago ? '— Sin camión —' : '— Seleccionar camión —'}</option>
                    {disponibles(camiones, gasto?.camionId).map(c => <option key={c.id} value={c.id}>{c.patente} · {c.modelo}</option>)}
                </select>
            </Campo>

            <Campo id="gasto-trabajador" titulo={conOrden ? 'Conductor' : 'Trabajador'} opcional={!esPago}>
                <select id="gasto-trabajador" value={form.empleadoId ?? ''} onChange={e => set('empleadoId', e.target.value)} className={`${campo} appearance-none`} required={esPago}>
                    <option value="">{esPago ? '— Seleccionar trabajador —' : conOrden ? '— Sin conductor —' : '— Sin trabajador —'}</option>
                    <OpcionesTrabajador lista={trabajadores} grupos={[['Choferes', CARGOS_CHOFER], ['Pionetas', CARGOS_PIONETA]]} />
                </select>
            </Campo>

            <div className={conDias ? 'grid grid-cols-2 gap-2' : ''}>
                {conDias && (
                    <Campo id="gasto-dias" titulo="Días trabajados">
                        <input id="gasto-dias" type="number" inputMode="numeric" min="1" value={form.dias} onChange={e => set('dias', e.target.value)} className={campo} required />
                    </Campo>
                )}
                <Campo id="gasto-monto" titulo={conDias ? 'Valor del día' : 'Monto'}>
                    <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-lg">$</span>
                        <input id="gasto-monto" type="number" inputMode="numeric" min="1" value={conDias ? form.valorDia : form.monto} onChange={e => set(conDias ? 'valorDia' : 'monto', e.target.value)}
                            placeholder="0" className={`${campo} pl-8`} required />
                    </div>
                </Campo>
            </div>
            {conDias && (
                <p className="flex items-center justify-between text-sm font-bold text-zinc-300">
                    Total del pago <span className="text-lg text-amber-400">{fmt(monto)}</span>
                </p>
            )}

            {/* Al modificar, el pago se cambia con el botón de la tarjeta */}
            {!gasto && (
                <div role="group" aria-label="¿Ya lo pagaste?">
                    <p className="text-sm font-bold text-zinc-300 mb-2">¿Ya lo pagaste? *</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[[false, 'Queda por pagar', 'bg-amber-500 border-amber-500 text-zinc-950'], [true, 'Ya lo pagué', 'bg-emerald-600 border-emerald-600 text-white']].map(([valor, texto, elegido]) => (
                            <button key={texto} type="button" onClick={() => set('pagado', valor)} aria-pressed={form.pagado === valor}
                                className={`h-14 rounded-xl border-2 font-bold text-sm ${form.pagado === valor ? elegido : 'border-zinc-700 text-zinc-300'}`}>
                                {texto}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {form.pagado && (
                <Campo id="gasto-banco" titulo="Banco / Cuenta" opcional>
                    <select id="gasto-banco" value={form.bancoId ?? ''} onChange={e => set('bancoId', e.target.value)} className={`${campo} appearance-none`}>
                        <option value="">— Seleccionar banco —</option>
                        {disponibles(maestros.bancos, gasto?.bancoId).map(b => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                    </select>
                </Campo>
            )}

            <Campo id="gasto-descripcion" titulo="Comentario" opcional>
                <textarea id="gasto-descripcion" value={form.descripcion} onChange={e => set('descripcion', e.target.value)}
                    rows={2} placeholder={conOrden ? '¿Qué pasó?' : '¿En qué se gastó?'}
                    className="w-full px-4 py-3 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-rose-500 transition-all text-sm resize-none" />
            </Campo>

            {/* Al modificar, las fotos se manejan en la tarjeta del gasto */}
            {!gasto && (
                <div>
                    <p className="text-sm font-bold text-zinc-300 mb-2">Fotos <span className="text-zinc-500 font-normal">(opcional, máx. 4)</span></p>
                    <FotosViaje fotos={fotos} onChange={setFotos} />
                </div>
            )}

            <button type="submit" className="w-full h-14 bg-rose-500 text-white rounded-xl font-bold text-lg">
                {gasto ? 'Guardar cambios' : 'Guardar gasto'}
            </button>
            {gasto && (
                <button type="button" onClick={onCancelar} className="w-full h-12 rounded-xl border border-zinc-700 text-zinc-300 font-bold">
                    Cancelar
                </button>
            )}
        </form>
    )
}
