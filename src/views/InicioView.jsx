import { useApp } from '../context/AppContext'
import { estaPagado, totalViaje } from '../utils/viajes'
import { ChevronRight, Truck, Receipt, Users } from 'lucide-react'
import DescargarExcel from '../components/DescargarExcel'

const fmt = (n) => `$${Number(n || 0).toLocaleString('es-CL')}`


export default function InicioView({ onNavigate }) {
    const { currentUser, isAdmin, getKPIs, fletes, gastos, camiones, maestros } = useApp()
    const kpis = getKPIs()

    const mesLabel = new Date().toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })

    const ultimosFletes = fletes.filter(f => !f.is_deleted).slice(0, 5)
    const ultimosGastos = gastos.filter(g => !g.is_deleted).slice(0, 5)

    // Actividad reciente unificada
    const actividad = [
        ...ultimosFletes.map(f => ({ ...f, _tipo: 'flete' })),
        ...ultimosGastos.map(g => ({ ...g, _tipo: 'gasto' }))
    ]
        .sort((a, b) => new Date(b.creadoEn || b.fecha) - new Date(a.creadoEn || a.fecha))
        .slice(0, 6)

    const pendientes = fletes.filter(f => !f.is_deleted && f.pagado === false)
    const porCobrar = pendientes.reduce((suma, f) => suma + totalViaje(f), 0)
    const cuantos = `${pendientes.length} viaje${pendientes.length !== 1 ? 's' : ''}`

    const tipoGasto = (g) => maestros.categoriasGasto.find(c => c.id === g.categoriaId)?.nombre || 'Gasto'
    const gastosPendientes = gastos.filter(g => !g.is_deleted && !estaPagado(g))
    const porPagar = gastosPendientes.reduce((suma, g) => suma + (g.monto || 0), 0)
    const cuantosGastos = `${gastosPendientes.length} gasto${gastosPendientes.length !== 1 ? 's' : ''}`

    return (
        <div className="pb-6 pt-5 space-y-4">
            <header>
                <h1 className="text-3xl font-bold leading-none">Hola, {currentUser?.nombre?.split(' ')[0]}</h1>
                <p className="text-zinc-500 mt-1 first-letter:uppercase">{mesLabel}</p>
            </header>

            <button onClick={() => onNavigate?.('operaciones', { seccion: 'porCobrar' })} className="w-full text-left bg-amber-500 text-zinc-950 rounded-2xl p-5">
                <p className="font-semibold">Por cobrar</p>
                <p className="font-titulo font-bold text-5xl leading-none mt-1 tabular-nums">{isAdmin ? fmt(porCobrar) : cuantos}</p>
                <p className="text-sm mt-2">{isAdmin ? `${cuantos} sin pagar.` : 'sin pagar.'} Toca para verlos.</p>
            </button>

            {gastosPendientes.length > 0 && (
                <button onClick={() => onNavigate?.('operaciones', { tab: 'gasto', seccion: 'porPagar' })}
                    className="w-full flex items-center gap-3 text-left border-2 border-rose-500 rounded-2xl px-4 py-3">
                    <span className="min-w-0 flex-1">
                        <span className="block font-semibold">Por pagar</span>
                        <span className="block text-sm text-zinc-500">{cuantosGastos}. Toca para verlos.</span>
                    </span>
                    {isAdmin && <span className="font-titulo font-bold text-2xl tabular-nums text-rose-400">{fmt(porPagar)}</span>}
                    <ChevronRight className="w-5 h-5 shrink-0 text-zinc-500" />
                </button>
            )}

            {isAdmin && (
                <dl className="glass-dark rounded-xl divide-y divide-zinc-800">
                    {[
                        ['Saldo en caja', kpis.saldoCaja, kpis.saldoCaja >= 0 ? 'text-emerald-400' : 'text-rose-400'],
                        ['Cobrado este mes', kpis.ingresosMes, 'text-emerald-400'],
                        ['Gastos este mes', kpis.egresosMes, 'text-rose-400'],
                    ].map(([nombre, valor, color]) => (
                        <div key={nombre} className="flex items-baseline justify-between px-4 py-3">
                            <dt className="text-zinc-500">{nombre}</dt>
                            <dd className={`font-titulo font-bold text-2xl tabular-nums ${color}`}>{fmt(valor)}</dd>
                        </div>
                    ))}
                </dl>
            )}

            <div className="grid grid-cols-3 gap-3">
                {[
                    ['Anotar viaje', Truck, 'bg-amber-500 text-zinc-950', () => onNavigate?.('operaciones')],
                    ['Anotar gasto', Receipt, 'bg-rose-500 text-white', () => onNavigate?.('operaciones', { tab: 'gasto' })],
                    ['Choferes', Users, 'bg-sky-400 text-zinc-950', () => onNavigate?.('personal')],
                ].map(([nombre, Icono, color, ir]) => (
                    <button key={nombre} onClick={ir} className={`flex flex-col items-center justify-center gap-2 h-24 rounded-xl font-bold leading-tight text-center ${color}`}>
                        <Icono className="w-7 h-7" />
                        {nombre}
                    </button>
                ))}
            </div>

            <DescargarExcel className="w-full" />

            <section>
                <div className="flex items-baseline justify-between mb-2">
                    <h2 className="text-xl font-bold">Lo último <span className="font-sans text-sm font-normal text-zinc-500">toca uno para verlo</span></h2>
                    <p className="text-sm text-zinc-500">{camiones.filter(c => !c.is_deleted).length} camiones</p>
                </div>
                {actividad.length === 0 ? (
                    <p className="glass-dark rounded-xl p-5 text-zinc-500">Todavía no hay nada. Anota el primer viaje y aparece aquí.</p>
                ) : (
                    <ul className="glass-dark rounded-xl divide-y divide-zinc-800">
                        {actividad.map(item => {
                            const esViaje = item._tipo === 'flete'
                            const debe = !estaPagado(item)
                            return (
                                <li key={item._tipo + item.id}>
                                    <button type="button" onClick={() => onNavigate?.('operaciones', esViaje
                                        ? { seccion: debe ? 'porCobrar' : 'viajes', abrir: item.id }
                                        : { tab: 'gasto', seccion: debe ? 'porPagar' : 'gastos', abrir: item.id })}
                                        className="w-full flex items-center gap-3 px-4 py-3 text-left">
                                        {item.patente && <span className="patente">{item.patente}</span>}
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold leading-tight truncate">{esViaje ? `Viaje ${item.folio || 'sin folio'}` : tipoGasto(item)}</p>
                                            <p className="text-sm text-zinc-500">{item.fecha}{debe ? (esViaje ? ', por cobrar' : ', por pagar') : ''}</p>
                                        </div>
                                        {isAdmin && (
                                            <p className={`font-titulo font-bold text-lg tabular-nums ${debe ? 'text-amber-400' : esViaje ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                {esViaje ? '+' : '-'}{fmt(esViaje ? totalViaje(item) : item.monto)}
                                            </p>
                                        )}
                                        <ChevronRight className="w-4 h-4 shrink-0 text-zinc-500" />
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                )}
            </section>
        </div>
    )
}
