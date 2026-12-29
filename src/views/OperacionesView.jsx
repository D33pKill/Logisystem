import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { FileText, DollarSign } from 'lucide-react'
import FleteForm from '../components/FleteForm'
import GastoForm from '../components/GastoForm'
import DescargarExcel from '../components/DescargarExcel'
import ViajesList from './ViajesList'
import GastosList from './GastosList'
import { estaPagado } from '../utils/viajes'

const TABS = [
    { id: 'flete', label: 'Registrar Ingreso', icon: FileText, color: 'amber' },
    { id: 'gasto', label: 'Registrar Gasto', icon: DollarSign, color: 'rose' },
]

// Las tres secciones de cada lado: anotar, lo pendiente y lo ya pagado
function Secciones({ opciones, actual, onChange, activa }) {
    return (
        <div className="flex gap-1 mb-5 border-b border-zinc-800">
            {opciones.map(([id, nombre]) => (
                <button key={id} type="button" onClick={() => onChange(id)}
                    className={`flex-1 pb-2 text-xs font-bold border-b-2 transition-all ${actual === id ? activa : 'border-transparent text-zinc-500'}`}>
                    {nombre}
                </button>
            ))}
        </div>
    )
}

const pendientes = (lista) => lista.filter(x => !x.is_deleted && !estaPagado(x)).length

// ─── INGRESOS (VIAJES) ─────────────────────────────────────────────────────────
function IngresosPanel({ inicial = 'anotar', abrir }) {
    const { fletes } = useApp()
    const [seccion, setSeccion] = useState(inicial)
    const [abierto, setAbierto] = useState(abrir) // sólo al llegar; al cambiar de sección ya no
    const cambiar = (s) => { setSeccion(s); setAbierto(undefined) }
    return (
        <div>
            <Secciones actual={seccion} onChange={cambiar} activa="border-amber-500 text-amber-400"
                opciones={[['anotar', 'Anotar viaje'], ['porCobrar', `Viajes por cobrar (${pendientes(fletes)})`], ['viajes', 'Viajes']]} />
            {seccion === 'anotar' && <FleteForm />}
            {seccion === 'porCobrar' && <ViajesList key="porCobrar" pagados={false} abrir={abierto} />}
            {seccion === 'viajes' && <ViajesList key="viajes" pagados abrir={abierto} />}
        </div>
    )
}

// ─── GASTOS ────────────────────────────────────────────────────────────────────
function GastosPanel({ inicial = 'anotar', abrir }) {
    const { gastos } = useApp()
    const [seccion, setSeccion] = useState(inicial)
    const [abierto, setAbierto] = useState(abrir) // sólo al llegar; al cambiar de sección ya no
    const cambiar = (s) => { setSeccion(s); setAbierto(undefined) }
    return (
        <div>
            <Secciones actual={seccion} onChange={cambiar} activa="border-rose-500 text-rose-400"
                opciones={[['anotar', 'Anotar gasto'], ['porPagar', `Gastos por pagar (${pendientes(gastos)})`], ['gastos', 'Gastos']]} />
            {seccion === 'anotar' && <GastoForm />}
            {seccion === 'porPagar' && <GastosList key="porPagar" pagados={false} abrir={abierto} />}
            {seccion === 'gastos' && <GastosList key="gastos" pagados abrir={abierto} />}
        </div>
    )
}

// ─── VISTA PRINCIPAL ──────────────────────────────────────────────────────────
export default function OperacionesView({ destino = {} }) {
    const [activeTab, setActiveTab] = useState(destino.tab || 'flete')
    // la sección pedida es sólo del lado al que se entró
    const pedido = (tab) => tab === (destino.tab || 'flete') ? { inicial: destino.seccion, abrir: destino.abrir } : {}

    return (
        <div className="pb-6">
            {/* Header */}
            <div className="pt-6 pb-5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold text-zinc-100">Operaciones</h1>
                    <p className="text-zinc-500 text-sm">Registra viajes y gastos</p>
                </div>
                <DescargarExcel className="shrink-0" />
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 p-1 bg-zinc-900/60 rounded-2xl border border-zinc-800">
                {TABS.map(tab => {
                    const Icon = tab.icon
                    const isActive = activeTab === tab.id
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${isActive
                                ? tab.color === 'amber'
                                    ? 'bg-amber-500 text-white'
                                    : 'bg-rose-500 text-white'
                                : 'text-zinc-500 hover:text-zinc-300'
                                }`}
                        >
                            <Icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    )
                })}
            </div>

            {/* Formulario activo */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, x: activeTab === 'flete' ? -20 : 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    {activeTab === 'flete' ? <IngresosPanel {...pedido('flete')} /> : <GastosPanel {...pedido('gasto')} />}
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
