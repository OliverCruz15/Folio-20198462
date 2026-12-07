import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { api, establecerToken } from './api';

export interface Usuario {
  id: string;
  correo: string;
  nombre: string;
  apellido: string;
  matricula: string;
  foto_url?: string;
}

export interface Sesion {
  token: string;
  expira: string;
  debe_cambiar_clave: boolean;
  usuario: Usuario;
}

const CLAVE_SESION = 'folio_sesion';

export async function guardarSesion(sesion: Sesion) {
  await SecureStoragePlugin.set({
    key: CLAVE_SESION,
    value: JSON.stringify(sesion)
  });

  establecerToken(sesion.token);
}

export async function eliminarSesion() {
  establecerToken(null);

  try {
    await SecureStoragePlugin.remove({
      key: CLAVE_SESION
    });
  } catch {
    // La sesión puede haber sido eliminada.
  }
}

export async function recuperarSesion(): Promise<Sesion | null> {
  try {
    const resultado = await SecureStoragePlugin.get({
      key: CLAVE_SESION
    });

    const sesion: Sesion = JSON.parse(resultado.value);

    if (
      !sesion.token ||
      Date.parse(sesion.expira) <= Date.now()
    ) {
      await eliminarSesion();
      return null;
    }

    establecerToken(sesion.token);

    await api('/auth/me');

    return sesion;
  } catch {
    await eliminarSesion();
    return null;
  }
}

export async function registrar(
  nombre: string,
  apellido: string,
  correo: string,
  clave: string
) {
  return api('/usuarios', 'POST', {
    nombre,
    apellido,
    correo,
    clave
  }, true);
}

export async function iniciarSesion(
  correo: string,
  clave: string
): Promise<Sesion> {
  const respuesta = await api<Sesion>(
    '/auth/login',
    'POST',
    { correo, clave },
    true
  );

  await guardarSesion(respuesta);

  return respuesta;
}

export async function recuperarClave(correo: string) {
  return api<{
    mensaje: string;
    clave_temporal: string;
  }>('/auth/reset', 'POST', { correo }, true);
}

export async function cambiarClave(
  nueva: string,
  actual?: string
) {
  return api('/auth/cambiar-clave', 'POST', {
    nueva,
    ...(actual ? { actual } : {})
  });
}

export async function cerrarSesion() {
  try {
    await api('/auth/logout', 'POST');
  } finally {
    await eliminarSesion();
  }
}