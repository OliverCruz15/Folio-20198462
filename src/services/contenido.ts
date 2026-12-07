import { api } from './api';

export interface Noticia {
  id: number;
  titulo: string;
  descripcion: string;
  imagen?: string | null;
  fecha: string;
  url: string;
  contenido?: string;
}

export interface Video {
  id: string;
  nombre: string;
  codigo_youtube: string;
  url: string;
  embed: string;
  miniatura: string;
}

export async function listarNoticias(pagina = 1) {
  return api<{
    ok: boolean;
    total: number;
    pagina: number;
    noticias: Noticia[];
  }>(
    `/noticias?pagina=${pagina}&por_pagina=10`,
    'GET',
    undefined,
    true
  );
}

export async function obtenerNoticia(id: number) {

  const respuesta = await api<
    Noticia | { noticia: Noticia }
  >(
    `/noticias/${id}`,
    'GET',
    undefined,
    true
  );

  return 'noticia' in respuesta
    ? respuesta.noticia
    : respuesta;
}

export async function listarVideos() {
  return api<{
    ok: boolean;
    videos: Video[];
  }>('/videos', 'GET', undefined, true);
}