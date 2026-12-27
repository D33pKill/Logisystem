import { Home, Plus, Users, Settings, User } from 'lucide-react'

export default function BottomNav({ activeView, setActiveView }) {
    const items = [
        { id: 'inicio', label: 'Inicio', icon: Home },
        { id: 'operaciones', label: 'Operaciones', icon: Plus },
        { id: 'personal', label: 'Personal', icon: Users },
        { id: 'ajustes', label: 'Ajustes', icon: Settings },
        { id: 'perfil', label: 'Perfil', icon: User },
    ]

    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 z-30 md:hidden pb-[env(safe-area-inset-bottom)]">
            <div className="grid grid-cols-5 h-16">
                {items.map(({ id, label, icon: Icon }) => {
                    const activo = activeView === id
                    return (
                        <button key={id} onClick={() => setActiveView(id)} aria-current={activo ? 'page' : undefined}
                            className={`flex flex-col items-center justify-center gap-1 border-t-4 ${activo ? 'border-amber-500 text-amber-500' : 'border-transparent text-zinc-500'}`}>
                            <Icon className="w-5 h-5" />
                            <span className="text-[11px] font-medium leading-none">{label}</span>
                        </button>
                    )
                })}
            </div>
        </nav>
    )
}
