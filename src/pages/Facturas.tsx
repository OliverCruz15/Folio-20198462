import { useEffect, useState } from 'react';

import {
  ArrowLeft,
  ReceiptText,
  ChevronRight,
  ChevronLeft,
  LoaderCircle,
  FileText,
  Share2,
  MapPin,
  RefreshCw,
  MessageCircle,
  Copy,
  Plus
} from 'lucide-react';

import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

import {
  listarFacturas,
  obtenerFactura,
  compartirFactura,
  type Factura,
  type EnlaceFactura
} from '../services/facturas';

import './Facturas.css';

interface Props {
  onBack: () => void;
  onEmitir: () => void;
  onMapa: () => void;
}

const moneda = (valor: number) =>
  'RD$' + Number(valor).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const estados: Record<string, string> = {
  enviado: 'En proceso',
  aceptado: 'Aceptada',
  aceptado_obs: 'Aceptada con observaciones',
  rechazado: 'Rechazada'
};

export default function Facturas({
  onBack,
  onEmitir,
  onMapa
}: Props) {

  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [detalle, setDetalle] = useState<Factura | null>(null);
  const [enlace, setEnlace] = useState<EnlaceFactura | null>(null);

  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  function mostrarError(e: unknown) {
    setError(
      e instanceof Error ? e.message : 'Ocurrió un error.'
    );
  }

  async function cargar(p = 1) {
    setCargando(true);
    setError('');

    try {
      const respuesta = await listarFacturas(p);

      setFacturas(respuesta.facturas);
      setTotal(respuesta.total);
      setPagina(p);

    } catch (e) {
      mostrarError(e);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function abrirDetalle(id: string) {
    setOcupado(true);
    setError('');
    setMensaje('');
    setEnlace(null);

    try {
      const respuesta = await obtenerFactura(id);
      setDetalle(respuesta.factura);

      document.querySelector('.folio-root')
        ?.scrollTo({ top: 0 });

    } catch (e) {
      mostrarError(e);
    } finally {
      setOcupado(false);
    }
  }

  async function generarEnlace() {
    if (!detalle) {
      throw new Error('No hay una factura seleccionada.');
    }

    if (
      enlace &&
      Date.parse(enlace.expira) > Date.now()
    ) {
      return enlace;
    }

    const respuesta = await compartirFactura(detalle.id);

    setEnlace(respuesta);

    return respuesta;
  }

  async function abrirPDF() {
    if (ocupado) return;

    const ventana = Capacitor.isNativePlatform()
      ? null
      : window.open('', '_blank');

    setOcupado(true);
    setError('');

    try {
      const resultado = await generarEnlace();

      if (ventana) {
        ventana.location.href = resultado.url;
      } else {
        window.open(resultado.url, '_system');
      }

    } catch (e) {
      ventana?.close();
      mostrarError(e);
    } finally {
      setOcupado(false);
    }
  }

  async function compartir() {
    if (ocupado) return;

    setOcupado(true);
    setError('');

    try {
      const resultado = await generarEnlace();

      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: 'Factura Folio',
          text: `Factura ${detalle?.ncf}`,
          url: resultado.url,
          dialogTitle: 'Compartir factura'
        });
      } else {
        setMensaje('Enlace generado correctamente.');
      }

    } catch (e) {
      mostrarError(e);
    } finally {
      setOcupado(false);
    }
  }

  async function copiar() {
    if (!enlace) return;

    try {
      await navigator.clipboard.writeText(enlace.url);
      setMensaje('Enlace copiado.');
    } catch {
      setMensaje('Selecciona y copia el enlace manualmente.');
    }
  }

  function volver() {
    if (detalle) {
      setDetalle(null);
      setEnlace(null);
      setMensaje('');
      cargar(pagina);
    } else {
      onBack();
    }
  }

  return (
    <main className="folio-catalogo">

      <header className="catalogo-header">

        <button
          className="catalogo-back"
          onClick={volver}
          disabled={ocupado}
        >
          <ArrowLeft size={21} />
        </button>

        <div className="folio-logo">
          folio<span>.</span>
        </div>

      </header>

      <div className="catalogo-heading">

        <small>DOCUMENTOS FISCALES</small>

        <h1>
          {detalle ? 'Tu comprobante.' : 'Mis facturas.'}
        </h1>

        <p>
          {detalle
            ? detalle.ncf
            : `${total} comprobantes registrados`}
        </p>

      </div>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      {mensaje && (
        <div className="auth-message">{mensaje}</div>
      )}

      {detalle ? (

        <>

          <section className="historial-ticket">

            <div className="ticket-top">

              <ReceiptText size={30} />

              <span
                className={`invoice-status ${detalle.estado_dgii}`}
              >
                {estados[detalle.estado_dgii] ||
                  detalle.estado_dgii}
              </span>

            </div>

            <small>TOTAL FACTURADO</small>

            <h2>{moneda(detalle.total)}</h2>

            <hr />

            <div className="ticket-line">
              <span>NCF</span>
              <strong>{detalle.ncf}</strong>
            </div>

            <div className="ticket-line">
              <span>Tipo</span>
              <strong>{detalle.tipo_nombre}</strong>
            </div>

            <div className="ticket-line">
              <span>Fecha</span>
              <strong>{detalle.fecha_emision}</strong>
            </div>

            <div className="ticket-line">
              <span>Cliente</span>
              <strong>
                {detalle.receptor?.razon_social ||
                  'Consumidor final'}
              </strong>
            </div>

            <div className="ticket-line">
              <span>RNC</span>
              <strong>{detalle.receptor?.rnc || '—'}</strong>
            </div>

          </section>

          <section className="historial-section">

            <h2>Detalle de productos</h2>

            {detalle.items?.map((item, i) => (

              <div className="historial-item" key={i}>

                <div>
                  <strong>{item.descripcion}</strong>

                  <small>
                    {item.cantidad} × {moneda(item.precio_unitario)}
                  </small>
                </div>

                <strong>{moneda(item.subtotal)}</strong>

              </div>

            ))}

            <div className="ticket-line">
              <span>Subtotal</span>
              <strong>{moneda(detalle.subtotal)}</strong>
            </div>

            <div className="ticket-line">
              <span>ITBIS</span>
              <strong>{moneda(detalle.total_itbis)}</strong>
            </div>

            <div className="ticket-line">
              <span>Total</span>
              <strong>{moneda(detalle.total)}</strong>
            </div>

          </section>

          <section className="historial-section">

            <h2>Respuesta de la DGII</h2>

            <p>
              {detalle.mensaje_dgii ||
                estados[detalle.estado_dgii] ||
                detalle.estado_dgii}
            </p>

            <button
              className="dgii-button factura-full"
              disabled={ocupado}
              onClick={() => abrirDetalle(detalle.id)}
            >
              <RefreshCw size={18} />
              Actualizar estado
            </button>

          </section>

          <section className="historial-section">

            <h2>Ubicación registrada</h2>

            <p>
              {detalle.ubicacion
                ? `${detalle.ubicacion.latitud}, ${detalle.ubicacion.longitud}`
                : 'Sin ubicación disponible'}
            </p>

            <button
              className="dgii-button factura-full"
              onClick={onMapa}
              disabled={ocupado}
            >
              <MapPin size={18} />
              Ver mapa de facturas
            </button>

          </section>

          <button
            className="auth-submit factura-full"
            onClick={abrirPDF}
            disabled={ocupado}
          >
            Abrir PDF
            <FileText size={21} />
          </button>

          <button
            className="dgii-button factura-full"
            onClick={compartir}
            disabled={ocupado}
          >
            <Share2 size={20} />
            Compartir factura
          </button>

          {enlace && (

            <section className="historial-section">

              <h2>Enlace temporal</h2>

              <input
                className="share-link"
                value={enlace.url}
                readOnly
                onFocus={e => e.target.select()}
              />

              <p>Disponible durante 24 horas.</p>

              <button
                className="dgii-button factura-full"
                onClick={copiar}
              >
                <Copy size={18} />
                Copiar enlace
              </button>

              <button
                className="dgii-button factura-full"
                onClick={() =>
                  window.open(enlace.whatsapp_url, '_blank')
                }
              >
                <MessageCircle size={18} />
                Compartir por WhatsApp
              </button>

            </section>

          )}

        </>

      ) : (

        <>

          <button
            className="catalogo-new"
            onClick={onEmitir}
          >
            <Plus size={22} />
            Nueva factura
          </button>

          <button
            className="dgii-button factura-full"
            onClick={onMapa}
          >
            <MapPin size={20} />
            Mapa de facturas
          </button>

          <div className="historial-list">

            {cargando ? (

              <div className="catalogo-empty">
                <LoaderCircle className="spinner" size={30} />
                <p>Cargando facturas...</p>
              </div>

            ) : facturas.length === 0 ? (

              <div className="catalogo-empty">

                <ReceiptText size={44} />

                <h2>Tu historia comienza aquí.</h2>

                <p>
                  Todavía no tienes facturas registradas.
                  Tus comprobantes aparecerán en este espacio.
                </p>

              </div>

            ) : (

              facturas.map(f => (

                <button
                  className="historial-card"
                  key={f.id}
                  disabled={ocupado}
                  onClick={() => abrirDetalle(f.id)}
                >

                  <div className="historial-card-top">

                    <span
                      className={`invoice-status ${f.estado_dgii}`}
                    >
                      {estados[f.estado_dgii] || f.estado_dgii}
                    </span>

                    <small>{f.fecha_emision}</small>

                  </div>

                  <h2>{moneda(f.total)}</h2>

                  <div className="historial-card-bottom">

                    <div>
                      <strong>{f.ncf}</strong>

                      <small>
                        {f.receptor?.razon_social ||
                          'Consumidor final'}
                      </small>
                    </div>

                    <ChevronRight size={21} />

                  </div>

                </button>

              ))

            )}

          </div>

          {total > 20 && (

            <div className="catalogo-pagination">

              <button
                disabled={pagina <= 1 || cargando}
                onClick={() => cargar(pagina - 1)}
              >
                <ChevronLeft size={20} />
              </button>

              <span>
                {pagina} / {Math.ceil(total / 20)}
              </span>

              <button
                disabled={pagina * 20 >= total || cargando}
                onClick={() => cargar(pagina + 1)}
              >
                <ChevronRight size={20} />
              </button>

            </div>

          )}

        </>

      )}

    </main>
  );
}