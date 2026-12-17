
import { useMemo, useState } from 'react'
import '../css/StylesCalendario.css'

// ==========================================
// EQUIPOS DEL CLUB
// ==========================================

const equiposDisponibles = [
  'Prebenjamín',
  'Benjamín A',
  'Benjamín B',
  'Alevín',
  'Infantil',
  'Juvenil'
]

// ==========================================
// UTILIDADES DE FECHAS
// ==========================================

const obtenerFechaLocal = (fecha) => {
  const year = fecha.getFullYear()
  const month = String(fecha.getMonth() + 1).padStart(2, '0')
  const day = String(fecha.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const fechaInicial = obtenerFechaLocal(new Date())
const eventosIniciales = []

const cargarEventos = () => {
  try {
    const guardados = localStorage.getItem('patinalon_calendario')
    return guardados ? JSON.parse(guardados) : eventosIniciales
  } catch {
    return eventosIniciales
  }
}

const formatearFecha = (fecha) => {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

// ==========================================
// COMPONENTE CALENDARIO
// ==========================================

function Calendario() {
  const [eventos, setEventos] = useState(cargarEventos)
  const [fechaActual, setFechaActual] = useState(new Date())
  const [fechaSeleccionada, setFechaSeleccionada] = useState(fechaInicial)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)

  const [formulario, setFormulario] = useState({
    tipo: 'entrenamiento',
    hora: '17:00',
    equipos: [],
    rival: '',
    ubicacion: '',
    descripcion: ''
  })

  // ==========================================
  // GUARDAR EVENTOS
  // ==========================================

  const guardarEventos = (nuevosEventos) => {
    setEventos(nuevosEventos)
    localStorage.setItem(
      'patinalon_calendario',
      JSON.stringify(nuevosEventos)
    )
  }

  // ==========================================
  // CALENDARIO MENSUAL
  // ==========================================

  const diasCalendario = useMemo(() => {
    const year = fechaActual.getFullYear()
    const month = fechaActual.getMonth()

    const primerDia = new Date(year, month, 1)
    const ultimoDia = new Date(year, month + 1, 0)

    const desplazamiento = (primerDia.getDay() + 6) % 7
    const dias = []

    for (let i = 0; i < desplazamiento; i++) {
      dias.push(null)
    }

    for (let dia = 1; dia <= ultimoDia.getDate(); dia++) {
      dias.push(new Date(year, month, dia))
    }

    while (dias.length % 7 !== 0) {
      dias.push(null)
    }

    return dias
  }, [fechaActual])

  const nombreMes = fechaActual.toLocaleDateString('es-ES', {
    month: 'long',
    year: 'numeric'
  })

  const cambiarMes = (cantidad) => {
    setFechaActual((actual) => {
      return new Date(
        actual.getFullYear(),
        actual.getMonth() + cantidad,
        1
      )
    })
  }

  const seleccionarDia = (fecha) => {
    if (!fecha) return

    setFechaSeleccionada(obtenerFechaLocal(fecha))
    setMostrarFormulario(false)
  }

  // ==========================================
  // EVENTOS DEL DÍA
  // ==========================================

  const eventosDelDia = useMemo(() => {
    return eventos
      .filter((evento) => evento.fecha === fechaSeleccionada)
      .sort((a, b) => a.hora.localeCompare(b.hora))
  }, [eventos, fechaSeleccionada])

  const eventosDeFecha = (fecha) => {
    const fechaTexto = obtenerFechaLocal(fecha)

    return eventos.filter((evento) => evento.fecha === fechaTexto)
  }

  // ==========================================
  // FORMULARIO
  // ==========================================

  const actualizarFormulario = (campo, valor) => {
    setFormulario((actual) => ({
      ...actual,
      [campo]: valor
    }))
  }

  const abrirFormulario = () => {
    setFormulario({
      tipo: 'entrenamiento',
      hora: '17:00',
      equipos: [],
      rival: '',
      ubicacion: '',
      descripcion: ''
    })

    setMostrarFormulario(true)
  }

  // Cambiar el tipo de evento
  const cambiarTipoEvento = (tipo) => {
    setFormulario((actual) => ({
      ...actual,
      tipo,
      equipos: []
    }))
  }

  // Selección de equipos
  const seleccionarEquipo = (equipo) => {
    setFormulario((actual) => {
      if (actual.tipo === 'partido') {
        return {
          ...actual,
          equipos: [equipo]
        }
      }

      const yaSeleccionado = actual.equipos.includes(equipo)

      return {
        ...actual,
        equipos: yaSeleccionado
          ? actual.equipos.filter((item) => item !== equipo)
          : [...actual.equipos, equipo]
      }
    })
  }

  // Guardar evento
  const guardarEvento = (e) => {
    e.preventDefault()

    if (formulario.equipos.length === 0) {
      alert('Selecciona al menos un equipo.')
      return
    }

    if (!formulario.ubicacion.trim()) {
      alert('Indica la ubicación del evento.')
      return
    }

    const nuevoEvento = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      fecha: fechaSeleccionada,
      tipo: formulario.tipo,
      hora: formulario.hora,
      equipos: formulario.equipos,
      equipo: formulario.equipos.join(', '),
      rival: formulario.tipo === 'partido'
        ? formulario.rival.trim()
        : '',
      ubicacion: formulario.ubicacion.trim(),
      descripcion: formulario.descripcion.trim()
    }

    guardarEventos([...eventos, nuevoEvento])
    setMostrarFormulario(false)
  }

  // Eliminar evento
  const eliminarEvento = (id) => {
    const confirmar = window.confirm(
      '¿Seguro que quieres eliminar este evento?'
    )

    if (!confirmar) return

    guardarEventos(eventos.filter((evento) => evento.id !== id))
  }

  const esHoy = (fecha) => {
    return obtenerFechaLocal(fecha) === obtenerFechaLocal(new Date())
  }

  const esSeleccionado = (fecha) => {
    return obtenerFechaLocal(fecha) === fechaSeleccionada
  }

  // ==========================================
  // RENDERIZADO
  // ==========================================

  return (
    <section className="calendar-page">

      {/* CABECERA */}

      <div className="calendar-header">
        <div>
          <h2>Calendario</h2>
          <p>Organiza los entrenamientos y partidos del club.</p>
        </div>

        <button
          className="calendar-add-main"
          onClick={abrirFormulario}
        >
          <span>+</span> Añadir evento
        </button>
      </div>

      <div className="calendar-layout">

        {/* CALENDARIO MENSUAL */}

        <div className="calendar-main">

          <div className="calendar-month-header">
            <h3>
              {nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1)}
            </h3>

            <div className="calendar-navigation">
              <button
                onClick={() => cambiarMes(-1)}
                aria-label="Mes anterior"
              >
                ‹
              </button>

              <button
                className="calendar-today-button"
                onClick={() => {
                  const hoy = new Date()
                  setFechaActual(hoy)
                  setFechaSeleccionada(obtenerFechaLocal(hoy))
                }}
              >
                Hoy
              </button>

              <button
                onClick={() => cambiarMes(1)}
                aria-label="Mes siguiente"
              >
                ›
              </button>
            </div>
          </div>

          {/* LEYENDA */}

          <div className="calendar-legend">
            <span>
              <i className="legend-marker match">P</i>
              Partido
            </span>

            <span>
              <i className="legend-marker training">E</i>
              Entrenamiento
            </span>
          </div>

          {/* DÍAS DE LA SEMANA */}

          <div className="calendar-grid">

            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(
              (dia) => (
                <div className="calendar-weekday" key={dia}>
                  {dia}
                </div>
              )
            )}

            {/* DÍAS DEL MES */}

            {diasCalendario.map((fecha, index) => {
              if (!fecha) {
                return (
                  <div
                    className="calendar-day empty"
                    key={`empty-${index}`}
                  />
                )
              }

              const eventosDia = eventosDeFecha(fecha)

              const tienePartido = eventosDia.some(
                (evento) => evento.tipo === 'partido'
              )

              const tieneEntrenamiento = eventosDia.some(
                (evento) => evento.tipo === 'entrenamiento'
              )

              return (
                <button
                  key={obtenerFechaLocal(fecha)}
                  className={[
                    'calendar-day',
                    esSeleccionado(fecha) ? 'selected' : '',
                    esHoy(fecha) ? 'today' : ''
                  ].join(' ')}
                  onClick={() => seleccionarDia(fecha)}
                >
                  <span className="calendar-day-number">
                    {fecha.getDate()}
                  </span>

                  <div className="calendar-day-markers">
                    {tienePartido && (
                      <span className="day-marker match">P</span>
                    )}

                    {tieneEntrenamiento && (
                      <span className="day-marker training">E</span>
                    )}

                    {eventosDia.length > 2 && (
                      <span className="day-extra">
                        +{eventosDia.length - 2}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}

          </div>
        </div>

        {/* PANEL DE EVENTOS */}

        <aside className="calendar-sidebar">

          <div className="calendar-selected-date">
            <span className="calendar-sidebar-label">
              DÍA SELECCIONADO
            </span>

            <h3>{formatearFecha(fechaSeleccionada)}</h3>
          </div>

          <div className="calendar-events-header">
            <h4>Eventos del día</h4>
            <span>{eventosDelDia.length}</span>
          </div>

          {eventosDelDia.length === 0 ? (

            <div className="calendar-no-events">
              <div className="calendar-empty-icon">+</div>

              <h4>No hay eventos</h4>

              <p>
                Todavía no hay ningún evento programado para este día.
              </p>

              <button onClick={abrirFormulario}>
                Añadir evento
              </button>
            </div>

          ) : (

            <div className="calendar-event-list">

              {eventosDelDia.map((evento) => (
                <article
                  className={`calendar-event-card ${evento.tipo}`}
                  key={evento.id}
                >
                  <div className="calendar-event-top">
                    <div className="calendar-event-type">
                      <span className={`event-type-marker ${evento.tipo}`}>
                        {evento.tipo === 'partido' ? 'P' : 'E'}
                      </span>

                      <span>
                        {evento.tipo === 'partido'
                          ? 'Partido'
                          : 'Entrenamiento'}
                      </span>
                    </div>

                    <button
                      className="calendar-delete-event"
                      onClick={() => eliminarEvento(evento.id)}
                      title="Eliminar evento"
                    >
                      ×
                    </button>
                  </div>

                  <div className="calendar-event-hour">
                    {evento.hora}
                  </div>

                  <h4>
                    {evento.equipos
                      ? evento.equipos.join(', ')
                      : evento.equipo}
                  </h4>

                  {evento.tipo === 'partido' && evento.rival && (
                    <p className="calendar-event-detail">
                      <strong>Rival:</strong> {evento.rival}
                    </p>
                  )}

                  <p className="calendar-event-detail">
                    <strong>Ubicación:</strong> {evento.ubicacion}
                  </p>

                  {evento.descripcion && (
                    <p className="calendar-event-description">
                      {evento.descripcion}
                    </p>
                  )}
                </article>
              ))}

              <button
                className="calendar-add-secondary"
                onClick={abrirFormulario}
              >
                + Añadir otro evento
              </button>

            </div>
          )}

        </aside>

      </div>

      {/* MODAL PARA CREAR EVENTOS */}

      {mostrarFormulario && (
        <div
          className="calendar-modal-overlay"
          onClick={() => setMostrarFormulario(false)}
        >
          <div
            className="calendar-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="calendar-modal-header">
              <div>
                <h3>Nuevo evento</h3>
                <p>{formatearFecha(fechaSeleccionada)}</p>
              </div>

              <button
                className="calendar-modal-close"
                onClick={() => setMostrarFormulario(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={guardarEvento}>

              {/* TIPO DE EVENTO */}

              <div className="calendar-form-group">
                <label>Tipo de evento</label>

                <div className="calendar-type-selector">

                  <button
                    type="button"
                    className={
                      formulario.tipo === 'entrenamiento'
                        ? 'active training-option'
                        : ''
                    }
                    onClick={() => cambiarTipoEvento('entrenamiento')}
                  >
                    <span className="event-type-marker training">E</span>
                    Entrenamiento
                  </button>

                  <button
                    type="button"
                    className={
                      formulario.tipo === 'partido'
                        ? 'active match-option'
                        : ''
                    }
                    onClick={() => cambiarTipoEvento('partido')}
                  >
                    <span className="event-type-marker match">P</span>
                    Partido
                  </button>

                </div>
              </div>

              {/* HORA */}

              <div className="calendar-form-group">
                <label htmlFor="calendar-hora">Hora</label>

                <input
                  id="calendar-hora"
                  type="time"
                  value={formulario.hora}
                  onChange={(e) =>
                    actualizarFormulario('hora', e.target.value)
                  }
                  required
                />
              </div>

              {/* SELECCIÓN DE EQUIPOS */}

              <div className="calendar-form-group">
                <label>
                  {formulario.tipo === 'partido'
                    ? 'Selecciona el equipo del partido'
                    : 'Selecciona los equipos del entrenamiento'}
                </label>

                <div className="calendar-team-selector">

                  {equiposDisponibles.map((equipo) => {
                    const seleccionado = formulario.equipos.includes(equipo)

                    return (
                      <label
                        key={equipo}
                        className={`calendar-team-option ${
                          seleccionado ? 'selected' : ''
                        }`}
                      >
                        <input
                          type={formulario.tipo === 'partido' ? 'radio' : 'checkbox'}
                          name="equipos"
                          checked={seleccionado}
                          onChange={() => seleccionarEquipo(equipo)}
                        />

                        <span className="calendar-team-option-name">
                          {equipo}
                        </span>

                        <span className="calendar-team-option-check">
                          {seleccionado ? '✓' : ''}
                        </span>
                      </label>
                    )
                  })}

                </div>

                <small>
                  {formulario.tipo === 'partido'
                    ? 'Solo puedes seleccionar un equipo.'
                    : 'Puedes seleccionar tantos equipos como necesites.'}
                </small>
              </div>

              {/* RIVAL */}

              {formulario.tipo === 'partido' && (
                <div className="calendar-form-group">
                  <label htmlFor="calendar-rival">
                    Equipo rival
                  </label>

                  <input
                    id="calendar-rival"
                    type="text"
                    placeholder="Nombre del equipo rival"
                    value={formulario.rival}
                    onChange={(e) =>
                      actualizarFormulario('rival', e.target.value)
                    }
                  />
                </div>
              )}

              {/* UBICACIÓN */}

              <div className="calendar-form-group">
                <label htmlFor="calendar-ubicacion">
                  Ubicación
                </label>

                <input
                  id="calendar-ubicacion"
                  type="text"
                  placeholder="Ej. Polideportivo de Riaño"
                  value={formulario.ubicacion}
                  onChange={(e) =>
                    actualizarFormulario('ubicacion', e.target.value)
                  }
                  required
                />
              </div>

              {/* DESCRIPCIÓN */}

              <div className="calendar-form-group">
                <label htmlFor="calendar-descripcion">
                  Descripción (opcional)
                </label>

                <textarea
                  id="calendar-descripcion"
                  rows="3"
                  placeholder="Añade información adicional..."
                  value={formulario.descripcion}
                  onChange={(e) =>
                    actualizarFormulario('descripcion', e.target.value)
                  }
                />
              </div>

              {/* BOTONES */}

              <div className="calendar-modal-actions">
                <button
                  type="button"
                  className="calendar-cancel-button"
                  onClick={() => setMostrarFormulario(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="calendar-save-button"
                >
                  Guardar evento
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </section>
  )
}

export default Calendario
