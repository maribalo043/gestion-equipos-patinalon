
import { useMemo, useState } from 'react'
import FichaJugador from './FichaJugador'

// ======================================================
// DATOS PROVISIONALES
// ======================================================

const equiposIniciales = [
  {
    id: 1,
    nombre: 'Benjamín',
    categoria: 'Benjamín',
    temporada: '2026/2027',
    observaciones: '',
  },
  {
    id: 2,
    nombre: 'Infantil',
    categoria: 'Infantil',
    temporada: '2026/2027',
    observaciones: '',
  },
]

// Las personas se guardan una sola vez.
// Sus distintas inscripciones se gestionan por separado.

const personasIniciales = [
  { id: 1, nombre: 'Jugador Benjamín 1' },
  { id: 2, nombre: 'Jugador Benjamín 2' },
  { id: 3, nombre: 'Jugador Benjamín 3' },
  { id: 4, nombre: 'Jugador Benjamín 4' },
  { id: 5, nombre: 'Jugador Infantil 1' },
  { id: 6, nombre: 'Jugador Infantil 2' },
  { id: 7, nombre: 'Jugador Infantil 3' },
  { id: 8, nombre: 'Jugador Infantil 4' },
]

// Cada inscripción representa la participación de una persona
// en un equipo concreto durante una temporada.

const inscripcionesIniciales = [
  { id: 1, personaId: 1, equipoId: 1, dorsal: 4, posicion: 'Jugador de campo', estado: 'Activo', tipo: 'Principal', observaciones: '' },
  { id: 2, personaId: 2, equipoId: 1, dorsal: 7, posicion: 'Jugador de campo', estado: 'Activo', tipo: 'Principal', observaciones: '' },
  { id: 3, personaId: 3, equipoId: 1, dorsal: 10, posicion: 'Portero', estado: 'Activo', tipo: 'Principal', observaciones: '' },
  { id: 4, personaId: 4, equipoId: 1, dorsal: 12, posicion: 'Jugador de campo', estado: 'Activo', tipo: 'Principal', observaciones: '' },

  { id: 5, personaId: 5, equipoId: 2, dorsal: 3, posicion: 'Jugador de campo', estado: 'Activo', tipo: 'Principal', observaciones: '' },
  { id: 6, personaId: 6, equipoId: 2, dorsal: 6, posicion: 'Portero', estado: 'Activo', tipo: 'Principal', observaciones: '' },
  { id: 7, personaId: 7, equipoId: 2, dorsal: 9, posicion: 'Jugador de campo', estado: 'Activo', tipo: 'Principal', observaciones: '' },
  { id: 8, personaId: 8, equipoId: 2, dorsal: 11, posicion: 'Jugador de campo', estado: 'Activo', tipo: 'Principal', observaciones: '' },

  // Ejemplo: el primer jugador también dobla en Infantil.
  { id: 9, personaId: 1, equipoId: 2, dorsal: 14, posicion: 'Jugador de campo', estado: 'Activo', tipo: 'Dobla', observaciones: 'Participa también con Infantil.' },
]

const categoriasDisponibles = [
  'Escuela',
  'Prebenjamín',
  'Benjamín',
  'Alevín',
  'Infantil',
  'Juvenil',
  'Senior',
  'Otra',
]

const posicionesDisponibles = [
  'Jugador de campo',
  'Portero',
]

const formularioEquipoInicial = {
  nombre: '',
  categoria: '',
  temporada: '2026/2027',
  observaciones: '',
}

const formularioJugadorInicial = {
  personaId: '',
  nombre: '',
  dorsal: '',
  posicion: 'Jugador de campo',
  estado: 'Activo',
  tipo: 'Principal',
  observaciones: '',
}

// ======================================================
// COMPONENTE
// ======================================================

function Equipos() {
  const [equipos, setEquipos] = useState(equiposIniciales)
  const [personas, setPersonas] = useState(personasIniciales)
  const [inscripciones, setInscripciones] = useState(inscripcionesIniciales)
  const [jugadorSeleccionado, setJugadorSeleccionado] = useState(null)

  const [equipoSeleccionado, setEquipoSeleccionado] = useState(null)

  const [busqueda, setBusqueda] = useState('')
  const [filtroTemporada, setFiltroTemporada] = useState('Todas')

  const [modalEquipoAbierto, setModalEquipoAbierto] = useState(false)
  const [equipoEditando, setEquipoEditando] = useState(null)
  const [formularioEquipo, setFormularioEquipo] = useState(formularioEquipoInicial)
  const [errorEquipo, setErrorEquipo] = useState('')

  const [modalJugadorAbierto, setModalJugadorAbierto] = useState(false)
  const [inscripcionEditando, setInscripcionEditando] = useState(null)
  const [modoJugador, setModoJugador] = useState('nuevo')
  const [formularioJugador, setFormularioJugador] = useState(formularioJugadorInicial)
  const [errorJugador, setErrorJugador] = useState('')

  // ======================================================
  // TEMPORADAS Y EQUIPOS
  // ======================================================

  const temporadas = useMemo(() => {
    return [...new Set(equipos.map(equipo => equipo.temporada))]
      .sort((a, b) => b.localeCompare(a))
  }, [equipos])

  const equiposFiltrados = useMemo(() => {
    return equipos
      .filter(equipo => {
        const texto = busqueda.toLowerCase()

        const coincideBusqueda =
          equipo.nombre.toLowerCase().includes(texto) ||
          equipo.categoria.toLowerCase().includes(texto)

        const coincideTemporada =
          filtroTemporada === 'Todas' ||
          equipo.temporada === filtroTemporada

        return coincideBusqueda && coincideTemporada
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  }, [equipos, busqueda, filtroTemporada])

  // ======================================================
  // INSCRIPCIONES DEL EQUIPO SELECCIONADO
  // ======================================================

  const inscripcionesDelEquipo = useMemo(() => {
    if (!equipoSeleccionado) return []

    return inscripciones
      .filter(inscripcion => inscripcion.equipoId === equipoSeleccionado.id)
      .map(inscripcion => {
        const persona = personas.find(
          p => p.id === inscripcion.personaId
        )

        return {
          ...inscripcion,
          nombre: persona?.nombre || 'Jugador desconocido',
        }
      })
      .sort((a, b) => {
        const dorsalA = a.dorsal ?? 999
        const dorsalB = b.dorsal ?? 999

        return dorsalA - dorsalB
      })
  }, [inscripciones, personas, equipoSeleccionado])

  const jugadoresActivos = inscripcionesDelEquipo.filter(
    inscripcion => inscripcion.estado === 'Activo'
  ).length

  const jugadoresPrincipales = inscripcionesDelEquipo.filter(
    inscripcion => inscripcion.tipo === 'Principal'
  ).length

  const jugadoresQueDoban = inscripcionesDelEquipo.filter(
    inscripcion => inscripcion.tipo === 'Dobla'
  ).length

  // ======================================================
  // ESTADÍSTICAS GENERALES
  // ======================================================

  const totalEquipos = equipos.length

  const temporadaActual = '2026/2027'

  const equiposTemporadaActual = equipos.filter(
    equipo => equipo.temporada === temporadaActual
  ).length

  const categoriasRegistradas = new Set(
    equipos.map(equipo => equipo.categoria)
  ).size

  const totalPersonas = personas.length

  // ======================================================
  // FORMULARIO DE EQUIPOS
  // ======================================================

  const actualizarCampoEquipo = e => {
    const { name, value } = e.target

    setFormularioEquipo(prev => ({
      ...prev,
      [name]: value,
    }))

    setErrorEquipo('')
  }

  const abrirModalEquipo = () => {
    setEquipoEditando(null)
    setFormularioEquipo({ ...formularioEquipoInicial })
    setErrorEquipo('')
    setModalEquipoAbierto(true)
  }

  const abrirEdicionEquipo = equipo => {
    setEquipoEditando(equipo)

    setFormularioEquipo({
      nombre: equipo.nombre,
      categoria: equipo.categoria,
      temporada: equipo.temporada,
      observaciones: equipo.observaciones || '',
    })

    setErrorEquipo('')
    setModalEquipoAbierto(true)
  }

  const cerrarModalEquipo = () => {
    setModalEquipoAbierto(false)
    setEquipoEditando(null)
    setFormularioEquipo({ ...formularioEquipoInicial })
    setErrorEquipo('')
  }

  const guardarEquipo = e => {
    e.preventDefault()

    const nombre = formularioEquipo.nombre.trim()
    const temporada = formularioEquipo.temporada.trim()

    if (!nombre) {
      setErrorEquipo('Debes introducir el nombre del equipo.')
      return
    }

    if (!formularioEquipo.categoria) {
      setErrorEquipo('Debes seleccionar una categoría.')
      return
    }

    if (!/^\d{4}\/\d{4}$/.test(temporada)) {
      setErrorEquipo('Introduce una temporada válida. Ejemplo: 2026/2027.')
      return
    }

    const [inicio, fin] = temporada.split('/').map(Number)

    if (fin !== inicio + 1) {
      setErrorEquipo('La temporada debe tener dos años consecutivos.')
      return
    }

    const nombreDuplicado = equipos.some(equipo =>
      equipo.id !== equipoEditando?.id &&
      equipo.nombre.toLowerCase() === nombre.toLowerCase() &&
      equipo.temporada === temporada
    )

    if (nombreDuplicado) {
      setErrorEquipo('Ya existe un equipo con ese nombre en esta temporada.')
      return
    }

    const datosEquipo = {
      nombre,
      categoria: formularioEquipo.categoria,
      temporada,
      observaciones: formularioEquipo.observaciones.trim(),
    }

    if (equipoEditando) {
      setEquipos(prev =>
        prev.map(equipo =>
          equipo.id === equipoEditando.id
            ? { ...equipo, ...datosEquipo }
            : equipo
        )
      )

      setEquipoSeleccionado(prev =>
        prev?.id === equipoEditando.id
          ? { ...prev, ...datosEquipo }
          : prev
      )
    } else {
      setEquipos(prev => [
        ...prev,
        {
          id: Date.now(),
          ...datosEquipo,
        },
      ])
    }

    cerrarModalEquipo()
  }

  // ======================================================
  // ELIMINAR EQUIPO
  // ======================================================

  const eliminarEquipo = equipo => {
    const confirmar = window.confirm(
      `¿Quieres eliminar el equipo ${equipo.nombre} de la temporada ${equipo.temporada}? Se eliminarán las inscripciones de sus jugadores en este equipo, pero no sus personas ni sus otras inscripciones.`
    )

    if (!confirmar) return

    setEquipos(prev =>
      prev.filter(item => item.id !== equipo.id)
    )

    setInscripciones(prev =>
      prev.filter(inscripcion => inscripcion.equipoId !== equipo.id)
    )

    if (equipoSeleccionado?.id === equipo.id) {
      setEquipoSeleccionado(null)
    }
  }

  // ======================================================
  // FORMULARIO DE JUGADORES
  // ======================================================

  const actualizarCampoJugador = e => {
    const { name, value } = e.target

    setFormularioJugador(prev => ({
      ...prev,
      [name]: value,
    }))

    setErrorJugador('')
  }

  const abrirModalJugador = () => {
    setInscripcionEditando(null)
    setModoJugador('nuevo')

    setFormularioJugador({
      ...formularioJugadorInicial,
      tipo: inscripciones.some(inscripcion => {
        const equipo = equipos.find(e => e.id === inscripcion.equipoId)

        return (
          equipo?.temporada === equipoSeleccionado?.temporada &&
          inscripcion.personaId === Number(formularioJugador.personaId) &&
          inscripcion.tipo === 'Principal'
        )
      })
        ? 'Dobla'
        : 'Principal',
    })

    setErrorJugador('')
    setModalJugadorAbierto(true)
  }

  const abrirEdicionJugador = inscripcion => {
    setInscripcionEditando(inscripcion)
    setModoJugador('existente')

    setFormularioJugador({
      personaId: String(inscripcion.personaId),
      nombre: inscripcion.nombre,
      dorsal: inscripcion.dorsal ?? '',
      posicion: inscripcion.posicion || 'Jugador de campo',
      estado: inscripcion.estado || 'Activo',
      tipo: inscripcion.tipo || 'Principal',
      observaciones: inscripcion.observaciones || '',
    })

    setErrorJugador('')
    setModalJugadorAbierto(true)
  }

  const cerrarModalJugador = () => {
    setModalJugadorAbierto(false)
    setInscripcionEditando(null)
    setFormularioJugador({ ...formularioJugadorInicial })
    setErrorJugador('')
  }

  // Personas que todavía no están inscritas en el equipo actual.

  const personasDisponibles = personas.filter(persona => {
    const yaInscrito = inscripciones.some(inscripcion =>
      inscripcion.personaId === persona.id &&
      inscripcion.equipoId === equipoSeleccionado?.id &&
      inscripcion.id !== inscripcionEditando?.id
    )

    return !yaInscrito
  })

  // ======================================================
  // GUARDAR JUGADOR / INSCRIPCIÓN
  // ======================================================

  const guardarJugador = e => {
    e.preventDefault()

    if (!equipoSeleccionado) return

    const nombre = formularioJugador.nombre.trim()
    const dorsalTexto = String(formularioJugador.dorsal).trim()

    if (modoJugador === 'nuevo' && !nombre) {
      setErrorJugador('Debes introducir el nombre del jugador.')
      return
    }

    if (modoJugador === 'existente' && !formularioJugador.personaId) {
      setErrorJugador('Debes seleccionar un jugador.')
      return
    }

    let dorsal = null

    if (dorsalTexto !== '') {
      dorsal = Number(dorsalTexto)

      if (!Number.isInteger(dorsal) || dorsal < 0 || dorsal > 99) {
        setErrorJugador('El dorsal debe ser un número entre 0 y 99.')
        return
      }

      const dorsalDuplicado = inscripciones.some(inscripcion =>
        inscripcion.equipoId === equipoSeleccionado.id &&
        inscripcion.dorsal === dorsal &&
        inscripcion.id !== inscripcionEditando?.id
      )

      if (dorsalDuplicado) {
        setErrorJugador('Ya hay otro jugador con ese dorsal en este equipo.')
        return
      }
    }

    let personaId

    if (inscripcionEditando) {
      personaId = inscripcionEditando.personaId
    } else if (modoJugador === 'nuevo') {
      personaId = Date.now()
    } else {
      personaId = Number(formularioJugador.personaId)
    }

    const temporada = equipoSeleccionado.temporada

    // Comprobar si el jugador ya tiene equipo principal en esa temporada.

    const tieneOtroPrincipal = inscripciones.some(inscripcion => {
      if (
        inscripcion.personaId !== personaId ||
        inscripcion.tipo !== 'Principal' ||
        inscripcion.id === inscripcionEditando?.id
      ) {
        return false
      }

      const equipoInscrito = equipos.find(
        equipo => equipo.id === inscripcion.equipoId
      )

      return equipoInscrito?.temporada === temporada
    })

    if (formularioJugador.tipo === 'Principal' && tieneOtroPrincipal) {
      const confirmarCambio = window.confirm(
        'Este jugador ya tiene otro equipo principal en esta temporada. ¿Quieres convertir su inscripción actual en equipo de doblaje y establecer este como principal?'
      )

      if (!confirmarCambio) return
    }

    // Crear persona nueva o actualizar nombre de la persona existente.

    if (modoJugador === 'nuevo' && !inscripcionEditando) {
      setPersonas(prev => [
        ...prev,
        {
          id: personaId,
          nombre,
        },
      ])
    } else if (inscripcionEditando) {
      setPersonas(prev =>
        prev.map(persona =>
          persona.id === personaId
            ? { ...persona, nombre }
            : persona
        )
      )
    }

    // Si este equipo pasa a ser principal, el anterior deja de serlo.

    if (formularioJugador.tipo === 'Principal') {
      setInscripciones(prev =>
        prev.map(inscripcion => {
          if (
            inscripcion.personaId !== personaId ||
            inscripcion.id === inscripcionEditando?.id ||
            inscripcion.tipo !== 'Principal'
          ) {
            return inscripcion
          }

          const equipoInscrito = equipos.find(
            equipo => equipo.id === inscripcion.equipoId
          )

          if (equipoInscrito?.temporada === temporada) {
            return {
              ...inscripcion,
              tipo: 'Dobla',
            }
          }

          return inscripcion
        })
      )
    }

    const datosInscripcion = {
      personaId,
      equipoId: equipoSeleccionado.id,
      dorsal,
      posicion: formularioJugador.posicion,
      estado: formularioJugador.estado,
      tipo: formularioJugador.tipo,
      observaciones: formularioJugador.observaciones.trim(),
    }

    if (inscripcionEditando) {
      setInscripciones(prev =>
        prev.map(inscripcion =>
          inscripcion.id === inscripcionEditando.id
            ? { ...inscripcion, ...datosInscripcion }
            : inscripcion
        )
      )
    } else {
      setInscripciones(prev => [
        ...prev,
        {
          id: Date.now() + Math.random(),
          ...datosInscripcion,
        },
      ])
    }

    cerrarModalJugador()
  }

  // ======================================================
  // ELIMINAR INSCRIPCIÓN DE UN JUGADOR
  // ======================================================

  const eliminarJugadorDelEquipo = inscripcion => {
    const confirmar = window.confirm(
      `¿Quieres quitar a ${inscripcion.nombre} de ${equipoSeleccionado.nombre}? El jugador seguirá existiendo y conservará sus inscripciones en otros equipos.`
    )

    if (!confirmar) return

    const eraPrincipal = inscripcion.tipo === 'Principal'
    const personaId = inscripcion.personaId
    const temporada = equipoSeleccionado.temporada

    const restantes = inscripciones.filter(item =>
      item.id !== inscripcion.id
    )

    setInscripciones(restantes)

    // Si se elimina el equipo principal, promocionar una de las
    // otras inscripciones de esa persona en la misma temporada.

    if (eraPrincipal) {
      const otraInscripcion = restantes.find(item => {
        if (item.personaId !== personaId) return false

        const equipo = equipos.find(e => e.id === item.equipoId)

        return (
          equipo?.temporada === temporada &&
          item.tipo === 'Dobla'
        )
      })

      if (otraInscripcion) {
        setInscripciones(prev =>
          prev.map(item =>
            item.id === otraInscripcion.id
              ? { ...item, tipo: 'Principal' }
              : item
          )
        )
      }
    }
  }

  // ======================================================
  // ABRIR EQUIPO
  // ======================================================

  const abrirEquipo = equipo => {
    setEquipoSeleccionado(equipo)
  }

  // ======================================================
  // VISTA: DETALLE DEL EQUIPO
  // ======================================================

  if (equipoSeleccionado) {
    return (
      <div className="teams-page">

        <div className="team-detail-page">

          <button
            type="button"
            className="team-back-button"
            onClick={() => setEquipoSeleccionado(null)}
          >
            <i className="bi bi-arrow-left"></i>
            Volver a equipos
          </button>

          {/* CABECERA */}

          <div className="team-detail-heading">

            <div className="team-detail-icon">
              <i className="bi bi-shield-check"></i>
            </div>

            <div>
              <span className="page-eyebrow">
                EQUIPO · {equipoSeleccionado.temporada}
              </span>

              <h2>{equipoSeleccionado.nombre}</h2>

              <p>
                Categoría {equipoSeleccionado.categoria}
              </p>
            </div>

          </div>

          {/* ESTADÍSTICAS */}

          <div className="team-detail-stats">

            <div className="team-detail-stat">
              <i className="bi bi-people"></i>
              <div>
                <span>Jugadores inscritos</span>
                <strong>{inscripcionesDelEquipo.length}</strong>
              </div>
            </div>

            <div className="team-detail-stat">
              <i className="bi bi-person-check"></i>
              <div>
                <span>Jugadores activos</span>
                <strong>{jugadoresActivos}</strong>
              </div>
            </div>

            <div className="team-detail-stat">
              <i className="bi bi-star"></i>
              <div>
                <span>Equipos principales</span>
                <strong>{jugadoresPrincipales}</strong>
              </div>
            </div>

            <div className="team-detail-stat">
              <i className="bi bi-arrow-left-right"></i>
              <div>
                <span>Jugadores que doblan</span>
                <strong>{jugadoresQueDoban}</strong>
              </div>
            </div>

          </div>

          {/* PLANTILLA */}

          <section className="players-team-section">

            <div className="players-team-heading">

              <div>
                <h3>Plantilla del equipo</h3>
                <p>
                  Administra los jugadores y sus inscripciones.
                </p>
              </div>

              <button
                type="button"
                className="training-create-button"
                onClick={abrirModalJugador}
              >
                <i className="bi bi-person-plus"></i>
                Añadir jugador
              </button>

            </div>

            <div className="players-team-summary">
              <span>
                <i className="bi bi-info-circle"></i>
                Los jugadores pueden pertenecer a varios equipos durante la misma temporada.
              </span>
            </div>

            {inscripcionesDelEquipo.length > 0 ? (

              <div className="players-table-container">

                <table className="players-team-table">

                  <thead>
                    <tr>
                      <th>Dorsal</th>
                      <th>Jugador</th>
                      <th>Posición</th>
                      <th>Inscripción</th>
                      <th>Estado</th>
                      <th>Observaciones</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>

                    {inscripcionesDelEquipo.map(inscripcion => (

                      <tr key={inscripcion.id}>

                        <td>
                          <span className="player-shirt-number">
                            {inscripcion.dorsal ?? '—'}
                          </span>
                        </td>

                        <td>
                          <div className="player-name-cell">
                            <div className="player-avatar">
                              {inscripcion.nombre.charAt(0).toUpperCase()}
                            </div>

                            <button
                              type="button"
                              className="player-name-button"
                              onClick={() => setJugadorSeleccionado(inscripcion)}
                            >
                              {inscripcion.nombre}
                            </button>
                          </div>
                        </td>

                        <td>
                          {inscripcion.posicion}
                        </td>

                        <td>
                          <span className={`player-enrollment ${inscripcion.tipo === 'Principal'
                            ? 'primary'
                            : 'doubling'
                            }`}>
                            {inscripcion.tipo === 'Principal'
                              ? 'Principal'
                              : 'Dobla'}
                          </span>
                        </td>

                        <td>
                          <span className={`player-status ${inscripcion.estado === 'Activo'
                            ? 'active'
                            : 'inactive'
                            }`}>
                            {inscripcion.estado}
                          </span>
                        </td>

                        <td>
                          {inscripcion.observaciones || '—'}
                        </td>

                        <td>
                          <div className="player-actions">

                            <button
                              type="button"
                              title="Modificar jugador"
                              onClick={() => abrirEdicionJugador(inscripcion)}
                            >
                              <i className="bi bi-pencil"></i>
                            </button>

                            <button
                              type="button"
                              className="player-delete-button"
                              title="Eliminar del equipo"
                              onClick={() => eliminarJugadorDelEquipo(inscripcion)}
                            >
                              <i className="bi bi-trash3"></i>
                            </button>

                          </div>
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            ) : (

              <div className="training-empty">
                <i className="bi bi-people"></i>
                <h4>Este equipo todavía no tiene jugadores</h4>
                <p>
                  Añade jugadores para empezar a gestionar esta plantilla.
                </p>

                <button
                  type="button"
                  className="training-create-button"
                  onClick={abrirModalJugador}
                >
                  <i className="bi bi-person-plus"></i>
                  Añadir primer jugador
                </button>
              </div>

            )}

          </section>

          {/* OBSERVACIONES */}

          {equipoSeleccionado.observaciones && (
            <section className="team-detail-observations">
              <h3>Observaciones del equipo</h3>
              <p>{equipoSeleccionado.observaciones}</p>
            </section>
          )}

        </div>

        {/* ============================================== */}
        {/* MODAL DE JUGADORES */}
        {/* ============================================== */}

        {modalJugadorAbierto && (

          <div
            className="training-modal-overlay"
            onClick={cerrarModalJugador}
          >

            <div
              className="training-modal"
              onClick={e => e.stopPropagation()}
            >

              <div className="training-modal-header">

                <div>
                  <span className="page-eyebrow">
                    GESTIÓN DE JUGADORES
                  </span>

                  <h2>
                    {inscripcionEditando
                      ? 'Modificar jugador'
                      : 'Añadir jugador'}
                  </h2>

                  <p>
                    Equipo {equipoSeleccionado.nombre} · {equipoSeleccionado.temporada}
                  </p>
                </div>

                <button
                  type="button"
                  className="training-modal-close"
                  onClick={cerrarModalJugador}
                  aria-label="Cerrar formulario"
                >
                  <i className="bi bi-x-lg"></i>
                </button>

              </div>

              <form onSubmit={guardarJugador}>

                <div className="training-form-content">

                  {!inscripcionEditando && (
                    <>
                      <h3>Tipo de incorporación</h3>

                      <div className="player-mode-selector">

                        <button
                          type="button"
                          className={modoJugador === 'nuevo' ? 'selected' : ''}
                          onClick={() => {
                            setModoJugador('nuevo')
                            setFormularioJugador({
                              ...formularioJugadorInicial,
                            })
                            setErrorJugador('')
                          }}
                        >
                          <i className="bi bi-person-plus"></i>
                          <strong>Nuevo jugador</strong>
                          <small>Registrar una persona nueva.</small>
                        </button>

                        <button
                          type="button"
                          className={modoJugador === 'existente' ? 'selected' : ''}
                          onClick={() => {
                            setModoJugador('existente')
                            setFormularioJugador({
                              ...formularioJugadorInicial,
                              personaId: '',
                            })
                            setErrorJugador('')
                          }}
                        >
                          <i className="bi bi-person-check"></i>
                          <strong>Ya existe</strong>
                          <small>Incorporar a alguien registrado.</small>
                        </button>

                      </div>
                    </>
                  )}

                  <h3>Datos personales</h3>

                  {modoJugador === 'nuevo' || inscripcionEditando ? (

                    <div className="training-form-group">

                      <label htmlFor="jugadorNombre">
                        Nombre completo *
                      </label>

                      <input
                        id="jugadorNombre"
                        type="text"
                        name="nombre"
                        placeholder="Nombre y apellidos"
                        value={formularioJugador.nombre}
                        onChange={actualizarCampoJugador}
                        maxLength={100}
                        required
                      />

                      {inscripcionEditando && (
                        <small>
                          El cambio de nombre se aplicará a todas las inscripciones de esta persona.
                        </small>
                      )}

                    </div>

                  ) : (

                    <div className="training-form-group">

                      <label htmlFor="jugadorExistente">
                        Seleccionar jugador *
                      </label>

                      <select
                        id="jugadorExistente"
                        name="personaId"
                        value={formularioJugador.personaId}
                        onChange={e => {
                          const persona = personas.find(
                            p => p.id === Number(e.target.value)
                          )

                          const tienePrincipal = inscripciones.some(inscripcion => {
                            const equipo = equipos.find(
                              item => item.id === inscripcion.equipoId
                            )

                            return (
                              inscripcion.personaId === Number(e.target.value) &&
                              equipo?.temporada === equipoSeleccionado.temporada &&
                              inscripcion.tipo === 'Principal'
                            )
                          })

                          setFormularioJugador(prev => ({
                            ...prev,
                            personaId: e.target.value,
                            nombre: persona?.nombre || '',
                            tipo: tienePrincipal ? 'Dobla' : 'Principal',
                          }))

                          setErrorJugador('')
                        }}
                        required
                      >
                        <option value="">Selecciona un jugador</option>

                        {personasDisponibles.map(persona => (
                          <option key={persona.id} value={persona.id}>
                            {persona.nombre}
                          </option>
                        ))}

                      </select>

                      {personasDisponibles.length === 0 && (
                        <small>
                          No hay más jugadores disponibles para incorporar a este equipo.
                        </small>
                      )}

                    </div>

                  )}

                  <h3>Datos deportivos</h3>

                  <div className="training-form-row">

                    <div className="training-form-group">

                      <label htmlFor="jugadorDorsal">
                        Dorsal
                      </label>

                      <input
                        id="jugadorDorsal"
                        type="number"
                        name="dorsal"
                        min="0"
                        max="99"
                        placeholder="Ej. 10"
                        value={formularioJugador.dorsal}
                        onChange={actualizarCampoJugador}
                      />

                      <small>
                        El dorsal es independiente en cada equipo.
                      </small>

                    </div>

                    <div className="training-form-group">

                      <label htmlFor="jugadorPosicion">
                        Posición
                      </label>

                      <select
                        id="jugadorPosicion"
                        name="posicion"
                        value={formularioJugador.posicion}
                        onChange={actualizarCampoJugador}
                      >
                        {posicionesDisponibles.map(posicion => (
                          <option key={posicion} value={posicion}>
                            {posicion}
                          </option>
                        ))}
                      </select>

                    </div>

                  </div>

                  <div className="training-form-group">

                    <label htmlFor="jugadorTipo">
                      Tipo de inscripción *
                    </label>

                    <select
                      id="jugadorTipo"
                      name="tipo"
                      value={formularioJugador.tipo}
                      onChange={actualizarCampoJugador}
                    >
                      <option value="Principal">Equipo principal</option>
                      <option value="Dobla">Equipo donde dobla</option>
                    </select>

                    <small>
                      Solo puede existir un equipo principal por jugador y temporada.
                    </small>

                  </div>

                  <div className="training-form-group">

                    <label htmlFor="jugadorEstado">
                      Estado
                    </label>

                    <select
                      id="jugadorEstado"
                      name="estado"
                      value={formularioJugador.estado}
                      onChange={actualizarCampoJugador}
                    >
                      <option value="Activo">Activo</option>
                      <option value="Inactivo">Inactivo</option>
                    </select>

                  </div>

                  <div className="training-form-group">

                    <label htmlFor="jugadorObservaciones">
                      Observaciones
                    </label>

                    <textarea
                      id="jugadorObservaciones"
                      name="observaciones"
                      placeholder="Información adicional sobre el jugador en este equipo..."
                      value={formularioJugador.observaciones}
                      onChange={actualizarCampoJugador}
                      rows="3"
                    />

                  </div>

                  {errorJugador && (
                    <div className="training-form-error">
                      <i className="bi bi-exclamation-circle"></i>
                      {errorJugador}
                    </div>
                  )}

                </div>

                <div className="training-modal-footer">

                  <button
                    type="button"
                    className="training-cancel-button"
                    onClick={cerrarModalJugador}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="training-save-button"
                    disabled={
                      modoJugador === 'existente' &&
                      !inscripcionEditando &&
                      personasDisponibles.length === 0
                    }
                  >
                    <i className="bi bi-check-lg"></i>
                    {inscripcionEditando
                      ? 'Guardar cambios'
                      : 'Añadir jugador'}
                  </button>

                </div>

              </form>

            </div>

          </div>

        )}

        {/* ============================================== */}
        {/* FICHA INDIVIDUAL DEL JUGADOR */}
        {/* ============================================== */}

        {jugadorSeleccionado && (
          <FichaJugador
            jugador={jugadorSeleccionado}
            equipo={equipoSeleccionado}
            equipos={equipos}
            inscripciones={inscripciones}
            onClose={() => setJugadorSeleccionado(null)}
          />
        )}

      </div>
    )
  }

  // ======================================================
  // VISTA: LISTADO DE EQUIPOS
  // ======================================================

  return (
    <div className="teams-page">

      {/* CABECERA */}

      <div className="trainings-heading">

        <div>
          <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
          <h2>Equipos</h2>
          <p>Organiza tus equipos, categorías, temporadas y plantillas.</p>
        </div>

        <button
          type="button"
          className="training-create-button"
          onClick={abrirModalEquipo}
        >
          <i className="bi bi-plus-lg"></i>
          Añadir equipo
        </button>

      </div>

      {/* ESTADÍSTICAS */}

      <div className="training-stats">

        <div className="training-stat-card">
          <div className="training-stat-icon blue">
            <i className="bi bi-shield-check"></i>
          </div>

          <div>
            <span>Total de equipos</span>
            <strong>{totalEquipos}</strong>
          </div>
        </div>

        <div className="training-stat-card">
          <div className="training-stat-icon green">
            <i className="bi bi-calendar-check"></i>
          </div>

          <div>
            <span>Equipos temporada actual</span>
            <strong>{equiposTemporadaActual}</strong>
          </div>
        </div>

        <div className="training-stat-card">
          <div className="training-stat-icon orange">
            <i className="bi bi-tags"></i>
          </div>

          <div>
            <span>Categorías registradas</span>
            <strong>{categoriasRegistradas}</strong>
          </div>
        </div>

        <div className="training-stat-card">
          <div className="training-stat-icon purple">
            <i className="bi bi-people"></i>
          </div>

          <div>
            <span>Personas registradas</span>
            <strong>{totalPersonas}</strong>
          </div>
        </div>

      </div>

      {/* LISTADO DE EQUIPOS */}

      <section className="training-list-section">

        <div className="training-list-heading">

          <div>
            <h3>Listado de equipos</h3>
            <p>Consulta y administra los equipos del club.</p>
          </div>

          <span className="training-count">
            {equiposFiltrados.length} equipos
          </span>

        </div>

        {/* FILTROS */}

        <div className="training-filters">

          <div className="training-search">
            <i className="bi bi-search"></i>

            <input
              type="text"
              placeholder="Buscar equipo o categoría..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
            />
          </div>

          <select
            value={filtroTemporada}
            onChange={e => setFiltroTemporada(e.target.value)}
          >
            <option value="Todas">Todas las temporadas</option>

            {temporadas.map(temporada => (
              <option key={temporada} value={temporada}>
                {temporada}
              </option>
            ))}

          </select>

        </div>

        {/* TARJETAS */}

        {equiposFiltrados.length > 0 ? (

          <div className="teams-grid">

            {equiposFiltrados.map(equipo => {

              const totalJugadores = inscripciones.filter(
                inscripcion => inscripcion.equipoId === equipo.id
              ).length

              return (

                <article
                  className="team-card"
                  key={equipo.id}
                  onClick={() => abrirEquipo(equipo)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      abrirEquipo(equipo)
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >

                  <div className="team-card-header">

                    <div className="team-card-icon">
                      <i className="bi bi-shield-check"></i>
                    </div>

                    <div className="team-card-actions">

                      <button
                        type="button"
                        title="Editar equipo"
                        onClick={e => {
                          e.stopPropagation()
                          abrirEdicionEquipo(equipo)
                        }}
                      >
                        <i className="bi bi-pencil"></i>
                      </button>

                      <button
                        type="button"
                        className="team-delete-button"
                        title="Eliminar equipo"
                        onClick={e => {
                          e.stopPropagation()
                          eliminarEquipo(equipo)
                        }}
                      >
                        <i className="bi bi-trash3"></i>
                      </button>

                    </div>

                  </div>

                  <div className="team-card-content">

                    <span className="team-category">
                      {equipo.categoria}
                    </span>

                    <h3>{equipo.nombre}</h3>

                    <div className="team-card-season">
                      <i className="bi bi-calendar3"></i>
                      Temporada {equipo.temporada}
                    </div>

                    {equipo.observaciones && (
                      <p className="team-observations">
                        {equipo.observaciones}
                      </p>
                    )}

                  </div>

                  <div className="team-card-footer">

                    <span>
                      <i className="bi bi-people"></i>
                      {totalJugadores} jugadores
                    </span>

                    <span className="team-active-label">
                      Ver plantilla <i className="bi bi-arrow-right"></i>
                    </span>

                  </div>

                </article>

              )
            })}

          </div>

        ) : (

          <div className="training-empty">
            <i className="bi bi-shield-x"></i>
            <h4>No se han encontrado equipos</h4>
            <p>
              No hay equipos que coincidan con los filtros seleccionados.
            </p>

            <button
              type="button"
              className="training-create-button"
              onClick={abrirModalEquipo}
            >
              <i className="bi bi-plus-lg"></i>
              Añadir equipo
            </button>
          </div>

        )}

      </section>

      {/* ================================================== */}
      {/* MODAL DE EQUIPOS */}
      {/* ================================================== */}

      {modalEquipoAbierto && (

        <div
          className="training-modal-overlay"
          onClick={cerrarModalEquipo}
        >

          <div
            className="training-modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="training-modal-header">

              <div>
                <span className="page-eyebrow">
                  GESTIÓN DEPORTIVA
                </span>

                <h2>
                  {equipoEditando ? 'Editar equipo' : 'Nuevo equipo'}
                </h2>

                <p>
                  {equipoEditando
                    ? 'Modifica la información del equipo.'
                    : 'Introduce los datos del nuevo equipo.'}
                </p>
              </div>

              <button
                type="button"
                className="training-modal-close"
                onClick={cerrarModalEquipo}
                aria-label="Cerrar formulario"
              >
                <i className="bi bi-x-lg"></i>
              </button>

            </div>

            <form onSubmit={guardarEquipo}>

              <div className="training-form-content">

                <h3>Información del equipo</h3>

                <div className="training-form-group">

                  <label htmlFor="equipoNombre">
                    Nombre del equipo *
                  </label>

                  <input
                    id="equipoNombre"
                    type="text"
                    name="nombre"
                    placeholder="Ej. Benjamín A"
                    value={formularioEquipo.nombre}
                    onChange={actualizarCampoEquipo}
                    maxLength={60}
                    required
                  />

                </div>

                <div className="training-form-group">

                  <label htmlFor="equipoCategoria">
                    Categoría *
                  </label>

                  <select
                    id="equipoCategoria"
                    name="categoria"
                    value={formularioEquipo.categoria}
                    onChange={actualizarCampoEquipo}
                    required
                  >
                    <option value="">Selecciona una categoría</option>

                    {categoriasDisponibles.map(categoria => (
                      <option key={categoria} value={categoria}>
                        {categoria}
                      </option>
                    ))}

                  </select>

                </div>

                <div className="training-form-group">

                  <label htmlFor="equipoTemporada">
                    Temporada *
                  </label>

                  <input
                    id="equipoTemporada"
                    type="text"
                    name="temporada"
                    placeholder="2026/2027"
                    value={formularioEquipo.temporada}
                    onChange={actualizarCampoEquipo}
                    pattern="[0-9]{4}/[0-9]{4}"
                    title="Utiliza el formato 2026/2027"
                    required
                  />

                  <small>
                    Ejemplo: 2026/2027.
                  </small>

                </div>

                <div className="training-form-group">

                  <label htmlFor="equipoObservaciones">
                    Observaciones
                  </label>

                  <textarea
                    id="equipoObservaciones"
                    name="observaciones"
                    placeholder="Información adicional del equipo..."
                    value={formularioEquipo.observaciones}
                    onChange={actualizarCampoEquipo}
                    rows="3"
                  />

                </div>

                {errorEquipo && (
                  <div className="training-form-error">
                    <i className="bi bi-exclamation-circle"></i>
                    {errorEquipo}
                  </div>
                )}

              </div>

              <div className="training-modal-footer">

                <button
                  type="button"
                  className="training-cancel-button"
                  onClick={cerrarModalEquipo}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="training-save-button"
                >
                  <i className="bi bi-check-lg"></i>

                  {equipoEditando
                    ? 'Guardar cambios'
                    : 'Crear equipo'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  )
}

export default Equipos
