
import { useState } from 'react'
import './App.css'
import Entrenamientos from './assets/pages/Entrenamientos'
import Equipos from './assets/pages/Equipos'
import Calendario from './assets/pages/Calendario'
import Partidos from './assets/pages/Partidos.jsx'

const sections = [
  { icon: '🏒', title: 'Entrenamientos', description: 'Organiza y consulta los entrenamientos.' },
  { icon: '🛡️', title: 'Equipos', description: 'Gestiona equipos y categorías.' },
  { icon: '⚔️', title: 'Partidos', description: 'Consulta próximos eventos y sesiones.' },
  { icon: '📅', title: 'Calendario', description: 'Consulta próximos eventos y sesiones.' },
]

function App() {
  const [activeSection, setActiveSection] = useState('Inicio')

  const menuItems = [
    { title: 'Inicio', icon: 'bi-house-door' },
    { title: 'Entrenamientos', icon: 'bi-calendar-check' },
    { title: 'Equipos', icon: 'bi-shield-check' },
    { title: 'Partidos', icon: 'bi-calendar-event' },
    { title: 'Calendario', icon: 'bi-calendar3' },
  ]

  return (
    <div className="app">

      {/* MENÚ LATERAL */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-logo">
            <img
              src="/src/assets/images/EscudoPatinalon.png"
              alt="Escudo CD Patinalon"
            />
          </div>

          <div>
            <h2>Patinalon</h2>
            <span>Entrenamientos</span>
          </div>
        </div>

        <div className="menu-label">MENÚ PRINCIPAL</div>

        <nav className="navigation">
          {menuItems.map((item) => (
            <button
              key={item.title}
              className={`nav-item ${activeSection === item.title ? 'active' : ''
                }`}
              onClick={() => setActiveSection(item.title)}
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
            <span className="topbar-subtitle">PANEL DE CONTROL</span>
            <h1>{activeSection}</h1>
          </div>

          <div className="user-profile">
            <div className="user-avatar">M</div>

            <div className="user-info">
              <strong>Administrador</strong>
              <span>Entrenador</span>
            </div>
          </div>

        </header>

        {/* PÁGINA DE INICIO */}
        {activeSection === 'Inicio' && (
          <>
            <section className="welcome-section">

              <div>
                <span className="welcome-tag">CD PATINALON</span>
                <h2>¡Bienvenido!</h2>
                <p>
                  Gestiona tus equipos y organiza los entrenamientos
                  desde un único lugar.
                </p>
              </div>

              <div className="welcome-icon">
                <img
                  src="/src/assets/images/EscudoPatinalon.png"
                  alt="Escudo CD Patinalon"
                />
              </div>

            </section>

            <section className="section">

              <div className="section-heading">
                <div>
                  <h2>Tu espacio de trabajo</h2>
                  <p>Accede rápidamente a las diferentes secciones.</p>
                </div>
              </div>

              <div className="cards-grid">
                {sections.map((section) => (
                  <article
                    className="dashboard-card"
                    key={section.title}
                    onClick={() => setActiveSection(section.title)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="card-icon">{section.icon}</div>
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

        {/* PÁGINA DE ENTRENAMIENTOS */}
        {activeSection === 'Entrenamientos' && (
          <Entrenamientos />
        )}

        {/* PÁGINA DE EQUIPOS */}
        {activeSection === 'Equipos' && (
          <Equipos />
        )}
        {/* PÁGINA DE PARTIDOS */}
        {activeSection === 'Partidos' && (
          <Partidos />
        )}

        {/* PÁGINA DE CALENDARIO */}
        {activeSection === 'Calendario' && (
          <Calendario />
        )}

        {/* SECCIONES PENDIENTES */}
        {activeSection !== 'Inicio' &&
          activeSection !== 'Entrenamientos' &&
          activeSection !== 'Equipos' &&
          activeSection !== 'Calendario' && (
            <section className="section">
              <div className="training-empty">
                <i className="bi bi-tools"></i>
                <h4>{activeSection}</h4>
                <p>
                  Esta sección estará disponible próximamente.
                </p>
              </div>
            </section>
          )}

      </main>

    </div>
  )
}

export default App
