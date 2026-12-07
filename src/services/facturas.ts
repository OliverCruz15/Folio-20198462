import { api } from './api';
import { Geolocation } from '@capacitor/geolocation';

export interface ItemFactura {
  producto_id: string;
  cantidad: number;
}

export interface DatosFactura {
  tipo_ecf: '31' | '32';
  cliente_id?: string;
  items: ItemFactura[];
}

export interface Calculo {
  subtotal: number;
  total_itbis: number;
  total: number;
  valida_para_emitir: boolean;
  avisos: string[];
  envio_dgii: string;
}

export interface Factura {
  id: string;
  ncf: string;
  tipo_ecf: string;
  tipo_nombre: string;
  fecha_emision: string;
  subtotal: number;
  total_itbis: number;
  total: number;
  estado_dgii: string;
  mensaje_dgii?: string;
  track_id?: string;
  pdf_url: string;
  qr_url: string;
  receptor?: {
    rnc?: string;
    razon_social?: string;
  };
  ubicacion?: {
    latitud: number;
    longitud: number;
  };
  items?: {
    descripcion: string;
    cantidad: number;
    precio_unitario: number;
    itbis: number;
    subtotal: number;
  }[];
}

export interface EstadoFactura {
  estado_dgii: string;
  nombre_estado: string;
  es_final: boolean;
  mensaje_dgii?: string;
}

export async function calcularFactura(datos: DatosFactura) {
  return api<{ calculo: Calculo }>(
    '/facturas/calcular',
    'POST',
    datos
  );
}

export async function obtenerUbicacion() {
  const posicion = await Geolocation.getCurrentPosition({
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 0
  });

  return {
    latitud: posicion.coords.latitude,
    longitud: posicion.coords.longitude
  };
}

export async function emitirFactura(
  datos: DatosFactura,
  ubicacion: {
    latitud: number;
    longitud: number;
  },
  uid: string
) {
  return api<{ factura: Factura }>(
    '/facturas',
    'POST',
    {
      ...datos,
      ...ubicacion,
      uid
    }
  );
}

export async function consultarEstado(id: string) {
  return api<EstadoFactura>(
    `/facturas/${id}/estado`
  );
}

export async function listarFacturas(pagina = 1) {
  return api<{
    facturas: Factura[];
    total: number;
    pagina: number;
  }>(
    `/facturas?pagina=${pagina}&por_pagina=20`
  );
}

export async function obtenerFactura(id: string) {
  return api<{ factura: Factura }>(
    `/facturas/${id}`
  );
}

export interface EnlaceFactura {
  url: string;
  expira: string;
  horas: number;
  whatsapp_url: string;
  mailto_url: string;
}

export async function compartirFactura(id: string) {
  return api<EnlaceFactura>(
    `/facturas/${id}/compartir`,
    'POST',
    { horas: 24 }
  );
}

export async function obtenerTodasFacturas() {
  const facturas: Factura[] = [];
  let pagina = 1;

  while (true) {
    const respuesta = await api<{
      facturas: Factura[];
      total: number;
    }>(`/facturas?pagina=${pagina}&por_pagina=100`);

    facturas.push(...respuesta.facturas);

    if (
      facturas.length >= respuesta.total ||
      respuesta.facturas.length === 0
    ) {
      break;
    }

    pagina++;
    await new Promise(resolve => setTimeout(resolve, 600));
  }

  return facturas;
}