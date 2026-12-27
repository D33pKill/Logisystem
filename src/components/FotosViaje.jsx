import { useState } from 'react'
import { Camera, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { comprimirFoto, MAX_FOTOS } from '../utils/fotos'

export default function FotosViaje({ fotos, onChange }) {
    const [cargando, setCargando] = useState(false)
    const [ampliada, setAmpliada] = useState(null)

    const agregar = async (e) => {
        const archivos = Array.from(e.target.files || [])
        e.target.value = ''
        const libres = MAX_FOTOS - fotos.length
        if (archivos.length > libres) toast.error(`Máximo ${MAX_FOTOS} fotos por viaje`)
        setCargando(true)
        try {
            const nuevas = await Promise.all(archivos.slice(0, libres).map(comprimirFoto))
            onChange([...fotos, ...nuevas])
        } catch {
            toast.error('No se pudo leer la foto')
        } finally {
            setCargando(false)
        }
    }

    return (
        <div>
            <div className="grid grid-cols-4 gap-2">
                {fotos.map((src, i) => (
                    <div key={i} className="relative aspect-square">
                        <img src={src} alt={`Foto ${i + 1}`} onClick={() => setAmpliada(src)}
                            className="w-full h-full object-cover rounded-xl border border-zinc-700 cursor-pointer" />
                        <button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => onChange(fotos.filter((_, j) => j !== i))}
                            className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ))}
                {fotos.length < MAX_FOTOS && (
                    <label className="aspect-square flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-zinc-700 text-zinc-500 cursor-pointer hover:border-amber-500">
                        <Camera className="w-5 h-5" />
                        <span className="text-[10px] font-bold">{cargando ? 'Cargando…' : 'Agregar'}</span>
                        <input type="file" accept="image/*" multiple onChange={agregar} disabled={cargando} className="hidden" />
                    </label>
                )}
            </div>
            {ampliada && (
                <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4" onClick={() => setAmpliada(null)}>
                    <img src={ampliada} alt="Foto del viaje" className="max-w-full max-h-full rounded-xl" />
                </div>
            )}
        </div>
    )
}
