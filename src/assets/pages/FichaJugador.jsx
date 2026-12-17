
import { useMemo, useState } from 'react'
import '../css/StyleFichaJugador.css'

// ======================================================
// DATOS PROVISIONALES DE ASISTENCIA
// ======================================================

// Estos datos son solamente para probar el calendario.
// Después los conectaremos con las sesiones reales.

const asistenciasPrueba = [
  { fecha: '2026-12-01', estado: 'asistio', entrenamiento: 'Entrenamiento técnico' },
  { fecha: '2026-12-02', estado: 'asistio', entrenamiento: 'Entrenamiento táctico' },
  { fecha: '2026-12-04', estado: 'falta', entrenamiento: 'Entrenamiento físico' },
  { fecha: '2026-12-09', estado: 'asistio', entrenamiento: 'Entrenamiento técnico' },
  { fecha: '2026-12-11', estado: 'tarde', entrenamiento: 'Entrenamiento táctico' },
  { fecha: '2026-12-16', estado: 'justificada', entrenamiento: 'Entrenamiento técnico' },
  { fecha: '2026-12-18', estado: 'asistio', entrenamiento: 'Entrenamiento físico' },
  { fecha: '2026-12-21', estado: 'asistio', entrenamiento: 'Entrenamiento técnico' },
  { fecha: '2026-12-23', estado: 'falta', entrenamiento: 'Entrenamiento táctico' },
]

// ======================================================
// UTILIDADES
// ======================================================

const nombresMeses = [
  'Enero', 'Febrero', 'Marzo', 'Abril',
  'Mayo', 'Junio', 'Julio', 'Agosto',
  'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const diasSemana = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

const formatearFecha = fecha => {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const obtenerEstado = estado => {
  const estados = {
    asistio: { texto: 'Asistió', clase: 'asistio' },
    falta: { texto: 'No asistió', clase: 'falta' },
    tarde: { texto: 'Llegó tarde', clase: 'tarde' },
    justificada: { texto: 'Ausencia justificada', clase: 'justificada' },
  }

  return estados[estado] || { texto: 'Sin registro', clase: 'sin-registro' }
}

// ======================================================
// COMPONENTE
// ======================================================

function FichaJugador({
  jugador,
  equipo,
  equipos = [],
  inscripciones = [],
  onClose,
}) {
  const [mesActual, setMesActual] = useState(11)
  const [anioActual, setAnioActual] = useState(2026)
  const [diaSeleccionado, setDiaSeleccionado] = useState(null)

  // --------------------------------------------------
  // EQUIPOS DEL JUGADOR
  // --------------------------------------------------

  const equiposJugador = useMemo(() => {
    return inscripciones
      .filter(item => item.personaId === jugador.personaId)
      .map(item => {
        const equipoEncontrado = equipos.find(
          e => e.id === item.equipoId
        )

        return {
          ...item,
          equipoNombre: equipoEncontrado?.nombre || 'Equipo desconocido',
          categoria: equipoEncontrado?.categoria || '',
          temporada: equipoEncontrado?.temporada || '',
        }
      })
      .sort((a, b) => b.temporada.localeCompare(a.temporada))
  }, [jugador.personaId, inscripciones, equipos])

  // --------------------------------------------------
  // ASISTENCIAS
  // --------------------------------------------------

  // Provisional: se utilizan datos de ejemplo.
  // Más adelante sustituiremos esta constante por los
  // registros reales de las sesiones de entrenamiento.

  const asistencias = asistenciasPrueba

  const estadisticas = useMemo(() => {
    const total = asistencias.length
    const asistio = asistencias.filter(a => a.estado === 'asistio').length
    const faltas = asistencias.filter(a => a.estado === 'falta').length
    const tardes = asistencias.filter(a => a.estado === 'tarde').length
    const justificadas = asistencias.filter(a => a.estado === 'justificada').length

    const porcentaje = total > 0
      ? Math.round(((asistio + tardes) / total) * 100)
      : 0

    return {
      total,
      asistio,
      faltas,
      tardes,
      justificadas,
      porcentaje,
    }
  }, [asistencias])

  // --------------------------------------------------
  // CALENDARIO
  // --------------------------------------------------

  const diasCalendario = useMemo(() => {
    const primerDia = new Date(anioActual, mesActual, 1)
    const ultimoDia = new Date(anioActual, mesActual + 1, 0)

    // Convertimos domingo (0) en el último día (6).
    const desplazamiento = (primerDia.getDay() + 6) % 7

    const dias = []

    for (let i = 0; i < desplazamiento; i++) {
      dias.push(null)
    }

    for (let dia = 1; dia <= ultimoDia.getDate(); dia++) {
      const fecha = [
        anioActual,
        String(mesActual + 1).padStart(2, '0'),
        String(dia).padStart(2, '0'),
      ].join('-')

      const registro = asistencias.find(a => a.fecha === fecha)

      dias.push({
        dia,
        fecha,
        registro: registro || null,
      })
    }

    return dias
  }, [mesActual, anioActual, asistencias])

  const cambiarMes = direccion => {
    setDiaSeleccionado(null)

    const nuevaFecha = new Date(
      anioActual,
      mesActual + direccion,
      1
    )

    setMesActual(nuevaFecha.getMonth())
    setAnioActual(nuevaFecha.getFullYear())
  }

  const registroSeleccionado = diaSeleccionado
    ? asistencias.find(a => a.fecha === diaSeleccionado)
    : null

  // --------------------------------------------------
  // RENDERIZADO
  // --------------------------------------------------

  return (
    <div className="player-profile-overlay" onClick={onClose}>

      <div
        className="player-profile-modal"
        onClick={e => e.stopPropagation()}
      >

        {/* CABECERA */}

        <div className="player-profile-header">

          <div className="player-profile-heading">

            <div className="player-profile-avatar">
              {jugador.nombre.charAt(0).toUpperCase()}
            </div>

            <div>
              <span className="page-eyebrow">
                FICHA DEL JUGADOR
              </span>

              <h2>{jugador.nombre}</h2>

              <p>
                {equipo?.nombre || 'Jugador'} · Temporada {equipo?.temporada || '—'}
              </p>
            </div>

          </div>

          <button
            type="button"
            className="player-profile-close"
            onClick={onClose}
            aria-label="Cerrar ficha"
          >
            <i className="bi bi-x-lg"></i>
          </button>

        </div>

        <div className="player-profile-content">

          {/* DATOS PERSONALES */}

          <section className="player-profile-section">

            <div className="player-profile-section-heading">
              <div>
                <h3>Información deportiva</h3>
                <p>Datos de la inscripción seleccionada.</p>
              </div>
            </div>

            <div className="player-profile-data-grid">

              <div className="player-profile-data">
                <span>Dorsal</span>
                <strong>{jugador.dorsal ?? 'Sin dorsal'}</strong>
              </div>

              <div className="player-profile-data">
                <span>Posición</span>
                <strong>{jugador.posicion || 'Sin especificar'}</strong>
              </div>

              <div className="player-profile-data">
                <span>Tipo de inscripción</span>
                <strong>{jugador.tipo || 'Principal'}</strong>
              </div>

              <div className="player-profile-data">
                <span>Estado</span>
                <strong>{jugador.estado || 'Activo'}</strong>
              </div>

            </div>

            {jugador.observaciones && (
              <div className="player-profile-observations">
                <strong>Observaciones</strong>
                <p>{jugador.observaciones}</p>
              </div>
            )}

          </section>

          {/* ESTADÍSTICAS */}

          <section className="player-profile-section">

            <div className="player-profile-section-heading">
              <div>
                <h3>Resumen de asistencia</h3>
                <p>Seguimiento de los entrenamientos registrados.</p>
              </div>
            </div>

            <div className="player-attendance-stats">

              <div className="player-attendance-card percentage">
                <span>Asistencia</span>
                <strong>{estadisticas.porcentaje}%</strong>
              </div>

              <div className="player-attendance-card green">
                <span>Asistencias</span>
                <strong>{estadisticas.asistio}</strong>
              </div>

              <div className="player-attendance-card red">
                <span>Faltas</span>
                <strong>{estadisticas.faltas}</strong>
              </div>

              <div className="player-attendance-card orange">
                <span>Retrasos</span>
                <strong>{estadisticas.tardes}</strong>
              </div>

              <div className="player-attendance-card blue">
                <span>Justificadas</span>
                <strong>{estadisticas.justificadas}</strong>
              </div>

            </div>

            <p className="player-profile-demo-note">
              <i className="bi bi-info-circle"></i>
              Datos provisionales de demostración.
            </p>

          </section>

          {/* CALENDARIO */}

          <section className="player-profile-section">

            <div className="player-profile-section-heading">
              <div>
                <h3>Calendario de asistencia</h3>
                <p>Consulta la asistencia mensual del jugador.</p>
              </div>
            </div>

            <div className="player-calendar">

              <div className="player-calendar-header">

                <button
                  type="button"
                  onClick={() => cambiarMes(-1)}
                  aria-label="Mes anterior"
                >
                  <i className="bi bi-chevron-left"></i>
                </button>

                <h3>
                  {nombresMeses[mesActual]} {anioActual}
                </h3>

                <button
                  type="button"
                  onClick={() => cambiarMes(1)}
                  aria-label="Mes siguiente"
                >
                  <i className="bi bi-chevron-right"></i>
                </button>

              </div>

              <div className="player-calendar-grid">

                {diasSemana.map(dia => (
                  <div className="player-calendar-weekday" key={dia}>
                    {dia}
                  </div>
                ))}

                {diasCalendario.map((item, index) => {

                  if (!item) {
                    return (
                      <div
                        className="player-calendar-empty"
                        key={`empty-${index}`}
                      />
                    )
                  }

                  const estado = item.registro?.estado || 'sin-registro'

                  return (
                    <button
                      type="button"
                      key={item.fecha}
                      className={`player-calendar-day ${estado} ${
                        diaSeleccionado === item.fecha ? 'selected' : ''
                      }`}
                      onClick={() => setDiaSeleccionado(item.fecha)}
                      title={item.registro
                        ? obtenerEstado(estado).texto
                        : 'Sin entrenamiento registrado'}
                    >
                      {item.dia}
                      {item.registro && (
                        <span className="player-calendar-dot" />
                      )}
                    </button>
                  )
                })}

              </div>

              {/* LEYENDA */}

              <div className="player-calendar-legend">

                <span>
                  <i className="asistio"></i>
                  Asistió
                </span>

                <span>
                  <i className="falta"></i>
                  Falta
                </span>

                <span>
                  <i className="tarde"></i>
                  Retraso
                </span>

                <span>
                  <i className="justificada"></i>
                  Justificada
                </span>

                <span>
                  <i className="sin-registro"></i>
                  Sin registro
                </span>

              </div>

              {/* DETALLE DEL DÍA */}

              {diaSeleccionado && (

                <div className="player-calendar-detail">

                  <div>
                    <span>Fecha seleccionada</span>
                    <strong>{formatearFecha(diaSeleccionado)}</strong>
                  </div>

                  {registroSeleccionado ? (
                    <>
                      <span className={`player-attendance-label ${
                        obtenerEstado(registroSeleccionado.estado).clase
                      }`}>
                        {obtenerEstado(registroSeleccionado.estado).texto}
                      </span>

                      <p>{registroSeleccionado.entrenamiento}</p>
                    </>
                  ) : (
                    <p>No hay ningún entrenamiento registrado para este día.</p>
                  )}

                </div>

              )}

            </div>

          </section>

          {/* HISTORIAL DE EQUIPOS */}

          <section className="player-profile-section">

            <div className="player-profile-section-heading">
              <div>
                <h3>Historial de equipos</h3>
                <p>Equipos en los que está o ha estado inscrito.</p>
              </div>
            </div>

            {equiposJugador.length > 0 ? (

              <div className="player-team-history">

                {equiposJugador.map(item => (

                  <div
                    className="player-team-history-item"
                    key={item.id}
                  >

                    <div className="player-team-history-icon">
                      <i className="bi bi-shield-check"></i>
                    </div>

                    <div>
                      <strong>{item.equipoNombre}</strong>
                      <span>
                        {item.categoria} · {item.temporada}
                      </span>
                    </div>

                    <span className={`player-enrollment ${
                      item.tipo === 'Principal' ? 'primary' : 'doubling'
                    }`}>
                      {item.tipo}
                    </span>

                  </div>

                ))}

              </div>

            ) : (
              <p>No hay historial de equipos.</p>
            )}

          </section>

        </div>

        {/* PIE */}

        <div className="player-profile-footer">

          <button
            type="button"
            className="training-cancel-button"
            onClick={onClose}
          >
            Cerrar ficha
          </button>

        </div>

      </div>

    </div>
  )
}

export default FichaJugador
