import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import Detalle from './Detalle'
import FotosViaje from './FotosViaje'
import { inputCls } from './Filtros'
import { claveDano, guardarFotos, leerFotos } from '../utils/fotos'

const FOTOS = [['hoja', 'Foto de la hoja'], ['bulto', 'Foto del bulto']]

// Bultos que llegaron con daño. Se anota en los viajes por cobrar; en uno ya pagado sólo se puede ver.
// Al volver a "No" los datos y las fotos se guardan igual, por si se tocó sin querer.
export default function BultoDanado({ viaje, soloVer }) {
    const { updateFlete } = useApp()
    const [cantidad, setCantidad] = useState(viaje.cantidadDano || '')
    const [detalle, setDetalle] = useState(viaje.detalleDano || '')
    const [fotos, setFotos] = useState(null)
    const conDano = !!viaje.bultoDanado

    useEffect(() => {
        if (!conDano || fotos) return
        Promise.all(FOTOS.map(([cual]) => leerFotos(claveDano(viaje.id, cual))))
            .then(([hoja, bulto]) => setFotos({ hoja, bulto }))
            .catch(() => toast.error('No se pudieron cargar las fotos del daño'))
    }, [conDano, fotos, viaje.id])

    const cambiarFoto = async (cual, nuevas) => {
        try {
            await guardarFotos(claveDano(viaje.id, cual), nuevas)
            setFotos(f => ({ ...f, [cual]: nuevas }))
        } catch {
            toast.error('No se pudo guardar la foto en este equipo')
        }
    }

    const guardar = () => {
        updateFlete(viaje.id, { cantidadDano: Number(cantidad) > 0 ? Number(cantidad) : null, detalleDano: detalle.trim() })
        toast.success('Daño guardado')
    }

    const vista = fotos && (
        <div className="grid grid-cols-2 gap-3">
            {FOTOS.filter(([cual]) => !soloVer || fotos[cual].length).map(([cual, titulo]) => (
                <div key={cual}>
                    <p className="text-xs font-bold text-zinc-400 mb-1">{titulo}</p>
                    <FotosViaje fotos={fotos[cual]} max={1} soloVer={soloVer} onChange={nuevas => cambiarFoto(cual, nuevas)} />
                </div>
            ))}
        </div>
    )

    if (soloVer) return conDano && (
        <div className="space-y-2">
            <p className="text-sm font-bold text-rose-400">Vino con bulto dañado</p>
            <Detalle filas={[['Cantidad de bultos', viaje.cantidadDano], ['Información del daño', viaje.detalleDano]]} />
            {vista}
        </div>
    )

    return (
        <div className={`space-y-3 rounded-xl border-2 p-3 ${conDano ? 'border-rose-500' : 'border-zinc-800'}`}>
            <div role="group" aria-label="¿Viene con bulto dañado?" className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-zinc-200">¿Viene con bulto dañado?</p>
                <div className="flex gap-2 shrink-0">
                    {[[false, 'No', 'bg-zinc-700 border-zinc-700 text-zinc-100'], [true, 'Sí', 'bg-rose-500 border-rose-500 text-white']].map(([valor, texto, elegido]) => (
                        <button key={texto} type="button" aria-pressed={conDano === valor} onClick={() => conDano !== valor && updateFlete(viaje.id, { bultoDanado: valor })}
                            className={`h-11 w-14 rounded-lg border-2 text-sm font-bold ${conDano === valor ? elegido : 'border-zinc-700 text-zinc-400'}`}>
                            {texto}
                        </button>
                    ))}
                </div>
            </div>
            {conDano && (
                <>
                    <label className="block text-xs font-bold text-zinc-400">¿Cuántos bultos dañados?
                        <input type="number" inputMode="numeric" min="1" value={cantidad} onChange={e => setCantidad(e.target.value)} placeholder="Opcional" className={`${inputCls} mt-1`} />
                    </label>
                    <label className="block text-xs font-bold text-zinc-400">Información del daño
                        <textarea rows={2} value={detalle} onChange={e => setDetalle(e.target.value)} placeholder="¿Qué se dañó y cómo?" className={`${inputCls} mt-1 h-auto py-2 resize-none`} />
                    </label>
                    <button type="button" onClick={guardar} className="w-full h-11 rounded-xl border border-zinc-700 text-zinc-200 font-bold text-sm">
                        Guardar información del daño
                    </button>
                    {vista}
                </>
            )}
        </div>
    )
}
