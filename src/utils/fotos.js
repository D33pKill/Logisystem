// Fotos de viajes y gastos en IndexedDB (solo en este equipo; localStorage no alcanza).
import { EJEMPLO } from '../data/ejemplo'

const DB_NAME = EJEMPLO ? 'logisystem_fotos_ejemplo' : 'logisystem_fotos'
const STORE = 'fotos'
export const MAX_FOTOS = 4

const abrir = () => new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
})

const operar = async (modo, accion) => {
    const db = await abrir()
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, modo)
        const req = accion(tx.objectStore(STORE))
        tx.oncomplete = () => { db.close(); resolve(req.result) }
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error) }
    })
}

// clave: el id del viaje, claveGasto(id) para un gasto, o claveDano(id, 'hoja' | 'bulto') para un bulto dañado
export const claveGasto = (id) => `gasto-${id}`
export const claveDano = (viajeId, cual) => `dano-${cual}-${viajeId}`
export const guardarFotos = (clave, fotos) =>
    operar('readwrite', s => fotos.length ? s.put(fotos, clave) : s.delete(clave))

export const leerFotos = async (clave) => (await operar('readonly', s => s.get(clave))) || []

export const borrarTodasLasFotos = () => operar('readwrite', s => s.clear())

// Reduce la foto a máx. 1280 px en JPEG para no llenar el equipo
export const comprimirFoto = async (archivo) => {
    const url = URL.createObjectURL(archivo)
    try {
        const img = new Image()
        img.src = url
        await img.decode()
        const escala = Math.min(1, 1280 / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * escala)
        canvas.height = Math.round(img.height * escala)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        return canvas.toDataURL('image/jpeg', 0.7)
    } finally {
        URL.revokeObjectURL(url)
    }
}
