import { api } from './api';

export interface RespuestaForo {
  id: string;
  contenido: string;
  autor: string;
  matricula: string;
  usuario_id: string;
  creado: string;
  autor_foto_url?: string | null;
}

export interface Pregunta {
  id: string;
  titulo: string;
  contenido: string;
  autor: string;
  matricula: string;
  usuario_id: string;
  total_respuestas: number;
  creado: string;
  autor_foto_url?: string | null;
  respuestas?: RespuestaForo[];
}

export async function listarPreguntas(
  buscar = '',
  pagina = 1,
  alcance = 'todos'
) {

  return api<{
    ok: boolean;
    total: number;
    preguntas: Pregunta[];
  }>(
    `/foro/preguntas?buscar=${encodeURIComponent(buscar)}&pagina=${pagina}&alcance=${alcance}`,
    'GET',
    undefined,
    true
  );
}

export async function obtenerPregunta(id: string) {

  const respuesta = await api<{
    ok: boolean;
    pregunta: Pregunta;
  }>(
    `/foro/preguntas/${id}`,
    'GET',
    undefined,
    true
  );

  return respuesta.pregunta;
}

export async function crearPregunta(
  titulo: string,
  contenido: string
) {

  return api('/foro/preguntas', 'POST', {
    titulo,
    contenido
  });
}

export async function responderPregunta(
  id: string,
  contenido: string
) {

  return api(
    `/foro/preguntas/${id}/respuestas`,
    'POST',
    { contenido }
  );
}