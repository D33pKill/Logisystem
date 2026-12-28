import { EJEMPLO } from '../data/ejemplo'

// Franja que recuerda que los datos son inventados y lleva a la app normal
export default function AvisoEjemplo({ className = '' }) {
    if (!EJEMPLO) return null
    return (
        <div role="note" className={`flex items-center justify-between gap-3 px-4 bg-sky-400 text-zinc-950 text-sm font-bold ${className}`}>
            <span>Datos de ejemplo, no son reales</span>
            <a href={window.location.pathname} className="h-10 flex items-center underline shrink-0">Salir</a>
        </div>
    )
}
