import { Home, Plus, Users, Settings, User } from 'lucide-react'
import { useApp } from '../context/AppContext'

const NAV_ITEMS = [
    { id: 'inicio', label: 'Inicio', icon: Home },
    { id: 'operaciones', label: 'Operaciones', icon: Plus },
    { id: 'personal', label: 'Personal', icon: Users },
    { id: 'ajustes', label: 'Ajustes', icon: Settings },
    { id: 'perfil', label: 'Perfil', icon: User },
]

export default function DesktopSidebar({ activeView, setActiveView }) {
    const { currentUser, isAdmin } = useApp()

    return (
        <aside className="hidden md:flex flex-col fixed left-0 top-0 h-screen w-64 bg-zinc-950 border-r border-zinc-800/60 text-zinc-100 z-40">
            <div className="px-5 py-5 border-b border-zinc-800/60">
                <p className="font-titulo font-bold text-2xl leading-none">Transportes López</p>
                <p className="text-zinc-500 text-sm mt-1">LogiSystem</p>
            </div>

            <nav className="flex-1 py-3 overflow-y-auto">
                {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                    const activo = activeView === id
                    return (
                        <button key={id} onClick={() => setActiveView(id)} aria-current={activo ? 'page' : undefined}
                            className={`w-full flex items-center gap-3 px-5 py-3 border-l-4 font-semibold ${activo ? 'border-amber-500 bg-amber-500/15 text-amber-400' : 'border-transparent text-zinc-500 hover:text-zinc-200'}`}>
                            <Icon className="w-5 h-5" />
                            {label}
                        </button>
                    )
                })}
            </nav>

            <div className="px-5 py-4 border-t border-zinc-800/60">
                <p className="font-semibold leading-tight truncate">{currentUser?.nombre?.split(' ')[0]}</p>
                <p className="text-sm text-zinc-500">{isAdmin ? 'Administrador' : 'Operador'}</p>
            </div>
        </aside>
    )
}
