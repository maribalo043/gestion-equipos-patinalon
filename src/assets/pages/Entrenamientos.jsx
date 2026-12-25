
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import PlanEntrenamiento from './PlanEntrenamiento'

// ==========================================
// CONFIGURACIÓN
// ==========================================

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

const estadosBD = {
  Programado: 'planificado',
  Realizado: 'realizado',
  Cancelado: 'cancelado',
}

const estadosInterfaz = {
  planificado: 'Programado',
  realizado: 'Realizado',
  cancelado: 'Cancelado',
}

const formularioInicial = {
  temporadaId: '',
  equiposIds: [],
  fecha: '',
  horaInicio: '',
  horaFin: '',
  ubicacion: '',
  objetivos: '',
  observaciones: '',
  estado: 'planificado',
}

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

function formatearFecha(fecha) {
  if (!fecha) return ''

  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatearEstado(estado) {
  return estadosInterfaz[estado] || estado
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

function normalizarHora(hora) {
  if (!hora) return ''

  return hora.substring(0, 5)
}

// ==========================================
// COMPONENTE
// ==========================================

function Entrenamientos() {
  // ------------------------------------------
  // DATOS DE SUPABASE
  // ------------------------------------------

  const [temporadas, setTemporadas] = useState([])
  const [equipos, setEquipos] = useState([])
  const [entrenamientos, setEntrenamientos] = useState([])

  const [jugadoresSesion, setJugadoresSesion] = useState([])

  // ------------------------------------------
  // ESTADOS DE INTERFAZ
  // ------------------------------------------

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [errorCarga, setErrorCarga] = useState('')
  const [error, setError] = useState('')

  const [equipoSeleccionado, setEquipoSeleccionado] = useState(null)
  const [sesionSeleccionada, setSesionSeleccionada] = useState(null)

  const [modalAbierto, setModalAbierto] = useState(false)

  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const [filtroTemporada, setFiltroTemporada] = useState('Todas')
  const [busqueda, setBusqueda] = useState('')

  // ------------------------------------------
  // SEGUIMIENTO Y PLANIFICACIÓN
  // ------------------------------------------

  const [seguimiento, setSeguimiento] = useState({})
  const [planificaciones, setPlanificaciones] = useState({})

  const [formulario, setFormulario] = useState(formularioInicial)

  // ==========================================
  // CARGAR DATOS GENERALES
  // ==========================================

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setErrorCarga('')

    try {
      const [
        temporadasResponse,
        equiposResponse,
        entrenamientosResponse,
        relacionesResponse,
      ] = await Promise.all([
        supabase
          .from('temporadas')
          .select('id, nombre, activa, fecha_inicio, fecha_fin')
          .order('fecha_inicio', { ascending: false }),

        supabase
          .from('equipos')
          .select('id, nombre, categoria, temporada_id')
          .order('nombre'),

        supabase
          .from('entrenamientos')
          .select(`
    id,
    temporada_id,
    fecha,
    hora_inicio,
    hora_fin,
    pista,
    objetivos,
    observaciones,
    estado
  `)
          .order('fecha', { ascending: false }),

        supabase
          .from('entrenamiento_equipos')
          .select('entrenamiento_id, equipo_id'),
      ])

      if (temporadasResponse.error) throw temporadasResponse.error
      if (equiposResponse.error) throw equiposResponse.error
      if (entrenamientosResponse.error) throw entrenamientosResponse.error
      if (relacionesResponse.error) throw relacionesResponse.error

      const temporadasData = temporadasResponse.data || []
      const equiposData = equiposResponse.data || []
      const entrenamientosData = entrenamientosResponse.data || []
      const relacionesData = relacionesResponse.data || []

      setTemporadas(temporadasData)
      setEquipos(equiposData)

      // Crear mapa de equipos por entrenamiento.
      const equiposPorEntrenamiento = {}

      relacionesData.forEach(relacion => {
        if (!equiposPorEntrenamiento[relacion.entrenamiento_id]) {
          equiposPorEntrenamiento[relacion.entrenamiento_id] = []
        }

        equiposPorEntrenamiento[relacion.entrenamiento_id].push(
          relacion.equipo_id
        )
      })

      // Adaptar los datos de Supabase a la interfaz.
      const entrenamientosAdaptados = entrenamientosData.map(sesion => {
        const idsRelacionados =
          equiposPorEntrenamiento[sesion.id] || []

        // Compatibilidad con la columna equipo_id existente.
        const idsEquipos = idsRelacionados

        const equiposSesion = equiposData.filter(equipo =>
          idsEquipos.includes(equipo.id)
        )

        const temporada = temporadasData.find(
          item => item.id === sesion.temporada_id
        )

        return {
          ...sesion,
          horaInicio: normalizarHora(sesion.hora_inicio),
          horaFin: normalizarHora(sesion.hora_fin),
          ubicacion: sesion.pista || '',
          equiposIds: idsEquipos,
          equipos: equiposSesion.map(equipo => equipo.nombre),
          equiposObjetos: equiposSesion,
          temporada: temporada?.nombre || 'Sin temporada',
          temporadaId: sesion.temporada_id,
        }
      })

      setEntrenamientos(entrenamientosAdaptados)
    } catch (err) {
      console.error('Error cargando entrenamientos:', err)

      setErrorCarga(
        err.message || 'No se pudieron cargar los datos de entrenamientos.'
      )
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  // ==========================================
  // CARGAR JUGADORES DE UNA SESIÓN
  // ==========================================

  const cargarJugadoresSesion = async sesion => {
    try {
      if (!sesion.equiposIds?.length) {
        setJugadoresSesion([])
        return
      }

      const { data: inscripciones, error: errorInscripciones } =
        await supabase
          .from('jugadores_equipos')
          .select(`
            jugador_id,
            equipo_id,
            temporada_id,
            dorsal,
            fecha_baja
          `)
          .in('equipo_id', sesion.equiposIds)
          .eq('temporada_id', sesion.temporadaId)
          .is('fecha_baja', null)

      if (errorInscripciones) throw errorInscripciones

      const jugadorIds = [
        ...new Set((inscripciones || []).map(item => item.jugador_id)),
      ]

      if (!jugadorIds.length) {
        setJugadoresSesion([])
        return
      }

      const { data: jugadores, error: errorJugadores } = await supabase
        .from('jugadores')
        .select('id, nombre, apellidos, activo')
        .in('id', jugadorIds)
        .eq('activo', true)
        .order('nombre')

      if (errorJugadores) throw errorJugadores

      const jugadoresAdaptados = (jugadores || []).map(jugador => {
        const inscripcionesJugador = (inscripciones || []).filter(
          inscripcion => inscripcion.jugador_id === jugador.id
        )

        const equipoInscripcion = inscripcionesJugador.find(
          inscripcion => inscripcion.equipo_id
        )

        const equipo = equipos.find(
          item => item.id === equipoInscripcion?.equipo_id
        )

        return {
          id: jugador.id,
          nombre: `${jugador.nombre} ${jugador.apellidos || ''}`.trim(),
          dorsal: equipoInscripcion?.dorsal ?? '--',
          equipo: equipo?.nombre || 'Sin equipo',
          equipoId: equipo?.id,
        }
      })

      setJugadoresSesion(jugadoresAdaptados)
    } catch (err) {
      console.error('Error cargando jugadores:', err)
      setErrorCarga(
        err.message || 'No se pudieron cargar los jugadores del entrenamiento.'
      )
      setJugadoresSesion([])
    }
  }
  // ==========================================
  // CARGAR PLANIFICACIÓN DE UNA SESIÓN
  // ==========================================

  const cargarPlanificacionSesion = async sesion => {
    // 1. Obtener los ejercicios asociados al entrenamiento.
    const {
      data: relaciones,
      error: errorRelaciones,
    } = await supabase
      .from('entrenamiento_ejercicios')
      .select(`
        id,
        entrenamiento_id,
        ejercicio_id,
        orden,
        bloque,
        duracion,
        descripcion_personalizada,
        observaciones
      `)
      .eq('entrenamiento_id', sesion.id)
      .order('orden', { ascending: true })

    if (errorRelaciones) throw errorRelaciones

    // Si todavía no hay ejercicios, devolver listas vacías.
    if (!relaciones?.length) {
      return {
        jugadores: [],
        porteros: [],
      }
    }

    // 2. Obtener los identificadores de los ejercicios.
    const ejerciciosIds = [
      ...new Set(relaciones.map(item => item.ejercicio_id)),
    ]

    // 3. Consultar los datos del catálogo.
    const {
      data: ejercicios,
      error: errorEjercicios,
    } = await supabase
      .from('ejercicios')
      .select(`
        id,
        nombre,
        descripcion,
        tipo,
        duracion,
        imagen_url,
        video_url,
        material,
        categoria,
        nivel,
        observaciones
      `)
      .in('id', ejerciciosIds)

    if (errorEjercicios) throw errorEjercicios

    // Crear un mapa para localizar rápidamente cada ejercicio.
    const ejerciciosPorId = {}

    ;(ejercicios || []).forEach(ejercicio => {
      ejerciciosPorId[ejercicio.id] = ejercicio
    })

    // 4. Adaptar los datos al formato que utiliza PlanEntrenamiento.
    const ejerciciosJugadores = []
    const ejerciciosPorteros = []

    relaciones.forEach(relacion => {
      const ejercicio = ejerciciosPorId[relacion.ejercicio_id]

      // Ignorar relaciones cuyo ejercicio ya no esté disponible.
      if (!ejercicio) return

      const ejercicioAdaptado = {
  // Identificador de la relación con el entrenamiento
  id: relacion.id,

  // Identificador del catálogo compartido
  ejercicioId: ejercicio.id,

  nombre: ejercicio.nombre,

  descripcion:
    relacion.descripcion_personalizada ??
    ejercicio.descripcion ??
    '',

  duracion:
    relacion.duracion ??
    ejercicio.duracion ??
    10,

  esquema: ejercicio.imagen_url || '',
  imagenUrl: ejercicio.imagen_url || '',
  videoUrl: ejercicio.video_url || '',
  material: ejercicio.material || '',
  categoria: ejercicio.categoria || '',
  nivel: ejercicio.nivel || '',
  tipo: ejercicio.tipo,

  bloque: relacion.bloque,
  orden: relacion.orden,

  observaciones:
    relacion.observaciones ??
    ejercicio.observaciones ??
    '',
}

      // 5. Separar jugadores y porteros.
      const esPorteros =
        relacion.bloque === 'porteros' ||
        (!relacion.bloque && ejercicio.tipo === 'porteros')

      if (esPorteros) {
        ejerciciosPorteros.push(ejercicioAdaptado)
      } else {
        ejerciciosJugadores.push(ejercicioAdaptado)
      }
    })

    return {
      jugadores: ejerciciosJugadores,
      porteros: ejerciciosPorteros,
    }
  }


  // ==========================================
  // EQUIPOS FILTRADOS DEL FORMULARIO
  // ==========================================

  const equiposFiltrados = useMemo(() => {
    return equipos.filter(
      equipo => equipo.temporada_id === formulario.temporadaId
    )
  }, [equipos, formulario.temporadaId])

  // ==========================================
  // SESIONES DEL EQUIPO
  // ==========================================

  const sesionesEquipo = useMemo(() => {
    if (!equipoSeleccionado) return []

    return entrenamientos
      .filter(sesion =>
        sesion.equiposIds?.includes(equipoSeleccionado.id)
      )
      .filter(sesion =>
        filtroEstado === 'Todos' ||
        sesion.estado === filtroEstado
      )
      .filter(sesion => {
        const texto = busqueda.toLowerCase()

        return (
          (sesion.ubicacion || '').toLowerCase().includes(texto) ||
          (sesion.objetivos || '').toLowerCase().includes(texto) ||
          (sesion.temporada || '').toLowerCase().includes(texto)
        )
      })
      .filter(sesion =>
        filtroTemporada === 'Todas' ||
        sesion.temporadaId === filtroTemporada
      )
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
  }, [
    entrenamientos,
    equipoSeleccionado,
    filtroEstado,
    filtroTemporada,
    busqueda,
  ])

  // ==========================================
  // ESTADÍSTICAS
  // ==========================================

  const estadisticas = useMemo(() => ({
    total: entrenamientos.length,

    realizados: entrenamientos.filter(
      item => item.estado === 'realizado'
    ).length,

    programados: entrenamientos.filter(
      item => item.estado === 'planificado'
    ).length,

    cancelados: entrenamientos.filter(
      item => item.estado === 'cancelado'
    ).length,
  }), [entrenamientos])

  // ==========================================
  // FORMULARIO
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

  const actualizarEquipos = id => {
    setFormulario(prev => ({
      ...prev,
      equiposIds: prev.equiposIds.includes(id)
        ? prev.equiposIds.filter(item => item !== id)
        : [...prev.equiposIds, id],
    }))

    setError('')
  }

  const abrirModal = () => {
    const temporadaActiva = temporadas.find(item => item.activa)

    setFormulario({
      ...formularioInicial,
      temporadaId: temporadaActiva?.id || '',
    })

    setError('')
    setModalAbierto(true)
  }

  const cerrarModal = () => {
    if (guardando) return

    setModalAbierto(false)
    setError('')
  }

  // ==========================================
  // GUARDAR ENTRENAMIENTO
  // ==========================================

  
  const guardarEntrenamiento = async e => {
    e.preventDefault()

    setError('')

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

    setGuardando(true)

    try {
      // 1. Obtener el usuario autenticado
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) throw userError

      if (!user) {
        throw new Error(
          'No se ha podido identificar al usuario. Inicia sesión de nuevo.'
        )
      }

      // 2. Preparar el entrenamiento
      const nuevoEntrenamiento = {
        temporada_id: formulario.temporadaId,
        created_by: user.id,
        fecha: formulario.fecha,
        hora_inicio: formulario.horaInicio || null,
        hora_fin: formulario.horaFin || null,
        pista: formulario.ubicacion.trim() || null,
        objetivos: formulario.objetivos.trim() || null,
        observaciones: formulario.observaciones.trim() || null,
        estado: formulario.estado,
      }

      // 3. Insertar el entrenamiento
      const {
        data: entrenamientoCreado,
        error: errorEntrenamiento,
      } = await supabase
        .from('entrenamientos')
        .insert(nuevoEntrenamiento)
        .select()
        .single()

      if (errorEntrenamiento) throw errorEntrenamiento

      // 4. Relacionar todos los equipos seleccionados
      const relaciones = formulario.equiposIds.map(equipoId => ({
        entrenamiento_id: entrenamientoCreado.id,
        equipo_id: equipoId,
      }))

      const { error: errorRelaciones } = await supabase
        .from('entrenamiento_equipos')
        .insert(relaciones)

      if (errorRelaciones) {
        // Intentar revertir la creación si falla la relación
        const { error: errorRollback } = await supabase
          .from('entrenamientos')
          .delete()
          .eq('id', entrenamientoCreado.id)

        if (errorRollback) {
          console.error(
            'Error revirtiendo el entrenamiento:',
            errorRollback
          )
        }

        throw errorRelaciones
      }

      // 5. Cerrar formulario y actualizar los datos
      setModalAbierto(false)
      setFormulario(formularioInicial)

      await cargarDatos()

    } catch (err) {
      console.error('Error guardando entrenamiento:', err)

      setError(
        err.message || 'No se pudo guardar el entrenamiento.'
      )
    } finally {
      setGuardando(false)
    }
  }


  // ==========================================
  // NAVEGACIÓN
  // ==========================================

  
  const abrirSesion = async sesion => {
    setSesionSeleccionada(sesion)
    setJugadoresSesion([])
    setErrorCarga('')

    // Evitar mostrar datos de una planificación anterior.
    setPlanificaciones(prev => ({
      ...prev,
      [sesion.id]: {
        jugadores: [],
        porteros: [],
      },
    }))

    try {
      // Cargar jugadores y planificación de la sesión.
      const [, planificacion] = await Promise.all([
        cargarJugadoresSesion(sesion),
        cargarPlanificacionSesion(sesion),
      ])

      // Guardar la planificación recuperada de Supabase.
      setPlanificaciones(prev => ({
        ...prev,
        [sesion.id]: planificacion,
      }))

    } catch (err) {
      console.error(
        'Error cargando la planificación del entrenamiento:',
        err
      )

      setErrorCarga(
        err.message ||
        'No se pudo cargar la planificación del entrenamiento.'
      )
    }

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }


  const volverASesiones = () => {
    setSesionSeleccionada(null)
    setJugadoresSesion([])
    setErrorCarga('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const volverAEquipos = () => {
    setEquipoSeleccionado(null)
    setSesionSeleccionada(null)
    setJugadoresSesion([])
    setFiltroEstado('Todos')
    setFiltroTemporada('Todas')
    setBusqueda('')
    setErrorCarga('')
  }

  // ==========================================
  // SEGUIMIENTO
  // ==========================================

  const obtenerRegistro = (sesionId, jugadorId) =>
    seguimiento[sesionId]?.[jugadorId] || crearRegistroInicial()

  const actualizarAsistencia = (sesionId, jugadorId, estado) => {
    setSeguimiento(prev => {
      const registro =
        prev[sesionId]?.[jugadorId] || crearRegistroInicial()

      return {
        ...prev,
        [sesionId]: {
          ...prev[sesionId],
          [jugadorId]: { ...registro, estado },
        },
      }
    })
  }

  const actualizarValoracion = (
    sesionId,
    jugadorId,
    criterio,
    nota
  ) => {
    setSeguimiento(prev => {
      const registro =
        prev[sesionId]?.[jugadorId] || crearRegistroInicial()

      return {
        ...prev,
        [sesionId]: {
          ...prev[sesionId],
          [jugadorId]: { ...registro, [criterio]: nota },
        },
      }
    })
  }

  // ==========================================
  // PLANIFICACIÓN
  // ==========================================

  const actualizarPlanificacion = async (sesionId, tipo, ejercicios) => {
  const planAnterior = planificaciones[sesionId] || {
    jugadores: [],
    porteros: [],
  }

  const listaAnterior = planAnterior[tipo] || []

  const otroTipo = tipo === 'jugadores' ? 'porteros' : 'jugadores'
  const otraLista = planAnterior[otroTipo] || []

  try {
    setErrorCarga('')

    const { data: userData, error: userError } =
      await supabase.auth.getUser()

    if (userError) throw userError
    if (!userData.user) throw new Error('Usuario no autenticado.')

    // Obtener el club del usuario mediante la función existente.
    const { data: clubData, error: clubError } =
      await supabase.rpc('mi_club_id')

    if (clubError) throw clubError

    const clubId = typeof clubData === 'string'
      ? clubData
      : Array.isArray(clubData)
        ? clubData[0]?.mi_club_id
        : clubData?.mi_club_id

    if (!clubId) {
      throw new Error('No se ha podido identificar el club.')
    }

    // Identificar los ejercicios eliminados de esta sesión.
    const idsActuales = ejercicios
      .filter(item => item.id)
      .map(item => item.id)

    const eliminados = listaAnterior.filter(
      item => !idsActuales.includes(item.id)
    )

    // Eliminar exclusivamente las asociaciones.
    for (const ejercicio of eliminados) {
      const { error } = await supabase
        .from('entrenamiento_ejercicios')
        .delete()
        .eq('id', ejercicio.id)
        .eq('entrenamiento_id', sesionId)

      if (error) throw error
    }

    // Reservar órdenes temporales para evitar conflictos
    // con la restricción UNIQUE (entrenamiento_id, orden).
    const maxOrden = Math.max(
      0,
      ...listaAnterior.map(item => Number(item.orden || 0)),
      ...otraLista.map(item => Number(item.orden || 0))
    )

    const ordenTemporal = maxOrden + ejercicios.length + 100

    const ejerciciosGuardados = []

    for (let i = 0; i < ejercicios.length; i++) {
      const ejercicio = ejercicios[i]

      let ejercicioId = ejercicio.ejercicioId

      // NUEVO EJERCICIO: primero se crea en el catálogo.
      if (!ejercicioId) {
        const nuevoEjercicio = {
          club_id: clubId,
          created_by: userData.user.id,
          nombre: ejercicio.nombre.trim(),
          descripcion: ejercicio.descripcion || null,
          tipo: tipo === 'porteros' ? 'porteros' : 'jugadores',
          duracion: Number(ejercicio.duracion),
          imagen_url: ejercicio.esquema || null,
          video_url: ejercicio.videoUrl || null,
          material: ejercicio.material || null,
          categoria: ejercicio.categoria || null,
          nivel: ejercicio.nivel || null,
          observaciones: ejercicio.observaciones || null,
        }

        const { data, error } = await supabase
          .from('ejercicios')
          .insert(nuevoEjercicio)
          .select()
          .single()

        if (error) throw error

        ejercicioId = data.id
      }

      const datosRelacion = {
        entrenamiento_id: sesionId,
        ejercicio_id: ejercicioId,
        orden: ordenTemporal + i,
        bloque: tipo,
        duracion: Number(ejercicio.duracion),
        descripcion_personalizada: ejercicio.descripcion || null,
        observaciones: ejercicio.observaciones || null,
      }

      let relacionGuardada

      // EJERCICIO EXISTENTE: modificar únicamente su relación.
      if (ejercicio.id) {
        const { data, error } = await supabase
          .from('entrenamiento_ejercicios')
          .update(datosRelacion)
          .eq('id', ejercicio.id)
          .eq('entrenamiento_id', sesionId)
          .select()
          .single()

        if (error) throw error

        relacionGuardada = data
      } else {
        // NUEVA ASOCIACIÓN.
        const { data, error } = await supabase
          .from('entrenamiento_ejercicios')
          .insert(datosRelacion)
          .select()
          .single()

        if (error) throw error

        relacionGuardada = data
      }

      ejerciciosGuardados.push({
        ...ejercicio,
        id: relacionGuardada.id,
        ejercicioId,
        bloque: tipo,
        orden: relacionGuardada.orden,
      })
    }

    // Establecer el orden definitivo sin colisiones.
    // Los ejercicios de la otra pestaña conservan su orden.
    const ordenInicial = Math.max(
      0,
      ...otraLista.map(item => Number(item.orden || 0))
    )

    for (let i = 0; i < ejerciciosGuardados.length; i++) {
      const nuevoOrden = ordenInicial + i + 1

      const { error } = await supabase
        .from('entrenamiento_ejercicios')
        .update({ orden: nuevoOrden })
        .eq('id', ejerciciosGuardados[i].id)
        .eq('entrenamiento_id', sesionId)

      if (error) throw error

      ejerciciosGuardados[i].orden = nuevoOrden
    }

    // Actualizar React únicamente después de guardar correctamente.
    setPlanificaciones(prev => ({
      ...prev,
      [sesionId]: {
        ...prev[sesionId],
        [tipo]: ejerciciosGuardados,
      },
    }))

    return ejerciciosGuardados

  } catch (err) {
    console.error('Error guardando planificación:', err)

    throw err
  }
}

  // ==========================================
  // ESTADÍSTICAS DE SESIÓN
  // ==========================================

  const obtenerEstadisticasSesion = sesion => {
    const asistentes = jugadoresSesion.filter(jugador => {
      const estado = obtenerRegistro(sesion.id, jugador.id).estado

      return estado === 'Asistió' || estado === 'Llegó tarde'
    })

    const evaluados = asistentes
      .map(jugador =>
        calcularMediaJugador(
          obtenerRegistro(sesion.id, jugador.id)
        )
      )
      .filter(media => media !== null)

    const media = evaluados.length
      ? evaluados.reduce((total, valor) => total + valor, 0) /
      evaluados.length
      : null

    return {
      media,
      asistentes: asistentes.length,
      evaluados: evaluados.length,
      total: jugadoresSesion.length,
    }
  }

  // ==========================================
  // MODAL DE CREACIÓN
  // ==========================================

  const renderModal = () => (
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
            disabled={guardando}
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

                {temporadas.map(temporada => (
                  <option
                    key={temporada.id}
                    value={temporada.id}
                  >
                    {temporada.nombre}
                    {temporada.activa ? ' (Activa)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="training-form-group">
              <label>Equipos participantes *</label>

              <div className="training-category-selector">
                {!formulario.temporadaId ? (
                  <p>Primero debes seleccionar una temporada.</p>
                ) : equiposFiltrados.length === 0 ? (
                  <p>No hay equipos registrados en esta temporada.</p>
                ) : (
                  equiposFiltrados.map(equipo => (
                    <label
                      className="training-category-option"
                      key={equipo.id}
                    >
                      <input
                        type="checkbox"
                        checked={formulario.equiposIds.includes(equipo.id)}
                        onChange={() => actualizarEquipos(equipo.id)}
                      />

                      <span>
                        {equipo.nombre}
                        {equipo.categoria &&
                          equipo.categoria !== equipo.nombre
                          ? ` · ${equipo.categoria}`
                          : ''}
                      </span>
                    </label>
                  ))
                )}
              </div>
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
                  <option value="planificado">Planificado</option>
                  <option value="realizado">Realizado</option>
                  <option value="cancelado">Cancelado</option>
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
                name="ubicacion"
                value={formulario.ubicacion}
                onChange={actualizarCampo}
                placeholder="Ej. Polideportivo de Riaño"
              />
            </div>

            <h3>Planificación</h3>

            <div className="training-form-group">
              <label>Objetivos</label>

              <textarea
                name="objetivos"
                value={formulario.objetivos}
                onChange={actualizarCampo}
                rows="3"
              />
            </div>

            <div className="training-form-group">
              <label>Observaciones</label>

              <textarea
                name="observaciones"
                value={formulario.observaciones}
                onChange={actualizarCampo}
                rows="3"
              />
            </div>

            {error && (
              <div className="training-form-error">
                {error}
              </div>
            )}
          </div>

          <div className="training-modal-footer">
            <button
              type="button"
              className="training-cancel-button"
              onClick={cerrarModal}
              disabled={guardando}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="training-save-button"
              disabled={guardando}
            >
              {guardando ? (
                <>
                  <i className="bi bi-arrow-repeat"></i>
                  Guardando...
                </>
              ) : (
                <>
                  <i className="bi bi-check-lg"></i>
                  Guardar entrenamiento
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )

  // ==========================================
  // ESTADO DE CARGA
  // ==========================================

  if (cargando) {
    return (
      <div className="trainings-page">
        <div className="training-empty">
          <i className="bi bi-arrow-repeat"></i>
          <h4>Cargando entrenamientos...</h4>
          <p>Consultando la información de CD Patinalon.</p>
        </div>
      </div>
    )
  }

  // ==========================================
  // ERROR DE CARGA
  // ==========================================

  if (errorCarga && !entrenamientos.length) {
    return (
      <div className="trainings-page">
        <div className="training-empty">
          <i className="bi bi-exclamation-circle"></i>
          <h4>No se pudieron cargar los entrenamientos</h4>
          <p>{errorCarga}</p>

          <button
            className="training-create-button"
            onClick={cargarDatos}
          >
            <i className="bi bi-arrow-clockwise"></i>
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  // ==========================================
  // VISTA DE DETALLE DE SESIÓN
  // ==========================================

  if (sesionSeleccionada) {
    const sesion = sesionSeleccionada
    const stats = obtenerEstadisticasSesion(sesion)

    return (
      <div className="trainings-page">
        <div className="training-session-detail-header">
          <div>
            <span className="page-eyebrow">
              SEGUIMIENTO DEPORTIVO
            </span>

            <h2>{sesion.equipos.join(' + ') || 'Entrenamiento'}</h2>

            <p>
              {formatearFecha(sesion.fecha)} · {sesion.temporada}
            </p>
          </div>

          <button
            className="training-cancel-button"
            onClick={volverASesiones}
          >
            <i className="bi bi-arrow-left"></i>
            Volver a sesiones
          </button>
        </div>

        {errorCarga && (
          <div className="training-form-error">
            {errorCarga}
          </div>
        )}

        <div className="training-session-info">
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
                <small>Estado</small>
                <strong>{formatearEstado(sesion.estado)}</strong>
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

        <div className="training-session-average">
          <div>
            <span>Media general de la sesión</span>

            <strong>
              {formatearMedia(stats.media)} <small>/ 5</small>
            </strong>

            <p>
              Promedio de las medias individuales de los jugadores
              asistentes evaluados.
            </p>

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
          jugadores={jugadoresSesion}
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
  // VISTA GENERAL DE EQUIPOS
  // ==========================================

  if (!equipoSeleccionado) {
    return (
      <div className="trainings-page">
        <div className="trainings-heading">
          <div>
            <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
            <h2>Entrenamientos</h2>
            <p>
              Selecciona un equipo para consultar sus sesiones.
            </p>
          </div>

          <button
            className="training-create-button"
            onClick={abrirModal}
          >
            <i className="bi bi-plus-lg"></i>
            Nuevo entrenamiento
          </button>
        </div>

        <div className="training-stats">
          <div className="training-stat-card">
            <div className="training-stat-icon blue">
              <i className="bi bi-calendar3"></i>
            </div>
            <div>
              <span>Total de sesiones</span>
              <strong>{estadisticas.total}</strong>
            </div>
          </div>

          <div className="training-stat-card">
            <div className="training-stat-icon green">
              <i className="bi bi-check-circle"></i>
            </div>
            <div>
              <span>Realizados</span>
              <strong>{estadisticas.realizados}</strong>
            </div>
          </div>

          <div className="training-stat-card">
            <div className="training-stat-icon orange">
              <i className="bi bi-clock"></i>
            </div>
            <div>
              <span>Programados</span>
              <strong>{estadisticas.programados}</strong>
            </div>
          </div>
        </div>

        <section className="training-list-section">
          <div className="training-list-heading">
            <div>
              <h3>Seleccionar equipo</h3>
              <p>
                Accede al historial de entrenamientos de cada categoría.
              </p>
            </div>

            <span className="training-count">
              {equipos.length} equipos
            </span>
          </div>

          {equipos.length === 0 ? (
            <div className="training-empty">
              <i className="bi bi-people"></i>
              <h4>No hay equipos registrados</h4>
              <p>
                Comprueba que existen equipos en la sección Equipos.
              </p>
            </div>
          ) : (
            <div className="training-team-grid">
              {equipos.map(equipo => {
                const sesiones = entrenamientos.filter(sesion =>
                  sesion.equiposIds?.includes(equipo.id)
                )

                const temporada = temporadas.find(
                  item => item.id === equipo.temporada_id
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
                      <p>{temporada?.nombre || 'Sin temporada'}</p>
                      <span>
                        {sesiones.length} sesiones registradas
                      </span>
                    </div>

                    <i className="bi bi-chevron-right training-team-arrow"></i>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {errorCarga && (
          <div className="training-form-error">
            {errorCarga}
          </div>
        )}

        {modalAbierto && renderModal()}
      </div>
    )
  }

  // ==========================================
  // VISTA DE SESIONES DEL EQUIPO
  // ==========================================

  return (
    <div className="trainings-page">
      <div className="trainings-heading">
        <div>
          <span className="page-eyebrow">GESTIÓN DEPORTIVA</span>
          <h2>{equipoSeleccionado.nombre}</h2>
          <p>
            Consulta y organiza las sesiones de este equipo.
          </p>
        </div>

        <button
          className="training-create-button"
          onClick={abrirModal}
        >
          <i className="bi bi-plus-lg"></i>
          Nuevo entrenamiento
        </button>
      </div>

      <button
        className="training-back-link"
        onClick={volverAEquipos}
      >
        <i className="bi bi-arrow-left"></i>
        Todos los equipos
      </button>

      <section className="training-list-section">
        <div className="training-list-heading">
          <div>
            <h3>
              Sesiones de {equipoSeleccionado.nombre}
            </h3>
            <p>
              Selecciona una sesión para abrir su planificación y evaluación.
            </p>
          </div>

          <span className="training-count">
            {sesionesEquipo.length} sesiones
          </span>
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

          <select
            value={filtroTemporada}
            onChange={e => setFiltroTemporada(e.target.value)}
          >
            <option value="Todas">Todas las temporadas</option>

            {temporadas.map(temporada => (
              <option key={temporada.id} value={temporada.id}>
                {temporada.nombre}
              </option>
            ))}
          </select>

          <select
            value={filtroEstado}
            onChange={e => setFiltroEstado(e.target.value)}
          >
            <option value="Todos">Todos los estados</option>
            <option value="planificado">Programados</option>
            <option value="realizado">Realizados</option>
            <option value="cancelado">Cancelados</option>
          </select>
        </div>

        <div className="training-list">
          {sesionesEquipo.length ? (
            sesionesEquipo.map(sesion => (
              <article
                className="training-item"
                key={sesion.id}
              >
                <div className="training-date-icon">
                  <i className="bi bi-calendar-event"></i>
                </div>

                <div className="training-information">
                  <div className="training-title-row">
                    <h4>{sesion.equipos.join(' + ')}</h4>

                    <span
                      className={`training-status ${sesion.estado === 'realizado'
                        ? 'completed'
                        : sesion.estado === 'cancelado'
                          ? 'cancelled'
                          : 'scheduled'
                        }`}
                    >
                      {formatearEstado(sesion.estado)}
                    </span>
                  </div>

                  <p>
                    <i className="bi bi-calendar3"></i>
                    {' '}{formatearFecha(sesion.fecha)}
                  </p>

                  <div className="training-details">
                    <span>
                      <i className="bi bi-clock"></i>
                      {' '}{sesion.horaInicio || '--:--'} - {sesion.horaFin || '--:--'}
                    </span>

                    <span>
                      <i className="bi bi-geo-alt"></i>
                      {' '}{sesion.ubicacion || 'Sin ubicación'}
                    </span>

                    <span>
                      <i className="bi bi-trophy"></i>
                      {' '}{sesion.temporada}
                    </span>
                  </div>
                </div>

                <button
                  className="training-view-button"
                  onClick={() => abrirSesion(sesion)}
                  title="Abrir sesión"
                >
                  <i className="bi bi-chevron-right"></i>
                </button>
              </article>
            ))
          ) : (
            <div className="training-empty">
              <i className="bi bi-calendar-x"></i>
              <h4>No hay entrenamientos</h4>
              <p>
                No se han encontrado sesiones para este equipo.
              </p>
            </div>
          )}
        </div>
      </section>

      {modalAbierto && renderModal()}
    </div>
  )
}

export default Entrenamientos
