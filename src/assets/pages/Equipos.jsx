
import { useEffect, useMemo, useState } from 'react'
import FichaJugador from './FichaJugador'
import { supabase } from '../../lib/supabase.js'

// ======================================================
// CONFIGURACIÓN
// ======================================================

const categoriasDisponibles = [
  'Escuela',
  'Prebenjamín',
  'Benjamín',
  'Alevín',
  'Alevín Femenino',
  'Infantil',
  'Infantil Femenino',
  'Juvenil',
  'Juvenil Femenino',
  'Junior',
  'Senior Masculino',
  'Senior Femenino',
  'OK Liga Bronce',
  'Otra',
]

const posicionesDisponibles = [
  'Jugador de campo',
  'Portero',
]

const formularioEquipoInicial = {
  nombre: '',
  categoria: '',
  temporadaId: '',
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

const fechaHoy = () => {
  const fecha = new Date()
  const año = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${año}-${mes}-${dia}`
}

const nombreCompleto = jugador =>
  `${jugador.nombre || ''} ${jugador.apellidos || ''}`.trim()

const tipoDesdeBD = tipo =>
  tipo === 'dobla' ? 'Dobla' : 'Principal'

const tipoHaciaBD = tipo =>
  tipo === 'Dobla' ? 'dobla' : 'principal'

// ======================================================
// COMPONENTE
// ======================================================

function Equipos() {
  const [equipos, setEquipos] = useState([])
  const [temporadasBD, setTemporadasBD] = useState([])
  const [personas, setPersonas] = useState([])
  const [inscripciones, setInscripciones] = useState([])

  const [clubId, setClubId] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [errorGeneral, setErrorGeneral] = useState('')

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
  // CARGAR DATOS DE SUPABASE
  // ======================================================

  const cargarDatos = async () => {
    setCargando(true)
    setErrorGeneral('')

    try {
      const { data: usuarioData, error: usuarioError } =
        await supabase.auth.getUser()

      if (usuarioError) throw usuarioError

      const usuario = usuarioData?.user

      if (!usuario) {
        throw new Error('No hay una sesión iniciada.')
      }

      // Obtener el club del usuario conectado.
      const { data: perfil, error: perfilError } = await supabase
        .from('perfiles')
        .select('club_id')
        .eq('id', usuario.id)
        .single()

      if (perfilError) throw perfilError

      if (!perfil?.club_id) {
        throw new Error('El perfil no tiene un club asignado.')
      }

      const idClub = perfil.club_id
      setClubId(idClub)

      // Temporadas del club.
      const { data: temporadasData, error: temporadasError } =
        await supabase
          .from('temporadas')
          .select('*')
          .eq('club_id', idClub)
          .order('fecha_inicio', { ascending: false })

      if (temporadasError) throw temporadasError

      const temporadas = temporadasData || []
      setTemporadasBD(temporadas)

      const temporadasIds = temporadas.map(t => t.id)

      // Equipos de esas temporadas.
      let equiposData = []

      if (temporadasIds.length > 0) {
        const { data, error } = await supabase
          .from('equipos')
          .select('*')
          .in('temporada_id', temporadasIds)
          .order('nombre')

        if (error) throw error
        equiposData = data || []
      }

      const temporadasPorId = new Map(
        temporadas.map(t => [t.id, t])
      )

      const equiposAdaptados = equiposData.map(equipo => ({
        ...equipo,
        temporadaId: equipo.temporada_id,
        temporada: temporadasPorId.get(equipo.temporada_id)?.nombre || '',
      }))

      setEquipos(equiposAdaptados)

      // Jugadores del club.
      const { data: jugadoresData, error: jugadoresError } =
        await supabase
          .from('jugadores')
          .select('*')
          .eq('club_id', idClub)
          .order('nombre')

      if (jugadoresError) throw jugadoresError

      setPersonas(jugadoresData || [])

      // Inscripciones de los equipos.
      let inscripcionesData = []

      const equiposIds = equiposData.map(e => e.id)

      if (equiposIds.length > 0) {
        const { data, error } = await supabase
          .from('jugadores_equipos')
          .select('*')
          .in('equipo_id', equiposIds)

        if (error) throw error
        inscripcionesData = data || []
      }

      const inscripcionesAdaptadas = inscripcionesData.map(item => ({
        ...item,
        personaId: item.jugador_id,
        equipoId: item.equipo_id,
        temporadaId: item.temporada_id,
        dorsal: item.dorsal,
        posicion: item.posicion || 'Jugador de campo',
        estado: item.fecha_baja ? 'Inactivo' : 'Activo',
        tipo: tipoDesdeBD(item.tipo),
        observaciones: item.observaciones || '',
      }))

      setInscripciones(inscripcionesAdaptadas)

      // Mantener seleccionados los registros actualizados.
      setEquipoSeleccionado(actual => {
        if (!actual) return null
        return equiposAdaptados.find(e => e.id === actual.id) || null
      })
    } catch (error) {
      console.error('Error cargando equipos:', error)
      setErrorGeneral(
        error.message || 'No se pudieron cargar los datos.'
      )
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  // ======================================================
  // TEMPORADAS Y EQUIPOS
  // ======================================================

  const temporadas = useMemo(() => {
    return [...new Set(equipos.map(e => e.temporada).filter(Boolean))]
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
      .filter(item =>
        item.equipoId === equipoSeleccionado.id &&
        !item.fecha_baja
      )
      .map(item => {
        const persona = personas.find(p => p.id === item.personaId)

        return {
          ...item,
          nombre: persona ? nombreCompleto(persona) : 'Jugador desconocido',
          jugadorActivo: persona?.activo !== false,
        }
      })
      .sort((a, b) => (a.dorsal ?? 999) - (b.dorsal ?? 999))
  }, [inscripciones, personas, equipoSeleccionado])

  const jugadoresActivos = inscripcionesDelEquipo.filter(
    item => item.jugadorActivo
  ).length

  const jugadoresPrincipales = inscripcionesDelEquipo.filter(
    item => item.tipo === 'Principal'
  ).length

  const jugadoresQueDoban = inscripcionesDelEquipo.filter(
    item => item.tipo === 'Dobla'
  ).length

  // ======================================================
  // ESTADÍSTICAS
  // ======================================================

  const totalEquipos = equipos.length

  const temporadaActual = temporadasBD.find(t => t.activa)?.nombre ||
    temporadasBD[0]?.nombre ||
    ''

  const equiposTemporadaActual = equipos.filter(
    equipo => equipo.temporada === temporadaActual
  ).length

  const categoriasRegistradas = new Set(
    equipos.map(e => e.categoria)
  ).size

  const totalPersonas = personas.length

  // ======================================================
  // UTILIDADES
  // ======================================================

  const actualizarCampoEquipo = e => {
    const { name, value } = e.target

    setFormularioEquipo(prev => ({
      ...prev,
      [name]: value,
    }))

    setErrorEquipo('')
  }

  const actualizarCampoJugador = e => {
    const { name, value } = e.target

    setFormularioJugador(prev => ({
      ...prev,
      [name]: value,
    }))

    setErrorJugador('')
  }

  const temporadaPorId = id =>
    temporadasBD.find(t => t.id === id)

  // ======================================================
  // FORMULARIO DE EQUIPOS
  // ======================================================

  const abrirModalEquipo = () => {
    setEquipoEditando(null)

    const temporadaActiva = temporadasBD.find(t => t.activa)

    setFormularioEquipo({
      ...formularioEquipoInicial,
      temporadaId: temporadaActiva?.id || temporadasBD[0]?.id || '',
    })

    setErrorEquipo('')
    setModalEquipoAbierto(true)
  }

  const abrirEdicionEquipo = equipo => {
    setEquipoEditando(equipo)

    setFormularioEquipo({
      nombre: equipo.nombre,
      categoria: equipo.categoria,
      temporadaId: equipo.temporadaId,
      observaciones: equipo.observaciones || '',
    })

    setErrorEquipo('')
    setModalEquipoAbierto(true)
  }

  const cerrarModalEquipo = () => {
    setModalEquipoAbierto(false)
    setEquipoEditando(null)
    setFormularioEquipo(formularioEquipoInicial)
    setErrorEquipo('')
  }

  const guardarEquipo = async e => {
    e.preventDefault()

    const nombre = formularioEquipo.nombre.trim()
    const temporadaId = formularioEquipo.temporadaId

    if (!nombre) {
      setErrorEquipo('Debes introducir el nombre del equipo.')
      return
    }

    if (!formularioEquipo.categoria) {
      setErrorEquipo('Debes seleccionar una categoría.')
      return
    }

    if (!temporadaId) {
      setErrorEquipo('Debes seleccionar una temporada.')
      return
    }

    const temporada = temporadaPorId(temporadaId)

    if (!temporada) {
      setErrorEquipo('La temporada seleccionada no existe.')
      return
    }

    const duplicado = equipos.some(equipo =>
      equipo.id !== equipoEditando?.id &&
      equipo.temporadaId === temporadaId &&
      equipo.nombre.toLowerCase() === nombre.toLowerCase()
    )

    if (duplicado) {
      setErrorEquipo('Ya existe un equipo con ese nombre en esta temporada.')
      return
    }

    setGuardando(true)

    try {
      const datos = {
        nombre,
        categoria: formularioEquipo.categoria,
        temporada_id: temporadaId,
        observaciones: formularioEquipo.observaciones.trim() || null,
      }

      if (equipoEditando) {
        const { error } = await supabase
          .from('equipos')
          .update(datos)
          .eq('id', equipoEditando.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('equipos')
          .insert(datos)

        if (error) throw error
      }

      cerrarModalEquipo()
      await cargarDatos()
    } catch (error) {
      console.error('Error guardando equipo:', error)
      setErrorEquipo(error.message || 'No se pudo guardar el equipo.')
    } finally {
      setGuardando(false)
    }
  }

  // ======================================================
  // ELIMINAR EQUIPO
  // ======================================================

  const eliminarEquipo = async equipo => {
    const confirmar = window.confirm(
      `¿Quieres eliminar el equipo ${equipo.nombre} de la temporada ${equipo.temporada}? Si tiene entrenamientos, partidos u otros registros relacionados, la base de datos puede impedir su eliminación para conservar el historial.`
    )

    if (!confirmar) return

    setGuardando(true)
    setErrorGeneral('')

    try {
      const { error } = await supabase
        .from('equipos')
        .delete()
        .eq('id', equipo.id)

      if (error) throw error

      if (equipoSeleccionado?.id === equipo.id) {
        setEquipoSeleccionado(null)
      }

      await cargarDatos()
    } catch (error) {
      console.error('Error eliminando equipo:', error)
      setErrorGeneral(
        `No se pudo eliminar el equipo. Es posible que tenga registros relacionados. ${error.message}`
      )
    } finally {
      setGuardando(false)
    }
  }

  // ======================================================
  // FORMULARIO DE JUGADORES
  // ======================================================

  const abrirModalJugador = () => {
    setInscripcionEditando(null)
    setModoJugador('nuevo')

    setFormularioJugador({
      ...formularioJugadorInicial,
    })

    setErrorJugador('')
    setModalJugadorAbierto(true)
  }

  const abrirEdicionJugador = inscripcion => {
    const persona = personas.find(p => p.id === inscripcion.personaId)

    setInscripcionEditando(inscripcion)
    setModoJugador('existente')

    setFormularioJugador({
      personaId: String(inscripcion.personaId),
      nombre: persona ? nombreCompleto(persona) : inscripcion.nombre,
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
    setFormularioJugador(formularioJugadorInicial)
    setErrorJugador('')
  }

  const personasDisponibles = personas.filter(persona => {
    const yaInscrito = inscripciones.some(item =>
      item.personaId === persona.id &&
      item.equipoId === equipoSeleccionado?.id &&
      !item.fecha_baja &&
      item.id !== inscripcionEditando?.id
    )

    return !yaInscrito
  })

  // ======================================================
  // GUARDAR JUGADOR / INSCRIPCIÓN
  // ======================================================

  const guardarJugador = async e => {
    e.preventDefault()

    if (!equipoSeleccionado) return

    const nombre = formularioJugador.nombre.trim()

    if (!nombre) {
      setErrorJugador('Debes introducir el nombre del jugador.')
      return
    }

    const dorsalTexto = String(formularioJugador.dorsal).trim()
    let dorsal = null

    if (dorsalTexto !== '') {
      dorsal = Number(dorsalTexto)

      if (!Number.isInteger(dorsal) || dorsal < 0 || dorsal > 99) {
        setErrorJugador('El dorsal debe ser un número entre 0 y 99.')
        return
      }

      const dorsalDuplicado = inscripciones.some(item =>
        item.equipoId === equipoSeleccionado.id &&
        !item.fecha_baja &&
        item.dorsal === dorsal &&
        item.id !== inscripcionEditando?.id
      )

      if (dorsalDuplicado) {
        setErrorJugador('Ya hay otro jugador con ese dorsal en este equipo.')
        return
      }
    }

    const temporadaId = equipoSeleccionado.temporadaId
    let personaId = null

    if (modoJugador === 'existente' && !inscripcionEditando) {
      personaId = formularioJugador.personaId

      if (!personaId) {
        setErrorJugador('Debes seleccionar un jugador.')
        return
      }
    } else if (inscripcionEditando) {
      personaId = inscripcionEditando.personaId
    }

    setGuardando(true)

    try {
      // Separar nombre y apellidos para guardarlos en sus columnas.
      const partesNombre = nombre.split(/\s+/)
      const nombreBD = partesNombre.shift()
      const apellidosBD = partesNombre.join(' ')

      // Crear o actualizar la ficha personal.
      if (modoJugador === 'nuevo' && !inscripcionEditando) {
        const { data, error } = await supabase
          .from('jugadores')
          .insert({
            club_id: clubId,
            nombre: nombreBD,
            apellidos: apellidosBD || null,
            activo: formularioJugador.estado === 'Activo',
          })
          .select()
          .single()

        if (error) throw error
        personaId = data.id
      } else if (inscripcionEditando) {
        const { error } = await supabase
          .from('jugadores')
          .update({
            nombre: nombreBD,
            apellidos: apellidosBD || null,
            activo: formularioJugador.estado === 'Activo',
          })
          .eq('id', personaId)

        if (error) throw error
      }

      // Comprobar si ya existe otro equipo principal.
      const otrosPrincipales = inscripciones.filter(item =>
        item.personaId === personaId &&
        item.temporadaId === temporadaId &&
        item.tipo === 'Principal' &&
        !item.fecha_baja &&
        item.id !== inscripcionEditando?.id
      )

      if (formularioJugador.tipo === 'Principal' && otrosPrincipales.length > 0) {
        const confirmarCambio = window.confirm(
          'Este jugador ya tiene otro equipo principal en esta temporada. ¿Quieres convertir su inscripción anterior en equipo de doblaje y establecer este como principal?'
        )

        if (!confirmarCambio) {
          throw new Error('Operación cancelada.')
        }

        for (const anterior of otrosPrincipales) {
          const { error } = await supabase
            .from('jugadores_equipos')
            .update({ tipo: 'dobla' })
            .eq('id', anterior.id)

          if (error) throw error
        }
      }

      const datosInscripcion = {
        jugador_id: personaId,
        equipo_id: equipoSeleccionado.id,
        temporada_id: temporadaId,
        dorsal,
        posicion: formularioJugador.posicion,
        tipo: tipoHaciaBD(formularioJugador.tipo),
        fecha_baja: formularioJugador.estado === 'Activo' ? null : fechaHoy(),
        observaciones: formularioJugador.observaciones.trim() || null,
      }

      if (inscripcionEditando) {
        const { error } = await supabase
          .from('jugadores_equipos')
          .update(datosInscripcion)
          .eq('id', inscripcionEditando.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('jugadores_equipos')
          .insert(datosInscripcion)

        if (error) throw error
      }

      cerrarModalJugador()
      await cargarDatos()
    } catch (error) {
      console.error('Error guardando jugador:', error)

      if (error.message !== 'Operación cancelada.') {
        setErrorJugador(error.message || 'No se pudo guardar el jugador.')
      } else {
        setErrorJugador('No se han realizado cambios.')
      }
    } finally {
      setGuardando(false)
    }
  }

  // ======================================================
  // ELIMINAR INSCRIPCIÓN
  // ======================================================

  const eliminarJugadorDelEquipo = async inscripcion => {
    const confirmar = window.confirm(
      `¿Quieres quitar a ${inscripcion.nombre} de ${equipoSeleccionado.nombre}? El jugador seguirá registrado y conservará sus otras inscripciones.`
    )

    if (!confirmar) return

    setGuardando(true)

    try {
      // Baja lógica: conserva el historial.
      const { error } = await supabase
        .from('jugadores_equipos')
        .update({ fecha_baja: fechaHoy() })
        .eq('id', inscripcion.id)

      if (error) throw error

      // Si era principal, promocionar otra inscripción activa.
      if (inscripcion.tipo === 'Principal') {
        const otraInscripcion = inscripciones.find(item =>
          item.personaId === inscripcion.personaId &&
          item.temporadaId === equipoSeleccionado.temporadaId &&
          item.tipo === 'Dobla' &&
          !item.fecha_baja &&
          item.id !== inscripcion.id
        )

        if (otraInscripcion) {
          const { error: promocionError } = await supabase
            .from('jugadores_equipos')
            .update({ tipo: 'principal' })
            .eq('id', otraInscripcion.id)

          if (promocionError) throw promocionError
        }
      }

      await cargarDatos()
    } catch (error) {
      console.error('Error dando de baja la inscripción:', error)
      setErrorGeneral(error.message || 'No se pudo quitar al jugador.')
    } finally {
      setGuardando(false)
    }
  }

  // ======================================================
  // ABRIR EQUIPO
  // ======================================================

  const abrirEquipo = equipo => {
    setEquipoSeleccionado(equipo)
  }

  // ======================================================
  // ESTADOS DE CARGA Y ERROR
  // ======================================================

  if (cargando) {
    return (
      <div className="teams-page">
        <div className="training-empty">
          <i className="bi bi-arrow-repeat"></i>
          <h4>Cargando equipos...</h4>
          <p>Estamos consultando los datos del club.</p>
        </div>
      </div>
    )
  }

  // ======================================================
  // VISTA: DETALLE DEL EQUIPO
  // ======================================================

  if (equipoSeleccionado) {
    return (
      <div className="teams-page">

        {errorGeneral && (
          <div className="training-form-error">
            <i className="bi bi-exclamation-circle"></i>
            {errorGeneral}
          </div>
        )}

        <div className="team-detail-page">

          <button
            type="button"
            className="team-back-button"
            onClick={() => {
              setEquipoSeleccionado(null)
              setJugadorSeleccionado(null)
              setErrorGeneral('')
            }}
          >
            <i className="bi bi-arrow-left"></i>
            Volver a equipos
          </button>

          <div className="team-detail-heading">
            <div className="team-detail-icon">
              <i className="bi bi-shield-check"></i>
            </div>

            <div>
              <span className="page-eyebrow">
                EQUIPO · {equipoSeleccionado.temporada}
              </span>
              <h2>{equipoSeleccionado.nombre}</h2>
              <p>Categoría {equipoSeleccionado.categoria}</p>
            </div>
          </div>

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

          <section className="players-team-section">

            <div className="players-team-heading">
              <div>
                <h3>Plantilla del equipo</h3>
                <p>Administra los jugadores y sus inscripciones.</p>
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

                        <td>{inscripcion.posicion}</td>

                        <td>
                          <span className={`player-enrollment ${
                            inscripcion.tipo === 'Principal' ? 'primary' : 'doubling'
                          }`}>
                            {inscripcion.tipo}
                          </span>
                        </td>

                        <td>
                          <span className={`player-status ${
                            inscripcion.jugadorActivo ? 'active' : 'inactive'
                          }`}>
                            {inscripcion.jugadorActivo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>

                        <td>{inscripcion.observaciones || '—'}</td>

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
                              title="Dar de baja del equipo"
                              onClick={() => eliminarJugadorDelEquipo(inscripcion)}
                              disabled={guardando}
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
                <p>Añade jugadores para empezar a gestionar esta plantilla.</p>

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

          {equipoSeleccionado.observaciones && (
            <section className="team-detail-observations">
              <h3>Observaciones del equipo</h3>
              <p>{equipoSeleccionado.observaciones}</p>
            </section>
          )}

        </div>

        {/* MODAL DE JUGADORES */}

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
                  <span className="page-eyebrow">GESTIÓN DE JUGADORES</span>
                  <h2>
                    {inscripcionEditando ? 'Modificar jugador' : 'Añadir jugador'}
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
                            setFormularioJugador(formularioJugadorInicial)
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
                      <label htmlFor="jugadorNombre">Nombre y apellidos *</label>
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
                      <small>
                        Se guardará el nombre y los apellidos por separado.
                      </small>
                    </div>
                  ) : (
                    <div className="training-form-group">
                      <label htmlFor="jugadorExistente">Seleccionar jugador *</label>
                      <select
                        id="jugadorExistente"
                        name="personaId"
                        value={formularioJugador.personaId}
                        onChange={e => {
                          const persona = personas.find(
                            p => p.id === e.target.value
                          )

                          const tienePrincipal = inscripciones.some(item =>
                            item.personaId === e.target.value &&
                            item.temporadaId === equipoSeleccionado.temporadaId &&
                            item.tipo === 'Principal' &&
                            !item.fecha_baja
                          )

                          setFormularioJugador(prev => ({
                            ...prev,
                            personaId: e.target.value,
                            nombre: persona ? nombreCompleto(persona) : '',
                            tipo: tienePrincipal ? 'Dobla' : 'Principal',
                          }))

                          setErrorJugador('')
                        }}
                        required
                      >
                        <option value="">Selecciona un jugador</option>
                        {personasDisponibles.map(persona => (
                          <option key={persona.id} value={persona.id}>
                            {nombreCompleto(persona)}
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
                      <label htmlFor="jugadorDorsal">Dorsal</label>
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
                      <small>El dorsal es independiente en cada equipo.</small>
                    </div>

                    <div className="training-form-group">
                      <label htmlFor="jugadorPosicion">Posición</label>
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
                    <label htmlFor="jugadorTipo">Tipo de inscripción *</label>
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
                    <label htmlFor="jugadorEstado">Estado</label>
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
                    <label htmlFor="jugadorObservaciones">Observaciones</label>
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
                    disabled={guardando}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="training-save-button"
                    disabled={
                      guardando ||
                      (
                        modoJugador === 'existente' &&
                        !inscripcionEditando &&
                        personasDisponibles.length === 0
                      )
                    }
                  >
                    <i className="bi bi-check-lg"></i>
                    {guardando ? 'Guardando...' : (
                      inscripcionEditando ? 'Guardar cambios' : 'Añadir jugador'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* FICHA INDIVIDUAL */}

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

      {errorGeneral && (
        <div className="training-form-error">
          <i className="bi bi-exclamation-circle"></i>
          {errorGeneral}
          <button
            type="button"
            onClick={() => setErrorGeneral('')}
            aria-label="Cerrar aviso"
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>
      )}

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
          disabled={temporadasBD.length === 0}
        >
          <i className="bi bi-plus-lg"></i>
          Añadir equipo
        </button>
      </div>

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

        {temporadasBD.length === 0 ? (
          <div className="training-empty">
            <i className="bi bi-calendar-x"></i>
            <h4>No hay temporadas registradas</h4>
            <p>
              Antes de crear equipos debes tener al menos una temporada en el club.
            </p>
          </div>
        ) : equiposFiltrados.length > 0 ? (
          <div className="teams-grid">
            {equiposFiltrados.map(equipo => {
              const totalJugadores = inscripciones.filter(item =>
                item.equipoId === equipo.id && !item.fecha_baja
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
                        disabled={guardando}
                      >
                        <i className="bi bi-trash3"></i>
                      </button>
                    </div>
                  </div>

                  <div className="team-card-content">
                    <span className="team-category">{equipo.categoria}</span>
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
            <p>No hay equipos que coincidan con los filtros seleccionados.</p>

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

      {/* MODAL DE EQUIPOS */}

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
                <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
                <h2>{equipoEditando ? 'Editar equipo' : 'Nuevo equipo'}</h2>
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
                  <label htmlFor="equipoNombre">Nombre del equipo *</label>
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
                  <label htmlFor="equipoCategoria">Categoría *</label>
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
                  <label htmlFor="equipoTemporada">Temporada *</label>
                  <select
                    id="equipoTemporada"
                    name="temporadaId"
                    value={formularioEquipo.temporadaId}
                    onChange={actualizarCampoEquipo}
                    required
                  >
                    <option value="">Selecciona una temporada</option>
                    {temporadasBD.map(temporada => (
                      <option key={temporada.id} value={temporada.id}>
                        {temporada.nombre}
                        {temporada.activa ? ' (Activa)' : ''}
                      </option>
                    ))}
                  </select>
                  <small>
                    Las temporadas se administran desde la base de datos del club.
                  </small>
                </div>

                <div className="training-form-group">
                  <label htmlFor="equipoObservaciones">Observaciones</label>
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
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="training-save-button"
                  disabled={guardando}
                >
                  <i className="bi bi-check-lg"></i>
                  {guardando
                    ? 'Guardando...'
                    : equipoEditando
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
