import { useEffect, useState } from 'react';
import { IonApp, setupIonicReact } from '@ionic/react';

import {
  LoaderCircle,
  ArrowLeft,
  Construction
} from 'lucide-react';

import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Catalogo from './pages/Catalogo';
import Emitir from './pages/Emitir';
import Facturas from './pages/Facturas';
import MapaFacturas from './pages/MapaFacturas';
import Perfil from './pages/Perfil';
import Contenido from './pages/Contenido';
import Comunidad from './pages/Comunidad';
import Analisis from './pages/Analisis';

import {
  recuperarSesion,
  eliminarSesion,
  cerrarSesion,
  type Sesion
} from './services/auth';

import '@ionic/react/css/core.css';
import './theme/variables.css';

setupIonicReact();

const paginas: Record<string, string> = {
  clientes: 'Clientes',
  productos: 'Productos',
  emitir: 'Nueva factura',
  facturas: 'Mis facturas',
  mapa: 'Mapa de facturas',
  noticias: 'Noticias',
  videos: 'Videos',
  foro: 'Comunidad',
  analisis: 'Análisis',
  perfil: 'Mi perfil'
};

export default function App() {

  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [pagina, setPagina] = useState('inicio');

  useEffect(() => {

    recuperarSesion()
      .then(setSesion)
      .finally(() => setCargando(false));

    const expirar = async () => {
      await eliminarSesion();
      setSesion(null);
      setPagina('inicio');
    };

    window.addEventListener(
      'folio:sesion-expirada',
      expirar
    );

    return () => {
      window.removeEventListener(
        'folio:sesion-expirada',
        expirar
      );
    };

  }, []);

  function navegar(destino: string) {

    setPagina(destino);

    document.querySelector('.folio-root')
      ?.scrollTo({ top: 0 });
  }

  async function salir() {

    try {
      await cerrarSesion();
    } catch (e) {
      window.alert(
        e instanceof Error
          ? e.message
          : 'Error al cerrar sesión.'
      );
    } finally {
      await eliminarSesion();
      setSesion(null);
      setPagina('inicio');
    }
  }

  return (
    <IonApp>

      <div className="folio-root">

        {cargando ? (

          <div className="folio-loading">

            <div className="folio-logo">
              folio<span>.</span>
            </div>

            <LoaderCircle
              className="spinner"
              size={30}
            />

            <p>Preparando tu espacio...</p>

          </div>

        ) : !sesion || sesion.debe_cambiar_clave ? (

          <Auth
            key={sesion?.token || 'login'}
            onLogin={resultado => {
              setSesion(resultado);
              setPagina('inicio');
            }}
            sesionTemporal={sesion || undefined}
          />

        ) : pagina === 'analisis' ? (

  <Analisis
    onBack={() => navegar('inicio')}
  />

) : pagina === 'foro' ? (

  <Comunidad
    onBack={() => navegar('inicio')}
  />

) : pagina === 'noticias' ||
    pagina === 'videos' ? (

  <Contenido
    key={pagina}
    tipo={pagina}
    onBack={() => navegar('inicio')}
  />

) : pagina === 'perfil' ? (

          <Perfil
            usuario={sesion.usuario}
            onBack={() => navegar('inicio')}
            onLogout={salir}
          />

        ) : pagina === 'facturas' ? (

          <Facturas
            onBack={() => navegar('inicio')}
            onEmitir={() => navegar('emitir')}
            onMapa={() => navegar('mapa')}
          />

        ) : pagina === 'mapa' ? (

          <MapaFacturas
            onBack={() => navegar('inicio')}
          />

        ) : pagina === 'emitir' ? (

          <Emitir
            onBack={() => navegar('inicio')}
          />

        ) : pagina === 'clientes' ||
            pagina === 'productos' ? (

          <Catalogo
            key={pagina}
            tipo={pagina}
            onBack={() => navegar('inicio')}
          />

        ) : pagina === 'inicio' ? (

          <Dashboard
            sesion={sesion}
            onNavigate={navegar}
          />

        ) : (

          <main className="folio-auth">

            <header className="auth-header">

              <div className="folio-logo">
                folio<span>.</span>
              </div>

              <span className="auth-edition">
                BUSINESS / RD
              </span>

            </header>

            <button
              className="auth-back"
              onClick={() => navegar('inicio')}
            >
              <ArrowLeft size={18} />
              Volver al inicio
            </button>

            <section className="auth-content">

              <h1>{paginas[pagina]}</h1>

              <div className="module-placeholder">

                <Construction size={36} />

                <h2>Estamos construyendo.</h2>

                <p>
                  Este módulo estará disponible
                  próximamente.
                </p>

              </div>

            </section>

          </main>

        )}

      </div>

    </IonApp>
  );
}