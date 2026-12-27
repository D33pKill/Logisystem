import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { FileText, DollarSign, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import FleteForm from '../components/FleteForm'
import ViajesList from './ViajesList'

const TABS = [
    { id: 'flete', label: 'Registrar Ingreso', icon: FileText, color: 'amber' },
    { id: 'gasto', label: 'Registrar Gasto', icon: DollarSign, color: 'rose' },
]

// ─── INGRESOS (VIAJES) ─────────────────────────────────────────────────────────
function IngresosPanel({ inicial = 'anotar' }) {
    const { fletes } = useApp()
    const [seccion, setSeccion] = useState(inicial)
    const porCobrar = fletes.filter(f => !f.is_deleted && f.pagado === false).length
    const secciones = [
        { id: 'anotar', label: 'Anotar viaje' },
        { id: 'porCobrar', label: `Viajes por cobrar (${porCobrar})` },
        { id: 'viajes', label: 'Viajes' },
    ]

    return (
        <div>
            <div className="flex gap-1 mb-5 border-b border-zinc-800">
                {secciones.map(s => (
                    <button key={s.id} type="button" onClick={() => setSeccion(s.id)}
                        className={`flex-1 pb-2 text-xs font-bold border-b-2 transition-all ${seccion === s.id ? 'border-amber-500 text-amber-400' : 'border-transparent text-zinc-500'}`}>
                        {s.label}
                    </button>
                ))}
            </div>
            {seccion === 'anotar' && <FleteForm />}
            {seccion === 'porCobrar' && <ViajesList key="porCobrar" pagados={false} />}
            {seccion === 'viajes' && <ViajesList key="viajes" pagados />}
        </div>
    )
}

// ─── FORMULARIO GASTO ──────────────────────────────────────────────────────────
function GastoForm() {
    const { camiones, maestros, addGasto } = useApp()
    const camionesActivos = camiones.filter(c => !c.is_deleted)
    const categorias = maestros.categoriasGasto.filter(c => !c.is_deleted)
    const bancos = maestros.bancos.filter(b => !b.is_deleted)

    const [form, setForm] = useState({
        fecha: new Date().toISOString().split('T')[0],
        camionId: '',
        categoriaId: '',
        bancoId: '',
        monto: '',
        descripcion: '',
    })
    const [saved, setSaved] = useState(false)

    const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!form.camionId || !form.categoriaId || !form.monto || !form.fecha) {
            toast.error('Completa todos los campos obligatorios')
            return
        }
        addGasto({
            ...form,
            camionId: Number(form.camionId),
            categoriaId: Number(form.categoriaId),
            bancoId: Number(form.bancoId) || null,
            monto: Number(form.monto),
        })
        toast.success('Gasto registrado correctamente')
        setSaved(true)
        setTimeout(() => { setSaved(false); setForm({ fecha: new Date().toISOString().split('T')[0], camionId: '', categoriaId: '', bancoId: '', monto: '', descripcion: '' }) }, 2000)
    }

    if (saved) {
        return (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
                    <CheckCircle className="w-10 h-10 text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-zinc-200 mb-1">¡Gasto Guardado!</h3>
                <p className="text-zinc-500 text-sm">El registro se guardó correctamente.</p>
            </motion.div>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {/* Fecha */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Fecha *</label>
                <input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-rose-500 transition-all text-base" required />
            </div>

            {/* Camión */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Camión / Patente *</label>
                <select value={form.camionId} onChange={e => set('camionId', e.target.value)}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-rose-500 transition-all text-base appearance-none" required>
                    <option value="">— Seleccionar camión —</option>
                    {camionesActivos.map(c => (
                        <option key={c.id} value={c.id}>{c.patente} · {c.modelo}</option>
                    ))}
                </select>
            </div>

            {/* Categoría */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Categoría de Gasto *</label>
                <select value={form.categoriaId} onChange={e => set('categoriaId', e.target.value)}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-rose-500 transition-all text-base appearance-none" required>
                    <option value="">— Seleccionar categoría —</option>
                    {categorias.map(c => (
                        <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                </select>
            </div>

            {/* Banco */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Banco / Cuenta</label>
                <select value={form.bancoId} onChange={e => set('bancoId', e.target.value)}
                    className="w-full h-14 px-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 focus:outline-none focus:border-rose-500 transition-all text-base appearance-none">
                    <option value="">— Seleccionar banco —</option>
                    {bancos.map(b => (
                        <option key={b.id} value={b.id}>{b.nombre}</option>
                    ))}
                </select>
            </div>

            {/* Monto */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Monto *</label>
                <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-lg">$</span>
                    <input type="number" value={form.monto} onChange={e => set('monto', e.target.value)}
                        placeholder="0"
                        className="w-full h-14 pl-8 pr-4 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-rose-500 transition-all text-base" required />
                </div>
            </div>

            {/* Descripción */}
            <div>
                <label className="block text-sm font-bold text-zinc-300 mb-2">Descripción</label>
                <textarea value={form.descripcion} onChange={e => set('descripcion', e.target.value)}
                    rows={2} placeholder="¿En qué se gastó?"
                    className="w-full px-4 py-3 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-rose-500 transition-all text-sm resize-none" />
            </div>

            {/* Botón Guardar */}
            <motion.button type="submit"
                className="w-full h-14 bg-rose-500 text-white rounded-xl font-bold text-lg">
                Guardar gasto
            </motion.button>
        </form>
    )
}

// ─── VISTA PRINCIPAL ──────────────────────────────────────────────────────────
export default function OperacionesView({ destino = {} }) {
    const [activeTab, setActiveTab] = useState(destino.tab || 'flete')

    return (
        <div className="pb-6">
            {/* Header */}
            <div className="pt-6 pb-5">
                <h1 className="text-2xl font-bold text-zinc-100">Operaciones</h1>
                <p className="text-zinc-500 text-sm">Registra viajes y gastos</p>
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
                    {activeTab === 'flete' ? <IngresosPanel inicial={destino.seccion} /> : <GastoForm />}
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
