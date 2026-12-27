import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import { USUARIOS } from '../data/mockData'
import LogoAnimado from '../components/LogoAnimado'
import './login.css'

export default function LoginView({ onLoginSuccess }) {
    const { login } = useApp()
    const [credentials, setCredentials] = useState({ email: '', password: '' })
    const [isLoading, setIsLoading] = useState(false)
    const [showPass, setShowPass] = useState(false)

    const [saliendo, setSaliendo] = useState(false)

    const handleSubmit = (e) => {
        e.preventDefault()
        if (isLoading) return
        const ok = USUARIOS.some(u => u.email === credentials.email && u.password === credentials.password)
        if (!ok) {
            toast.error('Correo o contraseña incorrectos')
            return
        }
        setIsLoading(true)
        setSaliendo(true)
        // login() cambia de pantalla: se llama cuando el camión ya partió
        const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        setTimeout(() => onLoginSuccess(login(credentials.email, credentials.password)), sinMovimiento ? 0 : 1300)
    }

    const fillDemo = (role) => {
        if (role === 'admin') setCredentials({ email: 'admin@logisystem.cl', password: 'admin123' })
        else setCredentials({ email: 'operador@logisystem.cl', password: 'op123' })
    }

    const campo = 'w-full h-12 px-3 bg-zinc-900/90 border-2 border-zinc-700 rounded-xl text-zinc-200 text-base focus:border-amber-500'

    return (
        <div className={`ingreso ${saliendo ? 'saliendo' : ''}`}>
            <div className="foco" />

            <LogoAnimado />

            <form onSubmit={handleSubmit} className="tarjeta space-y-3 mt-2">
                <h1 className="sr-only">Ingresar</h1>
                <label className="block text-sm font-semibold">Correo
                    <input type="email" autoComplete="username" value={credentials.email} required
                        onChange={e => setCredentials({ ...credentials, email: e.target.value })}
                        className={`${campo} mt-1`} />
                </label>

                <label className="block text-sm font-semibold">Contraseña
                    <span className="relative block mt-1">
                        <input type={showPass ? 'text' : 'password'} autoComplete="current-password" value={credentials.password} required
                            onChange={e => setCredentials({ ...credentials, password: e.target.value })}
                            className={`${campo} pr-12`} />
                        <button type="button" onClick={() => setShowPass(!showPass)} aria-label={showPass ? 'Ocultar contraseña' : 'Ver contraseña'}
                            className="absolute right-0 top-0 h-12 w-12 flex items-center justify-center text-zinc-500">
                            {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </span>
                </label>

                <button type="submit" disabled={isLoading}
                    className="boton w-full h-14 bg-amber-500 text-zinc-950 rounded-xl font-titulo font-bold text-2xl">
                    {saliendo ? '¡En camino!' : 'Ingresar'}
                </button>

                <p className="text-sm text-zinc-500 text-center">
                    Acceso de prueba:{' '}
                    <button type="button" onClick={() => fillDemo('admin')} className="underline font-semibold text-amber-400">Administrador</button>
                    {' o '}
                    <button type="button" onClick={() => fillDemo('operador')} className="underline font-semibold text-amber-400">Operador</button>
                </p>
            </form>

            {saliendo && <div className="cortina" />}
        </div>
    )
}
