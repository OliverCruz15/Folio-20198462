import { useEffect, useState } from 'react';

import {
  ArrowLeft,
  ArrowUpRight,
  Newspaper,
  Play,
  LoaderCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

import {
  listarNoticias,
  obtenerNoticia,
  listarVideos,
  type Noticia,
  type Video
} from '../services/contenido';

import './Contenido.css';

interface Props {
  tipo: 'noticias' | 'videos';
  onBack: () => void;
}

export default function Contenido({
  tipo,
  onBack
}: Props) {

  const [noticias, setNoticias] = useState<Noticia[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [noticia, setNoticia] = useState<Noticia | null>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {

    setCargando(true);
    setError('');

    try {

      if (tipo === 'noticias') {

        const respuesta = await listarNoticias(pagina);

        setNoticias(respuesta.noticias);
        setTotal(respuesta.total);

      } else {

        const respuesta = await listarVideos();

        setVideos(respuesta.videos);
      }

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo cargar el contenido.'
      );

    } finally {

      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, [tipo, pagina]);

  function subir() {
    document.querySelector('.folio-root')
      ?.scrollTo({ top: 0 });
  }

  async function abrirNoticia(item: Noticia) {

    setCargando(true);
    setError('');

    try {

      const detalle = await obtenerNoticia(item.id);

      setNoticia({
        ...item,
        ...detalle
      });

      subir();

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo abrir la noticia.'
      );

    } finally {

      setCargando(false);
    }
  }

  function abrirVideo(item: Video) {
    setVideo(item);
    subir();
  }

  function regresar() {

    if (noticia || video) {
      setNoticia(null);
      setVideo(null);
      setError('');
      subir();
    } else {
      onBack();
    }
  }

  return (
    <main className="folio-catalogo">

      <header className="catalogo-header">

        <button
          className="catalogo-back"
          onClick={regresar}
        >
          <ArrowLeft size={21} />
        </button>

        <div className="folio-logo">
          folio<span>.</span>
        </div>

      </header>

      <div className="catalogo-heading">

        <small>FOLIO / DISCOVER</small>

        <h1>
          {tipo === 'noticias'
            ? 'Mantente al día.'
            : 'Aprende más.'}
        </h1>

        <p>
          {tipo === 'noticias'
            ? 'Actualidad sobre facturación electrónica.'
            : 'Explora nuestros recursos audiovisuales.'}
        </p>

      </div>

      {error && (
        <div className="auth-error">
          {error}
        </div>
      )}

      {cargando ? (

        <div className="contenido-loading">

          <LoaderCircle
            size={30}
            className="spinner"
          />

          <p>Cargando contenido...</p>

        </div>

      ) : noticia ? (

        <article className="contenido-detalle">

          {noticia.imagen && (
            <img
              className="contenido-portada"
              src={noticia.imagen}
              alt={noticia.titulo}
            />
          )}

          <div className="contenido-detalle-body">

            <span className="contenido-etiqueta">
              ACTUALIDAD
            </span>

            <h1>{noticia.titulo}</h1>

            <small>{noticia.fecha}</small>

            <p className="contenido-texto">
              {noticia.contenido ||
                noticia.descripcion}
            </p>

            {noticia.url && (

              <a
                className="contenido-link"
                href={noticia.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Leer en la fuente original
                <ArrowUpRight size={19} />
              </a>

            )}

          </div>

        </article>

      ) : video ? (

        <article className="contenido-detalle">

          <div className="contenido-player">

            <iframe
              src={
                `https://www.youtube.com/embed/${encodeURIComponent(video.codigo_youtube)}`
              }
              title={video.nombre}
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />

          </div>

          <div className="contenido-detalle-body">

            <span className="contenido-etiqueta">
              FOLIO ACADEMY
            </span>

            <h1>{video.nombre}</h1>

            <a
              className="contenido-link"
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver en YouTube
              <ArrowUpRight size={19} />
            </a>

          </div>

        </article>

      ) : (

        <>

          <section className="contenido-banner">

            <small>
              {tipo === 'noticias'
                ? 'THE DAILY EDITION'
                : 'FOLIO ACADEMY'}
            </small>

            {tipo === 'noticias'
              ? <Newspaper size={38} />
              : <Play size={38} />}

            <h2>
              {tipo === 'noticias'
                ? 'Información que suma.'
                : 'Conocimiento que suma.'}
              <span>.</span>
            </h2>

            <p>
              Tu negocio, un paso adelante.
            </p>

          </section>

          <div className="contenido-list-header">

            <h2>
              {tipo === 'noticias'
                ? 'Últimas noticias'
                : 'Videos disponibles'}
            </h2>

            <button
              aria-label="Actualizar contenido"
              onClick={cargar}
            >
              <RefreshCw size={19} />
            </button>

          </div>

          {tipo === 'noticias' ? (

            <>

              {noticias.length === 0 && (
                <div className="contenido-vacio">
                  No hay noticias disponibles.
                </div>
              )}

              {noticias.map(item => (

                <button
                  key={item.id}
                  className="contenido-noticia"
                  onClick={() => abrirNoticia(item)}
                >

                  <div className="contenido-thumbnail">

                    {item.imagen ? (

                      <img
                        src={item.imagen}
                        alt=""
                        loading="lazy"
                      />

                    ) : (

                      <Newspaper size={30} />

                    )}

                  </div>

                  <div className="contenido-info">

                    <small>{item.fecha}</small>

                    <h3>{item.titulo}</h3>

                    <p>{item.descripcion}</p>

                  </div>

                  <ArrowUpRight
                    size={18}
                    className="contenido-arrow"
                  />

                </button>

              ))}

              <div className="contenido-pagination">

                <button
                  disabled={pagina <= 1}
                  onClick={() => {
                    setPagina(p => p - 1);
                    subir();
                  }}
                >
                  <ChevronLeft size={20} />
                </button>

                <span>
                  {pagina} / {Math.max(1, Math.ceil(total / 10))}
                </span>

                <button
                  disabled={pagina * 10 >= total}
                  onClick={() => {
                    setPagina(p => p + 1);
                    subir();
                  }}
                >
                  <ChevronRight size={20} />
                </button>

              </div>

            </>

          ) : (

            <>

              {videos.length === 0 && (
                <div className="contenido-vacio">
                  No hay videos disponibles.
                </div>
              )}

              {videos.map(item => (

                <button
                  key={item.id}
                  className="contenido-video"
                  onClick={() => abrirVideo(item)}
                >

                  <div className="contenido-video-image">

                    <img
                      src={item.miniatura}
                      alt=""
                      loading="lazy"
                    />

                    <div className="contenido-play">

                      <Play
                        size={25}
                        fill="currentColor"
                      />

                    </div>

                  </div>

                  <div className="contenido-video-info">

                    <small>FOLIO ACADEMY</small>

                    <h3>{item.nombre}</h3>

                  </div>

                </button>

              ))}

            </>

          )}

        </>

      )}

    </main>
  );
}