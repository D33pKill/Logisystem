import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FileSpreadsheet, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import { Chips, Fechas } from './Filtros'
import { crearExcel } from '../utils/xlsx'
import { elegirDatos, hojasInforme, mesCompleto, nombreArchivo, PARTES } from '../utils/informe'

const descargar = (archivo, nombre) => {
    const url = URL.createObjectURL(archivo)
    Object.assign(document.createElement('a'), { href: url, download: nombre }).click()
    setTimeout(() => URL.revokeObjectURL(url), 60000) // algunos celulares lo leen después de un rato
}

const cuantos = (n, nombre) => `${n} ${nombre}${n === 1 ? '' : 's'}`

function Ventana({ onClose }) {
    const contexto = useApp()
    const { fletes, gastos, camiones, empleados } = contexto
    const [partes, setPartes] = useState([]) // vacío: todo
    const [filtro, setFiltro] = useState({ ...mesCompleto(), patentes: [], trabajadores: [] })
    const filtrar = (cambio) => setFiltro(f => ({ ...f, ...cambio }))

    useEffect(() => {
        const cerrar = (e) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', cerrar)
        return () => window.removeEventListener('keydown', cerrar)
    }, [onClose])

    // también los camiones y trabajadores que ya se eliminaron, si tienen algo anotado
    const activos = [...fletes, ...gastos].filter(x => !x.is_deleted)
    const patentes = [...new Set([...camiones.filter(c => !c.is_deleted), ...activos].map(x => x.patente).filter(Boolean))].sort()
    const conAlgo = new Set(activos.flatMap(x => [x.empleadoId, x.pionetaId]))
    const trabajadores = empleados.filter(e => !e.is_deleted || conAlgo.has(e.id))
        .sort((a, b) => (a.cargo || '').localeCompare(b.cargo || '') || a.nombre.localeCompare(b.nombre))

    const elegidas = partes.length ? partes : PARTES.map(([id]) => id)
    const datos = elegirDatos(contexto, filtro)
    const hojas = hojasInforme(datos, contexto, filtro, elegidas)
    const hayAlgo = hojas.some(h => h.filas.length > 0)

    const bajar = () => {
        descargar(crearExcel(hojas), nombreArchivo(filtro, elegidas))
        toast.success('Excel descargado')
        onClose()
    }

    const rapidos = [['Este mes', mesCompleto()], ['Mes pasado', mesCompleto(1)], ['Todas las fechas', { desde: '', hasta: '' }]]

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <div onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
            <div role="dialog" aria-modal="true" aria-label="Descargar Excel"
                className="relative z-10 w-full sm:max-w-lg max-h-[92dvh] flex flex-col bg-zinc-900 border border-zinc-700 rounded-t-3xl sm:rounded-3xl">
                <div className="flex items-center justify-between pl-5 pr-2 pt-3 pb-1">
                    <h2 className="text-xl font-bold text-zinc-100">Descargar Excel</h2>
                    <button type="button" autoFocus onClick={onClose} aria-label="Cerrar" className="w-12 h-12 flex items-center justify-center text-zinc-400">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="min-h-0 overflow-y-auto px-5 pb-4 space-y-4">
                    <Chips titulo="Qué quieres descargar: toca una o varias" etiqueta="Qué descargar" todos="Todo"
                        opciones={PARTES} elegidos={partes} onChange={setPartes} />
                    <div className="space-y-2">
                        <div role="group" aria-label="Elegir fechas" className="flex flex-wrap gap-2">
                            {rapidos.map(([nombre, fechas]) => {
                                const puesto = filtro.desde === fechas.desde && filtro.hasta === fechas.hasta
                                return (
                                    <button key={nombre} type="button" onClick={() => filtrar(fechas)} aria-pressed={puesto}
                                        className={`h-11 px-3 rounded-lg border-2 text-sm font-bold ${puesto ? 'border-amber-500 text-amber-400' : 'border-zinc-700 text-zinc-300'}`}>
                                        {nombre}
                                    </button>
                                )
                            })}
                        </div>
                        <Fechas desde={filtro.desde} hasta={filtro.hasta} onChange={filtrar} />
                    </div>
                    {patentes.length > 0 && (
                        <Chips titulo="Camiones: toca uno o varios" etiqueta="Elegir camiones" todos="Todos" estilo="patente"
                            opciones={patentes.map(p => [p, p])} elegidos={filtro.patentes} onChange={patentes => filtrar({ patentes })} />
                    )}
                    {trabajadores.length > 0 && (
                        <Chips titulo="Choferes y pionetas: toca uno o varios" etiqueta="Elegir trabajadores" todos="Todos"
                            opciones={trabajadores.map(e => [e.id, e.cargo ? `${e.nombre}, ${e.cargo.toLowerCase()}` : e.nombre])}
                            elegidos={filtro.trabajadores} onChange={trabajadores => filtrar({ trabajadores })} />
                    )}
                </div>

                <div className="px-5 pt-3 pb-5 border-t border-zinc-800">
                    <p className="text-sm text-zinc-400 mb-2" aria-live="polite">
                        {hayAlgo ? `Con lo que elegiste hay ${cuantos(datos.viajes.length, 'viaje')} y ${cuantos(datos.gastos.length, 'gasto')}.` : 'No hay nada anotado con lo que elegiste.'}
                    </p>
                    <button type="button" onClick={bajar} disabled={!hayAlgo}
                        className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-zinc-950 font-bold disabled:opacity-40">
                        <FileSpreadsheet className="w-5 h-5" /> Descargar
                    </button>
                </div>
            </div>
        </div>
    )
}

// Botón que abre la ventana. Lleva montos, así que es sólo para el administrador.
export default function DescargarExcel({ className = '' }) {
    const { isAdmin } = useApp()
    const [abierta, setAbierta] = useState(false)
    if (!isAdmin) return null
    return (
        <>
            <button type="button" onClick={() => setAbierta(true)}
                className={`h-12 px-4 flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-500 text-emerald-400 font-bold text-sm ${className}`}>
                <FileSpreadsheet className="w-5 h-5" /> Descargar Excel
            </button>
            {/* va directo en el body para que tape toda la pantalla sin importar dónde esté el botón */}
            {abierta && createPortal(<Ventana onClose={() => setAbierta(false)} />, document.body)}
        </>
    )
}
