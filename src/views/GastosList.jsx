import { useEffect, useRef, useState } from 'react'
import { Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import Detalle, { VerDetalle } from '../components/Detalle'
import FotosViaje from '../components/FotosViaje'
import GastoForm from '../components/GastoForm'
import { Buscador, Chips, Fechas } from '../components/Filtros'
import { verFecha } from '../utils/fecha'
import { claveGasto, guardarFotos, leerFotos } from '../utils/fotos'
import { buscarGastos } from '../utils/gastos'
import { estaPagado } from '../utils/viajes'

const fmt = (n) => `$${Number(n || 0).toLocaleString('es-CL')}`
const gastosTxt = (n) => `${n} gasto${n !== 1 ? 's' : ''}`

// abrir: se llegó tocando este gasto en Inicio, así que parte abierto y a la vista
function GastoCard({ gasto, tipo, banco, abrir, onEditado }) {
    const { marcarGastoPagado, updateGasto, isAdmin, camiones } = useApp()
    const [abierto, setAbierto] = useState(!!abrir)
    const tarjeta = useRef(null)
    const [editando, setEditando] = useState(false)
    const [fotos, setFotos] = useState(null)
    const pagado = estaPagado(gasto)
    const datos = [
        gasto.dias > 0 && `${gasto.dias} día${gasto.dias !== 1 ? 's' : ''}`,
        gasto.idViaje && `Viaje: ${gasto.idViaje}`,
        gasto.orden && `Orden: ${gasto.orden}`,
        gasto.referencia && `Ref: ${gasto.referencia}`,
        gasto.numFotos > 0 && `${gasto.numFotos} foto${gasto.numFotos !== 1 ? 's' : ''}`,
    ].filter(Boolean).join(' · ')

    useEffect(() => { if (abrir) tarjeta.current.scrollIntoView({ block: 'start' }) }, [abrir])
    useEffect(() => {
        if (abierto && fotos === null) leerFotos(claveGasto(gasto.id)).then(setFotos).catch(() => toast.error('No se pudieron cargar las fotos'))
    }, [abierto, fotos, gasto.id])

    const alternar = () => { setAbierto(!abierto); setEditando(false) }

    const cambiarFotos = async (nuevas) => {
        try {
            await guardarFotos(claveGasto(gasto.id), nuevas)
            setFotos(nuevas)
            updateGasto(gasto.id, { numFotos: nuevas.length })
        } catch {
            toast.error('No se pudo guardar la foto en este equipo')
        }
    }

    const cambiarPago = () => {
        marcarGastoPagado(gasto.id, !pagado)
        toast.success(pagado ? 'Gasto devuelto a por pagar' : 'Gasto marcado como pagado')
    }

    return (
        <div ref={tarjeta} className="glass-dark rounded-2xl border border-dark-border p-4 scroll-mt-14">
            <button type="button" onClick={alternar} aria-expanded={abierto} className="w-full flex items-center justify-between gap-3 text-left">
                <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold text-zinc-200">
                        {gasto.patente && <span className="patente">{gasto.patente}</span>}
                        <span className="min-w-0 break-words">{tipo}</span>
                    </p>
                    <p className="text-xs text-zinc-500 break-words">{gasto.fecha}{gasto.nombreEmpleado ? ` · ${gasto.nombreEmpleado}` : ''}</p>
                    {datos && <p className="text-xs text-zinc-500 break-words">{datos}</p>}
                    {gasto.descripcion && !abierto && <p className="text-xs text-zinc-500 truncate">{gasto.descripcion}</p>}
                </div>
                <div className="shrink-0 space-y-1 text-right">
                    {isAdmin && <span className={`block text-sm font-bold ${pagado ? 'text-rose-400' : 'text-amber-400'}`}>{fmt(gasto.monto)}</span>}
                    <VerDetalle abierto={abierto} />
                </div>
            </button>

            {abierto && (
                <div className="mt-4 space-y-3 border-t border-zinc-800 pt-4">
                    {editando ? (
                        <GastoForm gasto={gasto} onCancelar={() => setEditando(false)} onListo={() => { setEditando(false); onEditado(gasto.id) }} />
                    ) : (
                        <>
                            <Detalle filas={[
                                ['Fecha', verFecha(gasto.fecha)],
                                ['Tipo de gasto', tipo],
                                ['Referencia', gasto.referencia],
                                ['N° de orden', gasto.orden],
                                ['ID de viaje', gasto.idViaje],
                                ['Camión', [gasto.patente, camiones.find(c => c.id === gasto.camionId)?.modelo].filter(Boolean).join(' · ')],
                                ['Trabajador', gasto.nombreEmpleado],
                                ['Días trabajados', gasto.dias > 0 && gasto.dias],
                                ['Valor del día', isAdmin && gasto.dias > 0 && fmt(gasto.valorDia)],
                                [gasto.dias > 0 ? 'Total' : 'Monto', isAdmin && fmt(gasto.monto)],
                                ['Pago', pagado ? `Pagado${banco ? ` con ${banco}` : ''}` : 'Por pagar'],
                                ['Comentario', gasto.descripcion],
                            ]} />
                            {isAdmin && (
                                <button type="button" onClick={() => setEditando(true)}
                                    className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-zinc-950 font-bold">
                                    <Pencil className="w-4 h-4" /> Modificar gasto
                                </button>
                            )}
                            {fotos !== null && <FotosViaje fotos={fotos} onChange={cambiarFotos} />}
                            <button type="button" onClick={cambiarPago}
                                className={`w-full h-12 rounded-xl font-bold text-sm ${pagado ? 'border border-amber-500/40 text-amber-400' : 'bg-emerald-600 text-white'}`}>
                                {pagado ? 'Devolver a por pagar' : 'Marcar como pagado'}
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    )
}

const SIN_FILTRO = { texto: '', desde: '', hasta: '', patentes: [], trabajadores: [] }

export default function GastosList({ pagados, abrir }) {
    const { gastos: todos, maestros, isAdmin } = useApp()
    const [filtro, setFiltro] = useState(SIN_FILTRO)
    const [verOtros, setVerOtros] = useState(false)
    // el gasto recién modificado sigue a la vista aunque ya no calce con lo buscado
    const [recienEditado, setRecienEditado] = useState(null)
    const filtrar = (cambio) => { setFiltro(f => ({ ...f, ...cambio })); setVerOtros(false); setRecienEditado(null) }

    const nombreTipo = (g) => maestros.categoriasGasto.find(c => c.id === g.categoriaId)?.nombre || 'Gasto'
    const gastos = todos
        .filter(g => !g.is_deleted)
        .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
    const patentes = [...new Set(gastos.map(g => g.patente).filter(Boolean))].sort()
    const trabajadores = [...new Map(gastos.filter(g => g.empleadoId).map(g => [g.empleadoId, g.nombreEmpleado]))]
        .sort((a, b) => a[1].localeCompare(b[1]))

    const texto = filtro.texto.trim()
    const conFechas = filtro.desde || filtro.hasta
    const conChips = filtro.patentes.length > 0 || filtro.trabajadores.length > 0
    const filtrando = texto || conFechas || conChips
    const encontrados = buscarGastos(gastos, filtro, nombreTipo)
    const editado = recienEditado && !encontrados.some(g => g.id === recienEditado) && gastos.find(g => g.id === recienEditado)
    if (editado) encontrados.unshift(editado)

    const lista = encontrados.filter(g => estaPagado(g) === pagados)
    // al buscar algo puntual también se mira la otra pestaña
    const otros = texto || conChips ? encontrados.filter(g => estaPagado(g) !== pagados) : []
    const total = lista.reduce((s, g) => s + (g.monto || 0), 0)
    const nombreOtros = pagados ? 'por pagar' : 'ya pagados'

    const tarjetas = (grupo) => grupo.map(g => (
        <GastoCard key={g.id} gasto={g} abrir={g.id === abrir} tipo={nombreTipo(g)} onEditado={setRecienEditado}
            banco={estaPagado(g) && maestros.bancos.find(b => b.id === g.bancoId)?.nombre} />
    ))

    return (
        <div className="space-y-2">
            {gastos.length > 0 && (
                <div className="space-y-2 pb-2">
                    <Buscador valor={filtro.texto} onChange={texto => filtrar({ texto })}
                        etiqueta="Buscar por ID de viaje, número de orden, referencia, tipo de gasto, trabajador o patente" placeholder="ID de viaje, orden o referencia" />
                    {patentes.length > 1 && (
                        <Chips titulo="Patentes: toca una o varias" etiqueta="Filtrar por patente" todos="Todas" estilo="patente"
                            opciones={patentes.map(p => [p, p])} elegidos={filtro.patentes} onChange={patentes => filtrar({ patentes })} />
                    )}
                    {trabajadores.length > 0 && (
                        <Chips titulo="Trabajadores: toca uno o varios" etiqueta="Filtrar por trabajador" todos="Todos"
                            opciones={trabajadores} elegidos={filtro.trabajadores} onChange={trabajadores => filtrar({ trabajadores })} />
                    )}
                    <Fechas desde={filtro.desde} hasta={filtro.hasta} onChange={filtrar} />
                    {(conFechas || conChips) && (
                        <button type="button" onClick={() => filtrar(SIN_FILTRO)} className="h-10 px-1 text-sm font-bold text-amber-400 underline">
                            Quitar filtros y ver todos
                        </button>
                    )}
                </div>
            )}

            {lista.length > 0 ? (
                <div className="flex justify-between px-1 pb-1 text-sm">
                    <span className="text-zinc-500">{gastosTxt(lista.length)}{filtrando ? ' con ese filtro' : ''}</span>
                    {isAdmin && <span className="font-bold text-zinc-200">{pagados ? 'Pagado' : 'Por pagar'}: {fmt(total)}</span>}
                </div>
            ) : (
                <p className={`text-center text-sm text-zinc-500 ${otros.length ? 'py-3' : 'py-12'}`}>
                    {!filtrando ? (pagados ? 'Aún no hay gastos pagados.' : 'No hay gastos por pagar.')
                        : otros.length ? `No está en los gastos ${pagados ? 'pagados' : 'por pagar'}.`
                            : texto ? `No encontré ningún gasto con "${texto}"${conFechas || conChips ? ' y esos filtros' : ''}.`
                                : `No hay gastos ${pagados ? 'pagados' : 'por pagar'} con esos filtros.`}
                </p>
            )}
            {tarjetas(lista)}

            {otros.length > 0 && (lista.length === 0 || verOtros ? (
                <>
                    <h3 className="pt-3 px-1 text-sm font-bold text-zinc-300">En gastos {nombreOtros}</h3>
                    {tarjetas(otros)}
                </>
            ) : (
                <button type="button" onClick={() => setVerOtros(true)} className="w-full h-12 rounded-xl border border-zinc-700 text-zinc-300 text-sm font-bold">
                    Ver {otros.length} más en gastos {nombreOtros}
                </button>
            ))}
        </div>
    )
}
