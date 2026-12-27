import { useState } from 'react'
import { ChevronDown, ChevronUp, Pencil, Search, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import FleteForm from '../components/FleteForm'
import FotosViaje from '../components/FotosViaje'
import { buscarViajes, estaPagado, totalViaje } from '../utils/viajes'
import { guardarFotos, leerFotos } from '../utils/fotos'

const fmt = (n) => `$${Number(n || 0).toLocaleString('es-CL')}`
const inputCls = 'w-full h-11 px-3 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 text-sm'

function ViajeCard({ viaje, tipoNombre, onEditado }) {
    const { updateFlete, marcarPago, isAdmin } = useApp()
    const [abierto, setAbierto] = useState(false)
    const [editando, setEditando] = useState(false)
    const [proforma, setProforma] = useState(viaje.proforma || '')
    const [factura, setFactura] = useState(viaje.factura || '')
    const [fotos, setFotos] = useState(null)
    const pagado = estaPagado(viaje)

    const alternar = async () => {
        setAbierto(!abierto)
        setEditando(false)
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

            {abierto && editando && (
                <div className="mt-4 border-t border-zinc-800 pt-4">
                    <FleteForm viaje={viaje} onCancelar={() => setEditando(false)}
                        onListo={(datos) => { setProforma(datos.proforma.trim()); setFactura(datos.factura.trim()); setEditando(false); onEditado(viaje.id) }} />
                </div>
            )}

            {abierto && !editando && (
                <div className="mt-4 space-y-3 border-t border-zinc-800 pt-4">
                    {isAdmin && viaje.iva > 0 && (
                        <p className="text-xs text-zinc-500">Neto {fmt(viaje.montoCliente)} + IVA {fmt(viaje.iva)} = {fmt(viaje.montoTotal)}</p>
                    )}
                    {isAdmin && (
                        <button type="button" onClick={() => setEditando(true)}
                            className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-zinc-950 font-bold">
                            <Pencil className="w-4 h-4" /> Modificar viaje
                        </button>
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

const SIN_FILTRO = { texto: '', desde: '', hasta: '', patentes: [] }

export default function ViajesList({ pagados }) {
    const { fletes, maestros, isAdmin } = useApp()
    const [filtro, setFiltro] = useState(SIN_FILTRO)
    const [verOtros, setVerOtros] = useState(false)
    // el viaje recién modificado sigue a la vista aunque ya no calce con lo buscado
    const [recienEditado, setRecienEditado] = useState(null)
    const filtrar = (cambio) => { setFiltro(f => ({ ...f, ...cambio })); setVerOtros(false); setRecienEditado(null) }

    const viajes = fletes
        .filter(f => !f.is_deleted)
        .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
    const texto = filtro.texto.trim()
    const conFechas = filtro.desde || filtro.hasta
    const conPatentes = filtro.patentes.length > 0
    const filtrando = texto || conFechas || conPatentes
    const patentes = [...new Set(viajes.map(v => v.patente))].sort()
    const alternarPatente = (p) => filtrar({
        patentes: filtro.patentes.includes(p) ? filtro.patentes.filter(x => x !== p) : [...filtro.patentes, p]
    })
    const encontrados = buscarViajes(viajes, filtro)
    const editado = recienEditado && !encontrados.some(v => v.id === recienEditado) && viajes.find(v => v.id === recienEditado)
    if (editado) encontrados.unshift(editado)

    const lista = encontrados.filter(f => estaPagado(f) === pagados)
    // al buscar un número o patente también se mira la otra pestaña
    const otros = texto || conPatentes ? encontrados.filter(f => estaPagado(f) !== pagados) : []
    const total = lista.reduce((s, f) => s + totalViaje(f), 0)
    const nombreOtros = pagados ? 'por cobrar' : 'ya pagados'

    const tarjetas = (grupo) => grupo.map(v => (
        <ViajeCard key={v.id} viaje={v} onEditado={setRecienEditado}
            tipoNombre={maestros.tiposOperacion.find(t => t.id === v.tipoOperacionId)?.nombre} />
    ))

    return (
        <div className="space-y-2">
            {viajes.length > 0 && (
                <div className="space-y-2 pb-2">
                    <div className="relative">
                        <Search className="absolute left-4 top-[18px] w-5 h-5 text-zinc-500 pointer-events-none" />
                        <input type="text" enterKeyHint="search" autoComplete="off" value={filtro.texto} onChange={e => filtrar({ texto: e.target.value })}
                            aria-label="Buscar por ID de viaje, proforma, factura o patente" placeholder="ID, proforma, factura o patente"
                            className="w-full h-14 pl-12 pr-12 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-amber-500 text-base" />
                        {filtro.texto && (
                            <button type="button" onClick={() => filtrar({ texto: '' })} aria-label="Borrar búsqueda"
                                className="absolute right-0 top-0 h-14 w-12 flex items-center justify-center text-zinc-400">
                                <X className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                    {patentes.length > 1 && (
                        <div role="group" aria-label="Filtrar por patente">
                            <p className="text-xs font-bold text-zinc-400 mb-1">Patentes: toca una o varias</p>
                            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                                <button type="button" onClick={() => filtrar({ patentes: [] })} aria-pressed={!conPatentes}
                                    className={`h-11 px-4 rounded-lg border-2 text-sm font-bold ${conPatentes ? 'border-zinc-700 text-zinc-300' : 'border-amber-500 text-amber-400'}`}>
                                    Todas
                                </button>
                                {patentes.map(p => {
                                    const elegida = filtro.patentes.includes(p)
                                    return (
                                        <button key={p} type="button" onClick={() => alternarPatente(p)} aria-pressed={elegida}
                                            className={`h-11 px-3 rounded-lg border-2 font-titulo font-bold text-lg tracking-wider ${elegida ? 'bg-amber-500 border-amber-500 text-zinc-950' : 'bg-zinc-200 border-zinc-500 text-zinc-900'}`}>
                                            {p}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                        {[['desde', 'Desde'], ['hasta', 'Hasta']].map(([campo, etiqueta]) => (
                            <label key={campo} className="min-w-0 text-xs font-bold text-zinc-400">{etiqueta}
                                <input type="date" value={filtro[campo]} onChange={e => filtrar({ [campo]: e.target.value })}
                                    className={`${inputCls} mt-1 min-w-0`} />
                            </label>
                        ))}
                    </div>
                    {(conFechas || conPatentes) && (
                        <button type="button" onClick={() => filtrar(SIN_FILTRO)} className="h-10 px-1 text-sm font-bold text-amber-400 underline">
                            Quitar filtros y ver todos
                        </button>
                    )}
                </div>
            )}

            {lista.length > 0 ? (
                <div className="flex justify-between px-1 pb-1 text-sm">
                    <span className="text-zinc-500">{lista.length} viaje{lista.length !== 1 ? 's' : ''}{filtrando ? ' con ese filtro' : ''}</span>
                    {isAdmin && <span className="font-bold text-zinc-200">{pagados ? 'Cobrado' : 'Por cobrar'}: {fmt(total)}</span>}
                </div>
            ) : (
                <p className={`text-center text-sm text-zinc-500 ${otros.length ? 'py-3' : 'py-12'}`}>
                    {!filtrando ? (pagados ? 'Aún no hay viajes pagados.' : 'No hay viajes por cobrar.')
                        : otros.length ? `No está en los viajes ${pagados ? 'pagados' : 'por cobrar'}.`
                            : texto ? `No encontré ningún viaje con "${texto}"${conFechas || conPatentes ? ' y esos filtros' : ''}.`
                                : `No hay viajes ${pagados ? 'pagados' : 'por cobrar'} con esos filtros.`}
                </p>
            )}
            {tarjetas(lista)}

            {otros.length > 0 && (lista.length === 0 || verOtros ? (
                <>
                    <h3 className="pt-3 px-1 text-sm font-bold text-zinc-300">En viajes {nombreOtros}</h3>
                    {tarjetas(otros)}
                </>
            ) : (
                <button type="button" onClick={() => setVerOtros(true)} className="w-full h-12 rounded-xl border border-zinc-700 text-zinc-300 text-sm font-bold">
                    Ver {otros.length} más en viajes {nombreOtros}
                </button>
            ))}
        </div>
    )
}
