import { CapacitorHttp } from '@capacitor/core';

const API_URL = 'https://factura.ia3x.com/apix';
const MATRICULA = '20198462';

let tokenSesion: string | null = null;
let esperarHasta = 0;

export function establecerToken(token: string | null) {
  tokenSesion = token;
}

export async function api<T = any>(
  ruta: string,
  metodo = 'GET',
  datos?: unknown,
  sinSesion = false
): Promise<T> {

  const segundos = Math.ceil(
    (esperarHasta - Date.now()) / 1000
  );

  if (segundos > 0) {
    throw new Error(
      `Espera ${segundos} segundos antes de continuar.`
    );
  }

  const respuesta = await CapacitorHttp.request({
    url: `${API_URL}${ruta}`,
    method: metodo,
    headers: {
      Authorization: sinSesion
        ? MATRICULA
        : tokenSesion || MATRICULA,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    data: datos,
    connectTimeout: 15000,
    readTimeout: 30000
  });

  const resultado = respuesta.data;

  if (respuesta.status === 429) {
    const espera = Number(resultado?.reintentar_en) || 60;

    esperarHasta = Date.now() + espera * 1000;

    throw new Error(
      `Demasiadas solicitudes. Espera ${espera} segundos.`
    );
  }

  if (respuesta.status === 401 && !sinSesion && tokenSesion) {
    tokenSesion = null;

    window.dispatchEvent(
      new Event('folio:sesion-expirada')
    );

    throw new Error(
      'Tu sesión ha expirado. Inicia sesión nuevamente.'
    );
  }

  if (
    respuesta.status < 200 ||
    respuesta.status >= 300 ||
    resultado?.ok === false
  ) {
    throw new Error(
      resultado?.error ||
      `Error del servidor (${respuesta.status})`
    );
  }

  return resultado as T;
}