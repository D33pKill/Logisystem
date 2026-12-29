// Arma un Excel (.xlsx) sin librerías. Un .xlsx es un ZIP con archivos XML adentro; aquí van sin comprimir.
export const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const utf8 = new TextEncoder()
const TABLA_CRC = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let i = 0; i < 8; i++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1
    return n
})
const crc32 = (bytes) => ~bytes.reduce((c, b) => TABLA_CRC[(c ^ b) & 0xFF] ^ (c >>> 8), ~0) >>> 0

// campos: [[valor, cantidad de bytes], ...]
const binario = (campos) => {
    const vista = new DataView(new ArrayBuffer(campos.reduce((s, [, n]) => s + n, 0)))
    let i = 0
    campos.forEach(([valor, n]) => { n === 4 ? vista.setUint32(i, valor, true) : vista.setUint16(i, valor, true); i += n })
    return new Uint8Array(vista.buffer)
}

// archivos: { ruta: contenido }
const zip = (archivos) => {
    const partes = [], indice = []
    let posicion = 0, largoIndice = 0
    Object.entries(archivos).forEach(([ruta, contenido]) => {
        const nombre = utf8.encode(ruta), datos = utf8.encode(contenido)
        // versión, nombres en UTF-8, sin comprimir, hora, fecha (01-01-1980), CRC, tamaños, largo del nombre y extras
        const comun = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [0x21, 2], [crc32(datos), 4], [datos.length, 4], [datos.length, 4], [nombre.length, 2], [0, 2]]
        const local = binario([[0x04034b50, 4], ...comun])
        const entrada = binario([[0x02014b50, 4], [20, 2], ...comun, [0, 2], [0, 2], [0, 2], [0, 4], [posicion, 4]])
        partes.push(local, nombre, datos)
        indice.push(entrada, nombre)
        posicion += local.length + nombre.length + datos.length
        largoIndice += entrada.length + nombre.length
    })
    const n = Object.keys(archivos).length
    const fin = binario([[0x06054b50, 4], [0, 2], [0, 2], [n, 2], [n, 2], [largoIndice, 4], [posicion, 4], [0, 2]])
    return new Blob([...partes, ...indice, fin], { type: TIPO_XLSX })
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PAQUETE = 'http://schemas.openxmlformats.org/package/2006'
const escapar = (t) => String(t)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const letra = (i) => (i >= 26 ? letra(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26)

// Excel guarda las fechas como días contados desde el 30-12-1899
const numeroDeFecha = (fecha) => {
    const [a, m, d] = String(fecha).split('-').map(Number)
    const dias = Date.UTC(a, m - 1, d) / 86400000 + 25569
    return Number.isFinite(dias) ? dias : null
}

// Posición de cada estilo dentro de cellXfs
const ESTILO = { texto: 0, numero: 1, pesos: 2, fecha: 3, encabezado: 4, titulo: 5, nota: 6, totalTexto: 7, totalNumero: 8, totalPesos: 9 }
const IZQUIERDA = '<alignment horizontal="left" indent="1"/>', CENTRO = '<alignment horizontal="center"/>'
const ESTILOS = `${XML}<styleSheet xmlns="${NS}">
<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0;-&quot;$&quot;#,##0"/><numFmt numFmtId="165" formatCode="dd\\-mm\\-yyyy"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF52525B"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF59E0B"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4F4F5"/></patternFill></fill></fills>
<borders count="1"><border/></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="10">${[[0, 0, 0, IZQUIERDA], [3, 0, 0, CENTRO], [164, 0, 0], [165, 0, 0, IZQUIERDA], [0, 1, 2, IZQUIERDA], [0, 2, 0, IZQUIERDA], [0, 3, 0, IZQUIERDA], [0, 1, 3, IZQUIERDA], [3, 1, 3, CENTRO], [164, 1, 3]]
    .map(([formato, fuente, relleno, lado = '']) => `<xf numFmtId="${formato}" fontId="${fuente}" fillId="${relleno}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1">${lado}</xf>`).join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

const PRIMERA_FILA = 4 // 1: título, 2: qué se eligió, 3: encabezados

// hojas: [{ nombre, titulo, nota, columnas: [{ titulo, tipo, ancho, suma }], filas: [[valor, ...], ...] }]
// tipo: 'texto' | 'numero' | 'pesos' | 'fecha' (AAAA-MM-DD). Con suma, la columna lleva su total abajo,
// y ese total cambia solo si en Excel se filtra la lista.
export const crearExcel = (hojas) => {
    const textos = new Map()
    const celda = (columna, fila, valor, estilo, formula = '') => {
        const ref = `r="${letra(columna)}${fila}" s="${estilo}"`
        if (valor === null || valor === undefined || valor === '') return `<c ${ref}/>`
        if (typeof valor === 'number') return `<c ${ref}>${formula && `<f>${formula}</f>`}<v>${valor}</v></c>`
        if (!textos.has(valor)) textos.set(valor, textos.size)
        return `<c ${ref} t="s"><v>${textos.get(valor)}</v></c>`
    }
    const valorDe = (tipo, valor) => {
        if (valor === null || valor === undefined || valor === '') return null
        if (tipo === 'fecha') return numeroDeFecha(valor) ?? String(valor)
        return tipo === 'texto' ? String(valor) : Number(valor) || 0
    }

    const hoja = ({ titulo, nota, columnas, filas }) => {
        const ultima = letra(columnas.length - 1)
        const finDatos = PRIMERA_FILA + Math.max(filas.length, 1) - 1
        const total = columnas.some(c => c.suma) && filas.length > 0
        const renglones = [
            [1, celda(0, 1, titulo, ESTILO.titulo)],
            [2, celda(0, 2, nota, ESTILO.nota)],
            [3, columnas.map((c, i) => celda(i, 3, c.titulo, ESTILO.encabezado)).join('')],
            ...filas.map((fila, f) => [PRIMERA_FILA + f, columnas.map((c, i) => celda(i, PRIMERA_FILA + f, valorDe(c.tipo, fila[i]), ESTILO[c.tipo])).join('')]),
        ]
        if (total) renglones.push([finDatos + 1, columnas.map((c, i) => {
            if (!c.suma) return celda(i, finDatos + 1, i === 0 ? 'Total' : null, ESTILO.totalTexto)
            const suma = filas.reduce((s, fila) => s + (Number(fila[i]) || 0), 0)
            return celda(i, finDatos + 1, suma, c.tipo === 'pesos' ? ESTILO.totalPesos : ESTILO.totalNumero, `SUBTOTAL(109,${letra(i)}${PRIMERA_FILA}:${letra(i)}${finDatos})`)
        }).join('')])
        return `${XML}<worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
            + `<cols>${columnas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ancho || 14}" customWidth="1"/>`).join('')}</cols>`
            + `<sheetData>${renglones.map(([n, celdas]) => `<row r="${n}">${celdas}</row>`).join('')}</sheetData>`
            + `<autoFilter ref="A3:${ultima}${finDatos}"/>`
            + '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>'
    }

    const archivos = Object.fromEntries(hojas.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, hoja(h)]))
    const parte = (ruta, tipo) => `<Override PartName="${ruta}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${tipo}+xml"/>`
    const relacion = (id, tipo, destino) => `<Relationship Id="${id}" Type="${REL}/${tipo}" Target="${destino}"/>`
    return zip({
        '[Content_Types].xml': `${XML}<Types xmlns="${PAQUETE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${parte('/xl/workbook.xml', 'sheet.main')}${parte('/xl/styles.xml', 'styles')}${parte('/xl/sharedStrings.xml', 'sharedStrings')}${hojas.map((_, i) => parte(`/xl/worksheets/sheet${i + 1}.xml`, 'worksheet')).join('')}</Types>`,
        '_rels/.rels': `${XML}<Relationships xmlns="${PAQUETE}/relationships">${relacion('rId1', 'officeDocument', 'xl/workbook.xml')}</Relationships>`,
        'xl/workbook.xml': `${XML}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${hojas.map((h, i) => `<sheet name="${escapar(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
        'xl/_rels/workbook.xml.rels': `${XML}<Relationships xmlns="${PAQUETE}/relationships">${hojas.map((_, i) => relacion(`rId${i + 1}`, 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('')}${relacion(`rId${hojas.length + 1}`, 'styles', 'styles.xml')}${relacion(`rId${hojas.length + 2}`, 'sharedStrings', 'sharedStrings.xml')}</Relationships>`,
        'xl/styles.xml': ESTILOS,
        'xl/sharedStrings.xml': `${XML}<sst xmlns="${NS}">${[...textos.keys()].map(t => `<si><t xml:space="preserve">${escapar(t)}</t></si>`).join('')}</sst>`,
        ...archivos,
    })
}
