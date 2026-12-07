import { useEffect, useRef, useState } from 'react';

import {
  ArrowLeft,
  Camera,
  ImagePlus,
  UserRound,
  ShieldCheck,
  QrCode,
  LogOut,
  Trash2,
  LoaderCircle
} from 'lucide-react';

import { Capacitor } from '@capacitor/core';

import {
  obtenerPerfil,
  subirFotoPerfil,
  eliminarFotoPerfil,
  actualizarClave,
  verificarFactura,
  type DatosPerfil
} from '../services/perfil';

import {
  seleccionarImagen,
  leerArchivo,
  leerQR
} from '../services/imagenes';

import './Perfil.css';

interface Props {
  usuario: DatosPerfil;
  onBack: () => void;
  onLogout: () => void;
}

export default function Perfil({
  usuario,
  onBack,
  onLogout
}: Props) {

  const [perfil, setPerfil] = useState(usuario);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [codigo, setCodigo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [valida, setValida] = useState<boolean | null>(null);

  const archivoFoto = useRef<HTMLInputElement>(null);
  const archivoQR = useRef<HTMLInputElement>(null);

  useEffect(() => {
    obtenerPerfil()
      .then(datos => {
        if (datos.usuario) {
          setPerfil(datos.usuario);
        } else {
          setPerfil(datos as unknown as DatosPerfil);
        }
      })
      .catch(e => setError(e.message));
  }, []);

  async function ejecutar(
    accion: () => Promise<void>
  ) {

    setOcupado(true);
    setError('');
    setMensaje('');

    try {
      await accion();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Ocurrió un error.'
      );
    } finally {
      setOcupado(false);
    }
  }

  async function guardarFoto(imagen: string) {

    const respuesta = await subirFotoPerfil(imagen);

    setPerfil(p => ({
      ...p,
      foto_url: respuesta.foto_url
    }));

    setMensaje('Fotografía actualizada correctamente.');
  }

  function elegirFoto(camara: boolean) {

    if (!Capacitor.isNativePlatform()) {
      archivoFoto.current?.click();
      return;
    }

    ejecutar(async () => {
      const imagen = await seleccionarImagen(camara);
      await guardarFoto(imagen);
    });
  }

  function quitarFoto() {

    ejecutar(async () => {

      await eliminarFotoPerfil();

      setPerfil(p => ({
        ...p,
        foto_url: null
      }));

      setMensaje('Fotografía eliminada.');
    });
  }

  function cambiarClave() {

    ejecutar(async () => {

      if (!actual) {
        throw new Error('Introduce tu contraseña actual.');
      }

      if (nueva.length < 6) {
        throw new Error(
          'La nueva contraseña debe tener al menos 6 caracteres.'
        );
      }

      if (nueva !== confirmar) {
        throw new Error('Las contraseñas no coinciden.');
      }

      await actualizarClave(actual, nueva);

      setActual('');
      setNueva('');
      setConfirmar('');

      setMensaje('Contraseña actualizada correctamente.');
    });
  }

  async function consultarQR(texto: string) {

    setValida(null);

    if (!texto.trim()) {
      throw new Error('Introduce un QR o NCF.');
    }

    const resultado = await verificarFactura(texto.trim());

    setValida(resultado.valida);

    setMensaje(
      resultado.valida
        ? 'Comprobante verificado correctamente.'
        : 'No se pudo validar este comprobante.'
    );
  }

  function escanearQR() {

    if (!Capacitor.isNativePlatform()) {
      archivoQR.current?.click();
      return;
    }

    ejecutar(async () => {

      const imagen = await seleccionarImagen(true);
      const texto = await leerQR(imagen);

      setCodigo(texto);

      await consultarQR(texto);
    });
  }

  return (
    <main className="folio-catalogo">

      <header className="catalogo-header">

        <button
          className="catalogo-back"
          onClick={onBack}
        >
          <ArrowLeft size={21} />
        </button>

        <div className="folio-logo">
          folio<span>.</span>
        </div>

      </header>

      <div className="catalogo-heading">
        <small>ESPACIO PERSONAL</small>
        <h1>Tu identidad.</h1>
        <p>Administra tu cuenta y seguridad.</p>
      </div>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      {mensaje && (
        <div className="auth-message">{mensaje}</div>
      )}

      {ocupado && (
        <div className="perfil-loading">
          <LoaderCircle className="spinner" size={20} />
          Procesando solicitud...
        </div>
      )}

      <input
        ref={archivoFoto}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={e => {

          const archivo = e.target.files?.[0];

          e.target.value = '';

          if (archivo) {
            ejecutar(async () => {
              await guardarFoto(
                await leerArchivo(archivo)
              );
            });
          }
        }}
      />

      <input
        ref={archivoQR}
        type="file"
        accept="image/*"
        hidden
        onChange={e => {

          const archivo = e.target.files?.[0];

          e.target.value = '';

          if (archivo) {

            ejecutar(async () => {

              const imagen = await leerArchivo(archivo);
              const texto = await leerQR(imagen);

              setCodigo(texto);

              await consultarQR(texto);
            });
          }
        }}
      />

      <section className="perfil-card">

        <div className="perfil-edicion">
          FOLIO / MEMBER
        </div>

        <div className="perfil-avatar">

          {perfil.foto_url ? (
            <img
              src={perfil.foto_url}
              alt="Foto de perfil"
            />
          ) : (
            <UserRound size={45} />
          )}

        </div>

        <h2>
          {perfil.nombre} {perfil.apellido}
          <span>.</span>
        </h2>

        <p>{perfil.correo}</p>

        <div className="perfil-matricula">
          ID / 20198462
        </div>

      </section>

      <div className="perfil-photo-actions">

        <button
          disabled={ocupado}
          onClick={() => elegirFoto(true)}
        >
          <Camera size={22} />
          Cámara
        </button>

        <button
          disabled={ocupado}
          onClick={() => elegirFoto(false)}
        >
          <ImagePlus size={22} />
          Galería
        </button>

        <button
          disabled={ocupado || !perfil.foto_url}
          onClick={quitarFoto}
        >
          <Trash2 size={22} />
          Eliminar
        </button>

      </div>

      <section className="perfil-section">

        <div className="perfil-section-icon">
          <ShieldCheck size={24} />
        </div>

        <h2>Seguridad.</h2>

        <p>Protege el acceso a tu cuenta.</p>

        <label>Contraseña actual</label>

        <input
          type="password"
          value={actual}
          onChange={e => setActual(e.target.value)}
          placeholder="Contraseña actual"
        />

        <label>Nueva contraseña</label>

        <input
          type="password"
          value={nueva}
          onChange={e => setNueva(e.target.value)}
          placeholder="Mínimo 6 caracteres"
        />

        <label>Confirmar contraseña</label>

        <input
          type="password"
          value={confirmar}
          onChange={e => setConfirmar(e.target.value)}
          placeholder="Repite la contraseña"
        />

        <button
          className="auth-submit factura-full"
          disabled={ocupado}
          onClick={cambiarClave}
        >
          Actualizar contraseña
          <ShieldCheck size={19} />
        </button>

      </section>

      <section className="perfil-section">

        <div className="perfil-section-icon">
          <QrCode size={24} />
        </div>

        <h2>Verifica un comprobante.</h2>

        <p>
          Lee el código QR de una factura electrónica
          o introduce su NCF.
        </p>

        <div className="perfil-qr-art">
          <QrCode size={78} strokeWidth={1.4} />
          <small>FOLIO / VERIFY</small>
        </div>

        <button
          className="dgii-button factura-full"
          disabled={ocupado}
          onClick={escanearQR}
        >
          <Camera size={20} />
          Leer código QR
        </button>

        <button
          className="dgii-button factura-full"
          disabled={ocupado}
          onClick={() => archivoQR.current?.click()}
        >
          <ImagePlus size={20} />
          Cargar imagen QR
        </button>

        <label>NCF o contenido del QR</label>

        <input
          value={codigo}
          onChange={e => {
            setCodigo(e.target.value);
            setValida(null);
          }}
          placeholder="E310000000001"
        />

        <button
          className="auth-submit factura-full"
          disabled={ocupado}
          onClick={() =>
            ejecutar(() => consultarQR(codigo))
          }
        >
          Verificar comprobante
          <ShieldCheck size={19} />
        </button>

        {valida !== null && (
          <div
            className={
              valida
                ? 'perfil-verificado'
                : 'perfil-no-verificado'
            }
          >
            {valida
              ? '✓ Comprobante válido'
              : 'Comprobante no validado'}
          </div>
        )}

      </section>

      <button
        className="perfil-logout"
        disabled={ocupado}
        onClick={onLogout}
      >
        <LogOut size={20} />
        Cerrar sesión
      </button>

    </main>
  );
}