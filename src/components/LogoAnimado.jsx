import { useEffect, useRef } from 'react'
import { CAMION, TITULO, LEMA } from './logoPiezas'

// Logo de Transportes López en tres capas (abanico, placa, camión) calcadas del original.
// En reposo se ve igual al logo; login.css mueve cada capa y cada pieza.

const LINEA = '#b58c66'
const SOMBRA = '#3a240f'
const PANEL = '#2c2f34'

// Las líneas siguen por detrás del camión para que el abanico se vea entero cuando él no está
const ALAS = [
    {
        fondo: 'M170 254L71 195L16 242Q45 271 71 271H170Z',
        lineas: ['M170 254L71 195L16 242Q45 271 71 271', 'M150 251L71 212L28 244Q39 255 62 264Q55 254 32 243Q57 230 71 230Q81 231 97 238L140 254'],
    },
    {
        fondo: 'M200 256L79 183L141 112L190 109L300 217Z',
        lineas: ['M200 256L79 183L141 112L190 109L300 217', 'M200 243L98 184L144 131L262 236', 'M133 206Q122 192 123 180Q123 165 133 155L240 220', 'M250 209L156 124L195 121V148Q195 158 200 164'],
    },
    { fondo: 'M318 226L194 71L205 60L326 226Z', lineas: ['M318 226L194 71L205 60L326 226'] },
]
const CENTRO = {
    fondo: 'M314 235L253.5 84L338.5 1.5L423.5 84L363 235Z',
    lineas: ['M314 235L253.5 84L338.5 1.5L423.5 84L363 235', 'M335 232L275 88L338.5 27L402 88L342 232', 'M336 215L293 97L338.5 54L384 97L341 215', 'M335.5 187L305 99L335.5 71V235', 'M341.5 187L372 99L341.5 71V235'],
}
const ESPEJO = 'matrix(-1 0 0 1 677 0)'

const PLACA = 'M50 454H627Q662 454 662 492V523Q662 559 627 559H592Q585 559 579 564L569 572Q557 581.5 545 581.5H475L454 602Q451 604 446 604H427L343 681Q338.5 685 334 681L250 604H231Q226 604 223 602L202 581.5H132Q120 581.5 108 572L98 564Q92 559 85 559H50Q15 559 15 523V492Q15 454 50 454Z'
const ADORNOS = [
    'M212 581.5L219 586.5H458L465 581.5Z',
    'M226 591L231.5 596.5H445.5L451 591Z',
    'M261.5 603.5L267 608H294L290 603.5Z',
    'M415.5 603.5L410 608H383L387 603.5Z',
    'M273 613.5H302L338.5 645.5L375 613.5H404L398 618.5H378L338.5 654.5L299 618.5H279Z',
    'M285 623.5H298L333 655Q336.5 658 337 668.5L334 667Z',
    'M392 623.5H379L344 655Q340.5 658 340 668.5L343 667Z',
]
const TRIANGULO = 'M301.5 603.5H375.5L338.5 635.5Z'

const Degradado = ({ id, p, s }) => (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={p[0]} y1={p[1]} x2={p[2]} y2={p[3]}>
        {s.map((c, i) => Array.isArray(c)
            ? <stop key={i} offset={c[0]} stopColor={c[1]} />
            : <stop key={i} offset={i / (s.length - 1)} stopColor={c} />)}
    </linearGradient>
)

// Línea de cobre con su borde oscuro, como en el original
const Trazo = ({ d, t = 0, ancho = 3 }) => (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={d} stroke={SOMBRA} strokeWidth={ancho + 3} pathLength="1" className="trazo" style={{ '--t': `${t}s` }} />
        <path d={d} stroke={LINEA} strokeWidth={ancho} pathLength="1" className="trazo" style={{ '--t': `${t}s` }} />
    </g>
)

const Panel = ({ fondo, lineas, t }) => (
    <>
        <path d={fondo} fill={PANEL} className="panel-logo" style={{ '--t': `${t + 0.35}s` }} />
        {lineas.map((d, i) => <Trazo key={d} d={d} t={t + i * 0.08} ancho={i ? 2.3 : 2.9} />)}
    </>
)

const Capa = ({ nombre, children }) => (
    <div className={`capa ${nombre}`}><svg viewBox="0 0 677 704" aria-hidden="true">{children}</svg></div>
)

// Ruedas: se ven de lado, así que giran como círculo y se aplastan con k
const RUEDAS = [
    { x: 141.5, y: 425, r: 19.6, k: 0.6, color: ['#de8130', '#c96a1f'] },
    { x: 357.5, y: 423.8, r: 24.6, k: 0.755, color: ['#f7b047', '#e9a13f'], maza: true },
]

const Rueda = ({ x, y, r, k, color, maza }) => (
    <g transform={`translate(${x} ${y}) scale(${k} 1)`}>
        <g className="rueda">
            <circle r={r} fill={color[0]} />
            <path d={`M${-r} 0A${r} ${r} 0 0 0 ${r} 0A${r * 1.15} ${r} 0 0 1 ${-r} 0Z`} fill={color[1]} />
            <circle r={r - 0.6} fill="none" stroke="#f3c88c" strokeWidth="1.2" />
            {maza && <>
                <path d="M-20-10A22 22 0 0 1 8-21A24 24 0 0 0-20-10ZM20 7A22 22 0 0 1-4 21A24 24 0 0 0 20 7Z" fill="#1a1310" />
                <path d="M0-5C3-8 10-7 9.5 0C9 6 3 9-1 8.6C-6 8-10 4-10-1C-10-7-4-9 0-5Z" fill="#12151a" />
            </>}
            <g className="rayos-rueda" fill="#10161d">
                {[0, 72, 144, 216, 288].map(a => <ellipse key={a} cy={-r * 0.66} rx={r * 0.15} ry={r * 0.2} transform={`rotate(${a})`} />)}
            </g>
        </g>
    </g>
)

// Profundidad: las capas se separan un poco al mover el mouse o inclinar el teléfono
function useProfundidad() {
    const ref = useRef(null)
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        let cuadro = 0
        const mover = (x, y) => {
            cancelAnimationFrame(cuadro)
            cuadro = requestAnimationFrame(() => {
                const tope = v => Math.max(-1, Math.min(1, v)).toFixed(2)
                ref.current?.style.setProperty('--x', tope(x))
                ref.current?.style.setProperty('--y', tope(y))
            })
        }
        const mouse = e => mover(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1)
        const giro = e => e.gamma !== null && mover(e.gamma / 25, (e.beta - 45) / 25)
        window.addEventListener('pointermove', mouse, { passive: true })
        window.addEventListener('deviceorientation', giro)
        return () => {
            cancelAnimationFrame(cuadro)
            window.removeEventListener('pointermove', mouse)
            window.removeEventListener('deviceorientation', giro)
        }
    }, [])
    return ref
}

export default function LogoAnimado() {
    const ref = useProfundidad()
    return (
        <div ref={ref} className="logo" role="img" aria-label="Transportes López SPA, expertos en primera y última milla">
            <Capa nombre="abanico">
                {['', ESPEJO].map(espejo => (
                    <g key={espejo} transform={espejo || undefined}>
                        {ALAS.map((ala, i) => <Panel key={i} {...ala} t={0.35 - i * 0.12} />)}
                    </g>
                ))}
                <Panel {...CENTRO} t={0} />
                <path d="M338.5 74V235" stroke="#5f3a14" strokeWidth="3.4" className="panel-logo" style={{ '--t': '.35s' }} />
            </Capa>

            <Capa nombre="placa">
                <defs>
                    <Degradado id="titulo" p={[TITULO.x[0], 0, TITULO.x[1], 0]} s={TITULO.s} />
                    <clipPath id="solo-letras">{TITULO.letras.map((d, i) => <path key={i} d={d} clipRule="evenodd" />)}</clipPath>
                </defs>
                <path d={PLACA} fill={PANEL} className="panel-logo" style={{ '--t': '1.5s' }} />
                <Trazo d={PLACA} t={1.2} ancho={2.5} />
                <g className="adornos">
                    {ADORNOS.map(d => <path key={d} d={d} fill="#5d4a3c" stroke={LINEA} strokeWidth="1.7" strokeLinejoin="round" />)}
                    <path d={TRIANGULO} fill="#25272b" stroke={LINEA} strokeWidth="2.6" strokeLinejoin="round" />
                </g>
                {TITULO.letras.map((d, i) => (
                    <path key={i} d={d} fill="url(#titulo)" fillRule="evenodd" className="letra" style={{ '--t': `${1.75 + i * 0.035}s` }} />
                ))}
                <g clipPath="url(#solo-letras)">
                    <path d="M-90 470H-40L-60 530H-110Z" fill="#fff3d6" className="destello-titulo" />
                </g>
                <path d={LEMA.d} fill={LEMA.f} fillRule="evenodd" className="lema" />
            </Capa>

            <div className="estela" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="humo" aria-hidden="true"><i /><i /><i /><i /></div>

            <Capa nombre="camion">
                <defs>
                    {CAMION.piezas.map((pieza, i) => <Degradado key={i} id={`pieza${i}`} p={pieza.p} s={pieza.s} />)}
                    <radialGradient id="luz">
                        <stop offset="0" stopColor="#fffbe8" /><stop offset=".25" stopColor="#ffe08a" stopOpacity=".8" /><stop offset="1" stopColor="#ffb52e" stopOpacity="0" />
                    </radialGradient>
                </defs>
                <path d={CAMION.chasis} fill="#10161d" fillRule="evenodd" />
                {RUEDAS.map(rueda => <Rueda key={rueda.x} {...rueda} />)}
                <g className="carroceria">
                    <path d={CAMION.caja} fill="#10161d" fillRule="evenodd" />
                    <g fill="none" stroke="#c98f55" strokeWidth="4.6">
                        <path d="M160 400L268 392.5M159 419L270.5 414.5M149 385Q158 396 159.5 421" />
                        <path d="M178 382V398M213 378V396M260 373V393" strokeWidth="3" />
                        <path d="M117.5 388L115 412L112.5 419M385 427L416 429" strokeWidth="3" />
                        <path d="M160 398.5L268 391M159 417.5L270.5 413M150 385Q159 396 160.5 416" stroke="#f0c48e" strokeWidth="1.6" />
                        <path d="M262.5 401V411M262.5 422V429M56 404.5H63M61 422H68M320.5 380.5L326 375.5" stroke="#d9b183" strokeWidth="1.8" />
                    </g>
                    {CAMION.piezas.map((pieza, i) => <path key={i} d={pieza.d} fill={`url(#pieza${i})`} fillRule="evenodd" />)}
                    {CAMION.detalles.map((pieza, i) => <path key={i} d={pieza.d} fill={pieza.f} fillRule="evenodd" />)}
                    <path d={CAMION.filos.d} fill={CAMION.filos.f} fillRule="evenodd" />
                    <g fill="none" stroke="#efc793" strokeLinecap="round">
                        <path d="M433 293.5L502 298M491 292.5L517 306.5M524 298.7L560 302.5" strokeWidth="1.8" />
                        <path d="M462 348.7L518 350M539 350.3L592 354.6M466 358.7L517 361.7M540 362.5L588 363.7" strokeWidth="2" />
                        <path d="M602 312V319M601.5 333Q603.5 337 602 348L598.5 377M349.5 334H357" strokeWidth="1.6" />
                        <ellipse cx="528.5" cy="358.7" rx="10" ry="12.2" fill="#10161d" strokeWidth="1.7" />
                        <path d="M519 362Q524 362 528.5 359Q533 361.5 538 361.5" stroke="#e5a75c" strokeWidth="3" />
                    </g>
                    <g className="faros">
                        <ellipse cx="457" cy="401" rx="60" ry="34" fill="url(#luz)" />
                        <ellipse cx="596" cy="403" rx="42" ry="30" fill="url(#luz)" />
                    </g>
                </g>
            </Capa>
        </div>
    )
}
