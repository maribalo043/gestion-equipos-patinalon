
import { useState } from 'react'
import '../css/StylesLogin.css'

function Login({ onLogin }) {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [mostrarPassword, setMostrarPassword] = useState(false)
    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!email.trim() || !password) {
            setError('Introduce tu correo electrónico y contraseña.')
            return
        }

        try {
            setCargando(true)

            // La función de autenticación se recibe desde el componente padre.
            await onLogin(email.trim(), password)

        } catch (err) {
            setError('Correo electrónico o contraseña incorrectos.')
        } finally {
            setCargando(false)
        }
    }

    return (
        <div className="login-container">
            <div className="login-card">

                <div className="login-header">
                    <div className="login-logo">
                        <img
                            src="/src/assets/images/EscudoPatinalon.png"
                            alt="Escudo CD Patinalon"
                        />
                    </div>

                    <h1>CD PATINALON</h1>
                    <p>Gestión de equipos</p>
                </div>

                <div className="login-content">
                    <h2>Iniciar sesión</h2>
                    <p className="login-description">
                        Introduce tus credenciales para acceder a la aplicación.
                    </p>

                    <form onSubmit={handleSubmit}>

                        <div className="login-field">
                            <label htmlFor="email">
                                Correo electrónico
                            </label>

                            <input
                                id="email"
                                type="email"
                                placeholder="Introduce tu correo"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="username"
                                required
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="password">
                                Contraseña
                            </label>

                            <div className="password-container">
                                <input
                                    id="password"
                                    type={mostrarPassword ? 'text' : 'password'}
                                    placeholder="Introduce tu contraseña"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="toggle-password"
                                    onClick={() =>
                                        setMostrarPassword(!mostrarPassword)
                                    }
                                >
                                    {mostrarPassword ? 'Ocultar' : 'Mostrar'}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="login-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-button"
                            disabled={cargando}
                        >
                            {cargando ? 'Accediendo...' : 'Iniciar sesión'}
                        </button>

                    </form>
                </div>

                <div className="login-footer">
                    <p>CD Patinalon · Aplicación de gestión interna</p>
                </div>

            </div>
        </div>
    )
}

export default Login
