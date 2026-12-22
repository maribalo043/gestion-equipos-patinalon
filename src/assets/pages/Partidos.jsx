
import { useMemo, useState } from 'react'
import '../css/StylePartidos.css'

// ======================================================
// DATOS PROVISIONALES
// ======================================================

const equiposIniciales = [
  {
    id: 1,
    nombre: 'Benjamín',
    categoria: 'Benjamín',
    temporada: '2026/2027'
  },
  {
    id: 2,
    nombre: 'Infantil',
    categoria: 'Infantil',
    temporada: '2026/2027'
  }
]

// Jugadores provisionales.
// Posteriormente se conectarán con la gestión de jugadores.

const jugadoresIniciales = [
  { id: 1, equipoId: 1, nombre: 'Jugador 1', dorsal: 1, posicion: 'portero' },
  { id: 2, equipoId: 1, nombre: 'Jugador 2', dorsal: 2, posicion: 'campo' },
  { id: 3, equipoId: 1, nombre: 'Jugador 3', dorsal: 3, posicion: 'campo' },
  { id: 4, equipoId: 1, nombre: 'Jugador 4', dorsal: 4, posicion: 'campo' },
  { id: 5, equipoId: 1, nombre: 'Jugador 5', dorsal: 5, posicion: 'campo' },
  { id: 6, equipoId: 1, nombre: 'Jugador 6', dorsal: 6, posicion: 'campo' },
  { id: 7, equipoId: 1, nombre: 'Jugador 7', dorsal: 7, posicion: 'campo' },
  { id: 8, equipoId: 1, nombre: 'Jugador 8', dorsal: 8, posicion: 'campo' },
  { id: 9, equipoId: 1, nombre: 'Jugador 9', dorsal: 9, posicion: 'campo' },
  { id: 10, equipoId: 1, nombre: 'Jugador 10', dorsal: 10, posicion: 'campo' },
  { id: 11, equipoId: 1, nombre: 'Jugador 11', dorsal: 11, posicion: 'campo' },
  { id: 12, equipoId: 1, nombre: 'Jugador 12', dorsal: 12, posicion: 'portero' },

  { id: 13, equipoId: 2, nombre: 'Jugador 13', dorsal: 1, posicion: 'portero' },
  { id: 14, equipoId: 2, nombre: 'Jugador 14', dorsal: 2, posicion: 'campo' },
  { id: 15, equipoId: 2, nombre: 'Jugador 15', dorsal: 3, posicion: 'campo' },
  { id: 16, equipoId: 2, nombre: 'Jugador 16', dorsal: 4, posicion: 'campo' },
  { id: 17, equipoId: 2, nombre: 'Jugador 17', dorsal: 5, posicion: 'campo' },
  { id: 18, equipoId: 2, nombre: 'Jugador 18', dorsal: 6, posicion: 'campo' },
  { id: 19, equipoId: 2, nombre: 'Jugador 19', dorsal: 7, posicion: 'campo' },
  { id: 20, equipoId: 2, nombre: 'Jugador 20', dorsal: 8, posicion: 'campo' },
  { id: 21, equipoId: 2, nombre: 'Jugador 21', dorsal: 9, posicion: 'campo' },
  { id: 22, equipoId: 2, nombre: 'Jugador 22', dorsal: 10, posicion: 'campo' },
  { id: 23, equipoId: 2, nombre: 'Jugador 23', dorsal: 11, posicion: 'campo' },
  { id: 24, equipoId: 2, nombre: 'Jugador 24', dorsal: 12, posicion: 'portero' }
]

const criteriosEvaluacion = [
  'Compromiso',
  'Compañerismo',
  'Actitud',
  'Implicación',
  'Técnica individual',
  'Táctica',
  'Intensidad',
  'Toma de decisiones',
  'Disciplina'
]

const informesIniciales = {
  defensa: '',
  transicion: '',
  ataque: '',
  repliegue: ''
}

const informePostInicial = {
  analisis: '',
  positivo: '',
  mejorar: '',
  observaciones: ''
}

const partidosIniciales = [
  {
    id: 1,
    equipoId: 1,
    rival: 'Equipo Rival A',
    fecha: '2026-12-14',
    hora: '12:00',
    pista: 'Polideportivo de Riaño',
    localVisitante: 'local',
    golesFavor: 4,
    golesContra: 2,
    estado: 'Finalizado',
    prepartido: { ...informesIniciales },
    postpartido: { ...informePostInicial },
    convocados: [1, 2, 3, 4, 5, 6, 7, 8, 12],
    asistencia: {},
    evaluaciones: {}
  },
  {
    id: 2,
    equipoId: 1,
    rival: 'Equipo Rival B',
    fecha: '2026-12-07',
    hora: '11:00',
    pista: 'Pista visitante',
    localVisitante: 'visitante',
    golesFavor: 2,
    golesContra: 3,
    estado: 'Finalizado',
    prepartido: { ...informesIniciales },
    postpartido: { ...informePostInicial },
    convocados: [],
    asistencia: {},
    evaluaciones: {}
  },
  {
    id: 3,
    equipoId: 2,
    rival: 'Equipo Rival C',
    fecha: '2026-12-21',
    hora: '17:00',
    pista: 'Polideportivo de Riaño',
    localVisitante: 'local',
    golesFavor: null,
    golesContra: null,
    estado: 'Programado',
    prepartido: { ...informesIniciales },
    postpartido: { ...informePostInicial },
    convocados: [],
    asistencia: {},
    evaluaciones: {}
  }
]

// ======================================================
// COMPONENTE
// ======================================================

function Partidos() {
  const [equipos] = useState(equiposIniciales)
  const [jugadores] = useState(jugadoresIniciales)
  const [partidos, setPartidos] = useState(partidosIniciales)

  const [equipoSeleccionado, setEquipoSeleccionado] = useState(null)
  const [partidoId, setPartidoId] = useState(null)
  const [modalAbierto, setModalAbierto] = useState(false)

  const [pestana, setPestana] = useState('prepartido')

  const [nuevoPartido, setNuevoPartido] = useState({
    rival: '',
    fecha: '',
    hora: '',
    pista: '',
    localVisitante: 'local'
  })

  const [modoEdicion, setModoEdicion] = useState(false)

  const partidoSeleccionado = partidos.find(
    partido => partido.id === partidoId
  )

  const equipoActual = equipos.find(
    equipo => equipo.id === partidoSeleccionado?.equipoId
  )

  const jugadoresEquipo = useMemo(() => {
    return jugadores.filter(
      jugador => jugador.equipoId === partidoSeleccionado?.equipoId
    )
  }, [jugadores, partidoSeleccionado?.equipoId])

  const convocados = jugadoresEquipo.filter(
    jugador => partidoSeleccionado?.convocados?.includes(jugador.id)
  )

  const jugadoresCampo = convocados.filter(
    jugador => jugador.posicion === 'campo'
  )

  const porteros = convocados.filter(
    jugador => jugador.posicion === 'portero'
  )

  // ====================================================
  // ACTUALIZAR PARTIDO
  // ====================================================

  const actualizarPartido = (campo, valor) => {
    setPartidos(actuales =>
      actuales.map(partido =>
        partido.id === partidoId
          ? { ...partido, [campo]: valor }
          : partido
      )
    )
  }

  const actualizarObjetoPartido = (campo, propiedad, valor) => {
    setPartidos(actuales =>
      actuales.map(partido =>
        partido.id === partidoId
          ? {
              ...partido,
              [campo]: {
                ...partido[campo],
                [propiedad]: valor
              }
            }
          : partido
      )
    )
  }

  // ====================================================
  // CATEGORÍAS Y PARTIDOS
  // ====================================================

  const abrirCategoria = equipo => {
    setEquipoSeleccionado(equipo)
    setModalAbierto(true)
  }

  const abrirPartido = partido => {
    setPartidoId(partido.id)
    setModalAbierto(false)
    setPestana('prepartido')
  }

  const volverCategorias = () => {
    setPartidoId(null)
    setEquipoSeleccionado(null)
  }

  const obtenerPartidosEquipo = equipoId => {
    return partidos
      .filter(partido => partido.equipoId === equipoId)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
  }

  // ====================================================
  // CREAR Y EDITAR PARTIDOS
  // ====================================================

  const abrirNuevoPartido = () => {
    setNuevoPartido({
      rival: '',
      fecha: '',
      hora: '',
      pista: '',
      localVisitante: 'local'
    })

    setModoEdicion(false)
    setPartidoId(null)
    setModalAbierto(false)
    setMostrarFormulario(true)
  }

  const [mostrarFormulario, setMostrarFormulario] = useState(false)

  const guardarPartido = () => {
    if (
      !nuevoPartido.rival.trim() ||
      !nuevoPartido.fecha ||
      !equipoSeleccionado
    ) {
      alert('Completa el rival y la fecha del partido.')
      return
    }

    if (modoEdicion && partidoId !== null) {
      setPartidos(actuales =>
        actuales.map(partido =>
          partido.id === partidoId
            ? { ...partido, ...nuevoPartido }
            : partido
        )
      )

      setMostrarFormulario(false)
      return
    }

    const partido = {
      id: Date.now(),
      equipoId: equipoSeleccionado.id,
      ...nuevoPartido,
      golesFavor: null,
      golesContra: null,
      estado: 'Programado',
      prepartido: { ...informesIniciales },
      postpartido: { ...informePostInicial },
      convocados: [],
      asistencia: {},
      evaluaciones: {}
    }

    setPartidos(actuales => [...actuales, partido])
    setMostrarFormulario(false)
  }

  const editarPartido = () => {
    setNuevoPartido({
      rival: partidoSeleccionado.rival,
      fecha: partidoSeleccionado.fecha,
      hora: partidoSeleccionado.hora || '',
      pista: partidoSeleccionado.pista || '',
      localVisitante: partidoSeleccionado.localVisitante
    })

    setEquipoSeleccionado(equipoActual)
    setModoEdicion(true)
    setMostrarFormulario(true)
  }

  // ====================================================
  // CONVOCATORIA
  // ====================================================

  const alternarConvocado = jugador => {
    const actuales = partidoSeleccionado.convocados || []
    const estaConvocado = actuales.includes(jugador.id)

    if (estaConvocado) {
      actualizarPartido(
        'convocados',
        actuales.filter(id => id !== jugador.id)
      )
      return
    }

    const limite =
      jugador.posicion === 'portero' ? 2 : 8

    const total = actuales.filter(id => {
      const seleccionado = jugadoresEquipo.find(j => j.id === id)
      return seleccionado?.posicion === jugador.posicion
    }).length

    if (total >= limite) {
      alert(
        jugador.posicion === 'portero'
          ? 'La convocatoria admite un máximo de 2 porteros.'
          : 'La convocatoria admite un máximo de 8 jugadores de campo.'
      )
      return
    }

    actualizarPartido('convocados', [...actuales, jugador.id])
  }

  // ====================================================
  // ASISTENCIA
  // ====================================================

  const cambiarAsistencia = (jugadorId, estado) => {
    actualizarObjetoPartido(
      'asistencia',
      jugadorId,
      estado
    )
  }

  // ====================================================
  // EVALUACIONES
  // ====================================================

  const cambiarEvaluacion = (jugadorId, criterio, nota) => {
    const evaluaciones = {
      ...(partidoSeleccionado.evaluaciones || {}),
      [jugadorId]: {
        ...(partidoSeleccionado.evaluaciones?.[jugadorId] || {}),
        [criterio]: nota
      }
    }

    actualizarPartido('evaluaciones', evaluaciones)
  }

  const obtenerMedia = jugadorId => {
    const notas = Object.values(
      partidoSeleccionado.evaluaciones?.[jugadorId] || {}
    ).filter(nota => typeof nota === 'number')

    if (!notas.length) return '--'

    return (
      notas.reduce((total, nota) => total + nota, 0) /
      notas.length
    ).toFixed(2)
  }

  // ====================================================
  // DETALLE DEL PARTIDO
  // ====================================================

  if (partidoSeleccionado) {
    const partido = partidoSeleccionado

    const resultadoDisponible =
      partido.golesFavor !== null &&
      partido.golesContra !== null

    return (
      <div className="matches-page">

        <button
          type="button"
          className="match-back-button"
          onClick={volverCategorias}
        >
          <i className="bi bi-arrow-left"></i>
          Volver a categorías
        </button>

        {/* CABECERA */}

        <div className="match-detail-header">

          <div className="match-detail-competition">
            <span className="page-eyebrow">
              INFORME DEL PARTIDO
            </span>

            <span className="match-detail-status">
              {partido.estado}
            </span>

            <button
              type="button"
              className="match-edit-button"
              onClick={editarPartido}
            >
              <i className="bi bi-pencil"></i>
              Editar partido
            </button>
          </div>

          <div className="match-scoreboard">

            <div className="match-team">
              <div className="match-team-badge">
                <i className="bi bi-shield-check"></i>
              </div>

              <h3>{equipoActual?.nombre}</h3>
              <small>CD Patinalon</small>
            </div>

            <div className="match-score">
              {resultadoDisponible ? (
                <strong>
                  {partido.golesFavor}
                  <span>:</span>
                  {partido.golesContra}
                </strong>
              ) : (
                <strong className="match-vs">VS</strong>
              )}

              <small>
                {resultadoDisponible
                  ? 'Resultado final'
                  : 'Partido pendiente'}
              </small>
            </div>

            <div className="match-team">
              <div className="match-team-badge rival">
                <i className="bi bi-shield"></i>
              </div>

              <h3>{partido.rival}</h3>
              <small>Equipo rival</small>
            </div>

          </div>
        </div>

        {/* INFORMACIÓN GENERAL */}

        <div className="match-information-card">

          <div className="match-section-heading">
            <h3>
              <i className="bi bi-info-circle"></i>
              Información del encuentro
            </h3>
          </div>

          <div className="match-information-grid">

            <div className="match-information-item">
              <i className="bi bi-calendar3"></i>
              <div>
                <small>Fecha</small>
                <strong>{partido.fecha}</strong>
              </div>
            </div>

            <div className="match-information-item">
              <i className="bi bi-clock"></i>
              <div>
                <small>Hora</small>
                <strong>{partido.hora || '--:--'}</strong>
              </div>
            </div>

            <div className="match-information-item">
              <i className="bi bi-geo-alt"></i>
              <div>
                <small>Pista</small>
                <strong>{partido.pista || 'Sin especificar'}</strong>
              </div>
            </div>

            <div className="match-information-item">
              <i className="bi bi-house"></i>
              <div>
                <small>Condición</small>
                <strong>
                  {partido.localVisitante === 'local'
                    ? 'Local'
                    : 'Visitante'}
                </strong>
              </div>
            </div>

          </div>
        </div>

        {/* NAVEGACIÓN DE APARTADOS */}

        <div className="match-tabs">

          {[
            { id: 'prepartido', label: 'Prepartido', icon: 'bi-journal-text' },
            { id: 'convocatoria', label: 'Convocatoria', icon: 'bi-people' },
            { id: 'asistencia', label: 'Asistencia', icon: 'bi-check2-square' },
            { id: 'evaluacion', label: 'Evaluación', icon: 'bi-star' },
            { id: 'postpartido', label: 'Postpartido', icon: 'bi-clipboard-data' }
          ].map(tab => (
            <button
              type="button"
              key={tab.id}
              className={pestana === tab.id ? 'active' : ''}
              onClick={() => setPestana(tab.id)}
            >
              <i className={`bi ${tab.icon}`}></i>
              {tab.label}
            </button>
          ))}

        </div>

        {/* =================================================
            PREPARTIDO
        ================================================= */}

        {pestana === 'prepartido' && (

          <div className="match-information-card">

            <div className="match-section-heading">
              <h3>
                <i className="bi bi-journal-text"></i>
                Informe prepartido
              </h3>

              <span className="match-section-description">
                Planificación táctica del encuentro
              </span>
            </div>

            <div className="match-report-grid">

              {[
                {
                  id: 'defensa',
                  title: 'Defensa',
                  icon: 'bi-shield-check',
                  description: 'Organización y comportamiento defensivo.'
                },
                {
                  id: 'transicion',
                  title: 'Transición',
                  icon: 'bi-arrow-left-right',
                  description: 'Transición ofensiva y defensiva.'
                },
                {
                  id: 'ataque',
                  title: 'Ataque',
                  icon: 'bi-lightning',
                  description: 'Organización y planteamiento ofensivo.'
                },
                {
                  id: 'repliegue',
                  title: 'Repliegue',
                  icon: 'bi-arrow-counterclockwise',
                  description: 'Recuperación de posiciones defensivas.'
                }
              ].map(apartado => (
                <div className="match-report-field" key={apartado.id}>

                  <label>
                    <i className={`bi ${apartado.icon}`}></i>
                    {apartado.title}
                  </label>

                  <small>{apartado.description}</small>

                  <textarea
                    value={partido.prepartido?.[apartado.id] || ''}
                    onChange={e =>
                      actualizarObjetoPartido(
                        'prepartido',
                        apartado.id,
                        e.target.value
                      )
                    }
                    placeholder={`Escribe el planteamiento de ${apartado.title.toLowerCase()}...`}
                    rows="5"
                  />

                </div>
              ))}

            </div>
          </div>
        )}

        {/* =================================================
            CONVOCATORIA
        ================================================= */}

        {pestana === 'convocatoria' && (

          <div className="match-information-card">

            <div className="match-section-heading">
              <h3>
                <i className="bi bi-people"></i>
                Convocatoria
              </h3>
            </div>

            <div className="match-callup-summary">

              <div>
                <strong>{jugadoresCampo.length}/8</strong>
                <span>Jugadores de campo</span>
              </div>

              <div>
                <strong>{porteros.length}/2</strong>
                <span>Porteros</span>
              </div>

              <div>
                <strong>{convocados.length}/10</strong>
                <span>Total convocados</span>
              </div>

            </div>

            <div className="match-roster-section">

              <h4>Jugadores de campo</h4>

              <div className="match-roster-grid">

                {jugadoresEquipo
                  .filter(j => j.posicion === 'campo')
                  .map(jugador => {

                    const seleccionado =
                      partido.convocados.includes(jugador.id)

                    return (
                      <button
                        type="button"
                        key={jugador.id}
                        className={`match-roster-player ${seleccionado ? 'selected' : ''}`}
                        onClick={() => alternarConvocado(jugador)}
                      >

                        <span className="match-roster-number">
                          {jugador.dorsal}
                        </span>

                        <span className="match-roster-name">
                          {jugador.nombre}
                        </span>

                        <i className={`bi ${seleccionado ? 'bi-check-circle-fill' : 'bi-circle'}`}></i>

                      </button>
                    )
                  })}

              </div>
            </div>

            <div className="match-roster-section">

              <h4>Porteros</h4>

              <div className="match-roster-grid">

                {jugadoresEquipo
                  .filter(j => j.posicion === 'portero')
                  .map(jugador => {

                    const seleccionado =
                      partido.convocados.includes(jugador.id)

                    return (
                      <button
                        type="button"
                        key={jugador.id}
                        className={`match-roster-player ${seleccionado ? 'selected' : ''}`}
                        onClick={() => alternarConvocado(jugador)}
                      >

                        <span className="match-roster-number">
                          {jugador.dorsal}
                        </span>

                        <span className="match-roster-name">
                          {jugador.nombre}
                        </span>

                        <i className={`bi ${seleccionado ? 'bi-check-circle-fill' : 'bi-circle'}`}></i>

                      </button>
                    )
                  })}

              </div>
            </div>

          </div>
        )}

        {/* =================================================
            ASISTENCIA
        ================================================= */}

        {pestana === 'asistencia' && (

          <div className="match-information-card">

            <div className="match-section-heading">
              <h3>
                <i className="bi bi-check2-square"></i>
                Control de asistencia
              </h3>
            </div>

            {convocados.length === 0 ? (
              <p className="match-placeholder">
                Primero debes seleccionar los jugadores convocados.
              </p>
            ) : (

              <div className="match-attendance-list">

                {convocados.map(jugador => {

                  const estado =
                    partido.asistencia?.[jugador.id] || 'pendiente'

                  return (
                    <div className="match-attendance-item" key={jugador.id}>

                      <div className="match-attendance-player">
                        <span>{jugador.dorsal}</span>

                        <strong>{jugador.nombre}</strong>

                        <small>
                          {jugador.posicion === 'portero'
                            ? 'Portero'
                            : 'Jugador de campo'}
                        </small>
                      </div>

                      <div className="match-attendance-actions">

                        {[
                          { id: 'asiste', label: 'Asiste', icon: 'bi-check-circle' },
                          { id: 'no_asiste', label: 'No asiste', icon: 'bi-x-circle' },
                          { id: 'pendiente', label: 'Pendiente', icon: 'bi-clock' }
                        ].map(opcion => (
                          <button
                            type="button"
                            key={opcion.id}
                            className={estado === opcion.id ? `active ${opcion.id}` : ''}
                            onClick={() =>
                              cambiarAsistencia(jugador.id, opcion.id)
                            }
                          >
                            <i className={`bi ${opcion.icon}`}></i>
                            {opcion.label}
                          </button>
                        ))}

                      </div>

                    </div>
                  )
                })}

              </div>
            )}

          </div>
        )}

        {/* =================================================
            EVALUACIÓN
        ================================================= */}

        {pestana === 'evaluacion' && (

          <div className="match-information-card">

            <div className="match-section-heading">
              <h3>
                <i className="bi bi-star"></i>
                Evaluación individual
              </h3>

              <span className="match-section-description">
                Puntuación de 1 a 5
              </span>
            </div>

            {convocados.length === 0 ? (
              <p className="match-placeholder">
                Primero debes seleccionar los jugadores convocados.
              </p>
            ) : (

              <div className="match-evaluations">

                {convocados.map(jugador => (

                  <div className="match-evaluation-player" key={jugador.id}>

                    <div className="match-evaluation-header">

                      <div>
                        <span className="match-roster-number">
                          {jugador.dorsal}
                        </span>

                        <strong>{jugador.nombre}</strong>
                      </div>

                      <div className="match-evaluation-average">
                        <small>Media</small>
                        <strong>{obtenerMedia(jugador.id)}</strong>
                      </div>

                    </div>

                    <div className="match-evaluation-criteria">

                      {criteriosEvaluacion.map(criterio => {

                        const nota =
                          partido.evaluaciones?.[jugador.id]?.[criterio] || 0

                        return (
                          <div
                            className="match-evaluation-criterion"
                            key={criterio}
                          >

                            <span>{criterio}</span>

                            <div className="match-rating-buttons">

                              {[1, 2, 3, 4, 5].map(valor => (

                                <button
                                  type="button"
                                  key={valor}
                                  className={nota === valor ? 'active' : ''}
                                  onClick={() =>
                                    cambiarEvaluacion(
                                      jugador.id,
                                      criterio,
                                      valor
                                    )
                                  }
                                >
                                  {valor}
                                </button>

                              ))}

                            </div>

                          </div>
                        )
                      })}

                    </div>

                  </div>
                ))}

              </div>
            )}

          </div>
        )}

        {/* =================================================
            POSTPARTIDO
        ================================================= */}

        {pestana === 'postpartido' && (

          <div className="match-information-card">

            <div className="match-section-heading">
              <h3>
                <i className="bi bi-clipboard-data"></i>
                Informe postpartido
              </h3>
            </div>

            <div className="match-post-report">

              {[
                {
                  id: 'analisis',
                  title: 'Análisis general',
                  description: 'Valoración global del encuentro.'
                },
                {
                  id: 'positivo',
                  title: 'Aspectos positivos',
                  description: 'Qué hemos hecho bien durante el partido.'
                },
                {
                  id: 'mejorar',
                  title: 'Aspectos a mejorar',
                  description: 'Qué debemos trabajar en los próximos entrenamientos.'
                },
                {
                  id: 'observaciones',
                  title: 'Observaciones adicionales',
                  description: 'Cualquier otra información relevante.'
                }
              ].map(apartado => (

                <div className="match-report-field" key={apartado.id}>

                  <label>{apartado.title}</label>

                  <small>{apartado.description}</small>

                  <textarea
                    rows="5"
                    value={partido.postpartido?.[apartado.id] || ''}
                    onChange={e =>
                      actualizarObjetoPartido(
                        'postpartido',
                        apartado.id,
                        e.target.value
                      )
                    }
                    placeholder={`Escribe aquí ${apartado.title.toLowerCase()}...`}
                  />

                </div>

              ))}

            </div>

            <div className="match-post-score">

              <h4>Resultado del encuentro</h4>

              <div className="match-result-inputs">

                <div>
                  <label>Goles CD Patinalon</label>
                  <input
                    type="number"
                    min="0"
                    value={partido.golesFavor ?? ''}
                    onChange={e =>
                      actualizarPartido(
                        'golesFavor',
                        e.target.value === '' ? null : Number(e.target.value)
                      )
                    }
                  />
                </div>

                <strong>:</strong>

                <div>
                  <label>Goles rival</label>
                  <input
                    type="number"
                    min="0"
                    value={partido.golesContra ?? ''}
                    onChange={e =>
                      actualizarPartido(
                        'golesContra',
                        e.target.value === '' ? null : Number(e.target.value)
                      )
                    }
                  />
                </div>

              </div>

              <button
                type="button"
                className="match-finish-button"
                onClick={() =>
                  actualizarPartido(
                    'estado',
                    'Finalizado'
                  )
                }
              >
                <i className="bi bi-check-circle"></i>
                Marcar partido como finalizado
              </button>

            </div>

          </div>
        )}

        {/* FORMULARIO EDICIÓN */}

        {mostrarFormulario && (
          <div className="training-modal-overlay">

            <div className="training-modal">

              <div className="training-modal-header">
                <div>
                  <span className="page-eyebrow">
                    GESTIÓN DE PARTIDOS
                  </span>

                  <h2>Editar partido</h2>
                </div>

                <button
                  type="button"
                  className="training-modal-close"
                  onClick={() => setMostrarFormulario(false)}
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>

              <div className="training-form-content training-match-form">

                <label>Rival</label>
                <input
                  value={nuevoPartido.rival}
                  onChange={e =>
                    setNuevoPartido({
                      ...nuevoPartido,
                      rival: e.target.value
                    })
                  }
                />

                <label>Fecha</label>
                <input
                  type="date"
                  value={nuevoPartido.fecha}
                  onChange={e =>
                    setNuevoPartido({
                      ...nuevoPartido,
                      fecha: e.target.value
                    })
                  }
                />

                <label>Hora</label>
                <input
                  type="time"
                  value={nuevoPartido.hora}
                  onChange={e =>
                    setNuevoPartido({
                      ...nuevoPartido,
                      hora: e.target.value
                    })
                  }
                />

                <label>Pista</label>
                <input
                  value={nuevoPartido.pista}
                  onChange={e =>
                    setNuevoPartido({
                      ...nuevoPartido,
                      pista: e.target.value
                    })
                  }
                />

                <label>Condición</label>
                <select
                  value={nuevoPartido.localVisitante}
                  onChange={e =>
                    setNuevoPartido({
                      ...nuevoPartido,
                      localVisitante: e.target.value
                    })
                  }
                >
                  <option value="local">Local</option>
                  <option value="visitante">Visitante</option>
                </select>

                <div className="match-form-actions">
                  <button
                    type="button"
                    className="match-cancel-button"
                    onClick={() => setMostrarFormulario(false)}
                  >
                    Cancelar
                  </button>

                  <button
                    type="button"
                    className="match-save-button"
                    onClick={guardarPartido}
                  >
                    Guardar cambios
                  </button>
                </div>

              </div>

            </div>
          </div>
        )}

      </div>
    )
  }

  // ====================================================
  // PANTALLA PRINCIPAL
  // ====================================================

  return (
    <div className="matches-page">

      <div className="trainings-heading">

        <div>
          <span className="page-eyebrow">
            GESTIÓN DEPORTIVA
          </span>

          <h2>Partidos</h2>

          <p>Consulta y gestiona los partidos de tus equipos.</p>
        </div>

      </div>

      <div className="teams-grid">

        {equipos.map(equipo => {

          const partidosEquipo = obtenerPartidosEquipo(equipo.id)

          return (
            <button
              type="button"
              className="match-team-card"
              key={equipo.id}
              onClick={() => abrirCategoria(equipo)}
            >

              <div className="team-card-icon">
                <i className="bi bi-trophy"></i>
              </div>

              <h3>{equipo.nombre}</h3>

              <p>Temporada {equipo.temporada}</p>

              <strong>{partidosEquipo.length} partidos</strong>

              <span>Consultar partidos →</span>

            </button>
          )
        })}

      </div>

      {/* LISTADO DE PARTIDOS */}

      {modalAbierto && equipoSeleccionado && (

        <div
          className="training-modal-overlay"
          onClick={() => setModalAbierto(false)}
        >

          <div
            className="training-modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="training-modal-header">

              <div>
                <span className="page-eyebrow">
                  PARTIDOS DE LA CATEGORÍA
                </span>

                <h2>{equipoSeleccionado.nombre}</h2>

                <p>Temporada {equipoSeleccionado.temporada}</p>
              </div>

              <button
                type="button"
                className="training-modal-close"
                onClick={() => setModalAbierto(false)}
              >
                <i className="bi bi-x-lg"></i>
              </button>

            </div>

            <div className="training-form-content">

              <button
                type="button"
                className="match-save-button match-create-button"
                onClick={abrirNuevoPartido}
              >
                <i className="bi bi-plus-lg"></i>
                Crear partido
              </button>

              {obtenerPartidosEquipo(equipoSeleccionado.id).map(partido => (

                <button
                  type="button"
                  className="match-list-item"
                  key={partido.id}
                  onClick={() => abrirPartido(partido)}
                >

                  <div>
                    <strong>{partido.rival}</strong>

                    <small>
                      {partido.fecha} · {partido.hora}
                    </small>
                  </div>

                  <span>{partido.estado}</span>

                  <i className="bi bi-chevron-right"></i>

                </button>

              ))}

            </div>

          </div>

        </div>
      )}

      {/* FORMULARIO NUEVO PARTIDO */}

      {mostrarFormulario && !partidoSeleccionado && (

        <div className="training-modal-overlay">

          <div className="training-modal">

            <div className="training-modal-header">

              <div>
                <span className="page-eyebrow">
                  GESTIÓN DE PARTIDOS
                </span>

                <h2>Nuevo partido</h2>
                <p>{equipoSeleccionado?.nombre}</p>
              </div>

              <button
                type="button"
                className="training-modal-close"
                onClick={() => setMostrarFormulario(false)}
              >
                <i className="bi bi-x-lg"></i>
              </button>

            </div>

            <div className="training-form-content">

              <label>Rival</label>
              <input
                value={nuevoPartido.rival}
                onChange={e =>
                  setNuevoPartido({
                    ...nuevoPartido,
                    rival: e.target.value
                  })
                }
                placeholder="Nombre del equipo rival"
              />

              <label>Fecha</label>
              <input
                type="date"
                value={nuevoPartido.fecha}
                onChange={e =>
                  setNuevoPartido({
                    ...nuevoPartido,
                    fecha: e.target.value
                  })
                }
              />

              <label>Hora</label>
              <input
                type="time"
                value={nuevoPartido.hora}
                onChange={e =>
                  setNuevoPartido({
                    ...nuevoPartido,
                    hora: e.target.value
                  })
                }
              />

              <label>Pista</label>
              <input
                value={nuevoPartido.pista}
                onChange={e =>
                  setNuevoPartido({
                    ...nuevoPartido,
                    pista: e.target.value
                  })
                }
                placeholder="Lugar del encuentro"
              />

              <label>Condición</label>
              <select
                value={nuevoPartido.localVisitante}
                onChange={e =>
                  setNuevoPartido({
                    ...nuevoPartido,
                    localVisitante: e.target.value
                  })
                }
              >
                <option value="local">Local</option>
                <option value="visitante">Visitante</option>
              </select>

              <div className="match-form-actions">

                <button
                  type="button"
                  className="match-cancel-button"
                  onClick={() => setMostrarFormulario(false)}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="match-save-button"
                  onClick={guardarPartido}
                >
                  Crear partido
                </button>

              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  )
}

export default Partidos
