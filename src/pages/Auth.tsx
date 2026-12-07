import { useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldCheck,
  LoaderCircle
} from 'lucide-react';

import {
  iniciarSesion,
  registrar,
  recuperarClave,
  cambiarClave,
  guardarSesion,
  type Sesion
} from '../services/auth';

import './Auth.css';

interface Props {
  onLogin: (sesion: Sesion) => void;
  sesionTemporal?: Sesion;
}

export default function Auth({
  onLogin,
  sesionTemporal
}: Props) {

  const [modo, setModo] = useState<
    'login' | 'registro' | 'recuperar' | 'cambiar'
  >(sesionTemporal ? 'cambiar' : 'login');

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [visible, setVisible] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [temporal, setTemporal] = useState('');
  const [sesion, setSesion] = useState(sesionTemporal);

  function navegar(
    destino: 'login' | 'registro' | 'recuperar'
  ) {
    setModo(destino);
    setError('');
    setMensaje('');
    setClave('');
    setConfirmacion('');
    setTemporal('');
  }

  async function procesar(e: React.FormEvent) {
    e.preventDefault();

    if (cargando) return;

    setError('');
    setMensaje('');
    setCargando(true);

    try {
      if (modo === 'login') {
        const resultado = await iniciarSesion(
          correo.trim(),
          clave
        );

        if (resultado.debe_cambiar_clave) {
          setSesion(resultado);
          setClave('');
          setModo('cambiar');
        } else {
          onLogin(resultado);
        }
      }

      if (modo === 'registro') {
        if (clave !== confirmacion) {
          throw new Error('Las contraseñas no coinciden.');
        }

        await registrar(
          nombre.trim(),
          apellido.trim(),
          correo.trim(),
          clave
        );

        navegar('login');
        setMensaje('Cuenta creada. Ya puedes iniciar sesión.');
      }

      if (modo === 'recuperar') {
        const resultado = await recuperarClave(correo.trim());

        setTemporal(resultado.clave_temporal);
        setMensaje('Tu clave temporal estará disponible por una hora.');
      }

      if (modo === 'cambiar') {
        if (clave !== confirmacion) {
          throw new Error('Las contraseñas no coinciden.');
        }

        if (!sesion) {
          throw new Error('No hay una sesión activa.');
        }

        await cambiarClave(clave);

        const actualizada = {
          ...sesion,
          debe_cambiar_clave: false
        };

        await guardarSesion(actualizada);
        onLogin(actualizada);
      }

    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Ocurrió un error inesperado.'
      );
    } finally {
      setCargando(false);
    }
  }

  const titulos = {
    login: 'Bienvenido de nuevo.',
    registro: 'Empieza algo grande.',
    recuperar: 'Recupera tu acceso.',
    cambiar: 'Una nueva contraseña.'
  };

  const subtitulos = {
    login: 'Tu negocio, bajo control.',
    registro: 'Una mejor forma de gestionar tu negocio.',
    recuperar: 'Genera una contraseña temporal.',
    cambiar: 'Actualiza tu contraseña para continuar.'
  };

  return (
    <main className="folio-auth">

      <header className="auth-header">
        <div className="folio-logo">
          folio<span>.</span>
        </div>

        <span className="auth-edition">
          BUSINESS / RD
        </span>
      </header>

      <div className="auth-art">
        <div className="art-label">
          FACTURACIÓN INTELIGENTE
        </div>

        <div className="art-circle circle-one" />
        <div className="art-circle circle-two" />

        <div className="art-text">
          Menos papeleo.<br />
          Más negocio<span>.</span>
        </div>

        <div className="art-index">01 — FOLIO</div>
      </div>

      <section className="auth-content">

        {modo !== 'login' && modo !== 'cambiar' && (
          <button
            className="auth-back"
            onClick={() => navegar('login')}
          >
            <ArrowLeft size={17} />
            Volver
          </button>
        )}

        <h1>{titulos[modo]}</h1>
        <p className="auth-subtitle">{subtitulos[modo]}</p>

        <form onSubmit={procesar} className="auth-form">

          {modo === 'registro' && (
            <div className="auth-name-grid">
              <label>
                Nombre
                <input
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  placeholder="Oliver"
                  required
                />
              </label>

              <label>
                Apellido
                <input
                  value={apellido}
                  onChange={e => setApellido(e.target.value)}
                  placeholder="De la Cruz"
                  required
                />
              </label>
            </div>
          )}

          {modo !== 'cambiar' && (
            <label>
              Correo electrónico
              <input
                type="email"
                value={correo}
                onChange={e => setCorreo(e.target.value)}
                placeholder="nombre@correo.com"
                required
              />
            </label>
          )}

          {modo !== 'recuperar' && (
            <label>
              {modo === 'cambiar'
                ? 'Nueva contraseña'
                : 'Contraseña'}

              <div className="password-field">
                <input
                  type={visible ? 'text' : 'password'}
                  value={clave}
                  onChange={e => setClave(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  aria-label="Mostrar u ocultar contraseña"
                  onClick={() => setVisible(!visible)}
                >
                  {visible
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </label>
          )}

          {(modo === 'registro' || modo === 'cambiar') && (
            <label>
              Confirmar contraseña
              <input
                type="password"
                value={confirmacion}
                onChange={e => setConfirmacion(e.target.value)}
                minLength={6}
                required
              />
            </label>
          )}

          {modo === 'login' && (
            <button
              type="button"
              className="forgot-link"
              onClick={() => navegar('recuperar')}
            >
              ¿Olvidaste tu contraseña?
            </button>
          )}

          {error && (
            <div className="auth-error">{error}</div>
          )}

          {mensaje && (
            <div className="auth-message">{mensaje}</div>
          )}

          {temporal && (
            <div className="temporary-password">
              <small>CONTRASEÑA TEMPORAL</small>
              <strong>{temporal}</strong>

              <button
                type="button"
                onClick={() => {
                  navegar('login');
                  setClave(temporal);
                }}
              >
                Usar contraseña temporal
              </button>
            </div>
          )}

          <button
            className="auth-submit"
            disabled={cargando}
            type="submit"
          >
            {cargando ? (
              <>
                Procesando...
                <LoaderCircle className="spinner" size={20} />
              </>
            ) : (
              <>
                {modo === 'login' && 'Iniciar sesión'}
                {modo === 'registro' && 'Crear cuenta'}
                {modo === 'recuperar' && 'Recuperar acceso'}
                {modo === 'cambiar' && 'Actualizar contraseña'}

                <ArrowRight size={21} />
              </>
            )}
          </button>
        </form>

        {modo === 'login' && (
          <div className="auth-register">
            ¿Nuevo en Folio?
            <button onClick={() => navegar('registro')}>
              Crea tu cuenta
            </button>
          </div>
        )}

      </section>

      <footer className="auth-footer">
        <ShieldCheck size={16} />
        <span>Entorno de facturación TesteCF</span>
        <span className="footer-version">V.01</span>
      </footer>

    </main>
  );
}