import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import {
    maestrosIniciales,
    camionesIniciales,
    tarifasIniciales,
    empleadosIniciales,
    fletesIniciales,
    gastosIniciales,
    abonosIniciales,
    auditLogInicial,
    USUARIOS
} from '../data/mockData'
import { EJEMPLO, datosEjemplo } from '../data/ejemplo'
import { montosDe, tarifaDe, estaPagado, mismaProforma, totalViaje } from '../utils/viajes'
import { aQuien, conTiposNuevos, pagosAlGuardar } from '../utils/gastos'
import { borrarTodasLasFotos } from '../utils/fotos'

const AppContext = createContext()

const PREFIJO = EJEMPLO ? 'logisystem_ejemplo_' : 'logisystem_'

const STORAGE_KEYS = {
    MAESTROS: `${PREFIJO}maestros`,
    CAMIONES: `${PREFIJO}camiones`,
    TARIFAS: `${PREFIJO}tarifas`,
    EMPLEADOS: `${PREFIJO}empleados`,
    FLETES: `${PREFIJO}fletes`,
    GASTOS: `${PREFIJO}gastos`,
    ABONOS: `${PREFIJO}abonos`,
    AUDIT_LOG: `${PREFIJO}audit_log`,
    CURRENT_USER: `${PREFIJO}current_user`,
    // Legacy (mantener para compatibilidad)
    TRANSACTIONS: `${PREFIJO}transactions`,
    ACCOUNTS: `${PREFIJO}accounts`,
}

const load = (key, fallback) => {
    try {
        const item = localStorage.getItem(key)
        return item ? JSON.parse(item) : fallback
    } catch {
        return fallback
    }
}

const save = (key, value) => {
    try {
        localStorage.setItem(key, JSON.stringify(value))
    } catch (e) {
        console.error(`Error saving ${key}:`, e)
    }
}

// Qué cambió, con el valor de antes y el de ahora. campos: { clave: nombre a mostrar }
const detalleCambios = (previo, cambios, campos) => {
    const ver = v => v === null || v === undefined || v === '' ? 'vacío' : v
    return Object.entries(campos)
        .filter(([k]) => ver(previo[k]) !== ver(cambios[k]))
        .map(([k, nombre]) => `${nombre}: ${ver(previo[k])} a ${ver(cambios[k])}`)
        .join(', ')
}

export const useApp = () => {
    const ctx = useContext(AppContext)
    if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider')
    return ctx
}

export const AppProvider = ({ children }) => {
    // ─── Usuario / Rol ─────────────────────────────────────────────────────────
    const [currentUser, setCurrentUser] = useState(() =>
        load(STORAGE_KEYS.CURRENT_USER, null)
    )

    // ─── Tablas Maestras ───────────────────────────────────────────────────────
    const [maestros, setMaestrosState] = useState(() => {
        const guardados = load(STORAGE_KEYS.MAESTROS, maestrosIniciales)
        return { ...guardados, categoriasGasto: conTiposNuevos(guardados.categoriasGasto || []) }
    })

    // ─── Flota ────────────────────────────────────────────────────────────────
    const [camiones, setCamionesState] = useState(() =>
        load(STORAGE_KEYS.CAMIONES, EJEMPLO ? datosEjemplo.camiones : camionesIniciales)
    )

    const [tarifas, setTarifasState] = useState(() =>
        load(STORAGE_KEYS.TARIFAS, tarifasIniciales)
    )

    // ─── Empleados ────────────────────────────────────────────────────────────
    const [empleados, setEmpleadosState] = useState(() => {
        const stored = load(STORAGE_KEYS.EMPLEADOS, null)
        if (!stored) return EJEMPLO ? datosEjemplo.empleados : empleadosIniciales
        // Merge: agrega campos nuevos a registros viejos sin sobreescribir valores existentes
        const defaults = {
            email: '', notas: '', tipoContrato: 'planta',
            fechaIngreso: '', vencimientoLicencia: '', estado: 'disponible'
        }
        return stored.map(e => ({ ...defaults, ...e }))
    })

    // ─── Operaciones ──────────────────────────────────────────────────────────
    const [fletes, setFletesState] = useState(() =>
        load(STORAGE_KEYS.FLETES, EJEMPLO ? datosEjemplo.fletes : fletesIniciales)
    )

    const [gastos, setGastosState] = useState(() =>
        load(STORAGE_KEYS.GASTOS, EJEMPLO ? datosEjemplo.gastos : gastosIniciales)
    )

    const [abonos, setAbonosState] = useState(() =>
        load(STORAGE_KEYS.ABONOS, EJEMPLO ? datosEjemplo.abonos : abonosIniciales)
    )

    // ─── Auditoría ─────────────────────────────────────────────────────────────
    const [auditLog, setAuditLogState] = useState(() =>
        load(STORAGE_KEYS.AUDIT_LOG, auditLogInicial)
    )

    // ─── Persistencia automática ──────────────────────────────────────────────
    useEffect(() => { save(STORAGE_KEYS.CURRENT_USER, currentUser) }, [currentUser])
    useEffect(() => { save(STORAGE_KEYS.MAESTROS, maestros) }, [maestros])
    useEffect(() => { save(STORAGE_KEYS.CAMIONES, camiones) }, [camiones])
    useEffect(() => { save(STORAGE_KEYS.TARIFAS, tarifas) }, [tarifas])
    useEffect(() => { save(STORAGE_KEYS.EMPLEADOS, empleados) }, [empleados])
    useEffect(() => { save(STORAGE_KEYS.FLETES, fletes) }, [fletes])
    useEffect(() => { save(STORAGE_KEYS.GASTOS, gastos) }, [gastos])
    useEffect(() => { save(STORAGE_KEYS.ABONOS, abonos) }, [abonos])
    useEffect(() => { save(STORAGE_KEYS.AUDIT_LOG, auditLog) }, [auditLog])

    // ─── Helpers ───────────────────────────────────────────────────────────────
    const logAction = useCallback((action, detail = '') => {
        const entry = {
            id: Date.now() + Math.random(), // un viaje y sus pagos se registran en el mismo instante
            timestamp: new Date().toISOString(),
            user: currentUser?.nombre || 'Sistema',
            role: currentUser?.role || 'desconocido',
            action,
            detail
        }
        setAuditLogState(prev => [entry, ...prev].slice(0, 200))
    }, [currentUser])

    // ─── AUTH ──────────────────────────────────────────────────────────────────
    const login = (email, password) => {
        const user = USUARIOS.find(u => u.email === email && u.password === password)
        if (!user) return null
        const safeUser = { id: user.id, nombre: user.nombre, email: user.email, role: user.role }
        setCurrentUser(safeUser)
        return safeUser
    }

    const logout = () => {
        setCurrentUser(null)
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
    }

    // ─── MAESTROS CRUD ─────────────────────────────────────────────────────────
    const addMaestro = (seccion, nombre) => {
        const nuevo = { id: Date.now(), nombre, is_deleted: false }
        setMaestrosState(prev => ({
            ...prev,
            [seccion]: [...prev[seccion], nuevo]
        }))
        logAction(`Agregó ${seccion}`, nombre)
        return nuevo
    }

    const deleteMaestro = (seccion, id) => {
        setMaestrosState(prev => ({
            ...prev,
            [seccion]: prev[seccion].map(item =>
                item.id === id ? { ...item, is_deleted: true } : item
            )
        }))
        const item = maestros[seccion]?.find(i => i.id === id)
        logAction(`Eliminó ${seccion}`, item?.nombre || id)
    }

    // ─── CAMIONES CRUD ─────────────────────────────────────────────────────────
    const addCamion = (data) => {
        const nuevo = { id: Date.now(), is_deleted: false, ...data }
        setCamionesState(prev => [...prev, nuevo])
        logAction('Agregó camión', `${data.patente} - ${data.modelo}`)
        return nuevo
    }

    const updateCamion = (id, data) => {
        setCamionesState(prev => prev.map(c => c.id === id ? { ...c, ...data } : c))
        logAction('Actualizó camión', `ID ${id}`)
    }

    const deleteCamion = (id) => {
        const c = camiones.find(x => x.id === id)
        setCamionesState(prev => prev.map(x => x.id === id ? { ...x, is_deleted: true } : x))
        logAction('Eliminó camión', c?.patente || id)
    }

    // ─── TARIFAS CRUD ──────────────────────────────────────────────────────────
    const upsertTarifa = (camionId, tipoOperacionId, monto) => {
        setTarifasState(prev => {
            const idx = prev.findIndex(t => t.camionId === camionId && t.tipoOperacionId === tipoOperacionId && !t.is_deleted)
            if (idx >= 0) {
                const updated = [...prev]
                updated[idx] = { ...updated[idx], monto }
                return updated
            }
            return [...prev, { id: Date.now(), camionId, tipoOperacionId, monto, is_deleted: false }]
        })
        logAction('Actualizó tarifa', `Camión ${camionId} / Op ${tipoOperacionId}: $${monto?.toLocaleString('es-CL')}`)
    }

    const deleteTarifa = (id) => {
        setTarifasState(prev => prev.map(t => t.id === id ? { ...t, is_deleted: true } : t))
        logAction('Eliminó tarifa', `ID ${id}`)
    }

    const getTarifaValor = (camionId, tipoOperacionId) => {
        const tarifa = tarifas.find(
            t => t.camionId === camionId && t.tipoOperacionId === tipoOperacionId && !t.is_deleted
        )
        return tarifa?.monto ?? null
    }

    // ─── EMPLEADOS ─────────────────────────────────────────────────────────────
    const addEmpleado = (data) => {
        const nuevo = { id: Date.now(), is_deleted: false, ...data }
        setEmpleadosState(prev => [...prev, nuevo])
        logAction('Agregó trabajador', data.nombre)
        return nuevo
    }

    const updateEmpleado = (id, data) => {
        setEmpleadosState(prev => prev.map(e => e.id === id ? { ...e, ...data } : e))
        logAction('Actualizó trabajador', `ID ${id}`)
    }

    const deleteEmpleado = (id) => {
        const e = empleados.find(x => x.id === id)
        setEmpleadosState(prev => prev.map(x => x.id === id ? { ...x, is_deleted: true } : x))
        logAction('Eliminó trabajador', e?.nombre || id)
    }

    // ─── FLETES ────────────────────────────────────────────────────────────────
    // Todo lo que sale del formulario, con sus cálculos. previo: el viaje que se está modificando.
    const datosFlete = (data, previo) => {
        const camion = camiones.find(c => c.id === data.camionId)
        const empleado = empleados.find(e => e.id === data.empleadoId)
        const pioneta = empleados.find(e => e.id === data.pionetaId)
        const tarifa = tarifaDe(data, previo, getTarifaValor)
        const { neto: montoBase, iva, total } = montosDe(data, previo)

        return {
            fecha: data.fecha,
            camionId: data.camionId,
            patente: camion?.patente || 'N/A',
            empleadoId: data.empleadoId || null,
            nombreEmpleado: empleado?.nombre || null,
            pionetaId: data.pionetaId || null,
            nombrePioneta: pioneta?.nombre || null,
            folio: data.folio?.trim() || '',
            montoCliente: data.montoCliente,
            tipoOperacionId: data.tipoOperacionId,
            aplicarIva: data.aplicarIva || false,
            montoBase,
            iva,
            montoTotal: total,
            proforma: data.proforma?.trim() || '',
            factura: data.factura?.trim() || '',
            tarifaCamion: tarifa,
            utilidad: tarifa !== null ? montoBase - tarifa : null,
            descripcion: data.descripcion || '',
        }
    }

    const addFlete = (data) => {
        const nuevo = {
            id: Date.now(),
            ...datosFlete(data),
            numFotos: 0,
            pagado: false,
            fechaPago: null,
            is_deleted: false,
            creadoPor: currentUser?.nombre || 'Sistema',
            creadoEn: new Date().toISOString()
        }
        setFletesState(prev => [nuevo, ...prev])
        logAction('Registró ingreso', `Folio ${nuevo.folio} - Patente ${nuevo.patente}${nuevo.nombreEmpleado ? ' - ' + nuevo.nombreEmpleado : ''}${nuevo.nombrePioneta ? ' - Pioneta ' + nuevo.nombrePioneta : ''}`)
        return nuevo
    }

    const updateFlete = (id, cambios) => {
        setFletesState(prev => prev.map(x => x.id === id ? { ...x, ...cambios } : x))
        logAction('Actualizó viaje', `ID ${id}`)
    }

    const editarFlete = (id, data) => {
        const previo = fletes.find(x => x.id === id)
        if (!previo) return
        const cambios = datosFlete(data, previo)
        setFletesState(prev => prev.map(x => x.id === id ? { ...x, ...cambios } : x))
        const detalle = detalleCambios({ ...previo, montoTotal: totalViaje(previo) }, cambios,
            { fecha: 'fecha', patente: 'patente', nombreEmpleado: 'chofer', nombrePioneta: 'pioneta', folio: 'ID', proforma: 'proforma', factura: 'factura', montoTotal: 'total', descripcion: 'notas' })
        logAction('Modificó viaje', `Folio ${previo.folio || id}${detalle ? ' - ' + detalle : ''}`)
        return { ...previo, ...cambios }
    }

    // Deja en blanco la proforma en todos los viajes por cobrar que la tienen; los pagados no se tocan.
    // Devuelve lo borrado, por si hay que deshacer.
    const borrarProforma = (numero) => {
        const borradas = fletes
            .filter(x => !x.is_deleted && !estaPagado(x) && mismaProforma(x.proforma, numero))
            .map(x => ({ id: x.id, proforma: x.proforma }))
        const ids = new Set(borradas.map(b => b.id))
        setFletesState(prev => prev.map(x => ids.has(x.id) ? { ...x, proforma: '' } : x))
        logAction('Borró proforma', `N° ${numero} en ${borradas.length} viaje${borradas.length !== 1 ? 's' : ''}`)
        return borradas
    }

    // No pisa un número nuevo que se haya anotado entremedio
    const devolverProforma = (borradas) => {
        const numeros = new Map(borradas.map(b => [b.id, b.proforma]))
        setFletesState(prev => prev.map(x => numeros.has(x.id) && !x.proforma ? { ...x, proforma: numeros.get(x.id) } : x))
        logAction('Devolvió proforma borrada', `N° ${borradas[0].proforma}`)
    }

    const marcarPago = (id, pagado) => {
        const f = fletes.find(x => x.id === id)
        setFletesState(prev => prev.map(x => x.id === id ? { ...x, pagado, fechaPago: pagado ? new Date().toISOString() : null } : x))
        logAction(pagado ? 'Marcó viaje pagado' : 'Devolvió viaje a por cobrar', `Folio ${f?.folio || id}`)
    }

    const deleteFlete = (id) => {
        const f = fletes.find(x => x.id === id)
        setFletesState(prev => prev.map(x => x.id === id ? { ...x, is_deleted: true } : x))
        logAction('Eliminó flete', `Folio ${f?.folio || id}`)
    }

    // ─── GASTOS ────────────────────────────────────────────────────────────────
    const nombreCategoria = (id) => maestros.categoriasGasto.find(c => c.id === id)?.nombre || 'Gasto'

    // Todo lo que sale del formulario. El pago sólo se cambia con marcarGastoPagado.
    const datosGasto = (data) => ({
        fecha: data.fecha,
        camionId: data.camionId || null,
        patente: camiones.find(c => c.id === data.camionId)?.patente || '',
        categoriaId: data.categoriaId,
        referencia: data.referencia?.trim() || '',
        orden: data.orden?.trim() || '',
        idViaje: data.idViaje?.trim() || '',
        empleadoId: data.empleadoId || null,
        nombreEmpleado: empleados.find(e => e.id === data.empleadoId)?.nombre || null,
        bancoId: data.bancoId,
        dias: data.dias || null, // sólo en el pago diario
        valorDia: data.valorDia || null,
        monto: data.monto,
        descripcion: data.descripcion?.trim() || '',
    })

    const addGasto = (data) => {
        const ahora = new Date().toISOString()
        const nuevo = {
            id: Date.now(),
            ...datosGasto(data),
            numFotos: 0,
            pagado: data.pagado,
            fechaPago: data.pagado ? ahora : null,
            is_deleted: false,
            creadoPor: currentUser?.nombre || 'Sistema',
            creadoEn: ahora
        }
        setGastosState(prev => [nuevo, ...prev])
        logAction('Registró gasto', [nombreCategoria(nuevo.categoriaId), nuevo.referencia && `Referencia ${nuevo.referencia}`, nuevo.orden && `Orden ${nuevo.orden}`, nuevo.idViaje && `Viaje ${nuevo.idViaje}`, nuevo.patente, nuevo.nombreEmpleado,
            `$${nuevo.monto?.toLocaleString('es-CL')}`, nuevo.pagado ? 'pagado' : 'por pagar'].filter(Boolean).join(' - '))
        return nuevo
    }

    const updateGasto = (id, cambios) => {
        setGastosState(prev => prev.map(x => x.id === id ? { ...x, ...cambios } : x))
        logAction('Actualizó gasto', `ID ${id}`)
    }

    // Los pagos del chofer, del pioneta o del camión externo que se anotan junto con el viaje caen solos en gastos por pagar
    const guardarPagosViaje = (viaje, montos) => {
        const tipoDe = (rol) => {
            const tipos = maestros.categoriasGasto.filter(c => c.pide === (rol === 'camion' ? 'camion' : 'viaje'))
            return (tipos.find(c => !c.is_deleted) || tipos[0]).id
        }
        const ahora = Date.now()
        const cambios = pagosAlGuardar(gastos, viaje, montos).map((g, i) => g.id ? g : {
            id: ahora + i,
            ...g,
            categoriaId: tipoDe(g.rol),
            referencia: '',
            orden: '',
            bancoId: null,
            descripcion: '',
            numFotos: 0,
            pagado: false,
            fechaPago: null,
            is_deleted: false,
            creadoPor: currentUser?.nombre || 'Sistema',
            creadoEn: new Date(ahora).toISOString()
        })
        const porId = new Map(cambios.map(g => [g.id, g]))
        const nuevos = cambios.filter(g => !gastos.some(x => x.id === g.id))
        setGastosState(prev => [...nuevos, ...prev.map(x => porId.get(x.id) || x)])
        cambios.forEach(g => {
            const previo = gastos.find(x => x.id === g.id)
            if (previo && !g.is_deleted && previo.monto === g.monto && aQuien(previo) === aQuien(g)) return
            logAction(g.is_deleted ? 'Quitó pago por viaje' : previo ? 'Modificó pago por viaje' : 'Registró pago por viaje',
                `Viaje ${viaje.folio || viaje.id} - ${g.nombreEmpleado || g.patente} - $${g.monto.toLocaleString('es-CL')}`)
        })
        return cambios.filter(g => !g.is_deleted)
    }

    const editarGasto = (id, data) => {
        const previo = gastos.find(x => x.id === id)
        if (!previo) return
        const cambios = datosGasto(data)
        // Si se le cambia el viaje, el tipo o a quién se le paga, deja de ser el pago que se anotó junto con el viaje
        const esOtro = (previo.idViaje || '') !== cambios.idViaje || previo.categoriaId !== cambios.categoriaId || aQuien(previo) !== aQuien({ ...cambios, rol: previo.rol })
        if (previo.viajeId && esOtro) Object.assign(cambios, { viajeId: null, rol: null })
        setGastosState(prev => prev.map(x => x.id === id ? { ...x, ...cambios } : x))
        const tipo = nombreCategoria(previo.categoriaId)
        const detalle = detalleCambios({ ...previo, tipo }, { ...cambios, tipo: nombreCategoria(cambios.categoriaId) },
            { fecha: 'fecha', tipo: 'tipo', referencia: 'referencia', orden: 'orden', idViaje: 'ID de viaje', patente: 'patente', nombreEmpleado: 'trabajador', dias: 'días trabajados', valorDia: 'valor del día', monto: 'monto', descripcion: 'comentario' })
        logAction('Modificó gasto', `${tipo}${detalle ? ' - ' + detalle : ''}`)
    }

    const marcarGastoPagado = (id, pagado) => {
        const g = gastos.find(x => x.id === id)
        setGastosState(prev => prev.map(x => x.id === id ? { ...x, pagado, fechaPago: pagado ? new Date().toISOString() : null } : x))
        logAction(pagado ? 'Marcó gasto pagado' : 'Devolvió gasto a por pagar', `${nombreCategoria(g?.categoriaId)} - $${g?.monto?.toLocaleString('es-CL')}`)
    }

    const deleteGasto = (id) => {
        const g = gastos.find(x => x.id === id)
        setGastosState(prev => prev.map(x => x.id === id ? { ...x, is_deleted: true } : x))
        logAction('Eliminó gasto', g?.descripcion || id)
    }

    // ─── ABONOS ────────────────────────────────────────────────────────────────
    const addAbono = (data) => {
        const empleado = empleados.find(e => e.id === data.empleadoId)
        const nuevo = {
            id: Date.now(),
            empleadoId: data.empleadoId,
            nombreEmpleado: empleado?.nombre || 'N/A',
            monto: data.monto,
            fecha: data.fecha,
            descripcion: data.descripcion || '',
            mes: data.mes, // 'YYYY-MM'
            is_deleted: false,
            creadoPor: currentUser?.nombre || 'Sistema',
            creadoEn: new Date().toISOString()
        }
        setAbonosState(prev => [nuevo, ...prev])
        logAction('Registró abono', `${empleado?.nombre} - $${data.monto?.toLocaleString('es-CL')}`)
        return nuevo
    }

    const deleteAbono = (id) => {
        const a = abonos.find(x => x.id === id)
        setAbonosState(prev => prev.map(x => x.id === id ? { ...x, is_deleted: true } : x))
        logAction('Eliminó abono', `ID ${id} - ${a?.nombreEmpleado || ''}`)
    }

    // ─── KPIs CALCULADOS ───────────────────────────────────────────────────────
    const getMesActual = () => {
        const now = new Date()
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    }

    const getKPIs = () => {
        const mesActual = getMesActual()
        const fletesActivos = fletes.filter(f => !f.is_deleted)
        // Solo cuenta lo ya cobrado y lo ya pagado
        const gastosPagados = gastos.filter(g => !g.is_deleted && estaPagado(g))
        const cobrados = fletesActivos.filter(estaPagado)

        const ingresosMes = cobrados
            .filter(f => f.fecha?.startsWith(mesActual))
            .reduce((sum, f) => sum + totalViaje(f), 0)

        const egresosMes = gastosPagados
            .filter(g => g.fecha?.startsWith(mesActual))
            .reduce((sum, g) => sum + (g.monto || 0), 0)

        const saldoCaja = cobrados.reduce((sum, f) => sum + totalViaje(f), 0)
            - gastosPagados.reduce((sum, g) => sum + (g.monto || 0), 0)

        return { ingresosMes, egresosMes, saldoCaja }
    }

    // ─── LIQUIDACIÓN ───────────────────────────────────────────────────────────
    const getLiquidacionEmpleado = (empleadoId, mes) => {
        const fletesEmp = fletes.filter(
            f => f.empleadoId === empleadoId && f.fecha?.startsWith(mes) && !f.is_deleted
        )
        const abonosEmp = abonos.filter(
            a => a.empleadoId === empleadoId && a.mes === mes && !a.is_deleted
        )
        const totalFletes = fletesEmp.reduce((s, f) => s + (f.montoCliente || 0), 0)
        const totalAbonos = abonosEmp.reduce((s, a) => s + a.monto, 0)
        return {
            fletesEmp,
            abonosEmp,
            totalFletes,
            totalAbonos,
            liquido: totalFletes - totalAbonos
        }
    }

    // ─── RESET FACTORY ─────────────────────────────────────────────────────────
    const resetToFactory = async () => {
        await borrarTodasLasFotos().catch(e => console.error('Error borrando fotos:', e))
        Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key))
        window.location.reload()
    }

    const value = {
        // Auth
        currentUser,
        login,
        logout,
        isAdmin: currentUser?.role === 'admin',
        isOperador: currentUser?.role === 'operador',

        // Maestros
        maestros,
        addMaestro,
        deleteMaestro,

        // Camiones / Flota
        camiones,
        addCamion,
        updateCamion,
        deleteCamion,

        // Tarifas
        tarifas,
        upsertTarifa,
        deleteTarifa,
        getTarifaValor,

        // Empleados
        empleados,
        addEmpleado,
        updateEmpleado,
        deleteEmpleado,

        // Fletes
        fletes,
        addFlete,
        updateFlete,
        editarFlete,
        borrarProforma,
        devolverProforma,
        marcarPago,
        deleteFlete,

        // Gastos
        gastos,
        addGasto,
        updateGasto,
        editarGasto,
        guardarPagosViaje,
        marcarGastoPagado,
        deleteGasto,

        // Abonos
        abonos,
        addAbono,
        deleteAbono,
        getLiquidacionEmpleado,

        // Auditoría
        auditLog,
        logAction,

        // KPIs
        getKPIs,
        getMesActual,

        // Sistema
        resetToFactory,
    }

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    )
}
