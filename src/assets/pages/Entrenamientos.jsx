
import { useMemo, useState } from 'react'
import PlanEntrenamiento from './PlanEntrenamiento'

// ==========================================
// DATOS PROVISIONALES
// ==========================================

const temporadasDisponibles = [
  { id: 'temp1', nombre: '2026/2027' },
]

const equiposDisponibles = [
  { id: 'equipo1', nombre: 'Benjamín', temporadaId: 'temp1' },
  { id: 'equipo2', nombre: 'Infantil', temporadaId: 'temp1' },
]

const entrenamientosIniciales = [
  {
    id: 1,
    fecha: '2026-12-19',
    horaInicio: '17:00',
    horaFin: '18:30',
    equipos: ['Benjamín'],
    equiposIds: ['equipo1'],
    temporada: '2026/2027',
    temporadaId: 'temp1',
    ubicacion: 'Polideportivo de Riaño',
    objetivos: 'Trabajo de control de bola y pase.',
    observaciones: '',
    estado: 'Programado',
  },
  {
    id: 2,
    fecha: '2026-12-20',
    horaInicio: '18:00',
    horaFin: '19:30',
    equipos: ['Infantil'],
    equiposIds: ['equipo2'],
    temporada: '2026/2027',
    temporadaId: 'temp1',
    ubicacion: 'Polideportivo de Riaño',
    objetivos: 'Trabajo técnico y táctico.',
    observaciones: '',
    estado: 'Programado',
  },
  {
    id: 3,
    fecha: '2026-12-15',
    horaInicio: '17:00',
    horaFin: '18:30',
    equipos: ['Benjamín', 'Infantil'],
    equiposIds: ['equipo1', 'equipo2'],
    temporada: '2026/2027',
    temporadaId: 'temp1',
    ubicacion: 'Polideportivo de Riaño',
    objetivos: 'Mejora del patinaje y manejo de bola.',
    observaciones: 'Buen trabajo general.',
    estado: 'Realizado',
  },
  {
    id: 4,
    fecha: '2026-12-12',
    horaInicio: '18:00',
    horaFin: '19:30',
    equipos: ['Infantil'],
    equiposIds: ['equipo2'],
    temporada: '2026/2027',
    temporadaId: 'temp1',
    ubicacion: 'Polideportivo de Riaño',
    objetivos: '',
    observaciones: '',
    estado: 'Realizado',
  },
]

// ==========================================
// JUGADORES PROVISIONALES
// ==========================================

const jugadoresDisponibles = [
  { id: 1, nombre: 'Jugador Benjamín 1', dorsal: 4, equipo: 'Benjamín' },
  { id: 2, nombre: 'Jugador Benjamín 2', dorsal: 7, equipo: 'Benjamín' },
  { id: 3, nombre: 'Jugador Benjamín 3', dorsal: 10, equipo: 'Benjamín' },
  { id: 4, nombre: 'Jugador Benjamín 4', dorsal: 12, equipo: 'Benjamín' },
  { id: 5, nombre: 'Jugador Infantil 1', dorsal: 3, equipo: 'Infantil' },
  { id: 6, nombre: 'Jugador Infantil 2', dorsal: 6, equipo: 'Infantil' },
  { id: 7, nombre: 'Jugador Infantil 3', dorsal: 9, equipo: 'Infantil' },
  { id: 8, nombre: 'Jugador Infantil 4', dorsal: 11, equipo: 'Infantil' },
]

const criteriosEvaluacion = [
  { id: 'compromiso', nombre: 'Compromiso' },
  { id: 'companierismo', nombre: 'Compañerismo' },
  { id: 'actitud', nombre: 'Actitud' },
  { id: 'implicacion', nombre: 'Implicación' },
]

const estadosAsistencia = [
  'Asistió',
  'Llegó tarde',
  'No vino',
  'No convocado',
]

const ejerciciosIniciales = [
  {
    id: 1,
    nombre: 'Calentamiento y patinaje',
    descripcion: 'Vueltas a la pista, cambios de dirección, frenadas y movilidad.',
    duracion: 15,
    esquema: '',
  },
  {
    id: 2,
    nombre: 'Control y conducción de bola',
    descripcion: 'Conducción de bola individual, cambios de mano y obstáculos.',
    duracion: 20,
    esquema: '',
  },
  {
    id: 3,
    nombre: 'Trabajo de pases',
    descripcion: 'Ejercicio de pases en parejas, control y recepción en movimiento.',
    duracion: 15,
    esquema: '',
  },
]

// ==========================================
// FUNCIONES
// ==========================================

function formatearFecha(fecha) {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function crearRegistroInicial() {
  return {
    estado: 'Pendiente',
    compromiso: null,
    companierismo: null,
    actitud: null,
    implicacion: null,
  }
}

function calcularMediaJugador(registro) {
  const notas = criteriosEvaluacion
    .map(criterio => registro[criterio.id])
    .filter(nota => typeof nota === 'number' && nota >= 1 && nota <= 5)

  if (!notas.length) return null

  return notas.reduce((total, nota) => total + nota, 0) / notas.length
}

function formatearMedia(media) {
  return media !== null ? media.toFixed(2) : '--'
}

// ==========================================
// COMPONENTE
// ==========================================

function Entrenamientos() {
  const [entrenamientos, setEntrenamientos] = useState(entrenamientosIniciales)
  const [equipoSeleccionado, setEquipoSeleccionado] = useState(null)
  const [sesionSeleccionada, setSesionSeleccionada] = useState(null)

  const [modalAbierto, setModalAbierto] = useState(false)
  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const [busqueda, setBusqueda] = useState('')

  // Los datos se mantienen en el componente padre al cambiar de pestaña.
  const [seguimiento, setSeguimiento] = useState({})
  const [planificaciones, setPlanificaciones] = useState({})

  const formularioInicial = {
    temporadaId: '',
    equiposIds: [],
    fecha: '',
    horaInicio: '',
    horaFin: '',
    ubicacion: '',
    objetivos: '',
    observaciones: '',
    estado: 'Programado',
  }

  const [formulario, setFormulario] = useState(formularioInicial)
  const [error, setError] = useState('')

  const equiposFiltrados = equiposDisponibles.filter(
    equipo => equipo.temporadaId === formulario.temporadaId
  )

  const sesionesEquipo = useMemo(() => {
    if (!equipoSeleccionado) return []

    return entrenamientos
      .filter(sesion => sesion.equipos?.includes(equipoSeleccionado.nombre))
      .filter(sesion =>
        filtroEstado === 'Todos' || sesion.estado === filtroEstado
      )
      .filter(sesion => {
        const texto = busqueda.toLowerCase()

        return (
          (sesion.ubicacion || '').toLowerCase().includes(texto) ||
          (sesion.objetivos || '').toLowerCase().includes(texto) ||
          (sesion.temporada || '').toLowerCase().includes(texto)
        )
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
  }, [entrenamientos, equipoSeleccionado, filtroEstado, busqueda])

  const sesionesEquipoTotal = entrenamientos.filter(
    sesion => equipoSeleccionado &&
      sesion.equipos?.includes(equipoSeleccionado.nombre)
  )

  const actualizarCampo = e => {
    const { name, value } = e.target

    setFormulario(prev => ({
      ...prev,
      [name]: value,
      ...(name === 'temporadaId' ? { equiposIds: [] } : {}),
    }))

    setError('')
  }

  const actualizarEquipos = id => {
    setFormulario(prev => ({
      ...prev,
      equiposIds: prev.equiposIds.includes(id)
        ? prev.equiposIds.filter(item => item !== id)
        : [...prev.equiposIds, id],
    }))
  }

  const abrirModal = () => {
    setFormulario({ ...formularioInicial, equiposIds: [] })
    setError('')
    setModalAbierto(true)
  }

  const cerrarModal = () => {
    setModalAbierto(false)
    setError('')
  }

  const guardarEntrenamiento = e => {
    e.preventDefault()

    if (!formulario.temporadaId) {
      setError('Debes seleccionar una temporada.')
      return
    }

    if (!formulario.fecha) {
      setError('Debes indicar la fecha del entrenamiento.')
      return
    }

    if (!formulario.equiposIds.length) {
      setError('Selecciona al menos un equipo.')
      return
    }

    if (
      formulario.horaInicio &&
      formulario.horaFin &&
      formulario.horaFin <= formulario.horaInicio
    ) {
      setError('La hora de finalización debe ser posterior a la de inicio.')
      return
    }

    const temporada = temporadasDisponibles.find(
      item => item.id === formulario.temporadaId
    )

    const equipos = equiposDisponibles.filter(
      equipo => formulario.equiposIds.includes(equipo.id)
    )

    const nuevo = {
      ...formulario,
      id: Date.now(),
      equipos: equipos.map(equipo => equipo.nombre),
      equiposIds: equipos.map(equipo => equipo.id),
      temporada: temporada.nombre,
    }

    setEntrenamientos(prev => [...prev, nuevo])
    cerrarModal()
  }

  const abrirSesion = sesion => {
    setSesionSeleccionada(sesion)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const volverASesiones = () => {
    setSesionSeleccionada(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const volverAEquipos = () => {
    setEquipoSeleccionado(null)
    setSesionSeleccionada(null)
    setFiltroEstado('Todos')
    setBusqueda('')
  }

  const obtenerRegistro = (sesionId, jugadorId) =>
    seguimiento[sesionId]?.[jugadorId] || crearRegistroInicial()

  const actualizarAsistencia = (sesionId, jugadorId, estado) => {
    setSeguimiento(prev => {
      const registro = prev[sesionId]?.[jugadorId] || crearRegistroInicial()

      return {
        ...prev,
        [sesionId]: {
          ...prev[sesionId],
          [jugadorId]: { ...registro, estado },
        },
      }
    })
  }

  const actualizarValoracion = (sesionId, jugadorId, criterio, nota) => {
    setSeguimiento(prev => {
      const registro = prev[sesionId]?.[jugadorId] || crearRegistroInicial()

      return {
        ...prev,
        [sesionId]: {
          ...prev[sesionId],
          [jugadorId]: { ...registro, [criterio]: nota },
        },
      }
    })
  }

  const actualizarPlanificacion = (sesionId, tipo, ejercicios) => {
    setPlanificaciones(prev => ({
      ...prev,
      [sesionId]: {
        ...prev[sesionId],
        [tipo]: ejercicios,
      },
    }))
  }

  const obtenerEstadisticasSesion = sesion => {
    const jugadores = jugadoresDisponibles.filter(
      jugador => sesion.equipos?.includes(jugador.equipo)
    )

    const asistentes = jugadores.filter(jugador => {
      const estado = obtenerRegistro(sesion.id, jugador.id).estado
      return estado === 'Asistió' || estado === 'Llegó tarde'
    })

    const evaluados = asistentes
      .map(jugador => calcularMediaJugador(obtenerRegistro(sesion.id, jugador.id)))
      .filter(media => media !== null)

    const media = evaluados.length
      ? evaluados.reduce((total, valor) => total + valor, 0) / evaluados.length
      : null

    return {
      media,
      asistentes: asistentes.length,
      evaluados: evaluados.length,
      total: jugadores.length,
    }
  }

  const estadisticas = {
    total: entrenamientos.length,
    realizados: entrenamientos.filter(item => item.estado === 'Realizado').length,
    programados: entrenamientos.filter(item => item.estado === 'Programado').length,
  }

  // ==========================================
  // VISTA DE LA SESIÓN
  // ==========================================

  if (sesionSeleccionada) {
    const sesion = sesionSeleccionada
    const stats = obtenerEstadisticasSesion(sesion)

    return (
      <div className="trainings-page">
        <div className="training-session-detail-header">
          <div>
            <span className="page-eyebrow">SEGUIMIENTO DEPORTIVO</span>
            <h2>{sesion.equipos.join(' + ')}</h2>
            <p>{formatearFecha(sesion.fecha)} · {sesion.temporada}</p>
          </div>

          <button className="training-cancel-button" onClick={volverASesiones}>
            <i className="bi bi-arrow-left"></i>
            Volver a sesiones
          </button>
        </div>

        <div className="training-session-info">
          <div className="training-session-info-grid">
            <div>
              <i className="bi bi-calendar3"></i>
              <div><small>Fecha</small><strong>{formatearFecha(sesion.fecha)}</strong></div>
            </div>
            <div>
              <i className="bi bi-clock"></i>
              <div><small>Horario</small><strong>{sesion.horaInicio || '--:--'} - {sesion.horaFin || '--:--'}</strong></div>
            </div>
            <div>
              <i className="bi bi-geo-alt"></i>
              <div><small>Ubicación</small><strong>{sesion.ubicacion || 'Sin ubicación'}</strong></div>
            </div>
            <div>
              <i className="bi bi-trophy"></i>
              <div><small>Estado</small><strong>{sesion.estado}</strong></div>
            </div>
          </div>

          {sesion.objetivos && (
            <div className="training-session-text">
              <h4>Objetivos de la sesión</h4>
              <p>{sesion.objetivos}</p>
            </div>
          )}

          {sesion.observaciones && (
            <div className="training-session-text">
              <h4>Observaciones</h4>
              <p>{sesion.observaciones}</p>
            </div>
          )}
        </div>

        <div className="training-session-average">
          <div>
            <span>Media general de la sesión</span>
            <strong>{formatearMedia(stats.media)} <small>/ 5</small></strong>
            <p>Promedio de las medias individuales de los jugadores asistentes evaluados.</p>
            <div className="training-session-average-details">
              <span>{stats.evaluados} jugadores evaluados</span>
              <span>{stats.asistentes} asistentes</span>
              <span>{stats.total} jugadores convocables</span>
            </div>
          </div>
          <i className="bi bi-bar-chart-line"></i>
        </div>

        <PlanEntrenamiento
          key={sesion.id}
          sesion={sesion}
          planificacion={planificaciones[sesion.id] || {}}
          onActualizarPlanificacion={(tipo, ejercicios) =>
            actualizarPlanificacion(sesion.id, tipo, ejercicios)
          }
          jugadores={jugadoresDisponibles.filter(jugador =>
            sesion.equipos.includes(jugador.equipo)
          )}
          criterios={criteriosEvaluacion}
          estadosAsistencia={estadosAsistencia}
          obtenerRegistro={obtenerRegistro}
          actualizarAsistencia={actualizarAsistencia}
          actualizarValoracion={actualizarValoracion}
          calcularMediaJugador={calcularMediaJugador}
          formatearMedia={formatearMedia}
        />
      </div>
    )
  }

  // ==========================================
  // VISTA DE EQUIPOS
  // ==========================================

  if (!equipoSeleccionado) {
    return (
      <div className="trainings-page">
        <div className="trainings-heading">
          <div>
            <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
            <h2>Entrenamientos</h2>
            <p>Selecciona un equipo para consultar sus sesiones.</p>
          </div>

          <button className="training-create-button" onClick={abrirModal}>
            <i className="bi bi-plus-lg"></i>
            Nuevo entrenamiento
          </button>
        </div>

        <div className="training-stats">
          <div className="training-stat-card">
            <div className="training-stat-icon blue"><i className="bi bi-calendar3"></i></div>
            <div><span>Total de sesiones</span><strong>{estadisticas.total}</strong></div>
          </div>
          <div className="training-stat-card">
            <div className="training-stat-icon green"><i className="bi bi-check-circle"></i></div>
            <div><span>Realizados</span><strong>{estadisticas.realizados}</strong></div>
          </div>
          <div className="training-stat-card">
            <div className="training-stat-icon orange"><i className="bi bi-clock"></i></div>
            <div><span>Programados</span><strong>{estadisticas.programados}</strong></div>
          </div>
        </div>

        <section className="training-list-section">
          <div className="training-list-heading">
            <div>
              <h3>Seleccionar equipo</h3>
              <p>Accede al historial de entrenamientos de cada categoría.</p>
            </div>
            <span className="training-count">{equiposDisponibles.length} equipos</span>
          </div>

          <div className="training-team-grid">
            {equiposDisponibles.map(equipo => {
              const sesiones = entrenamientos.filter(sesion =>
                sesion.equipos?.includes(equipo.nombre)
              )

              return (
                <button
                  type="button"
                  className="training-team-card"
                  key={equipo.id}
                  onClick={() => setEquipoSeleccionado(equipo)}
                >
                  <div className="training-team-icon">
                    <i className="bi bi-people-fill"></i>
                  </div>
                  <div>
                    <h3>{equipo.nombre}</h3>
                    <p>{temporadasDisponibles.find(t => t.id === equipo.temporadaId)?.nombre}</p>
                    <span>{sesiones.length} sesiones registradas</span>
                  </div>
                  <i className="bi bi-chevron-right training-team-arrow"></i>
                </button>
              )
            })}
          </div>
        </section>

        {modalAbierto && renderModal()}
      </div>
    )
  }

  // ==========================================
  // VISTA DE SESIONES DEL EQUIPO
  // ==========================================

  function renderModal() {
    return (
      <div className="training-modal-overlay" onClick={cerrarModal}>
        <div className="training-modal" onClick={e => e.stopPropagation()}>
          <div className="training-modal-header">
            <div>
              <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
              <h2>Nuevo entrenamiento</h2>
              <p>Completa la información de la sesión.</p>
            </div>
            <button type="button" className="training-modal-close" onClick={cerrarModal}>
              <i className="bi bi-x-lg"></i>
            </button>
          </div>

          <form onSubmit={guardarEntrenamiento}>
            <div className="training-form-content">
              <h3>Información general</h3>

              <div className="training-form-group">
                <label>Temporada *</label>
                <select name="temporadaId" value={formulario.temporadaId} onChange={actualizarCampo} required>
                  <option value="">Selecciona una temporada</option>
                  {temporadasDisponibles.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
              </div>

              <div className="training-form-group">
                <label>Equipos participantes *</label>
                <div className="training-category-selector">
                  {!formulario.temporadaId ? (
                    <p>Primero debes seleccionar una temporada.</p>
                  ) : equiposFiltrados.map(equipo => (
                    <label className="training-category-option" key={equipo.id}>
                      <input
                        type="checkbox"
                        checked={formulario.equiposIds.includes(equipo.id)}
                        onChange={() => actualizarEquipos(equipo.id)}
                      />
                      <span>{equipo.nombre}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="training-form-row">
                <div className="training-form-group">
                  <label>Fecha *</label>
                  <input type="date" name="fecha" value={formulario.fecha} onChange={actualizarCampo} required />
                </div>
                <div className="training-form-group">
                  <label>Estado</label>
                  <select name="estado" value={formulario.estado} onChange={actualizarCampo}>
                    <option>Programado</option>
                    <option>Realizado</option>
                    <option>Cancelado</option>
                  </select>
                </div>
              </div>

              <h3>Horario y ubicación</h3>
              <div className="training-form-row">
                <div className="training-form-group">
                  <label>Hora de inicio</label>
                  <input type="time" name="horaInicio" value={formulario.horaInicio} onChange={actualizarCampo} />
                </div>
                <div className="training-form-group">
                  <label>Hora de finalización</label>
                  <input type="time" name="horaFin" value={formulario.horaFin} onChange={actualizarCampo} />
                </div>
              </div>

              <div className="training-form-group">
                <label>Pista / Instalación</label>
                <input name="ubicacion" value={formulario.ubicacion} onChange={actualizarCampo} placeholder="Ej. Polideportivo de Riaño" />
              </div>

              <h3>Planificación</h3>
              <div className="training-form-group">
                <label>Objetivos</label>
                <textarea name="objetivos" value={formulario.objetivos} onChange={actualizarCampo} rows="3" />
              </div>
              <div className="training-form-group">
                <label>Observaciones</label>
                <textarea name="observaciones" value={formulario.observaciones} onChange={actualizarCampo} rows="3" />
              </div>

              {error && <div className="training-form-error">{error}</div>}
            </div>

            <div className="training-modal-footer">
              <button type="button" className="training-cancel-button" onClick={cerrarModal}>Cancelar</button>
              <button type="submit" className="training-save-button">
                <i className="bi bi-check-lg"></i> Guardar entrenamiento
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="trainings-page">
      <div className="trainings-heading">
        <div>
          <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
          <h2>{equipoSeleccionado.nombre}</h2>
          <p>Consulta y organiza las sesiones de este equipo.</p>
        </div>
        <button className="training-create-button" onClick={abrirModal}>
          <i className="bi bi-plus-lg"></i> Nuevo entrenamiento
        </button>
      </div>

      <button className="training-back-link" onClick={volverAEquipos}>
        <i className="bi bi-arrow-left"></i> Todos los equipos
      </button>

      <section className="training-list-section">
        <div className="training-list-heading">
          <div>
            <h3>Sesiones de {equipoSeleccionado.nombre}</h3>
            <p>Selecciona una sesión para abrir su planificación y evaluación.</p>
          </div>
          <span className="training-count">{sesionesEquipo.length} sesiones</span>
        </div>

        <div className="training-filters">
          <div className="training-search">
            <i className="bi bi-search"></i>
            <input
              placeholder="Buscar por ubicación u objetivos..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
            />
          </div>

          <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}>
            <option value="Todos">Todos los estados</option>
            <option value="Programado">Programados</option>
            <option value="Realizado">Realizados</option>
            <option value="Cancelado">Cancelados</option>
          </select>
        </div>

        <div className="training-list">
          {sesionesEquipo.length ? sesionesEquipo.map(sesion => (
            <article className="training-item" key={sesion.id}>
              <div className="training-date-icon"><i className="bi bi-calendar-event"></i></div>
              <div className="training-information">
                <div className="training-title-row">
                  <h4>{sesion.equipos.join(' + ')}</h4>
                  <span className={`training-status ${sesion.estado === 'Realizado' ? 'completed' : sesion.estado === 'Cancelado' ? 'cancelled' : 'scheduled'}`}>
                    {sesion.estado}
                  </span>
                </div>
                <p><i className="bi bi-calendar3"></i> {formatearFecha(sesion.fecha)}</p>
                <div className="training-details">
                  <span><i className="bi bi-clock"></i> {sesion.horaInicio || '--:--'} - {sesion.horaFin || '--:--'}</span>
                  <span><i className="bi bi-geo-alt"></i> {sesion.ubicacion || 'Sin ubicación'}</span>
                  <span><i className="bi bi-trophy"></i> {sesion.temporada}</span>
                </div>
              </div>
              <button className="training-view-button" onClick={() => abrirSesion(sesion)} title="Abrir sesión">
                <i className="bi bi-chevron-right"></i>
              </button>
            </article>
          )) : (
            <div className="training-empty">
              <i className="bi bi-calendar-x"></i>
              <h4>No hay entrenamientos</h4>
              <p>No se han encontrado sesiones para este equipo.</p>
            </div>
          )}
        </div>
      </section>

      {modalAbierto && renderModal()}
    </div>
  )
}

export default Entrenamientos
