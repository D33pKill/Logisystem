// Fecha de hoy (AAAA-MM-DD) según el reloj del equipo. toISOString() entrega la fecha en UTC,
// que en Chile ya es la de mañana desde las 20:00 o 21:00.
export const fechaHoy = (ahora = new Date()) =>
    [ahora.getFullYear(), ahora.getMonth() + 1, ahora.getDate()].map(n => String(n).padStart(2, '0')).join('-')

// 2026-12-28 se muestra 28-12-2026
export const verFecha = (fecha) => (fecha || '').split('-').reverse().join('-')
