export const CARGOS_CHOFER = ['Chofer']
export const CARGOS_PIONETA = ['Pioneta', 'Ayudante']

// Trabajadores para elegir, agrupados por cargo. grupos: [[título, cargos], ...]; al final va el resto.
export default function OpcionesTrabajador({ lista, grupos }) {
    const conCargo = grupos.flatMap(([, cargos]) => cargos)
    return [
        ...grupos.map(([titulo, cargos]) => [titulo, lista.filter(e => cargos.includes(e.cargo))]),
        ['Otros trabajadores', lista.filter(e => !conCargo.includes(e.cargo))],
    ].map(([titulo, grupo]) => grupo.length > 0 && (
        <optgroup key={titulo} label={titulo}>
            {grupo.map(e => <option key={e.id} value={e.id}>{e.nombre} · {e.rut}</option>)}
        </optgroup>
    ))
}
