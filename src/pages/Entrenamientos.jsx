
import { useMemo, useState } from 'react'

// ==========================================
// DATOS PROVISIONALES
// ==========================================

const entrenamientosIniciales = [
  {
    id: 1,
    fecha: '2026-12-19',
    horaInicio: '17:00',
    horaFin: '18:30',
    equipos: ['Benjamín'],
    temporada: '2026/2027',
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
    temporada: '2026/2027',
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
    temporada: '2026/2027',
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
    temporada: '2026/2027',
    ubicacion: 'Polideportivo de Riaño',
    objetivos: '',
    observaciones: '',
    estado: 'Realizado',
  },
]

const temporadasDisponibles = [
  { id: 'temp1', nombre: '2026/2027' },
]

const equiposDisponibles = [
  { id: 'equipo1', nombre: 'Benjamín', temporadaId: 'temp1' },
  { id: 'equipo2', nombre: 'Infantil', temporadaId: 'temp1' },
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

// ==========================================
// CRITERIOS DE EVALUACIÓN
// ==========================================

const criteriosEvaluacion = [
  {
    id: 'compromiso',
    nombre: 'Compromiso',
    descripcion: 'Responsabilidad y esfuerzo',
  },
  {
    id: 'companierismo',
    nombre: 'Compañerismo',
    descripcion: 'Relación y colaboración con compañeros',
  },
  {
    id: 'actitud',
    nombre: 'Actitud',
    descripcion: 'Disposición durante el entrenamiento',
  },
  {
    id: 'implicacion',
    nombre: 'Implicación',
    descripcion: 'Participación activa en los ejercicios',
  },
]

const estadosAsistencia = [
  'Asistió',
  'Llegó tarde',
  'No vino',
  'No convocado',
]

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

function formatearFecha(fecha) {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function obtenerCategorias(entrenamiento) {
  if (Array.isArray(entrenamiento.equipos)) {
    return entrenamiento.equipos
  }

  return entrenamiento.equipo &&
    entrenamiento.equipo !== 'Entrenamiento general'
    ? [entrenamiento.equipo]
    : []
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

function obtenerRegistroDesdeEstado(estado, sesionId, jugadorId) {
  return estado[sesionId]?.[jugadorId] || crearRegistroInicial()
}

// ==========================================
// MEDIA INDIVIDUAL
// ==========================================

function calcularMediaJugador(registro) {
  const notas = criteriosEvaluacion
    .map(criterio => registro[criterio.id])
    .filter(nota =>
      typeof nota === 'number' &&
      nota >= 1 &&
      nota <= 5
    )

  if (notas.length === 0) return null

  const suma = notas.reduce((total, nota) => total + nota, 0)

  return suma / notas.length
}

// ==========================================
// FORMATEAR MEDIAS
// ==========================================

function formatearMedia(media) {
  return media !== null ? media.toFixed(2) : '--'
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

function Entrenamientos() {

  // LISTADO
  const [entrenamientos, setEntrenamientos] = useState(
    entrenamientosIniciales
  )

  // FILTROS
  const [filtroEquipo, setFiltroEquipo] = useState('Todos')
  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const [busqueda, setBusqueda] = useState('')

  // MODAL
  const [modalAbierto, setModalAbierto] = useState(false)

  // SESIÓN SELECCIONADA
  const [sesionSeleccionada, setSesionSeleccionada] = useState(null)

  // SEGUIMIENTO DE ASISTENCIA Y VALORACIONES
  const [seguimiento, setSeguimiento] = useState({})

  // FORMULARIO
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

  // EQUIPOS DE LA TEMPORADA SELECCIONADA
  const equiposFiltrados = equiposDisponibles.filter(
    equipo => equipo.temporadaId === formulario.temporadaId
  )

  // ==========================================
  // ACTUALIZAR FORMULARIO
  // ==========================================

  const actualizarCampo = e => {
    const { name, value } = e.target

    setFormulario(prev => ({
      ...prev,
      [name]: value,
      ...(name === 'temporadaId' ? { equiposIds: [] } : {}),
    }))

    setError('')
  }

  const actualizarEquipos = equipoId => {
    setFormulario(prev => ({
      ...prev,
      equiposIds: prev.equiposIds.includes(equipoId)
        ? prev.equiposIds.filter(id => id !== equipoId)
        : [...prev.equiposIds, equipoId],
    }))

    setError('')
  }

  // ==========================================
  // MODAL
  // ==========================================

  const abrirModal = () => {
    setFormulario({
      ...formularioInicial,
      equiposIds: [],
    })

    setError('')
    setModalAbierto(true)
  }

  const cerrarModal = () => {
    setModalAbierto(false)
    setError('')
  }

  // ==========================================
  // GUARDAR ENTRENAMIENTO
  // ==========================================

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

    if (
      formulario.horaInicio &&
      formulario.horaFin &&
      formulario.horaFin <= formulario.horaInicio
    ) {
      setError('La hora de finalización debe ser posterior a la de inicio.')
      return
    }

    const temporadaSeleccionada = temporadasDisponibles.find(
      temporada => temporada.id === formulario.temporadaId
    )

    if (!temporadaSeleccionada) {
      setError('La temporada seleccionada no es válida.')
      return
    }

    const equiposSeleccionados = equiposDisponibles.filter(
      equipo => formulario.equiposIds.includes(equipo.id)
    )

    const nuevoEntrenamiento = {
      id: Date.now(),
      fecha: formulario.fecha,
      horaInicio: formulario.horaInicio,
      horaFin: formulario.horaFin,
      equipos: equiposSeleccionados.map(equipo => equipo.nombre),
      equiposIds: equiposSeleccionados.map(equipo => equipo.id),
      temporadaId: formulario.temporadaId,
      temporada: temporadaSeleccionada.nombre,
      ubicacion: formulario.ubicacion,
      objetivos: formulario.objetivos,
      observaciones: formulario.observaciones,
      estado: formulario.estado,
    }

    setEntrenamientos(prev => [...prev, nuevoEntrenamiento])

    setFormulario({
      ...formularioInicial,
      equiposIds: [],
    })

    setModalAbierto(false)
    setError('')
  }

  // ==========================================
  // FILTROS
  // ==========================================

  const entrenamientosFiltrados = useMemo(() => {
    return entrenamientos
      .filter(entrenamiento => {
        const categorias = obtenerCategorias(entrenamiento)

        return (
          filtroEquipo === 'Todos' ||
          categorias.includes(filtroEquipo)
        )
      })
      .filter(entrenamiento =>
        filtroEstado === 'Todos' ||
        entrenamiento.estado === filtroEstado
      )
      .filter(entrenamiento => {
        const categorias = obtenerCategorias(entrenamiento).join(' ')
        const textoBusqueda = busqueda.toLowerCase()

        return (
          (entrenamiento.ubicacion || '').toLowerCase().includes(textoBusqueda) ||
          categorias.toLowerCase().includes(textoBusqueda) ||
          (entrenamiento.temporada || '').toLowerCase().includes(textoBusqueda)
        )
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
  }, [entrenamientos, filtroEquipo, filtroEstado, busqueda])

  // ==========================================
  // ESTADÍSTICAS
  // ==========================================

  const realizados = entrenamientos.filter(
    entrenamiento => entrenamiento.estado === 'Realizado'
  ).length

  const programados = entrenamientos.filter(
    entrenamiento => entrenamiento.estado === 'Programado'
  ).length

  // ==========================================
  // SEGUIMIENTO DE JUGADORES
  // ==========================================

  const obtenerRegistro = (sesionId, jugadorId) => {
    return obtenerRegistroDesdeEstado(
      seguimiento,
      sesionId,
      jugadorId
    )
  }

  // ACTUALIZAR ASISTENCIA

  const actualizarAsistencia = (sesionId, jugadorId, estado) => {
    setSeguimiento(prev => {
      const registro = obtenerRegistroDesdeEstado(
        prev,
        sesionId,
        jugadorId
      )

      return {
        ...prev,
        [sesionId]: {
          ...prev[sesionId],
          [jugadorId]: {
            ...registro,
            estado,
          },
        },
      }
    })
  }

  // ACTUALIZAR NOTAS

  const actualizarValoracion = (
    sesionId,
    jugadorId,
    criterio,
    nota
  ) => {
    setSeguimiento(prev => {
      const registro = obtenerRegistroDesdeEstado(
        prev,
        sesionId,
        jugadorId
      )

      return {
        ...prev,
        [sesionId]: {
          ...prev[sesionId],
          [jugadorId]: {
            ...registro,
            [criterio]: nota,
          },
        },
      }
    })
  }

  // ==========================================
  // MEDIA DE LA SESIÓN
  // ==========================================

  const obtenerEstadisticasSesion = sesion => {
    const categorias = obtenerCategorias(sesion)

    const jugadores = jugadoresDisponibles.filter(
      jugador => categorias.includes(jugador.equipo)
    )

    const jugadoresEvaluados = jugadores
      .map(jugador => {
        const registro = obtenerRegistro(sesion.id, jugador.id)

        const asistio =
          registro.estado === 'Asistió' ||
          registro.estado === 'Llegó tarde'

        if (!asistio) return null

        const mediaIndividual = calcularMediaJugador(registro)

        if (mediaIndividual === null) return null

        return {
          jugador,
          media: mediaIndividual,
        }
      })
      .filter(Boolean)

    const medias = jugadoresEvaluados.map(item => item.media)

    const mediaSesion = medias.length > 0
      ? medias.reduce((total, media) => total + media, 0) / medias.length
      : null

    return {
      mediaSesion,
      jugadoresEvaluados: jugadoresEvaluados.length,
      jugadoresAsistentes: jugadores.filter(jugador => {
        const registro = obtenerRegistro(sesion.id, jugador.id)

        return (
          registro.estado === 'Asistió' ||
          registro.estado === 'Llegó tarde'
        )
      }).length,
      totalJugadores: jugadores.length,
    }
  }

  // ==========================================
  // ABRIR Y CERRAR SESIÓN
  // ==========================================

  const abrirSesion = entrenamiento => {
    setSesionSeleccionada(entrenamiento)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const cerrarSesion = () => {
    setSesionSeleccionada(null)
  }

  // ==========================================
  // RENDERIZADO
  // ==========================================

  return (
    <div className="trainings-page">

      {/* CABECERA */}

      <div className="trainings-heading">
        <div>
          <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
          <h2>Entrenamientos</h2>
          <p>Consulta y organiza las sesiones de tus equipos.</p>
        </div>

        {!sesionSeleccionada && (
          <button
            type="button"
            className="training-create-button"
            onClick={abrirModal}
          >
            <i className="bi bi-plus-lg"></i>
            Nuevo entrenamiento
          </button>
        )}
      </div>

      {/* RESUMEN */}

      {!sesionSeleccionada && (
        <div className="training-stats">

          <div className="training-stat-card">
            <div className="training-stat-icon blue">
              <i className="bi bi-calendar3"></i>
            </div>
            <div>
              <span>Total de sesiones</span>
              <strong>{entrenamientos.length}</strong>
            </div>
          </div>

          <div className="training-stat-card">
            <div className="training-stat-icon green">
              <i className="bi bi-check-circle"></i>
            </div>
            <div>
              <span>Realizados</span>
              <strong>{realizados}</strong>
            </div>
          </div>

          <div className="training-stat-card">
            <div className="training-stat-icon orange">
              <i className="bi bi-clock"></i>
            </div>
            <div>
              <span>Programados</span>
              <strong>{programados}</strong>
            </div>
          </div>

        </div>
      )}

      {/* =====================================
          FICHA DE LA SESIÓN
      ===================================== */}

      {sesionSeleccionada && (() => {
        const sesion = sesionSeleccionada
        const categorias = obtenerCategorias(sesion)
        const estadisticasSesion = obtenerEstadisticasSesion(sesion)

        return (
          <section className="training-session-detail">

            {/* CABECERA */}

            <div className="training-session-detail-header">
              <div>
                <span className="page-eyebrow">
                  SEGUIMIENTO DEPORTIVO
                </span>

                <h2>Detalle del entrenamiento</h2>

                <p>
                  Consulta la asistencia y evalúa a los jugadores.
                </p>
              </div>

              <button
                type="button"
                className="training-cancel-button"
                onClick={cerrarSesion}
              >
                <i className="bi bi-arrow-left"></i>
                Volver
              </button>
            </div>

            {/* INFORMACIÓN GENERAL */}

            <div className="training-session-info">

              <div className="training-session-info-heading">
                <div>
                  <h3>
                    {categorias.length
                      ? categorias.join(' + ')
                      : 'Entrenamiento general'}
                  </h3>

                  <span className={`training-status ${
                    sesion.estado === 'Realizado'
                      ? 'completed'
                      : sesion.estado === 'Cancelado'
                        ? 'cancelled'
                        : 'scheduled'
                  }`}>
                    {sesion.estado}
                  </span>
                </div>
              </div>

              <div className="training-session-info-grid">

                <div>
                  <i className="bi bi-calendar3"></i>
                  <div>
                    <small>Fecha</small>
                    <strong>{formatearFecha(sesion.fecha)}</strong>
                  </div>
                </div>

                <div>
                  <i className="bi bi-clock"></i>
                  <div>
                    <small>Horario</small>
                    <strong>
                      {sesion.horaInicio || '--:--'} - {sesion.horaFin || '--:--'}
                    </strong>
                  </div>
                </div>

                <div>
                  <i className="bi bi-geo-alt"></i>
                  <div>
                    <small>Ubicación</small>
                    <strong>{sesion.ubicacion || 'Sin ubicación'}</strong>
                  </div>
                </div>

                <div>
                  <i className="bi bi-trophy"></i>
                  <div>
                    <small>Temporada</small>
                    <strong>{sesion.temporada}</strong>
                  </div>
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

            {/* MEDIA GENERAL DE LA SESIÓN */}

            <div className="training-session-average">
              <div>
                <span>Media general de la sesión</span>

                <strong>
                  {formatearMedia(estadisticasSesion.mediaSesion)}
                  <small> / 5</small>
                </strong>

                <p>
                  Promedio de las medias individuales de los jugadores
                  asistentes que tienen calificaciones.
                </p>

                <div className="training-session-average-details">
                  <span>
                    {estadisticasSesion.jugadoresEvaluados} jugadores evaluados
                  </span>

                  <span>
                    {estadisticasSesion.jugadoresAsistentes} asistentes
                  </span>

                  <span>
                    {estadisticasSesion.totalJugadores} jugadores convocables
                  </span>
                </div>
              </div>

              <i className="bi bi-bar-chart-line"></i>
            </div>

            {/* LISTADO POR CATEGORÍAS */}

            <div className="training-attendance-section">

              <div className="training-list-heading">
                <div>
                  <h3>Asistencia y evaluación</h3>
                  <p>
                    Registra la asistencia y evalúa individualmente
                    a cada jugador.
                  </p>
                </div>
              </div>

              {categorias.map(categoria => {
                const jugadores = jugadoresDisponibles
                  .filter(jugador => jugador.equipo === categoria)
                  .sort((a, b) => a.nombre.localeCompare(b.nombre))

                return (
                  <div
                    className="training-category-attendance"
                    key={categoria}
                  >

                    <div className="training-category-attendance-header">
                      <h3>{categoria}</h3>
                      <span>{jugadores.length} jugadores</span>
                    </div>

                    {jugadores.length === 0 ? (
                      <p className="training-empty-category">
                        No hay jugadores registrados en esta categoría.
                      </p>
                    ) : (
                      jugadores.map(jugador => {
                        const registro = obtenerRegistro(
                          sesion.id,
                          jugador.id
                        )

                        const mediaJugador = calcularMediaJugador(registro)

                        const notasCompletadas = criteriosEvaluacion.filter(
                          criterio => registro[criterio.id] !== null &&
                            registro[criterio.id] !== undefined
                        ).length

                        const puedeEvaluarse =
                          registro.estado === 'Asistió' ||
                          registro.estado === 'Llegó tarde'

                        return (
                          <article
                            className="training-player-evaluation"
                            key={jugador.id}
                          >

                            {/* JUGADOR */}

                            <div className="training-player-header">

                              <div className="training-player-identity">
                                <div className="training-player-avatar">
                                  {jugador.nombre.charAt(0).toUpperCase()}
                                </div>

                                <div>
                                  <strong>{jugador.nombre}</strong>
                                  <small>
                                    Dorsal {jugador.dorsal ?? '--'}
                                  </small>
                                </div>
                              </div>

                              <div className="training-player-average">
                                <small>Media individual</small>

                                <strong>
                                  {formatearMedia(mediaJugador)}
                                  <span> / 5</span>
                                </strong>

                                <small>
                                  {notasCompletadas} de {criteriosEvaluacion.length} criterios
                                </small>
                              </div>

                            </div>

                            {/* ASISTENCIA */}

                            <div className="training-player-attendance">
                              <label>Estado de asistencia</label>

                              <div className="training-attendance-buttons">
                                {estadosAsistencia.map(estado => (
                                  <button
                                    key={estado}
                                    type="button"
                                    className={
                                      registro.estado === estado
                                        ? `attendance-option active ${estado
                                            .toLowerCase()
                                            .replaceAll(' ', '-')}`
                                        : 'attendance-option'
                                    }
                                    onClick={() => actualizarAsistencia(
                                      sesion.id,
                                      jugador.id,
                                      estado
                                    )}
                                  >
                                    {estado}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* EVALUACIÓN */}

                            {puedeEvaluarse && (
                              <div className="training-player-ratings">
                                <h4>Evaluación del jugador</h4>

                                {criteriosEvaluacion.map(criterio => (
                                  <div
                                    className="training-rating-row"
                                    key={criterio.id}
                                  >
                                    <div className="training-rating-description">
                                      <strong>{criterio.nombre}</strong>
                                      <small>{criterio.descripcion}</small>
                                    </div>

                                    <div className="training-rating-buttons">
                                      {[1, 2, 3, 4, 5].map(nota => (
                                        <button
                                          key={nota}
                                          type="button"
                                          className={
                                            registro[criterio.id] === nota
                                              ? 'rating-button selected'
                                              : 'rating-button'
                                          }
                                          aria-label={`${criterio.nombre}: ${nota}`}
                                          aria-pressed={registro[criterio.id] === nota}
                                          onClick={() => actualizarValoracion(
                                            sesion.id,
                                            jugador.id,
                                            criterio.id,
                                            nota
                                          )}
                                        >
                                          {nota}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                ))}

                              </div>
                            )}

                            {!puedeEvaluarse && registro.estado !== 'Pendiente' && (
                              <p className="training-player-no-rating">
                                Este jugador no tiene valoración porque
                                no ha asistido al entrenamiento.
                              </p>
                            )}

                            {registro.estado === 'Pendiente' && (
                              <p className="training-player-no-rating">
                                Selecciona el estado de asistencia para
                                comenzar la evaluación.
                              </p>
                            )}

                          </article>
                        )
                      })
                    )}

                  </div>
                )
              })}

            </div>

          </section>
        )
      })()}

      {/* =====================================
          LISTADO DE ENTRENAMIENTOS
      ===================================== */}

      {!sesionSeleccionada && (
        <section className="training-list-section">

          <div className="training-list-heading">
            <div>
              <h3>Listado de entrenamientos</h3>
              <p>Consulta las sesiones registradas.</p>
            </div>

            <span className="training-count">
              {entrenamientosFiltrados.length} sesiones
            </span>
          </div>

          <div className="training-filters">

            <div className="training-search">
              <i className="bi bi-search"></i>

              <input
                type="text"
                placeholder="Buscar categoría o ubicación..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
              />
            </div>

            <select
              value={filtroEquipo}
              onChange={e => setFiltroEquipo(e.target.value)}
            >
              <option value="Todos">Todas las categorías</option>

              {equiposDisponibles.map(equipo => (
                <option key={equipo.id} value={equipo.nombre}>
                  {equipo.nombre}
                </option>
              ))}
            </select>

            <select
              value={filtroEstado}
              onChange={e => setFiltroEstado(e.target.value)}
            >
              <option value="Todos">Todos los estados</option>
              <option value="Programado">Programados</option>
              <option value="Realizado">Realizados</option>
              <option value="Cancelado">Cancelados</option>
            </select>

          </div>

          <div className="training-list">
            {entrenamientosFiltrados.length > 0 ? (
              entrenamientosFiltrados.map(entrenamiento => {
                const categorias = obtenerCategorias(entrenamiento)

                return (
                  <article
                    className="training-item"
                    key={entrenamiento.id}
                  >
                    <div className="training-date-icon">
                      <i className="bi bi-calendar-event"></i>
                    </div>

                    <div className="training-information">
                      <div className="training-title-row">
                        <h4>
                          {categorias.length
                            ? categorias.join(' + ')
                            : 'Entrenamiento general'}
                        </h4>

                        <span className={`training-status ${
                          entrenamiento.estado === 'Realizado'
                            ? 'completed'
                            : entrenamiento.estado === 'Cancelado'
                              ? 'cancelled'
                              : 'scheduled'
                        }`}>
                          {entrenamiento.estado}
                        </span>
                      </div>

                      <p>
                        <i className="bi bi-calendar3"></i>
                        {formatearFecha(entrenamiento.fecha)}
                      </p>

                      <div className="training-details">
                        <span>
                          <i className="bi bi-clock"></i>
                          {entrenamiento.horaInicio || '--:--'} - {entrenamiento.horaFin || '--:--'}
                        </span>

                        <span>
                          <i className="bi bi-geo-alt"></i>
                          {entrenamiento.ubicacion || 'Sin ubicación'}
                        </span>

                        <span>
                          <i className="bi bi-trophy"></i>
                          {entrenamiento.temporada}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="training-view-button"
                      title="Consultar entrenamiento"
                      onClick={() => abrirSesion(entrenamiento)}
                    >
                      <i className="bi bi-chevron-right"></i>
                    </button>
                  </article>
                )
              })
            ) : (
              <div className="training-empty">
                <i className="bi bi-calendar-x"></i>
                <h4>No hay entrenamientos</h4>
                <p>
                  No se han encontrado sesiones con los filtros seleccionados.
                </p>
              </div>
            )}
          </div>

        </section>
      )}

      {/* =====================================
          MODAL CREAR ENTRENAMIENTO
      ===================================== */}

      {modalAbierto && (
        <div
          className="training-modal-overlay"
          onClick={cerrarModal}
        >
          <div
            className="training-modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="training-modal-header">
              <div>
                <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
                <h2>Nuevo entrenamiento</h2>
                <p>Completa la información de la sesión.</p>
              </div>

              <button
                type="button"
                className="training-modal-close"
                onClick={cerrarModal}
                aria-label="Cerrar formulario"
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <form onSubmit={guardarEntrenamiento}>
              <div className="training-form-content">

                <h3>Información general</h3>

                <div className="training-form-group">
                  <label>Temporada *</label>

                  <select
                    name="temporadaId"
                    value={formulario.temporadaId}
                    onChange={actualizarCampo}
                    required
                  >
                    <option value="">Selecciona una temporada</option>

                    {temporadasDisponibles.map(temporada => (
                      <option key={temporada.id} value={temporada.id}>
                        {temporada.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="training-form-group">
                  <label>Categorías participantes</label>

                  <small>
                    Selecciona las categorías que participarán.
                  </small>

                  <div className="training-category-selector">
                    {!formulario.temporadaId ? (
                      <p>Primero debes seleccionar una temporada.</p>
                    ) : equiposFiltrados.length > 0 ? (
                      equiposFiltrados.map(equipo => (
                        <label
                          key={equipo.id}
                          className="training-category-option"
                        >
                          <input
                            type="checkbox"
                            checked={formulario.equiposIds.includes(equipo.id)}
                            onChange={() => actualizarEquipos(equipo.id)}
                          />

                          <span>{equipo.nombre}</span>
                        </label>
                      ))
                    ) : (
                      <p>No hay categorías disponibles para esta temporada.</p>
                    )}
                  </div>

                  <small>
                    Puedes seleccionar varias categorías o dejarlo
                    sin seleccionar si es un entrenamiento general.
                  </small>
                </div>

                <div className="training-form-row">
                  <div className="training-form-group">
                    <label>Fecha *</label>

                    <input
                      type="date"
                      name="fecha"
                      value={formulario.fecha}
                      onChange={actualizarCampo}
                      required
                    />
                  </div>

                  <div className="training-form-group">
                    <label>Estado</label>

                    <select
                      name="estado"
                      value={formulario.estado}
                      onChange={actualizarCampo}
                    >
                      <option value="Programado">Programado</option>
                      <option value="Realizado">Realizado</option>
                      <option value="Cancelado">Cancelado</option>
                    </select>
                  </div>
                </div>

                <h3>Horario y ubicación</h3>

                <div className="training-form-row">
                  <div className="training-form-group">
                    <label>Hora de inicio</label>

                    <input
                      type="time"
                      name="horaInicio"
                      value={formulario.horaInicio}
                      onChange={actualizarCampo}
                    />
                  </div>

                  <div className="training-form-group">
                    <label>Hora de finalización</label>

                    <input
                      type="time"
                      name="horaFin"
                      value={formulario.horaFin}
                      onChange={actualizarCampo}
                    />
                  </div>
                </div>

                <div className="training-form-group">
                  <label>Pista / Instalación</label>

                  <input
                    type="text"
                    name="ubicacion"
                    placeholder="Ej. Polideportivo de Riaño"
                    value={formulario.ubicacion}
                    onChange={actualizarCampo}
                  />
                </div>

                <h3>Planificación</h3>

                <div className="training-form-group">
                  <label>Objetivos</label>

                  <textarea
                    name="objetivos"
                    placeholder="Describe los objetivos de la sesión..."
                    value={formulario.objetivos}
                    onChange={actualizarCampo}
                    rows="3"
                  />
                </div>

                <div className="training-form-group">
                  <label>Observaciones</label>

                  <textarea
                    name="observaciones"
                    placeholder="Añade cualquier observación..."
                    value={formulario.observaciones}
                    onChange={actualizarCampo}
                    rows="3"
                  />
                </div>

                {error && (
                  <div className="training-form-error">
                    <i className="bi bi-exclamation-circle"></i>
                    {error}
                  </div>
                )}

              </div>

              <div className="training-modal-footer">
                <button
                  type="button"
                  className="training-cancel-button"
                  onClick={cerrarModal}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="training-save-button"
                >
                  <i className="bi bi-check-lg"></i>
                  Guardar entrenamiento
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  )
}

export default Entrenamientos
