import { api } from './api';

export interface Cliente {
  id: string;
  nombre: string;
  rnc?: string;
  nombre_comercial?: string;
  telefono?: string;
  correo?: string;
  direccion?: string;
}

export interface Producto {
  id: string;
  nombre: string;
  codigo?: string;
  descripcion?: string;
  categoria?: string;
  precio: number;
  tasa_itbis: number;
  bien_servicio: number;
  precio_con_itbis?: number;
}

export async function listarClientes(q = '', pagina = 1) {
  return api<{
    clientes: Cliente[];
    total: number;
  }>(
    `/clientes?q=${encodeURIComponent(q)}&pagina=${pagina}&por_pagina=20`
  );
}

export async function guardarCliente(
  datos: Partial<Cliente>,
  id?: string
) {
  return api(
    id ? `/clientes/${id}` : '/clientes',
    id ? 'PUT' : 'POST',
    datos
  );
}

export async function eliminarCliente(id: string) {
  return api(`/clientes/${id}`, 'DELETE');
}

export async function consultarRNC(rnc: string) {
  return api<{
    contribuyente: {
      rnc: string;
      nombre: string;
      nombre_comercial: string;
      estado: string;
    };
  }>(`/rnc/${encodeURIComponent(rnc)}`, 'GET', undefined, true);
}

export async function listarProductos(q = '', pagina = 1) {
  return api<{
    productos: Producto[];
    total: number;
  }>(
    `/productos?q=${encodeURIComponent(q)}&pagina=${pagina}&por_pagina=20`
  );
}

export async function guardarProducto(
  datos: Partial<Producto>,
  id?: string
) {
  return api(
    id ? `/productos/${id}` : '/productos',
    id ? 'PUT' : 'POST',
    datos
  );
}

export async function eliminarProducto(id: string) {
  return api(`/productos/${id}`, 'DELETE');
}