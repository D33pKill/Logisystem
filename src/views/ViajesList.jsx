import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import FotosViaje from '../components/FotosViaje'
import { totalViaje } from '../utils/viajes'
import { guardarFotos, leerFotos } from '../utils/fotos'

const fmt = (n) => `$${Number(n || 0).toLocaleString('es-CL')}`
const inputCls = 'w-full h-11 px-3 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 text-sm'

function ViajeCard({ viaje, tipoNombre }) {
    const { updateFlete, marcarPago, isAdmin } = useApp()
    const [abierto, setAbierto] = useState(false)
    const [proforma, setProforma] = useState(viaje.proforma || '')
    const [factura, setFactura] = useState(viaje.factura || '')
    const [fotos, setFotos] = useState(null)
    const pagado = viaje.pagado !== false

    const alternar = async () => {
        setAbierto(!abierto)
        if (!abierto && fotos === null) {
            try { setFotos(await leerFotos(viaje.id)) }
            catch { toast.error('No se pudieron cargar las fotos') }
        }
    }

    const cambiarFotos = async (nuevas) => {
        try {
            await guardarFotos(viaje.id, nuevas)
            setFotos(nuevas)
            updateFlete(viaje.id, { numFotos: nuevas.length })
        } catch {
            toast.error('No se pudo guardar la foto en este equipo')
        }
    }

    const guardarDatos = () => {
        updateFlete(viaje.id, { proforma: proforma.trim(), factura: factura.trim() })
        toast.success('Datos guardados')
    }

    const cambiarPago = () => {
        marcarPago(viaje.id, !pagado)
        toast.success(pagado ? 'Viaje devuelto a por cobrar' : 'Viaje marcado como pagado')
    }

    return (
        <div className="glass-dark rounded-2xl border border-dark-border p-4">
            <button type="button" onClick={alternar} className="w-full flex items-center justify-between gap-3 text-left">
                <div className="min-w-0">
                    <p className="flex items-center gap-2 font-bold text-zinc-200"><span className="patente">{viaje.patente}</span><span className="truncate">Viaje {viaje.folio || 'sin folio'}</span></p>
                    <p className="text-xs text-zinc-500 truncate">{viaje.fecha}{tipoNombre ? ` · ${tipoNombre}` : ''}{viaje.nombreEmpleado ? ` · ${viaje.nombreEmpleado}` : ''}</p>
                    <p className="text-xs text-zinc-600 truncate">
                        Proforma: {viaje.proforma || '—'} · Factura: {viaje.factura || '—'}{viaje.numFotos ? ` · ${viaje.numFotos}` : ''}
                    </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {isAdmin && <span className={`text-sm font-bold ${pagado ? 'text-emerald-400' : 'text-amber-400'}`}>{fmt(totalViaje(viaje))}</span>}
                    {abierto ? <ChevronUp className="w-4 h-4 text-zinc-500" /> : <ChevronDown className="w-4 h-4 text-zinc-500" />}
                </div>
            </button>

            {abierto && (
                <div className="mt-4 space-y-3 border-t border-zinc-800 pt-4">
                    {isAdmin && viaje.iva > 0 && (
                        <p className="text-xs text-zinc-500">Neto {fmt(viaje.montoCliente)} + IVA {fmt(viaje.iva)} = {fmt(viaje.montoTotal)}</p>
                    )}
                    {viaje.descripcion && <p className="text-xs text-zinc-400">{viaje.descripcion}</p>}
                    <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs font-bold text-zinc-400">Proforma
                            <input value={proforma} onChange={e => setProforma(e.target.value)} placeholder="Opcional" className={`${inputCls} mt-1`} />
                        </label>
                        <label className="text-xs font-bold text-zinc-400">N° Factura
                            <input value={factura} onChange={e => setFactura(e.target.value)} placeholder="Opcional" className={`${inputCls} mt-1`} />
                        </label>
                    </div>
                    <button type="button" onClick={guardarDatos} className="w-full h-11 rounded-xl border border-zinc-700 text-zinc-200 font-bold text-sm">
                        Guardar proforma y factura
                    </button>
                    {fotos !== null && <FotosViaje fotos={fotos} onChange={cambiarFotos} />}
                    <button type="button" onClick={cambiarPago}
                        className={`w-full h-12 rounded-xl font-bold text-sm ${pagado ? 'border border-amber-500/40 text-amber-400' : 'bg-emerald-600 text-white'}`}>
                        {pagado ? 'Devolver a por cobrar' : 'Marcar como pagado'}
                    </button>
                </div>
            )}
        </div>
    )
}

export default function ViajesList({ pagados }) {
    const { fletes, maestros, isAdmin } = useApp()
    const lista = fletes
        .filter(f => !f.is_deleted && (f.pagado !== false) === pagados)
        .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
    const total = lista.reduce((s, f) => s + totalViaje(f), 0)

    if (lista.length === 0) {
        return <p className="py-12 text-center text-sm text-zinc-600">{pagados ? 'Aún no hay viajes pagados.' : 'No hay viajes por cobrar.'}</p>
    }

    return (
        <div className="space-y-2">
            {isAdmin && (
                <div className="flex justify-between px-1 pb-1 text-sm">
                    <span className="text-zinc-500">{lista.length} viaje{lista.length !== 1 ? 's' : ''}</span>
                    <span className="font-bold text-zinc-200">{pagados ? 'Cobrado' : 'Por cobrar'}: {fmt(total)}</span>
                </div>
            )}
            {lista.map(v => (
                <ViajeCard key={v.id} viaje={v} tipoNombre={maestros.tiposOperacion.find(t => t.id === v.tipoOperacionId)?.nombre} />
            ))}
        </div>
    )
}
