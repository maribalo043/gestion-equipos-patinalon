
import { useMemo, useState } from 'react'
import '../css/StylePlanEntrenamiento.css'

const ejercicioVacio = {
  nombre: '',
  descripcion: '',
  duracion: 10,
  esquema: '',
}

function PlanEntrenamiento({
  sesion,
  planificacion,
  onActualizarPlanificacion,
  jugadores = [],
  criterios = [],
  estadosAsistencia = [],
  obtenerRegistro,
  actualizarAsistencia,
  actualizarValoracion,
  calcularMediaJugador,
  formatearMedia,
}) {
  const [pestana, setPestana] = useState('jugadores')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [tipoEditando, setTipoEditando] = useState('jugadores')
  const [formulario, setFormulario] = useState({ ...ejercicioVacio })

  // Estados de guardado y errores
  const [guardandoPlan, setGuardandoPlan] = useState(false)
  const [errorPlan, setErrorPlan] = useState('')

  // Las listas proceden de la planificación recuperada de Supabase.
  // Si no existen ejercicios guardados, comenzamos con listas vacías.
  const ejerciciosJugadores = planificacion?.jugadores ?? []
  const ejerciciosPorteros = planificacion?.porteros ?? []

  const ejerciciosActuales =
    pestana === 'porteros' ? ejerciciosPorteros : ejerciciosJugadores

  const duracionTotal = useMemo(
    () =>
      ejerciciosActuales.reduce(
        (total, ejercicio) =>
          total + Number(ejercicio.duracion || 0),
        0
      ),
    [ejerciciosActuales]
  )

  // ==========================================
  // FORMULARIO
  // ==========================================

  const actualizarCampo = e => {
    const { name, value } = e.target

    setFormulario(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const subirEsquema = e => {
    const archivo = e.target.files?.[0]

    if (!archivo) return

    if (!archivo.type.startsWith('image/')) {
      alert('Selecciona un archivo de imagen.')
      e.target.value = ''
      return
    }

    const lector = new FileReader()

    lector.onload = () => {
      setFormulario(prev => ({
        ...prev,
        esquema: lector.result,
      }))
    }

    lector.onerror = () => {
      setErrorPlan('No se ha podido cargar la imagen.')
    }

    lector.readAsDataURL(archivo)
  }

  const cerrarFormulario = () => {
    if (guardandoPlan) return

    setMostrarFormulario(false)
    setFormulario({ ...ejercicioVacio })
    setEditandoId(null)
    setErrorPlan('')
  }

  const abrirNuevo = () => {
    setFormulario({ ...ejercicioVacio })
    setEditandoId(null)
    setTipoEditando(pestana)
    setErrorPlan('')
    setMostrarFormulario(true)
  }

  const abrirEdicion = ejercicio => {
    setFormulario({
      ...ejercicio,
      duracion: Number(ejercicio.duracion || 10),
    })

    setEditandoId(ejercicio.id)
    setTipoEditando(pestana)
    setErrorPlan('')
    setMostrarFormulario(true)
  }

  // ==========================================
  // GUARDAR EJERCICIO EN SUPABASE
  // ==========================================

  const guardarEjercicio = async e => {
    e.preventDefault()

    if (!formulario.nombre.trim()) {
      setErrorPlan('El nombre del ejercicio es obligatorio.')
      return
    }

    const duracion = Number(formulario.duracion)

    if (!Number.isFinite(duracion) || duracion < 1) {
      setErrorPlan('La duración debe ser de al menos un minuto.')
      return
    }

    if (guardandoPlan) return

    setGuardandoPlan(true)
    setErrorPlan('')

    try {
      const listaActual =
        tipoEditando === 'porteros'
          ? ejerciciosPorteros
          : ejerciciosJugadores

      let nuevos

      if (editandoId !== null) {
        // Modificar un ejercicio existente.
        nuevos = listaActual.map(ejercicio =>
          ejercicio.id === editandoId
            ? {
                ...formulario,
                id: editandoId,
                nombre: formulario.nombre.trim(),
                duracion,
              }
            : ejercicio
        )
      } else {
        // Crear un ejercicio nuevo.
        nuevos = [
          ...listaActual,
          {
            ...formulario,
            nombre: formulario.nombre.trim(),
            duracion,
          },
        ]
      }

      // Esperamos a que el componente padre guarde los cambios.
      await onActualizarPlanificacion(tipoEditando, nuevos)

      setFormulario({ ...ejercicioVacio })
      setEditandoId(null)
      setMostrarFormulario(false)
      setErrorPlan('')
    } catch (error) {
      console.error('Error guardando ejercicio:', error)

      setErrorPlan(
        error?.message ||
        'No se ha podido guardar el ejercicio. Comprueba la conexión e inténtalo de nuevo.'
      )
    } finally {
      setGuardandoPlan(false)
    }
  }

  // ==========================================
  // ELIMINAR EJERCICIO
  // ==========================================

  const eliminarEjercicio = async id => {
    if (guardandoPlan) return

    const confirmar = window.confirm(
      '¿Eliminar este ejercicio de la planificación?'
    )

    if (!confirmar) return

    setGuardandoPlan(true)
    setErrorPlan('')

    try {
      const listaActual =
        pestana === 'porteros'
          ? ejerciciosPorteros
          : ejerciciosJugadores

      const nuevos = listaActual.filter(
        ejercicio => ejercicio.id !== id
      )

      await onActualizarPlanificacion(pestana, nuevos)
    } catch (error) {
      console.error('Error eliminando ejercicio:', error)

      setErrorPlan(
        error?.message ||
        'No se ha podido eliminar el ejercicio.'
      )
    } finally {
      setGuardandoPlan(false)
    }
  }

  // ==========================================
  // CAMBIAR ORDEN DE LOS EJERCICIOS
  // ==========================================

  const moverEjercicio = async (indice, direccion) => {
    if (guardandoPlan) return

    const nuevoIndice = indice + direccion

    if (
      nuevoIndice < 0 ||
      nuevoIndice >= ejerciciosActuales.length
    ) {
      return
    }

    const copia = [...ejerciciosActuales]

    ;[copia[indice], copia[nuevoIndice]] = [
      copia[nuevoIndice],
      copia[indice],
    ]

    setGuardandoPlan(true)
    setErrorPlan('')

    try {
      await onActualizarPlanificacion(pestana, copia)
    } catch (error) {
      console.error('Error cambiando el orden:', error)

      setErrorPlan(
        error?.message ||
        'No se ha podido actualizar el orden de los ejercicios.'
      )
    } finally {
      setGuardandoPlan(false)
    }
  }

  // ==========================================
  // DATOS DE ASISTENCIA Y EVALUACIÓN
  // ==========================================

  const categorias = sesion.equipos || []

  const jugadoresPorEquipo = categorias.map(categoria => ({
    categoria,
    jugadores: jugadores
      .filter(jugador => jugador.equipo === categoria)
      .sort((a, b) => a.nombre.localeCompare(b.nombre)),
  }))

  const jugadoresEvaluados = jugadores.filter(jugador => {
    const registro = obtenerRegistro(sesion.id, jugador.id)

    const asistio =
      registro.estado === 'Asistió' ||
      registro.estado === 'Llegó tarde'

    return (
      asistio &&
      calcularMediaJugador(registro) !== null
    )
  })

  const medias = jugadoresEvaluados.map(jugador =>
    calcularMediaJugador(
      obtenerRegistro(sesion.id, jugador.id)
    )
  )

  const mediaGeneral = medias.length
    ? medias.reduce((total, media) => total + media, 0) /
      medias.length
    : null

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <div className="plan-page">

      {/* CABECERA DE LA SESIÓN */}

      <div className="plan-session-heading">
        <div>
          <span className="page-eyebrow">
            PLANIFICACIÓN DEPORTIVA
          </span>

          <h2>Plan de la sesión</h2>

          <p>
            {(sesion.equipos || []).join(' + ')} · {sesion.temporada}
          </p>
        </div>

        <span
          className={`training-status ${
            sesion.estado === 'Realizado'
              ? 'completed'
              : sesion.estado === 'Cancelado'
                ? 'cancelled'
                : 'scheduled'
          }`}
        >
          {sesion.estado}
        </span>
      </div>

      {/* PESTAÑAS */}

      <div className="plan-tabs">
        <button
          className={pestana === 'jugadores' ? 'active' : ''}
          onClick={() => setPestana('jugadores')}
          type="button"
        >
          <i className="bi bi-people"></i>
          Entrenamiento de jugadores
        </button>

        <button
          className={pestana === 'porteros' ? 'active' : ''}
          onClick={() => setPestana('porteros')}
          type="button"
        >
          <i className="bi bi-shield"></i>
          Entrenamiento de porteros
        </button>

        <button
          className={pestana === 'asistencia' ? 'active' : ''}
          onClick={() => setPestana('asistencia')}
          type="button"
        >
          <i className="bi bi-clipboard-check"></i>
          Asistencia y evaluación
        </button>
      </div>

      {/* MENSAJES DE GUARDADO Y ERROR */}

      {errorPlan && (
        <div
          className="plan-error-message"
          role="alert"
        >
          <i className="bi bi-exclamation-circle"></i>
          {errorPlan}
        </div>
      )}

      {guardandoPlan && (
        <div className="plan-saving-message">
          <i className="bi bi-arrow-repeat"></i>
          Guardando cambios...
        </div>
      )}

      {/* PLANIFICACIÓN DE EJERCICIOS */}

      {pestana !== 'asistencia' && (
        <>
          <div className="plan-heading">
            <div>
              <span className="page-eyebrow">
                PLANIFICACIÓN DEPORTIVA
              </span>

              <h2>
                {pestana === 'jugadores'
                  ? 'Entrenamiento de jugadores'
                  : 'Entrenamiento de porteros'}
              </h2>

              <p>
                {pestana === 'jugadores'
                  ? 'Organiza los ejercicios de trabajo de los jugadores.'
                  : 'Organiza los ejercicios específicos para los porteros.'}
              </p>
            </div>

            <button
              className="plan-add-button"
              onClick={abrirNuevo}
              type="button"
              disabled={guardandoPlan}
            >
              <i className="bi bi-plus-lg"></i>
              Añadir ejercicio
            </button>
          </div>

          {/* RESUMEN */}

          <div className="plan-summary">
            <div className="plan-summary-card">
              <div className="plan-summary-icon">
                <i className="bi bi-list-ol"></i>
              </div>

              <div>
                <span>Ejercicios planificados</span>
                <strong>{ejerciciosActuales.length}</strong>
              </div>
            </div>

            <div className="plan-summary-card">
              <div className="plan-summary-icon">
                <i className="bi bi-clock"></i>
              </div>

              <div>
                <span>Duración total</span>
                <strong>{duracionTotal} min</strong>
              </div>
            </div>

            <div className="plan-summary-card">
              <div className="plan-summary-icon">
                <i className="bi bi-diagram-3"></i>
              </div>

              <div>
                <span>Ejercicios con esquema</span>
                <strong>
                  {ejerciciosActuales.filter(e => e.esquema).length}
                </strong>
              </div>
            </div>
          </div>

          {/* LISTADO DE EJERCICIOS */}

          <div className="plan-exercises">
            <div className="plan-exercises-heading">
              <h3>Planificación de ejercicios</h3>
              <p>
                Los ejercicios aparecerán siguiendo el orden establecido.
              </p>
            </div>

            {!ejerciciosActuales.length && (
              <div className="plan-empty">
                <i className="bi bi-clipboard-x"></i>

                <h3>No hay ejercicios planificados</h3>

                <p>
                  Añade el primer ejercicio de esta sesión.
                </p>

                <button
                  className="plan-add-button"
                  onClick={abrirNuevo}
                  type="button"
                  disabled={guardandoPlan}
                >
                  <i className="bi bi-plus-lg"></i>
                  Añadir ejercicio
                </button>
              </div>
            )}

            <div className="plan-exercise-grid">
              {ejerciciosActuales.map((ejercicio, indice) => (
                <article
                  className="plan-exercise-card"
                  key={ejercicio.id}
                >
                  <div className="plan-exercise-header">
                    <div className="plan-exercise-number">
                      {indice + 1}
                    </div>

                    <div className="plan-exercise-name">
                      <span>Nombre</span>
                      <h3>{ejercicio.nombre}</h3>
                    </div>

                    <div className="plan-exercise-time">
                      <span>Duración</span>
                      <strong>{ejercicio.duracion} min</strong>
                    </div>
                  </div>

                  <div className="plan-exercise-body">
                    <div className="plan-exercise-track">
                      <div className="plan-track-heading">
                        <i className="bi bi-dribbble"></i>
                        Pista
                      </div>

                      <div className="plan-track-image">
                        {ejercicio.esquema ? (
                          <img
                            src={ejercicio.esquema}
                            alt={`Esquema de ${ejercicio.nombre}`}
                          />
                        ) : (
                          <div className="plan-no-diagram">
                            <i className="bi bi-image"></i>
                            <span>Sin esquema</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="plan-exercise-description">
                      <div className="plan-description-heading">
                        <i className="bi bi-card-text"></i>
                        Descripción del ejercicio
                      </div>

                      <div className="plan-description-content">
                        {ejercicio.descripcion ? (
                          <p>{ejercicio.descripcion}</p>
                        ) : (
                          <span className="plan-no-description">
                            Sin descripción.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ACCIONES */}

                  <div className="plan-exercise-actions">
                    <button
                      title="Subir ejercicio"
                      disabled={indice === 0 || guardandoPlan}
                      onClick={() => moverEjercicio(indice, -1)}
                      type="button"
                    >
                      <i className="bi bi-arrow-up"></i>
                    </button>

                    <button
                      title="Bajar ejercicio"
                      disabled={
                        indice === ejerciciosActuales.length - 1 ||
                        guardandoPlan
                      }
                      onClick={() => moverEjercicio(indice, 1)}
                      type="button"
                    >
                      <i className="bi bi-arrow-down"></i>
                    </button>

                    <button
                      title="Editar ejercicio"
                      onClick={() => abrirEdicion(ejercicio)}
                      disabled={guardandoPlan}
                      type="button"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>

                    <button
                      title="Eliminar ejercicio"
                      className="plan-delete"
                      onClick={() => eliminarEjercicio(ejercicio.id)}
                      disabled={guardandoPlan}
                      type="button"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* DURACIÓN TOTAL */}

          <div className="plan-total">
            <div>
              <span>Duración prevista del entrenamiento</span>
              <p>
                Tiempo total de todos los ejercicios planificados.
              </p>
            </div>

            <strong>{duracionTotal} min</strong>
          </div>
        </>
      )}

      {/* ASISTENCIA Y EVALUACIÓN */}

      {pestana === 'asistencia' && (
        <section className="plan-evaluation">
          <div className="plan-heading">
            <div>
              <span className="page-eyebrow">
                SEGUIMIENTO DEPORTIVO
              </span>

              <h2>Asistencia y evaluación</h2>

              <p>
                Registra la asistencia y valora a cada jugador.
              </p>
            </div>
          </div>

          <div className="plan-evaluation-summary">
            <div>
              <span>Media general</span>
              <strong>
                {formatearMedia(mediaGeneral)} / 5
              </strong>
            </div>

            <div>
              <span>Jugadores evaluados</span>
              <strong>{jugadoresEvaluados.length}</strong>
            </div>

            <div>
              <span>Total de jugadores</span>
              <strong>{jugadores.length}</strong>
            </div>
          </div>

          {jugadoresPorEquipo.map(grupo => (
            <div
              className="training-category-attendance"
              key={grupo.categoria}
            >
              <div className="training-category-attendance-header">
                <h3>{grupo.categoria}</h3>
                <span>{grupo.jugadores.length} jugadores</span>
              </div>

              {!grupo.jugadores.length ? (
                <p className="training-empty-category">
                  No hay jugadores registrados en esta categoría.
                </p>
              ) : (
                grupo.jugadores.map(jugador => {
                  const registro = obtenerRegistro(
                    sesion.id,
                    jugador.id
                  )

                  const media = calcularMediaJugador(registro)

                  const notasCompletadas = criterios.filter(
                    criterio =>
                      registro[criterio.id] !== null &&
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
                            {formatearMedia(media)}
                            <span> / 5</span>
                          </strong>

                          <small>
                            {notasCompletadas} de {criterios.length} criterios
                          </small>
                        </div>
                      </div>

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
                              onClick={() =>
                                actualizarAsistencia(
                                  sesion.id,
                                  jugador.id,
                                  estado
                                )
                              }
                            >
                              {estado}
                            </button>
                          ))}
                        </div>
                      </div>

                      {puedeEvaluarse ? (
                        <div className="training-player-ratings">
                          <h4>Evaluación del jugador</h4>

                          {criterios.map(criterio => (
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
                                    aria-pressed={
                                      registro[criterio.id] === nota
                                    }
                                    onClick={() =>
                                      actualizarValoracion(
                                        sesion.id,
                                        jugador.id,
                                        criterio.id,
                                        nota
                                      )
                                    }
                                  >
                                    {nota}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="training-player-no-rating">
                          {registro.estado === 'Pendiente'
                            ? 'Selecciona el estado de asistencia para comenzar la evaluación.'
                            : 'Este jugador no tiene valoración porque no ha asistido al entrenamiento.'}
                        </p>
                      )}
                    </article>
                  )
                })
              )}
            </div>
          ))}
        </section>
      )}

      {/* MODAL DE EJERCICIO */}

      {mostrarFormulario && (
        <div
          className="plan-modal-overlay"
          onClick={cerrarFormulario}
        >
          <div
            className="plan-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="plan-modal-header">
              <div>
                <span className="page-eyebrow">
                  {tipoEditando === 'porteros'
                    ? 'ENTRENAMIENTO DE PORTEROS'
                    : 'ENTRENAMIENTO DE JUGADORES'}
                </span>

                <h2>
                  {editandoId !== null
                    ? 'Editar ejercicio'
                    : 'Nuevo ejercicio'}
                </h2>
              </div>

              <button
                onClick={cerrarFormulario}
                type="button"
                disabled={guardandoPlan}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <form onSubmit={guardarEjercicio}>
              <div className="plan-modal-body">
                <div className="plan-form-group">
                  <label>Nombre del ejercicio *</label>

                  <input
                    name="nombre"
                    value={formulario.nombre}
                    onChange={actualizarCampo}
                    placeholder="Ej. Circuito de conducción"
                    required
                    disabled={guardandoPlan}
                  />
                </div>

                <div className="plan-form-group">
                  <label>Duración (minutos) *</label>

                  <input
                    type="number"
                    name="duracion"
                    min="1"
                    value={formulario.duracion}
                    onChange={actualizarCampo}
                    required
                    disabled={guardandoPlan}
                  />
                </div>

                <div className="plan-form-group">
                  <label>Descripción del ejercicio</label>

                  <textarea
                    name="descripcion"
                    value={formulario.descripcion}
                    onChange={actualizarCampo}
                    placeholder="Explica cómo se realiza el ejercicio..."
                    rows="6"
                    disabled={guardandoPlan}
                  />
                </div>

                <div className="plan-form-group">
                  <label>Esquema de pista</label>

                  <label className="plan-upload">
                    <i className="bi bi-cloud-arrow-up"></i>

                    <span>Seleccionar imagen de pista</span>

                    <input
                      type="file"
                      accept="image/*"
                      onChange={subirEsquema}
                      disabled={guardandoPlan}
                    />
                  </label>

                  {formulario.esquema && (
                    <div className="plan-upload-preview">
                      <img
                        src={formulario.esquema}
                        alt="Vista previa del esquema"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setFormulario(prev => ({
                            ...prev,
                            esquema: '',
                          }))
                        }
                        disabled={guardandoPlan}
                      >
                        <i className="bi bi-trash"></i>
                        Eliminar imagen
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="plan-modal-footer">
                <button
                  type="button"
                  className="plan-cancel"
                  onClick={cerrarFormulario}
                  disabled={guardandoPlan}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="plan-save"
                  disabled={guardandoPlan}
                >
                  {guardandoPlan ? (
                    <>
                      <i className="bi bi-arrow-repeat"></i>
                      Guardando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-lg"></i>
                      Guardar ejercicio
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default PlanEntrenamiento
