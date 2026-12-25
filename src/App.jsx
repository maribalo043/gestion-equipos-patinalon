
import { useEffect, useState } from 'react'
import './App.css'

import { supabase } from './lib/supabase'

import escudoPatinalon from './assets/images/EscudoPatinalon.png'

import Login from './assets/pages/Login'
import Entrenamientos from './assets/pages/Entrenamientos'
import Equipos from './assets/pages/Equipos'
import Calendario from './assets/pages/Calendario'
import Partidos from './assets/pages/Partidos.jsx'


// ==========================================
// CONFIGURACIÓN DEL CLUB
// ==========================================

const CLUB_ID = 'edefc87d-26e6-48d8-9d00-e17878068895'

const ROLES_PERMITIDOS = [
  'administrador',
  'coordinador',
  'entrenador'
]


// ==========================================
// SECCIONES
// ==========================================

const sections = [
  {
    icon: '🏒',
    title: 'Entrenamientos',
    description: 'Organiza y consulta los entrenamientos.',
  },
  {
    icon: '🛡️',
    title: 'Equipos',
    description: 'Gestiona equipos y categorías.',
  },
  {
    icon: '⚔️',
    title: 'Partidos',
    description: 'Gestiona partidos, convocatorias e informes.',
  },
  {
    icon: '📅',
    title: 'Calendario',
    description: 'Consulta próximos eventos y sesiones.',
  },
]


const menuItems = [
  { title: 'Inicio', icon: 'bi-house-door' },
  { title: 'Entrenamientos', icon: 'bi-calendar-check' },
  { title: 'Equipos', icon: 'bi-shield-check' },
  { title: 'Partidos', icon: 'bi-calendar-event' },
  { title: 'Calendario', icon: 'bi-calendar3' },
]


// ==========================================
// CONSULTAR Y VALIDAR PERFIL
// ==========================================

async function obtenerPerfilAutorizado(usuarioId) {

  const { data, error } = await supabase
    .from('perfiles')
    .select(`
      id,
      nombre,
      apellidos,
      email,
      rol,
      activo,
      club_id
    `)
    .eq('id', usuarioId)
    .maybeSingle()

  if (error) {
    console.error('Error consultando perfil:', error)
    throw new Error('No se ha podido consultar tu perfil.')
  }

  if (!data) {
    throw new Error('No existe un perfil asociado a este usuario.')
  }

  // Comprobar que pertenece a CD Patinalon

  if (data.club_id !== CLUB_ID) {
    throw new Error('El usuario no pertenece a CD Patinalon.')
  }

  // Comprobar que la cuenta está activa

  if (data.activo !== true) {
    throw new Error('La cuenta está desactivada.')
  }

  // Comprobar el rol

  if (!ROLES_PERMITIDOS.includes(data.rol)) {
    throw new Error('El rol del usuario no está autorizado.')
  }

  return data
}


// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

function App() {

  // ==========================================
  // ESTADOS
  // ==========================================

  const [sesion, setSesion] = useState(null)

  const [perfil, setPerfil] = useState(null)

  const [comprobandoSesion, setComprobandoSesion] =
    useState(true)

  const [activeSection, setActiveSection] =
    useState('Inicio')

  const [errorSesion, setErrorSesion] = useState('')


  // ==========================================
  // RECUPERAR Y ESCUCHAR LA SESIÓN
  // ==========================================

  useEffect(() => {

    let activo = true
    let version = 0
    let temporizador = null

    // ------------------------------------------
    // PROCESAR SESIÓN RECUPERADA
    // ------------------------------------------

    const cargarSesion = (session) => {

      const versionActual = ++version

      if (temporizador !== null) {
        window.clearTimeout(temporizador)
        temporizador = null
      }

      // No existe una sesión

      if (!session?.user) {

        setSesion(null)
        setPerfil(null)
        setComprobandoSesion(false)

        return
      }

      setComprobandoSesion(true)

      // Dejamos que termine el callback de Supabase
      // antes de realizar consultas adicionales.

      temporizador = window.setTimeout(async () => {

        try {

          const perfilUsuario = await obtenerPerfilAutorizado(
            session.user.id
          )

          if (!activo || versionActual !== version) return

          setSesion(session)
          setPerfil(perfilUsuario)

        } catch (error) {

          console.error(
            'Error de autorización:',
            error.message
          )

          if (!activo || versionActual !== version) return

          setSesion(null)
          setPerfil(null)

          // Una sesión no autorizada no puede mantenerse.

          await supabase.auth.signOut()

        } finally {

          if (activo && versionActual === version) {
            setComprobandoSesion(false)
          }

        }

      }, 0)

    }


    // ------------------------------------------
    // ESCUCHAR CAMBIOS DE AUTENTICACIÓN
    // ------------------------------------------

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (evento, session) => {

        if (!activo) return

        // CIERRE DE SESIÓN

        if (evento === 'SIGNED_OUT') {

          version++

          if (temporizador !== null) {
            window.clearTimeout(temporizador)
            temporizador = null
          }

          setSesion(null)
          setPerfil(null)
          setActiveSection('Inicio')
          setComprobandoSesion(false)

          return
        }


        // SESIÓN INICIAL O PERFIL ACTUALIZADO

        if (
          evento === 'INITIAL_SESSION' ||
          evento === 'USER_UPDATED'
        ) {

          cargarSesion(session)

          return
        }


        // RENOVACIÓN DEL TOKEN

        if (
          evento === 'TOKEN_REFRESHED' &&
          session
        ) {

          setSesion(actual =>
            actual ? session : actual
          )

        }

        // SIGNED_IN se gestiona desde iniciarSesion()
        // para evitar duplicar la consulta del perfil.

      }
    )


    // ------------------------------------------
    // LIMPIEZA
    // ------------------------------------------

    return () => {

      activo = false
      version++

      if (temporizador !== null) {
        window.clearTimeout(temporizador)
      }

      subscription.unsubscribe()

    }

  }, [])


  // ==========================================
  // INICIAR SESIÓN
  // ==========================================

  const iniciarSesion = async (email, password) => {

    setErrorSesion('')
    setComprobandoSesion(true)

    // Autenticar mediante Supabase Auth

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password
      })

    if (error) {

      setComprobandoSesion(false)

      throw error
    }

    if (!data.user || !data.session) {

      setComprobandoSesion(false)

      throw new Error('No se ha podido recuperar la sesión.')
    }

    try {

      // Consultar y validar el perfil real

      const perfilUsuario = await obtenerPerfilAutorizado(
        data.user.id
      )

      // Solo después de validar el perfil
      // permitimos entrar en la aplicación.

      setPerfil(perfilUsuario)
      setSesion(data.session)
      setComprobandoSesion(false)

    } catch (error) {

      console.error(
        'Acceso rechazado:',
        error.message
      )

      // Cerrar la sesión si el perfil no está autorizado.

      await supabase.auth.signOut()

      setSesion(null)
      setPerfil(null)
      setComprobandoSesion(false)

      throw new Error(
        'Tu cuenta no está autorizada para acceder a CD Patinalon.'
      )

    }

  }


  // ==========================================
  // CERRAR SESIÓN
  // ==========================================

  const cerrarSesion = async () => {

    setErrorSesion('')

    const { error } = await supabase.auth.signOut()

    if (error) {

      console.error('Error cerrando sesión:', error)

      setErrorSesion(
        'No se ha podido cerrar la sesión. Inténtalo de nuevo.'
      )

    }

  }


  // ==========================================
  // DATOS DEL USUARIO
  // ==========================================

  const nombreUsuario = [
    perfil?.nombre,
    perfil?.apellidos
  ]
    .filter(Boolean)
    .join(' ') || 'Usuario'

  const rolUsuario = perfil?.rol || ''

  const inicialUsuario = nombreUsuario
    .charAt(0)
    .toUpperCase()

  const rolFormateado = rolUsuario
    ? rolUsuario.charAt(0).toUpperCase() +
    rolUsuario.slice(1)
    : ''


  // ==========================================
  // COMPROBANDO AUTENTICACIÓN
  // ==========================================

  if (comprobandoSesion) {

    return (

      <div className="login-container">

        <p>Comprobando acceso...</p>

      </div>

    )

  }


  // ==========================================
  // LOGIN
  // ==========================================

  if (!sesion || !perfil) {

    return <Login onLogin={iniciarSesion} />

  }


  // ==========================================
  // PANEL PRINCIPAL
  // ==========================================

  return (

    <div className="app">

      {/* MENÚ LATERAL */}

      <aside className="sidebar">

        <div className="brand">

          <div className="brand-logo">

            <img
              src={escudoPatinalon}
              alt="Escudo CD Patinalon"
            />

          </div>

          <div>

            <h2>Patinalon</h2>

            <span>Gestión deportiva</span>

          </div>

        </div>


        <div className="menu-label">
          MENÚ PRINCIPAL
        </div>


        <nav className="navigation">

          {menuItems.map(item => (

            <button
              type="button"
              key={item.title}
              className={`nav-item ${activeSection === item.title
                  ? 'active'
                  : ''
                }`}
              onClick={() =>
                setActiveSection(item.title)
              }
            >

              <i className={`bi ${item.icon}`}></i>

              <span>{item.title}</span>

            </button>

          ))}

        </nav>


        <div className="sidebar-footer">

          <span>CD Patinalon</span>

          <small>Panel de gestión deportiva</small>

        </div>

      </aside>


      {/* CONTENIDO PRINCIPAL */}

      <main className="main-content">

        {/* CABECERA */}

        <header className="topbar">

          <div>

            <span className="topbar-subtitle">
              PANEL DE CONTROL
            </span>

            <h1>{activeSection}</h1>

          </div>


          <div className="user-profile">

            <div className="user-avatar">
              {inicialUsuario}
            </div>

            <div className="user-info">

              <strong>{nombreUsuario}</strong>

              <span>{rolFormateado}</span>

            </div>


            <button
              type="button"
              className="logout-button"
              onClick={cerrarSesion}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >

              <i className="bi bi-box-arrow-right"></i>

            </button>

          </div>

        </header>


        {errorSesion && (

          <div className="login-error" role="alert">
            {errorSesion}
          </div>

        )}


        {/* INICIO */}

        {activeSection === 'Inicio' && (

          <>

            <section className="welcome-section">

              <div>

                <span className="welcome-tag">
                  CD PATINALON
                </span>

                <h2>
                  ¡Bienvenido, {nombreUsuario}!
                </h2>

                <p>
                  Gestiona tus equipos y organiza los
                  entrenamientos desde un único lugar.
                </p>

              </div>


              <div className="welcome-icon">

                <img
                  src={escudoPatinalon}
                  alt="Escudo CD Patinalon"
                />

              </div>

            </section>


            <section className="section">

              <div className="section-heading">

                <div>

                  <h2>Tu espacio de trabajo</h2>

                  <p>
                    Accede rápidamente a las
                    diferentes secciones.
                  </p>

                </div>

              </div>


              <div className="cards-grid">

                {sections.map(section => (

                  <article
                    className="dashboard-card"
                    key={section.title}
                    onClick={() =>
                      setActiveSection(section.title)
                    }
                    style={{ cursor: 'pointer' }}
                  >

                    <div className="card-icon">
                      {section.icon}
                    </div>

                    <h3>{section.title}</h3>

                    <p>{section.description}</p>

                  </article>

                ))}

              </div>

            </section>


            <footer className="app-footer">

              <span>CD Patinalon · 2026</span>

            </footer>

          </>

        )}


        {/* ENTRENAMIENTOS */}

        {activeSection === 'Entrenamientos' && (
          <Entrenamientos />
        )}


        {/* EQUIPOS */}

        {activeSection === 'Equipos' && (
          <Equipos />
        )}


        {/* PARTIDOS */}

        {activeSection === 'Partidos' && (
          <Partidos />
        )}


        {/* CALENDARIO */}

        {activeSection === 'Calendario' && (
          <Calendario />
        )}

      </main>

    </div>

  )

}

export default App
