import { ChevronDown, ChevronUp } from 'lucide-react'

// Todos los datos anotados, uno por línea. filas: [[nombre, valor], ...]
// Lo que no se anotó se dice; con valor false la fila no se muestra.
export default function Detalle({ filas }) {
    return (
        <dl className="rounded-xl border border-zinc-800 divide-y divide-zinc-800 px-3">
            {filas.filter(([, valor]) => valor !== false).map(([nombre, valor]) => (
                <div key={nombre} className="flex justify-between gap-4 py-2.5 text-sm">
                    <dt className="shrink-0 text-zinc-400">{nombre}</dt>
                    <dd className={`min-w-0 text-right break-words ${valor ? 'font-semibold text-zinc-200' : 'text-zinc-500'}`}>{valor || 'Sin anotar'}</dd>
                </div>
            ))}
        </dl>
    )
}

export function VerDetalle({ abierto }) {
    const Icono = abierto ? ChevronUp : ChevronDown
    return (
        <span className="flex items-center justify-end gap-1 text-xs font-bold text-zinc-300">
            {abierto ? 'Cerrar' : 'Ver detalle'} <Icono className="w-4 h-4" />
        </span>
    )
}
