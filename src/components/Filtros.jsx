import { Search, X } from 'lucide-react'

export const inputCls = 'w-full h-11 px-3 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-amber-500 text-sm'

export function Buscador({ valor, onChange, etiqueta, placeholder }) {
    return (
        <div className="relative">
            <Search className="absolute left-4 top-[18px] w-5 h-5 text-zinc-500 pointer-events-none" />
            <input type="text" enterKeyHint="search" autoComplete="off" value={valor} onChange={e => onChange(e.target.value)}
                aria-label={etiqueta} placeholder={placeholder}
                className="w-full h-14 pl-12 pr-12 bg-zinc-800/60 border-2 border-zinc-700 rounded-xl text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-amber-500 text-base" />
            {valor && (
                <button type="button" onClick={() => onChange('')} aria-label="Borrar búsqueda"
                    className="absolute right-0 top-0 h-14 w-12 flex items-center justify-center text-zinc-400">
                    <X className="w-5 h-5" />
                </button>
            )}
        </div>
    )
}

const ESTILOS = {
    patente: { base: 'font-titulo text-lg tracking-wider', libre: 'bg-zinc-200 border-zinc-500 text-zinc-900' },
    texto: { base: 'max-w-full truncate text-sm', libre: 'bg-zinc-800 border-zinc-600 text-zinc-200' },
}

// Botones para elegir uno o varios. opciones: [[valor, texto], ...]
export function Chips({ titulo, etiqueta, todos, opciones, elegidos, onChange, estilo = 'texto' }) {
    const { base, libre } = ESTILOS[estilo]
    const alternar = (v) => onChange(elegidos.includes(v) ? elegidos.filter(x => x !== v) : [...elegidos, v])
    return (
        <div role="group" aria-label={etiqueta}>
            <p className="text-xs font-bold text-zinc-400 mb-1">{titulo}</p>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                <button type="button" onClick={() => onChange([])} aria-pressed={!elegidos.length}
                    className={`h-11 px-4 rounded-lg border-2 text-sm font-bold ${elegidos.length ? 'border-zinc-700 text-zinc-300' : 'border-amber-500 text-amber-400'}`}>
                    {todos}
                </button>
                {opciones.map(([valor, texto]) => (
                    <button key={valor} type="button" onClick={() => alternar(valor)} aria-pressed={elegidos.includes(valor)}
                        className={`h-11 px-3 rounded-lg border-2 font-bold ${base} ${elegidos.includes(valor) ? 'bg-amber-500 border-amber-500 text-zinc-950' : libre}`}>
                        {texto}
                    </button>
                ))}
            </div>
        </div>
    )
}

export function Fechas({ desde, hasta, onChange }) {
    return (
        <div className="grid grid-cols-2 gap-2">
            {[['desde', 'Desde', desde], ['hasta', 'Hasta', hasta]].map(([campo, etiqueta, valor]) => (
                <label key={campo} className="min-w-0 text-xs font-bold text-zinc-400">{etiqueta}
                    <input type="date" value={valor} onChange={e => onChange({ [campo]: e.target.value })}
                        className={`${inputCls} mt-1 min-w-0`} />
                </label>
            ))}
        </div>
    )
}
