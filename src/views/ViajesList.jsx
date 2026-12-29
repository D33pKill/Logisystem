import { useEffect, useRef, useState } from 'react'
import { Eraser, Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import BultoDanado from '../components/BultoDanado'
import Detalle, { VerDetalle } from '../components/Detalle'
import FleteForm from '../components/FleteForm'
import FotosViaje from '../components/FotosViaje'
import { Buscador, Chips, Fechas, inputCls } from '../components/Filtros'
import { buscarViajes, estaPagado, mismaProforma, montosDe, proformasDe, totalViaje } from '../utils/viajes'
import { verFecha } from '../utils/fecha'
import { guardarFotos, leerFotos } from '../utils/fotos'
import { gastosDelViaje } from '../utils/gastos'

const fmt = (n) => `$${Number(n || 0).toLocaleString('es-CL')}`

// Pagos del chofer y del pioneta, daños y otros gastos de este viaje
function GastosDelViaje({ gastos, categorias, conMontos }) {
    if (!gastos.length) return null
    return (
        <div className="rounded-xl border border-rose-500/50 p-3">
            <p className="text-xs font-bold text-zinc-300 mb-1">Gastos de este viaje</p>
            {gastos.map(g => (
                <p key={g.id} className="flex justify-between gap-3 text-sm text-zinc-400">
                    <span className="min-w-0">{categorias.find(c => c.id === g.categoriaId)?.nombre || 'Gasto'}{g.nombreEmpleado ? ` · ${g.nombreEmpleado}` : ''}{estaPagado(g) ? ', pagado' : ', por pagar'}</span>
                    {conMontos && <span className="font-bold text-rose-400">{fmt(g.monto)}</span>}
                </p>
            ))}
        </div>
    )
}

// abrir: se llegó tocando este viaje en Inicio, así que parte abierto y a la vista
function ViajeCard({ viaje, tipoNombre, abrir, onEditado }) {
    const { updateFlete, marcarPago, isAdmin, gastos, maestros, camiones } = useApp()
    const [abierto, setAbierto] = useState(!!abrir)
    const tarjeta = useRef(null)
    const { neto, iva, total } = montosDe(viaje, viaje) // los guardados, también en registros antiguos
    const [editando, setEditando] = useState(false)
    const [proforma, setProforma] = useState(viaje.proforma || '')
    const [factura, setFactura] = useState(viaje.factura || '')
    const [fotos, setFotos] = useState(null)
    const pagado = estaPagado(viaje)

    // La proforma puede borrarse desde arriba con la tarjeta abierta: que no quede el número viejo a la vista
    useEffect(() => { setProforma(viaje.proforma || ''); setEditando(false) }, [viaje.proforma])

    useEffect(() => { if (abrir) tarjeta.current.scrollIntoView({ block: 'start' }) }, [abrir])
    useEffect(() => {
        if (abierto && fotos === null) leerFotos(viaje.id).then(setFotos).catch(() => toast.error('No se pudieron cargar las fotos'))
    }, [abierto, fotos, viaje.id])

    const alternar = () => { setAbierto(!abierto); setEditando(false) }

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
        <div ref={tarjeta} className="glass-dark rounded-2xl border border-dark-border p-4 scroll-mt-14">
            <button type="button" onClick={alternar} aria-expanded={abierto} className="w-full flex items-center justify-between gap-3 text-left">
                <div className="min-w-0">
                    <p className="flex items-center gap-2 font-bold text-zinc-200"><span className="patente">{viaje.patente}</span><span className="truncate">Viaje {viaje.folio || 'sin folio'}</span></p>
                    <p className="text-xs text-zinc-500 break-words">{viaje.fecha}{tipoNombre ? ` · ${tipoNombre}` : ''}{viaje.nombreEmpleado ? ` · ${viaje.nombreEmpleado}` : ''}</p>
                    {viaje.nombrePioneta && <p className="text-xs text-zinc-500 truncate">Pioneta: {viaje.nombrePioneta}</p>}
                    {viaje.bultoDanado && <p className="text-xs font-bold text-rose-400">Bulto dañado{viaje.cantidadDano ? ` (${viaje.cantidadDano})` : ''}</p>}
                    <p className="text-xs text-zinc-600 truncate">
                        Proforma: {viaje.proforma || '—'} · Factura: {viaje.factura || '—'}{viaje.numFotos ? ` · ${viaje.numFotos} foto${viaje.numFotos !== 1 ? 's' : ''}` : ''}
                    </p>
                </div>
                <div className="shrink-0 space-y-1 text-right">
                    {isAdmin && <span className={`block text-sm font-bold ${pagado ? 'text-emerald-400' : 'text-amber-400'}`}>{fmt(totalViaje(viaje))}</span>}
                    <VerDetalle abierto={abierto} />
                </div>
            </button>

            {abierto && editando && (
                <div className="mt-4 border-t border-zinc-800 pt-4">
                    <FleteForm viaje={viaje} onCancelar={() => setEditando(false)}
                        onListo={(datos) => { setFactura(datos.factura.trim()); setEditando(false); onEditado(viaje.id) }} />
                </div>
            )}

            {abierto && !editando && (
                <div className="mt-4 space-y-3 border-t border-zinc-800 pt-4">
                    <Detalle filas={[
                        ['Fecha', verFecha(viaje.fecha)],
                        ['Tipo de viaje', tipoNombre],
                        ['Camión', [viaje.patente, camiones.find(c => c.id === viaje.camionId)?.modelo].filter(Boolean).join(' · ')],
                        ['Chofer', viaje.nombreEmpleado],
                        ['Pioneta', viaje.nombrePioneta],
                        ['ID de viaje', viaje.folio],
                        ['Proforma', viaje.proforma],
                        ['N° de factura', viaje.factura],
                        ['Monto sin IVA', isAdmin && iva > 0 && fmt(neto)],
                        ['IVA (19%)', isAdmin && iva > 0 && fmt(iva)],
                        [iva > 0 ? 'Total' : 'Total (sin IVA)', isAdmin && fmt(total)],
                        ['Pago', pagado ? 'Pagado' : 'Por cobrar'],
                        ['Notas', viaje.descripcion],
                    ]} />
                    {isAdmin && (
                        <button type="button" onClick={() => setEditando(true)}
                            className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-zinc-950 font-bold">
                            <Pencil className="w-4 h-4" /> Modificar viaje
                        </button>
                    )}
                    <BultoDanado viaje={viaje} soloVer={pagado} />
                    <GastosDelViaje gastos={gastosDelViaje(gastos, viaje)} categorias={maestros.categoriasGasto} conMontos={isAdmin} />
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

const viajesTxt = (n) => `${n} viaje${n !== 1 ? 's' : ''}`

// La proforma elegida y el botón para borrarla de todos sus viajes por cobrar
function BorrarProforma({ numero, cantidad, ocultos, onBorrar }) {
    const [preguntando, setPreguntando] = useState(false)
    const pregunta = useRef(null)
    // en el celular la barra de abajo taparía los botones
    useEffect(() => { pregunta.current?.scrollIntoView({ block: 'center' }) }, [preguntando])
    if (!preguntando) return (
        <button type="button" onClick={() => setPreguntando(true)}
            className="w-full min-h-12 px-3 py-2 flex items-center justify-center gap-2 rounded-xl border-2 border-rose-500 text-rose-400 font-bold text-sm">
            <Eraser className="w-4 h-4 shrink-0" /> Borrar proforma {numero} de {cantidad === 1 ? 'su viaje' : `sus ${cantidad} viajes`}
        </button>
    )
    return (
        <div ref={pregunta} role="alertdialog" aria-label={`Borrar proforma ${numero}`} className="rounded-xl border-2 border-rose-500 p-4 space-y-3">
            <p className="font-bold text-zinc-200">¿Borrar la proforma {numero} de {viajesTxt(cantidad)}?</p>
            <p className="text-sm text-zinc-400">
                Los viajes no se borran: quedan por cobrar, con la proforma en blanco.
                {ocultos > 0 && ` Incluye ${viajesTxt(ocultos)} que ahora no ves por los otros filtros.`}
            </p>
            <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setPreguntando(false)} className="h-12 rounded-xl border border-zinc-700 text-zinc-200 font-bold text-sm">No, dejarla</button>
                <button type="button" onClick={onBorrar} className="h-12 rounded-xl bg-rose-600 text-white font-bold text-sm">Sí, borrar</button>
            </div>
        </div>
    )
}

const SIN_FILTRO = { texto: '', desde: '', hasta: '', patentes: [], proforma: '', conDano: false }

export default function ViajesList({ pagados, abrir }) {
    const { fletes, maestros, isAdmin, borrarProforma, devolverProforma } = useApp()
    const [filtro, setFiltro] = useState(SIN_FILTRO)
    const [verOtros, setVerOtros] = useState(false)
    // el viaje recién modificado sigue a la vista aunque ya no calce con lo buscado
    const [recienEditado, setRecienEditado] = useState(null)
    const [escrita, setEscrita] = useState('') // número de proforma a medio escribir
    const [borrada, setBorrada] = useState(null) // última proforma borrada, para poder deshacer
    const filtrar = (cambio) => { setFiltro(f => ({ ...f, ...cambio })); setVerOtros(false); setRecienEditado(null) }

    const viajes = fletes
        .filter(f => !f.is_deleted)
        .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
    const texto = filtro.texto.trim()
    const conFechas = filtro.desde || filtro.hasta
    const conPatentes = filtro.patentes.length > 0
    const conProforma = filtro.proforma.trim()
    const filtrando = texto || conFechas || conPatentes || conProforma || filtro.conDano
    const patentes = [...new Set(viajes.map(v => v.patente))].sort()
    // las proformas se manejan sólo en los viajes por cobrar
    const porCobrar = pagados ? [] : viajes.filter(v => !estaPagado(v))
    const proformas = proformasDe(porCobrar)
    const elegida = proformas.find(p => mismaProforma(p.numero, filtro.proforma))
    const elegirProforma = (numero) => { setEscrita(''); filtrar({ proforma: numero }) }
    const quitarFiltros = () => { setEscrita(''); filtrar(SIN_FILTRO) }
    const encontrados = buscarViajes(viajes, filtro)
    const editado = recienEditado && !encontrados.some(v => v.id === recienEditado) && viajes.find(v => v.id === recienEditado)
    if (editado) encontrados.unshift(editado)

    const lista = encontrados.filter(f => estaPagado(f) === pagados)
    // al buscar un número, patente o proforma también se mira la otra pestaña
    const otros = texto || conPatentes || conProforma || filtro.conDano ? encontrados.filter(f => estaPagado(f) !== pagados) : []
    const total = lista.reduce((s, f) => s + totalViaje(f), 0)
    const nombreOtros = pagados ? 'por cobrar' : 'ya pagados'

    const tarjetas = (grupo) => grupo.map(v => (
        <ViajeCard key={v.id} viaje={v} abrir={v.id === abrir} onEditado={setRecienEditado}
            tipoNombre={maestros.tiposOperacion.find(t => t.id === v.tipoOperacionId)?.nombre} />
    ))

    return (
        <div className="space-y-2">
            {viajes.length > 0 && (
                <div className="space-y-2 pb-2">
                    <Buscador valor={filtro.texto} onChange={texto => filtrar({ texto })}
                        etiqueta="Buscar por ID de viaje, proforma, factura o patente" placeholder="ID, proforma, factura o patente" />
                    {patentes.length > 1 && (
                        <Chips titulo="Patentes: toca una o varias" etiqueta="Filtrar por patente" todos="Todas" estilo="patente"
                            opciones={patentes.map(p => [p, p])} elegidos={filtro.patentes} onChange={patentes => filtrar({ patentes })} />
                    )}
                    {(proformas.length > 0 || borrada) && (
                        <div role="group" aria-label="Filtrar por proforma" className="space-y-2">
                            <p className="text-xs font-bold text-zinc-400 -mb-1">Proformas: escribe el número o toca una</p>
                            <input type="text" enterKeyHint="search" autoComplete="off" value={escrita} aria-label="Número de proforma" placeholder="Número de proforma"
                                onChange={e => { setEscrita(e.target.value); filtrar({ proforma: e.target.value }) }}
                                className={inputCls} />
                            <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                                <button type="button" onClick={() => elegirProforma('')} aria-pressed={!conProforma}
                                    className={`h-11 px-4 rounded-lg border-2 text-sm font-bold ${conProforma ? 'border-zinc-700 text-zinc-300' : 'border-amber-500 text-amber-400'}`}>
                                    Todas
                                </button>
                                {proformasDe(buscarViajes(porCobrar, { proforma: escrita })).map(p => {
                                    const marcada = p.numero === elegida?.numero
                                    return (
                                        <button key={p.numero} type="button" onClick={() => elegirProforma(marcada ? '' : p.numero)} aria-pressed={marcada}
                                            className={`h-11 px-3 max-w-full truncate rounded-lg border-2 text-sm font-bold ${marcada ? 'bg-amber-500 border-amber-500 text-zinc-950' : 'bg-zinc-800 border-zinc-600 text-zinc-200'}`}>
                                            {p.numero} <span className="font-normal">({p.cantidad})</span>
                                        </button>
                                    )
                                })}
                            </div>
                            {elegida && isAdmin && (
                                <BorrarProforma key={elegida.numero} numero={elegida.numero} cantidad={elegida.cantidad}
                                    ocultos={elegida.cantidad - lista.filter(v => mismaProforma(v.proforma, elegida.numero)).length}
                                    onBorrar={() => { setBorrada(borrarProforma(elegida.numero)); elegirProforma('') }} />
                            )}
                            {borrada && !elegida && (
                                <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-zinc-700 p-3">
                                    <p className="text-sm text-zinc-300">Proforma {borrada[0].proforma} borrada de {viajesTxt(borrada.length)}.</p>
                                    <button type="button" onClick={() => { devolverProforma(borrada); setBorrada(null) }} className="h-10 px-2 shrink-0 text-sm font-bold text-amber-400 underline">Deshacer</button>
                                </div>
                            )}
                        </div>
                    )}
                    {!pagados && (
                        <div role="group" aria-label="Filtrar por bulto dañado">
                            <p className="text-xs font-bold text-zinc-400 mb-1">Bultos dañados</p>
                            <div className="flex flex-wrap gap-2">
                                {[[false, 'Todos los viajes'], [true, `Solo con daño (${porCobrar.filter(v => v.bultoDanado).length})`]].map(([valor, nombre]) => (
                                    <button key={nombre} type="button" onClick={() => filtrar({ conDano: valor })} aria-pressed={filtro.conDano === valor}
                                        className={`h-11 px-4 rounded-lg border-2 text-sm font-bold ${filtro.conDano !== valor ? 'border-zinc-700 text-zinc-300' : valor ? 'bg-rose-500 border-rose-500 text-white' : 'border-amber-500 text-amber-400'}`}>
                                        {nombre}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    <Fechas desde={filtro.desde} hasta={filtro.hasta} onChange={filtrar} />
                    {(conFechas || conPatentes || conProforma || filtro.conDano) && (
                        <button type="button" onClick={quitarFiltros} className="h-10 px-1 text-sm font-bold text-amber-400 underline">
                            Quitar filtros y ver todos
                        </button>
                    )}
                </div>
            )}

            {lista.length > 0 ? (
                <div className="flex justify-between px-1 pb-1 text-sm">
                    <span className="text-zinc-500">{viajesTxt(lista.length)}{filtrando ? ' con ese filtro' : ''}</span>
                    {isAdmin && <span className="font-bold text-zinc-200">{pagados ? 'Cobrado' : 'Por cobrar'}: {fmt(total)}</span>}
                </div>
            ) : (
                <p className={`text-center text-sm text-zinc-500 ${otros.length ? 'py-3' : 'py-12'}`}>
                    {!filtrando ? (pagados ? 'Aún no hay viajes pagados.' : 'No hay viajes por cobrar.')
                        : otros.length ? `No está en los viajes ${pagados ? 'pagados' : 'por cobrar'}.`
                            : texto ? `No encontré ningún viaje con "${texto}"${conFechas || conPatentes || conProforma || filtro.conDano ? ' y esos filtros' : ''}.`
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
