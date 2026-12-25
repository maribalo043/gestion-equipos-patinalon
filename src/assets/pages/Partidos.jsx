import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import '../css/StylePartidos.css'

// ======================================================
// CONFIGURACIÓN
// ======================================================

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

const partidoInicial = {
  rival: '',
  fecha: '',
  hora: '',
  pista: '',
  localVisitante: 'local'
}

// ======================================================
// CONVERSIONES SUPABASE / REACT
// ======================================================

const estadoDesdeBD = estado => {
  const estados = {
    pendiente: 'Programado',
    jugado: 'Finalizado',
    aplazado: 'Aplazado',
    cancelado: 'Cancelado'
  }

  return estados[estado] || 'Programado'
}

const estadoHaciaBD = estado => {
  const estados = {
    Programado: 'pendiente',
    Finalizado: 'jugado',
    Aplazado: 'aplazado',
    Cancelado: 'cancelado'
  }

  return estados[estado] || 'pendiente'
}

const posicionJugador = posicion => {
  const valor = String(posicion || '').toLowerCase()

  return valor.includes('portero') || valor.includes('porter')
    ? 'portero'
    : 'campo'
}

const asistenciaDesdeBD = asistencia => {
  const estados = {
    asistio: 'asiste',
    no_vino: 'no_asiste',
    tarde: 'tarde'
  }

  return estados[asistencia] || 'pendiente'
}

const asistenciaHaciaBD = asistencia => {
  const estados = {
    asiste: 'asistio',
    no_asiste: 'no_vino',
    tarde: 'tarde',
    pendiente: null
  }

  return estados[asistencia] ?? null
}

// ======================================================
// COMPONENTE
// ======================================================

function Partidos() {

  // ----------------------------------------------------
  // ESTADOS
  // ----------------------------------------------------

  const [equipos, setEquipos] = useState([])
  const [jugadores, setJugadores] = useState([])
  const [partidos, setPartidos] = useState([])

  const [equipoSeleccionado, setEquipoSeleccionado] = useState(null)
  const [partidoId, setPartidoId] = useState(null)

  const [modalAbierto, setModalAbierto] = useState(false)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [modoEdicion, setModoEdicion] = useState(false)

  const [pestana, setPestana] = useState('prepartido')

  const [nuevoPartido, setNuevoPartido] = useState(partidoInicial)

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [errorCarga, setErrorCarga] = useState('')

  // ----------------------------------------------------
  // CARGAR DATOS DE SUPABASE
  // ----------------------------------------------------

  useEffect(() => {
    cargarDatos()
  }, [])

  const cargarDatos = async () => {
    setCargando(true)
    setErrorCarga('')

    try {

      // 1. TEMPORADAS

      const { data: temporadasData, error: temporadasError } =
        await supabase
          .from('temporadas')
          .select('id, nombre, activa')

      if (temporadasError) throw temporadasError

      const temporadasMap = new Map(
        (temporadasData || []).map(t => [t.id, t])
      )

      // 2. EQUIPOS

      const { data: equiposData, error: equiposError } =
        await supabase
          .from('equipos')
          .select('id, temporada_id, nombre, categoria')
          .order('nombre')

      if (equiposError) throw equiposError

      const equiposPreparados = (equiposData || []).map(equipo => ({
        id: equipo.id,
        temporada_id: equipo.temporada_id,
        nombre: equipo.nombre,
        categoria: equipo.categoria,
        temporada:
          temporadasMap.get(equipo.temporada_id)?.nombre || 'Sin temporada'
      }))

      setEquipos(equiposPreparados)

      const idsEquipos = equiposPreparados.map(e => e.id)

      // 3. INSCRIPCIONES ACTIVAS

      let inscripciones = []

      if (idsEquipos.length > 0) {
        const { data, error } = await supabase
          .from('jugadores_equipos')
          .select(`
            id,
            jugador_id,
            equipo_id,
            temporada_id,
            dorsal,
            posicion,
            tipo,
            fecha_alta,
            fecha_baja
          `)
          .in('equipo_id', idsEquipos)
          .is('fecha_baja', null)

        if (error) throw error

        inscripciones = data || []
      }

      const equiposPorId = new Map(
        equiposPreparados.map(e => [e.id, e])
      )

      inscripciones = inscripciones.filter(inscripcion => {
        const equipo = equiposPorId.get(inscripcion.equipo_id)

        return (
          equipo &&
          equipo.temporada_id === inscripcion.temporada_id
        )
      })

      // 4. JUGADORES ACTIVOS

      const idsJugadores = [
        ...new Set(inscripciones.map(i => i.jugador_id))
      ]

      let jugadoresBD = []

      if (idsJugadores.length > 0) {
        const { data, error } = await supabase
          .from('jugadores')
          .select('id, nombre, apellidos, activo')
          .in('id', idsJugadores)
          .eq('activo', true)

        if (error) throw error

        jugadoresBD = data || []
      }

      const jugadoresPorId = new Map(
        jugadoresBD.map(j => [j.id, j])
      )

      const jugadoresPreparados = inscripciones
        .filter(inscripcion =>
          jugadoresPorId.has(inscripcion.jugador_id)
        )
        .map(inscripcion => {
          const jugador = jugadoresPorId.get(inscripcion.jugador_id)

          return {
            id: jugador.id,
            equipoId: inscripcion.equipo_id,
            temporadaId: inscripcion.temporada_id,
            nombre: `${jugador.nombre} ${jugador.apellidos || ''}`.trim(),
            dorsal: inscripcion.dorsal ?? '--',
            posicion: posicionJugador(inscripcion.posicion),
            tipo: inscripcion.tipo
          }
        })

      setJugadores(jugadoresPreparados)

      // 5. PARTIDOS

      const { data: partidosData, error: partidosError } =
        await supabase
          .from('partidos')
          .select(`
            id,
            equipo_id,
            fecha,
            hora,
            rival,
            local_visitante,
            competicion,
            pista,
            estado,
            goles_favor,
            goles_contra,
            observaciones
          `)
          .order('fecha', { ascending: false })

      if (partidosError) throw partidosError

      const partidosPreparados = (partidosData || []).map(p => ({
        id: p.id,
        equipoId: p.equipo_id,
        rival: p.rival,
        fecha: p.fecha,
        hora: p.hora || '',
        pista: p.pista || '',
        competicion: p.competicion || '',
        localVisitante: p.local_visitante,
        golesFavor: p.goles_favor,
        golesContra: p.goles_contra,
        estado: estadoDesdeBD(p.estado),
        observaciones: p.observaciones || '',
        prepartido: { ...informesIniciales },
        postpartido: { ...informePostInicial },
        convocados: [],
        asistencia: {},
        evaluaciones: {},
        convocatoriasBD: {}
      }))

      // 6. CONVOCATORIAS

      const idsPartidos = partidosPreparados.map(p => p.id)

      let convocatoriasBD = []

      if (idsPartidos.length > 0) {
        const { data, error } = await supabase
          .from('convocatorias')
          .select(`
            id,
            partido_id,
            jugador_id,
            estado,
            asistencia,
            es_portero,
            dorsal,
            observaciones
          `)
          .in('partido_id', idsPartidos)

        if (error) throw error

        convocatoriasBD = data || []
      }

      // 7. EVALUACIONES

      const idsConvocatorias = convocatoriasBD.map(c => c.id)

      let evaluacionesBD = []

      if (idsConvocatorias.length > 0) {
        const { data, error } = await supabase
          .from('evaluaciones_partido')
          .select(`
            id,
            convocatoria_id,
            criterios,
            observaciones,
            evaluado_por
          `)
          .in('convocatoria_id', idsConvocatorias)

        if (error) throw error

        evaluacionesBD = data || []
      }

      const evaluacionesPorConvocatoria = new Map(
        evaluacionesBD.map(e => [e.convocatoria_id, e])
      )

      // 8. UNIR CONVOCATORIAS Y EVALUACIONES A LOS PARTIDOS

      const partidosConDatos = partidosPreparados.map(partido => {

        const convocatoriasPartido = convocatoriasBD.filter(
          c => c.partido_id === partido.id
        )

        const convocadosActivos = convocatoriasPartido.filter(
          c => c.estado === 'convocado'
        )

        const asistencia = {}
        const evaluaciones = {}
        const idsConvocatoriaJugador = {}

        convocatoriasPartido.forEach(convocatoria => {

          idsConvocatoriaJugador[convocatoria.jugador_id] =
            convocatoria.id

          asistencia[convocatoria.jugador_id] =
            asistenciaDesdeBD(convocatoria.asistencia)

          const evaluacion = evaluacionesPorConvocatoria.get(
            convocatoria.id
          )

          if (evaluacion) {
            evaluaciones[convocatoria.jugador_id] =
              evaluacion.criterios || {}
          }
        })

        return {
          ...partido,
          convocados: convocadosActivos.map(c => c.jugador_id),
          asistencia,
          evaluaciones,
          convocatoriasBD: idsConvocatoriaJugador
        }
      })

      setPartidos(partidosConDatos)

    } catch (error) {

      console.error('Error cargando partidos:', error)

      setErrorCarga(
        error.message || 'No se pudieron cargar los datos.'
      )

    } finally {
      setCargando(false)
    }
  }

  // ----------------------------------------------------
  // DATOS SELECCIONADOS
  // ----------------------------------------------------

  const partidoSeleccionado = partidos.find(
    partido => partido.id === partidoId
  )

  const equipoActual = equipos.find(
    equipo => equipo.id === partidoSeleccionado?.equipoId
  )

  const jugadoresEquipo = useMemo(() => {
    if (!partidoSeleccionado) return []

    return jugadores.filter(
      jugador =>
        jugador.equipoId === partidoSeleccionado.equipoId
    )
  }, [jugadores, partidoSeleccionado?.equipoId])

  const convocados = jugadoresEquipo.filter(
    jugador =>
      partidoSeleccionado?.convocados?.includes(jugador.id)
  )

  const jugadoresCampo = convocados.filter(
    jugador => jugador.posicion === 'campo'
  )

  const porteros = convocados.filter(
    jugador => jugador.posicion === 'portero'
  )

  // ----------------------------------------------------
  // ACTUALIZAR PARTIDO EN MEMORIA
  // ----------------------------------------------------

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

  // ----------------------------------------------------
  // CATEGORÍAS Y PARTIDOS
  // ----------------------------------------------------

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

  // ----------------------------------------------------
  // FORMULARIO
  // ----------------------------------------------------

  const abrirNuevoPartido = () => {
    setNuevoPartido({ ...partidoInicial })
    setModoEdicion(false)
    setPartidoId(null)
    setModalAbierto(false)
    setMostrarFormulario(true)
  }

  const editarPartido = () => {
    if (!partidoSeleccionado) return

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

  // ----------------------------------------------------
  // GUARDAR PARTIDO EN SUPABASE
  // ----------------------------------------------------

  const guardarPartido = async () => {

    if (
      !nuevoPartido.rival.trim() ||
      !nuevoPartido.fecha ||
      !equipoSeleccionado
    ) {
      alert('Completa el rival y la fecha del partido.')
      return
    }

    setGuardando(true)

    try {

      const datosBD = {
        rival: nuevoPartido.rival.trim(),
        fecha: nuevoPartido.fecha,
        hora: nuevoPartido.hora || null,
        pista: nuevoPartido.pista.trim() || null,
        local_visitante: nuevoPartido.localVisitante,
        equipo_id: equipoSeleccionado.id
      }

      if (modoEdicion && partidoId) {

        const { error } = await supabase
          .from('partidos')
          .update(datosBD)
          .eq('id', partidoId)

        if (error) throw error

        alert('Partido actualizado correctamente.')

      } else {

        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser()

        if (userError) throw userError
        if (!user) throw new Error('No hay un usuario autenticado.')

        const { error } = await supabase
          .from('partidos')
          .insert({
            ...datosBD,
            estado: 'pendiente',
            created_by: user.id
          })

        if (error) throw error

        alert('Partido creado correctamente.')
      }

      setMostrarFormulario(false)
      setPartidoId(null)

      await cargarDatos()

    } catch (error) {

      console.error('Error guardando partido:', error)

      alert(
        error.message || 'No se pudo guardar el partido.'
      )

    } finally {
      setGuardando(false)
    }
  }

  // ----------------------------------------------------
  // CONVOCATORIA CONECTADA A SUPABASE
  // ----------------------------------------------------

  const alternarConvocado = async jugador => {

    if (!partidoSeleccionado || guardando) return

    const partido = partidoSeleccionado
    const actuales = partido.convocados || []
    const estaConvocado = actuales.includes(jugador.id)

    const convocatoriaId =
      partido.convocatoriasBD?.[jugador.id]

    try {

      setGuardando(true)

      if (estaConvocado) {

        // Se conserva el registro histórico.
        // No se elimina de la base de datos.

        if (convocatoriaId) {
          const { error } = await supabase
            .from('convocatorias')
            .update({
              estado: 'descartado'
            })
            .eq('id', convocatoriaId)

          if (error) throw error
        }

        setPartidos(actualesPartidos =>
          actualesPartidos.map(p =>
            p.id === partido.id
              ? {
                  ...p,
                  convocados: p.convocados.filter(
                    id => id !== jugador.id
                  )
                }
              : p
          )
        )

        return
      }

      // Comprobar límites.

      const limite = jugador.posicion === 'portero' ? 2 : 8

      const total = actuales.filter(id => {
        const seleccionado = jugadoresEquipo.find(
          j => j.id === id
        )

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

      // Crear o reactivar convocatoria.

      const datosConvocatoria = {
        partido_id: partido.id,
        jugador_id: jugador.id,
        estado: 'convocado',
        es_portero: jugador.posicion === 'portero',
        dorsal:
          jugador.dorsal === '--'
            ? null
            : Number(jugador.dorsal)
      }

      const { data, error } = await supabase
        .from('convocatorias')
        .upsert(datosConvocatoria, {
          onConflict: 'partido_id,jugador_id'
        })
        .select('id, jugador_id')
        .single()

      if (error) throw error

      setPartidos(actualesPartidos =>
        actualesPartidos.map(p =>
          p.id === partido.id
            ? {
                ...p,
                convocados: [
                  ...(p.convocados || []),
                  jugador.id
                ],
                convocatoriasBD: {
                  ...p.convocatoriasBD,
                  [jugador.id]: data.id
                },
                asistencia: {
                  ...p.asistencia,
                  [jugador.id]: 'pendiente'
                }
              }
            : p
        )
      )

    } catch (error) {

      console.error('Error guardando convocatoria:', error)

      alert(
        error.message || 'No se pudo actualizar la convocatoria.'
      )

    } finally {
      setGuardando(false)
    }
  }

  // ----------------------------------------------------
  // ASISTENCIA CONECTADA A SUPABASE
  // ----------------------------------------------------

  const cambiarAsistencia = async (jugadorId, estado) => {

    if (!partidoSeleccionado || guardando) return

    const convocatoriaId =
      partidoSeleccionado.convocatoriasBD?.[jugadorId]

    if (!convocatoriaId) {
      alert('No se encuentra la convocatoria de este jugador.')
      return
    }

    try {

      setGuardando(true)

      const { error } = await supabase
        .from('convocatorias')
        .update({
          asistencia: asistenciaHaciaBD(estado)
        })
        .eq('id', convocatoriaId)

      if (error) throw error

      actualizarObjetoPartido(
        'asistencia',
        jugadorId,
        estado
      )

    } catch (error) {

      console.error('Error guardando asistencia:', error)

      alert(
        error.message || 'No se pudo guardar la asistencia.'
      )

    } finally {
      setGuardando(false)
    }
  }

  // ----------------------------------------------------
  // EVALUACIONES CONECTADAS A SUPABASE
  // ----------------------------------------------------

  const cambiarEvaluacion = async (jugadorId, criterio, nota) => {

    if (!partidoSeleccionado || guardando) return

    const convocatoriaId =
      partidoSeleccionado.convocatoriasBD?.[jugadorId]

    if (!convocatoriaId) {
      alert('Este jugador todavía no tiene una convocatoria guardada.')
      return
    }

    const evaluacionesActuales =
      partidoSeleccionado.evaluaciones?.[jugadorId] || {}

    const nuevosCriterios = {
      ...evaluacionesActuales,
      [criterio]: nota
    }

    try {

      setGuardando(true)

      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) {
        throw new Error('No hay un usuario autenticado.')
      }

      const { error } = await supabase
        .from('evaluaciones_partido')
        .upsert(
          {
            convocatoria_id: convocatoriaId,
            criterios: nuevosCriterios,
            evaluado_por: user.id
          },
          {
            onConflict: 'convocatoria_id'
          }
        )

      if (error) throw error

      actualizarPartido('evaluaciones', {
        ...partidoSeleccionado.evaluaciones,
        [jugadorId]: nuevosCriterios
      })

    } catch (error) {

      console.error('Error guardando evaluación:', error)

      alert(
        error.message || 'No se pudo guardar la evaluación.'
      )

    } finally {
      setGuardando(false)
    }
  }

  // ----------------------------------------------------
  // MEDIA DE EVALUACIÓN
  // ----------------------------------------------------

  const obtenerMedia = jugadorId => {

    const notas = Object.values(
      partidoSeleccionado?.evaluaciones?.[jugadorId] || {}
    ).filter(nota =>
      typeof nota === 'number' && nota >= 1 && nota <= 5
    )

    if (!notas.length) return '--'

    return (
      notas.reduce((total, nota) => total + nota, 0) /
      notas.length
    ).toFixed(2)
  }

  // ----------------------------------------------------
  // ACTUALIZAR RESULTADO Y ESTADO EN SUPABASE
  // ----------------------------------------------------

  const guardarResultado = async (estado = null) => {

    if (!partidoSeleccionado || guardando) return

    setGuardando(true)

    try {

      const datos = {
        goles_favor: partidoSeleccionado.golesFavor,
        goles_contra: partidoSeleccionado.golesContra
      }

      if (estado) {
        datos.estado = estadoHaciaBD(estado)
      }

      const { error } = await supabase
        .from('partidos')
        .update(datos)
        .eq('id', partidoSeleccionado.id)

      if (error) throw error

      await cargarDatos()

      alert(
        estado === 'Finalizado'
          ? 'Partido finalizado correctamente.'
          : 'Resultado guardado correctamente.'
      )

    } catch (error) {

      console.error('Error guardando resultado:', error)

      alert(
        error.message || 'No se pudo guardar el resultado.'
      )

    } finally {
      setGuardando(false)
    }
  }

  // ====================================================
  // CARGANDO
  // ====================================================

  if (cargando) {
    return (
      <div className="matches-page">
        <div className="match-information-card">
          <p>Conectando con Supabase y cargando partidos...</p>
        </div>
      </div>
    )
  }

  if (errorCarga) {
    return (
      <div className="matches-page">
        <div className="match-information-card">
          <h3>No se pudieron cargar los partidos</h3>
          <p>{errorCarga}</p>

          <button
            type="button"
            className="match-save-button"
            onClick={cargarDatos}
          >
            Reintentar
          </button>
        </div>
      </div>
    )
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

        {/* PESTAÑAS */}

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

        {/* PREPARTIDO */}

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

        {/* CONVOCATORIA */}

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

            {[
              { posicion: 'campo', titulo: 'Jugadores de campo' },
              { posicion: 'portero', titulo: 'Porteros' }
            ].map(grupo => (

              <div className="match-roster-section" key={grupo.posicion}>

                <h4>{grupo.titulo}</h4>

                <div className="match-roster-grid">

                  {jugadoresEquipo
                    .filter(j => j.posicion === grupo.posicion)
                    .map(jugador => {

                      const seleccionado =
                        partido.convocados.includes(jugador.id)

                      return (
                        <button
                          type="button"
                          key={jugador.id}
                          disabled={guardando}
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
            ))}

            {jugadoresEquipo.length === 0 && (
              <p className="match-placeholder">
                No hay jugadores activos inscritos en este equipo y temporada.
              </p>
            )}

          </div>
        )}

        {/* ASISTENCIA */}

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
                          { id: 'tarde', label: 'Llega tarde', icon: 'bi-clock-history' },
                          { id: 'no_asiste', label: 'No asiste', icon: 'bi-x-circle' },
                          { id: 'pendiente', label: 'Pendiente', icon: 'bi-hourglass' }
                        ].map(opcion => (
                          <button
                            type="button"
                            key={opcion.id}
                            disabled={guardando}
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

        {/* EVALUACIÓN */}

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
                                  disabled={guardando}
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

        {/* POSTPARTIDO */}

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
                className="match-save-button"
                disabled={guardando}
                onClick={() => guardarResultado()}
              >
                <i className="bi bi-save"></i>
                Guardar resultado
              </button>

              <button
                type="button"
                className="match-finish-button"
                disabled={guardando}
                onClick={() => guardarResultado('Finalizado')}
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
                    disabled={guardando}
                    onClick={guardarPartido}
                  >
                    {guardando ? 'Guardando...' : 'Guardar cambios'}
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

      {equipos.length === 0 && (
        <div className="match-information-card">
          <p>No hay equipos disponibles para tu usuario.</p>
        </div>
      )}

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
                      {partido.fecha} · {partido.hora || '--:--'}
                    </small>
                  </div>

                  <span>{partido.estado}</span>

                  <i className="bi bi-chevron-right"></i>

                </button>

              ))}

              {obtenerPartidosEquipo(equipoSeleccionado.id).length === 0 && (
                <p className="match-placeholder">
                  Todavía no hay partidos registrados para este equipo.
                </p>
              )}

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
                  disabled={guardando}
                  onClick={guardarPartido}
                >
                  {guardando ? 'Guardando...' : 'Crear partido'}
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
