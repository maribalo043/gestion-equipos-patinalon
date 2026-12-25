import { useState } from 'react'
import '../css/StylesLogin.css'
import escudoPatinalon from '../images/EscudoPatinalon.png'


function Login({ onLogin }) {

    // ==========================================
    // ESTADOS
    // ==========================================

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    const [mostrarPassword, setMostrarPassword] = useState(false)

    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(false)


    // ==========================================
    // INICIAR SESIÓN
    // ==========================================

    const handleSubmit = async (e) => {

        e.preventDefault()

        if (cargando) return

        setError('')

        const correo = email.trim().toLowerCase()

        // Validar campos obligatorios
        if (!correo || !password) {
            setError('Introduce tu correo electrónico y contraseña.')
            return
        }

        // Comprobar que existe la función de autenticación
        if (typeof onLogin !== 'function') {
            setError('No se ha configurado el inicio de sesión.')
            return
        }

        try {

            setCargando(true)

            // Autenticación gestionada desde App.jsx
            // mediante Supabase Auth

            await onLogin(correo, password)

            // Limpiar la contraseña después de iniciar sesión
            setPassword('')

        } catch (err) {

            console.error('Error al iniciar sesión:', err)

            // Mensaje genérico para no revelar información
            setError(
                'No se ha podido iniciar sesión. Comprueba tus credenciales e inténtalo de nuevo.'
            )

        } finally {

            setCargando(false)

        }

    }


    // ==========================================
    // CAMBIAR CORREO
    // ==========================================

    const handleEmailChange = (e) => {

        setEmail(e.target.value)

        if (error) {
            setError('')
        }

    }


    // ==========================================
    // CAMBIAR CONTRASEÑA
    // ==========================================

    const handlePasswordChange = (e) => {

        setPassword(e.target.value)

        if (error) {
            setError('')
        }

    }


    // ==========================================
    // MOSTRAR / OCULTAR CONTRASEÑA
    // ==========================================

    const togglePassword = () => {
        setMostrarPassword(prev => !prev)
    }


    // ==========================================
    // VISTA
    // ==========================================

    return (

        <div className="login-container">

            <div className="login-card">

                {/* ==================================
                    CABECERA
                ================================== */}

                <div className="login-header">

                    <div className="login-logo">

                        <img
                            src={escudoPatinalon}
                            alt="Escudo CD Patinalon"
                        />

                    </div>

                    <h1>CD PATINALON</h1>

                    <p>Gestión de equipos</p>

                </div>


                {/* ==================================
                    FORMULARIO
                ================================== */}

                <div className="login-content">

                    <h2>Iniciar sesión</h2>

                    <p className="login-description">
                        Introduce tus credenciales para acceder
                        a la aplicación.
                    </p>


                    <form onSubmit={handleSubmit}>

                        {/* CORREO ELECTRÓNICO */}

                        <div className="login-field">

                            <label htmlFor="email">
                                Correo electrónico
                            </label>

                            <input
                                id="email"
                                name="email"
                                type="email"
                                placeholder="Introduce tu correo"
                                value={email}
                                onChange={handleEmailChange}
                                autoComplete="username"
                                autoCapitalize="none"
                                spellCheck={false}
                                disabled={cargando}
                                required
                            />

                        </div>


                        {/* CONTRASEÑA */}

                        <div className="login-field">

                            <label htmlFor="password">
                                Contraseña
                            </label>

                            <div className="password-container">

                                <input
                                    id="password"
                                    name="password"
                                    type={
                                        mostrarPassword
                                            ? 'text'
                                            : 'password'
                                    }
                                    placeholder="Introduce tu contraseña"
                                    value={password}
                                    onChange={handlePasswordChange}
                                    autoComplete="current-password"
                                    disabled={cargando}
                                    required
                                />


                                <button
                                    type="button"
                                    className="toggle-password"
                                    onClick={togglePassword}
                                    disabled={cargando}
                                    aria-label={
                                        mostrarPassword
                                            ? 'Ocultar contraseña'
                                            : 'Mostrar contraseña'
                                    }
                                    aria-pressed={mostrarPassword}
                                >

                                    {mostrarPassword
                                        ? 'Ocultar'
                                        : 'Mostrar'}

                                </button>

                            </div>

                        </div>


                        {/* MENSAJES DE ERROR */}

                        {error && (

                            <div
                                className="login-error"
                                role="alert"
                            >
                                {error}
                            </div>

                        )}


                        {/* BOTÓN INICIAR SESIÓN */}

                        <button
                            type="submit"
                            className="login-button"
                            disabled={cargando}
                        >

                            {cargando
                                ? 'Accediendo...'
                                : 'Iniciar sesión'}

                        </button>

                    </form>

                </div>


                {/* ==================================
                    PIE DE PÁGINA
                ================================== */}

                <div className="login-footer">

                    <p>
                        CD Patinalon · Aplicación de gestión interna
                    </p>

                </div>

            </div>

        </div>

    )

}

export default Login