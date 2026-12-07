import { api } from './api';

export interface DatosPerfil {
  nombre: string;
  apellido: string;
  correo: string;
  foto_url?: string | null;
}

export async function obtenerPerfil() {
  return api<{
    usuario: DatosPerfil;
  }>('/auth/me');
}

export async function subirFotoPerfil(imagen: string) {
  return api<{
    ok: boolean;
    mensaje: string;
    foto_url: string;
  }>('/auth/me/foto', 'POST', {
    imagen_base64: imagen
  });
}

export async function eliminarFotoPerfil() {
  return api('/auth/me/foto', 'DELETE');
}

export async function actualizarClave(
  actual: string,
  nueva: string
) {
  return api('/auth/cambiar-clave', 'POST', {
    actual,
    nueva
  });
}

export async function verificarFactura(
  contenido: string
) {
  const parametro = contenido.startsWith('http')
    ? 'qr'
    : 'ncf';

  return api<{
    ok: boolean;
    valida: boolean;
    mensaje?: string;
    es_mia?: boolean;
  }>(
    `/facturas/verificar?${parametro}=${encodeURIComponent(contenido)}`
  );
}