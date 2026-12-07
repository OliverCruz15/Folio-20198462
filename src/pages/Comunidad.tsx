import { useEffect, useState } from 'react';

import {
  ArrowLeft,
  UsersRound,
  MessageCircle,
  Plus,
  Search,
  Send,
  LoaderCircle,
  RefreshCw,
  UserRound,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

import {
  listarPreguntas,
  obtenerPregunta,
  crearPregunta,
  responderPregunta,
  type Pregunta
} from '../services/foro';

import './Comunidad.css';

interface Props {
  onBack: () => void;
}

function Avatar({
  foto
}: {
  foto?: string | null;
}) {

  return (
    <div className="foro-avatar">

      {foto ? (
        <img src={foto} alt="Autor" />
      ) : (
        <UserRound size={20} />
      )}

    </div>
  );
}

function fechaTexto(fecha: string) {

  const valor = new Date(fecha);

  return Number.isNaN(valor.getTime())
    ? fecha
    : valor.toLocaleDateString('es-DO');
}

export default function Comunidad({
  onBack
}: Props) {

  const [preguntas, setPreguntas] = useState<Pregunta[]>([]);
  const [detalle, setDetalle] = useState<Pregunta | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
  const [alcance, setAlcance] = useState('todos');
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [siguiente, setSiguiente] = useState(false);
  const [creando, setCreando] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [contenido, setContenido] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  function subir() {

    document.querySelector('.folio-root')
      ?.scrollTo({ top: 0 });
  }

  async function cargar(
    paginaActual = pagina,
    filtroActual = filtro,
    alcanceActual = alcance
  ) {

    setCargando(true);
    setError('');

    try {

      const datos = await listarPreguntas(
        filtroActual,
        paginaActual,
        alcanceActual
      );

      setPreguntas(datos.preguntas);
      setTotal(datos.total);

      setSiguiente(
        datos.preguntas.length > 0 &&
        paginaActual * datos.preguntas.length < datos.total
      );

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo cargar la comunidad.'
      );

    } finally {

      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, [pagina, filtro, alcance]);

  async function abrirPregunta(id: string) {

    setCargando(true);
    setError('');
    setMensaje('');
    setRespuesta('');

    try {

      setDetalle(await obtenerPregunta(id));
      subir();

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo abrir la pregunta.'
      );

    } finally {

      setCargando(false);
    }
  }

  async function publicar() {

    setError('');
    setMensaje('');

    if (!titulo.trim() || !contenido.trim()) {

      setError('Completa el título y la descripción.');
      return;
    }

    setOcupado(true);

    try {

      await crearPregunta(
        titulo.trim(),
        contenido.trim()
      );

      setTitulo('');
      setContenido('');
      setCreando(false);
      setPagina(1);
      setFiltro('');
      setBusqueda('');

      setMensaje('Tu pregunta fue publicada.');

      await cargar(1, '', alcance);

      subir();

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo publicar.'
      );

    } finally {

      setOcupado(false);
    }
  }

  async function publicarRespuesta() {

    if (!detalle) return;

    setError('');
    setMensaje('');

    if (!respuesta.trim()) {

      setError('Escribe una respuesta.');
      return;
    }

    setOcupado(true);

    try {

      await responderPregunta(
        detalle.id,
        respuesta.trim()
      );

      setRespuesta('');
      setMensaje('Respuesta publicada.');

      setDetalle(
        await obtenerPregunta(detalle.id)
      );

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo completar la solicitud.'
      );

    } finally {

      setOcupado(false);
    }
  }

  function regresar() {

    setError('');
    setMensaje('');

    if (creando) {

      setCreando(false);

    } else if (detalle) {

      setDetalle(null);
      cargar();

    } else {

      onBack();
    }

    subir();
  }

  return (
    <main className="folio-catalogo">

      <header className="catalogo-header">

        <button
          className="catalogo-back"
          onClick={regresar}
          disabled={ocupado}
        >
          <ArrowLeft size={21} />
        </button>

        <div className="folio-logo">
          folio<span>.</span>
        </div>

      </header>

      <div className="catalogo-heading">

        <small>FOLIO / CONNECT</small>

        <h1>Crece en comunidad.</h1>

        <p>
          Comparte conocimientos y resuelve tus dudas.
        </p>

      </div>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      {mensaje && (
        <div className="auth-message">{mensaje}</div>
      )}

      {cargando ? (

        <div className="foro-loading">

          <LoaderCircle
            size={30}
            className="spinner"
          />

          <p>Cargando comunidad...</p>

        </div>

      ) : creando ? (

        <section className="foro-form">

          <div className="foro-form-icon">
            <MessageCircle size={25} />
          </div>

          <h2>Nueva pregunta.</h2>

          <p>
            Comparte tu duda con la comunidad.
          </p>

          <label>Título</label>

          <input
            value={titulo}
            onChange={e => setTitulo(e.target.value)}
            placeholder="¿Qué te gustaría saber?"
            maxLength={150}
          />

          <label>Descripción</label>

          <textarea
            value={contenido}
            onChange={e => setContenido(e.target.value)}
            placeholder="Describe tu pregunta..."
            rows={6}
          />

          <button
            className="auth-submit factura-full"
            disabled={ocupado}
            onClick={publicar}
          >
            {ocupado ? 'Publicando...' : 'Publicar pregunta'}
            <Send size={19} />
          </button>

        </section>

      ) : detalle ? (

        <>

          <article className="foro-pregunta-detalle">

            <div className="foro-autor">

              <Avatar foto={detalle.autor_foto_url} />

              <div>

                <strong>{detalle.autor}</strong>

                <small>
                  {fechaTexto(detalle.creado)}
                </small>

              </div>

            </div>

            <h2>{detalle.titulo}</h2>

            <p>{detalle.contenido}</p>

            <div className="foro-count">

              <MessageCircle size={17} />

              {detalle.total_respuestas ??
                detalle.respuestas?.length ??
                0} respuestas

            </div>

          </article>

          <h2 className="foro-subtitulo">
            Conversación.
          </h2>

          {(detalle.respuestas || []).length === 0 && (

            <div className="foro-vacio">
              Sé el primero en responder.
            </div>

          )}

          {(detalle.respuestas || []).map(item => (

            <article
              key={item.id}
              className="foro-respuesta"
            >

              <div className="foro-autor">

                <Avatar foto={item.autor_foto_url} />

                <div>

                  <strong>{item.autor}</strong>

                  <small>
                    {fechaTexto(item.creado)}
                  </small>

                </div>

              </div>

              <p>{item.contenido}</p>

            </article>

          ))}

          <section className="foro-form">

            <h2>Tu respuesta.</h2>

            <textarea
              value={respuesta}
              onChange={e => setRespuesta(e.target.value)}
              placeholder="Comparte tu conocimiento..."
              rows={4}
            />

            <button
              className="auth-submit factura-full"
              disabled={ocupado}
              onClick={publicarRespuesta}
            >
              {ocupado ? 'Publicando...' : 'Enviar respuesta'}
              <Send size={19} />
            </button>

          </section>

        </>

      ) : (

        <>

          <section className="foro-banner">

            <small>BETTER TOGETHER</small>

            <UsersRound size={42} />

            <h2>
              Las buenas ideas se comparten<span>.</span>
            </h2>

            <p>
              Conecta con otros estudiantes.
            </p>

            <button
              onClick={() => {
                setCreando(true);
                setError('');
                setMensaje('');
                subir();
              }}
            >
              <Plus size={21} />
              Nueva pregunta
            </button>

          </section>

          <form
            className="foro-search"
            onSubmit={e => {

              e.preventDefault();

              if (pagina === 1 && filtro === busqueda.trim()) {
                cargar();
              } else {
                setPagina(1);
                setFiltro(busqueda.trim());
              }

            }}
          >

            <Search size={20} />

            <input
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder="Buscar preguntas..."
            />

            <button type="submit">
              Buscar
            </button>

          </form>

          <div className="foro-filtros">

            <button
              className={alcance === 'todos' ? 'activo' : ''}
              onClick={() => {
                setPagina(1);
                setAlcance('todos');
              }}
            >
              Comunidad
            </button>

            <button
              className={alcance === 'matricula' ? 'activo' : ''}
              onClick={() => {
                setPagina(1);
                setAlcance('matricula');
              }}
            >
              Mi matrícula
            </button>

          </div>

          <div className="foro-list-header">

            <div>
              <h2>Conversaciones.</h2>
              <small>{total} preguntas</small>
            </div>

            <button
              onClick={() => cargar()}
              aria-label="Actualizar"
            >
              <RefreshCw size={20} />
            </button>

          </div>

          {preguntas.length === 0 && (

            <div className="foro-vacio">
              No se encontraron preguntas.
            </div>

          )}

          {preguntas.map(item => (

            <button
              key={item.id}
              className="foro-pregunta"
              onClick={() => abrirPregunta(item.id)}
            >

              <div className="foro-autor">

                <Avatar foto={item.autor_foto_url} />

                <div>

                  <strong>{item.autor}</strong>

                  <small>
                    {fechaTexto(item.creado)}
                  </small>

                </div>

              </div>

              <h3>{item.titulo}</h3>

              <p>{item.contenido}</p>

              <div className="foro-count">

                <MessageCircle size={17} />

                {item.total_respuestas || 0} respuestas

              </div>

            </button>

          ))}

          <div className="foro-pagination">

            <button
              disabled={pagina <= 1}
              onClick={() => {
                setPagina(p => p - 1);
                subir();
              }}
            >
              <ChevronLeft size={20} />
            </button>

            <span>Página {pagina}</span>

            <button
              disabled={!siguiente}
              onClick={() => {
                setPagina(p => p + 1);
                subir();
              }}
            >
              <ChevronRight size={20} />
            </button>

          </div>

        </>

      )}

    </main>
  );
}