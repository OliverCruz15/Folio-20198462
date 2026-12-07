import { useEffect, useRef, useState } from 'react';

import {
  ArrowLeft,
  Plus,
  Trash2,
  MapPin,
  ReceiptText,
  Calculator,
  LoaderCircle,
  CheckCircle2,
  RefreshCw,
  Send
} from 'lucide-react';

import { api } from '../services/api';

import type {
  Cliente,
  Producto
} from '../services/catalogos';

import {
  calcularFactura,
  obtenerUbicacion,
  emitirFactura,
  consultarEstado,
  type Factura,
  type Calculo,
  type DatosFactura,
  type ItemFactura
} from '../services/facturas';

import './Emitir.css';

interface Props {
  onBack: () => void;
}

const moneda = (valor: number) =>
  new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP'
  }).format(valor);

function generarUID(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, b =>
    b.toString(16).padStart(2, '0')
  ).join('');

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export default function Emitir({ onBack }: Props) {

  const [tipo, setTipo] = useState<'31' | '32'>('31');
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cliente, setCliente] = useState('');
  const [producto, setProducto] = useState('');
  const [cantidad, setCantidad] = useState('1');

  const [items, setItems] = useState<ItemFactura[]>([]);
  const [calculo, setCalculo] = useState<Calculo | null>(null);
  const [factura, setFactura] = useState<Factura | null>(null);

  const [ubicacion, setUbicacion] = useState<{
    latitud: number;
    longitud: number;
  } | null>(null);

  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [seguimiento, setSeguimiento] = useState(true);
  const [intentos, setIntentos] = useState(0);

  const uid = useRef(generarUID());
  const intentoEmision = useRef(false);
  const [bloqueado, setBloqueado] = useState(false);

  function mostrarError(e: unknown) {
    setError(
      e instanceof Error ? e.message : 'Ocurrió un error.'
    );
  }

  useEffect(() => {
    async function cargar() {
      try {
        const [c, p] = await Promise.all([
          api<{ clientes: Cliente[] }>(
            '/clientes?pagina=1&por_pagina=100'
          ),
          api<{ productos: Producto[] }>(
            '/productos?pagina=1&por_pagina=100'
          )
        ]);

        setClientes(c.clientes);
        setProductos(p.productos);

      } catch (e) {
        mostrarError(e);
      } finally {
        setCargando(false);
      }
    }

    cargar();
  }, []);

  useEffect(() => {
    if (
      !factura ||
      factura.estado_dgii !== 'enviado' ||
      !seguimiento ||
      intentos >= 24
    ) return;

    let cancelado = false;

    const timer = window.setTimeout(async () => {
      try {
        const estado = await consultarEstado(factura.id);

        if (cancelado) return;

        setFactura(anterior => anterior ? {
          ...anterior,
          estado_dgii: estado.estado_dgii,
          mensaje_dgii: estado.mensaje_dgii
        } : null);

        setIntentos(n => n + 1);

        if (estado.es_final) {
          setSeguimiento(false);
        }

      } catch (e) {
        if (!cancelado) {
          mostrarError(e);
          setSeguimiento(false);
        }
      }
    }, 5000);

    return () => {
      cancelado = true;
      window.clearTimeout(timer);
    };

  }, [factura, seguimiento, intentos]);

  function invalidarCalculo() {
    setCalculo(null);
    setError('');
  }

  function agregarProducto() {
    const unidades = Number(cantidad);

    if (
      !producto ||
      !Number.isFinite(unidades) ||
      unidades <= 0
    ) {
      setError('Selecciona un producto y una cantidad válida.');
      return;
    }

    setItems(anteriores => {
      const existe = anteriores.find(
        i => i.producto_id === producto
      );

      if (existe) {
        return anteriores.map(i =>
          i.producto_id === producto
            ? { ...i, cantidad: i.cantidad + unidades }
            : i
        );
      }

      return [
        ...anteriores,
        { producto_id: producto, cantidad: unidades }
      ];
    });

    setProducto('');
    setCantidad('1');
    invalidarCalculo();
  }

  function datosFactura(): DatosFactura {
    return {
      tipo_ecf: tipo,
      ...(cliente ? { cliente_id: cliente } : {}),
      items
    };
  }

  async function calcular() {
    setError('');
    setCalculo(null);

    if (!items.length) {
      setError('Agrega al menos un producto.');
      return;
    }

    if (tipo === '31') {
      const seleccionado = clientes.find(c => c.id === cliente);

      if (!seleccionado?.rnc) {
        setError('La factura 31 requiere un cliente con RNC.');
        return;
      }
    }

    setOcupado(true);

    try {
      const respuesta = await calcularFactura(datosFactura());
      setCalculo(respuesta.calculo);
    } catch (e) {
      mostrarError(e);
    } finally {
      setOcupado(false);
    }
  }

  async function localizar() {
    setOcupado(true);
    setError('');

    try {
      setUbicacion(await obtenerUbicacion());
    } catch {
      setError(
        'No se pudo obtener la ubicación. Activa el GPS y concede los permisos.'
      );
    } finally {
      setOcupado(false);
    }
  }

  async function emitir() {
    if (
      ocupado ||
      intentoEmision.current ||
      !calculo?.valida_para_emitir ||
      !ubicacion
    ) return;

    if (!window.confirm(
      `¿Confirmas emitir esta factura por ${moneda(calculo.total)} en TesteCF?`
    )) return;

    intentoEmision.current = true;
    setOcupado(true);
    setError('');

    try {
      const posicionActual = await obtenerUbicacion();
      setUbicacion(posicionActual);

      setBloqueado(true);

      const respuesta = await emitirFactura(
        datosFactura(),
        posicionActual,
        uid.current
      );

      setFactura(respuesta.factura);
      setIntentos(0);
      setSeguimiento(true);

    } catch (e) {
      mostrarError(e);
    } finally {
      intentoEmision.current = false;
      setOcupado(false);
    }
  }

  function nuevaFactura() {
    setFactura(null);
    setItems([]);
    setCliente('');
    setProducto('');
    setCantidad('1');
    setCalculo(null);
    setUbicacion(null);
    setError('');
    setIntentos(0);
    setBloqueado(false);
    uid.current = generarUID();
  }

  return (
    <main className="folio-catalogo">

      <header className="catalogo-header">

        <button
          className="catalogo-back"
          onClick={onBack}
          disabled={ocupado}
        >
          <ArrowLeft size={21} />
        </button>

        <div className="folio-logo">
          folio<span>.</span>
        </div>

      </header>

      <div className="catalogo-heading">
        <small>FACTURACIÓN ELECTRÓNICA</small>
        <h1>{factura ? 'Resultado.' : 'Nueva factura.'}</h1>
        <p>Comprobantes fiscales electrónicos · TesteCF</p>
      </div>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      {cargando ? (

        <div className="catalogo-empty">
          <LoaderCircle className="spinner" size={30} />
          <p>Preparando facturación...</p>
        </div>

      ) : factura ? (

        <>

          <section className="factura-resultado">

            {['aceptado', 'aceptado_obs'].includes(
              factura.estado_dgii
            ) ? (
              <CheckCircle2 size={44} />
            ) : (
              <ReceiptText size={44} />
            )}

            <small>COMPROBANTE ELECTRÓNICO</small>

            <h2>{factura.ncf}</h2>

            <div className="factura-estado">
              {factura.estado_dgii.replaceAll('_', ' ').toUpperCase()}
            </div>

            <strong>{moneda(factura.total)}</strong>

            <p>
              {factura.mensaje_dgii ||
                'Factura registrada en el sistema.'}
            </p>

            {factura.estado_dgii === 'enviado' && (
              <p>
                {seguimiento && intentos < 24
                  ? 'Consultando respuesta de la DGII...'
                  : 'Seguimiento pausado. Puedes consultar nuevamente.'}
              </p>
            )}

          </section>

          {factura.estado_dgii === 'enviado' &&
            (!seguimiento || intentos >= 24) && (

              <button
                className="dgii-button factura-full"
                onClick={() => {
                  setError('');
                  setIntentos(0);
                  setSeguimiento(true);
                }}
              >
                <RefreshCw size={18} />
                Consultar estado
              </button>

          )}

          <button
            className="auth-submit factura-full"
            onClick={nuevaFactura}
          >
            Crear otra factura
            <Plus size={21} />
          </button>

        </>

      ) : (

        <>

          <section className="factura-section">

            <div className="factura-step">01 / COMPROBANTE</div>

            <h2>Tipo de factura</h2>

            <div className="factura-types">

              <button
                disabled={ocupado || bloqueado}
                className={tipo === '31' ? 'selected' : ''}
                onClick={() => {
                  setTipo('31');
                  invalidarCalculo();
                }}
              >
                <strong>31</strong>
                Crédito fiscal
              </button>

              <button
                disabled={ocupado || bloqueado}
                className={tipo === '32' ? 'selected' : ''}
                onClick={() => {
                  setTipo('32');
                  invalidarCalculo();
                }}
              >
                <strong>32</strong>
                Consumo
              </button>

            </div>

            <label className="factura-label">
              Cliente

              <select
                value={cliente}
                disabled={ocupado || bloqueado}
                onChange={e => {
                  setCliente(e.target.value);
                  invalidarCalculo();
                }}
              >
                <option value="">
                  {tipo === '31'
                    ? 'Selecciona un cliente'
                    : 'Consumidor final'}
                </option>

                {clientes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>

          </section>

          <section className="factura-section">

            <div className="factura-step">02 / PRODUCTOS</div>

            <h2>Detalle de venta</h2>

            <label className="factura-label">
              Producto

              <select
                value={producto}
                disabled={ocupado || bloqueado}
                onChange={e => setProducto(e.target.value)}
              >
                <option value="">Seleccionar producto</option>

                {productos.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} — {moneda(p.precio)}
                  </option>
                ))}
              </select>
            </label>

            <div className="factura-add">

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={cantidad}
                disabled={ocupado || bloqueado}
                onChange={e => setCantidad(e.target.value)}
              />

              <button
                onClick={agregarProducto}
                disabled={ocupado || bloqueado}
              >
                <Plus size={19} />
                Agregar
              </button>

            </div>

            {items.map(item => {
              const p = productos.find(
                producto => producto.id === item.producto_id
              );

              return (
                <div
                  className="factura-item"
                  key={item.producto_id}
                >

                  <div>
                    <strong>{p?.nombre}</strong>
                    <small>
                      {item.cantidad} × {moneda(p?.precio || 0)}
                    </small>
                  </div>

                  <button
                    disabled={ocupado || bloqueado}
                    onClick={() => {
                      setItems(anteriores =>
                        anteriores.filter(
                          i => i.producto_id !== item.producto_id
                        )
                      );
                      invalidarCalculo();
                    }}
                  >
                    <Trash2 size={17} />
                  </button>

                </div>
              );
            })}

          </section>

          <section className="factura-section">

            <div className="factura-step">03 / IMPORTES</div>

            <h2>Resumen de factura</h2>

            <button
              className="dgii-button factura-full"
              onClick={calcular}
              disabled={ocupado || bloqueado}
            >
              <Calculator size={20} />
              Calcular totales
            </button>

            {calculo && (

              <div className="factura-totales">

                <div>
                  <span>Subtotal</span>
                  <span>{moneda(calculo.subtotal)}</span>
                </div>

                <div>
                  <span>ITBIS</span>
                  <span>{moneda(calculo.total_itbis)}</span>
                </div>

                <hr />

                <small>TOTAL A PAGAR</small>

                <strong>{moneda(calculo.total)}</strong>

                {calculo.avisos?.map((aviso, i) => (
                  <p key={i}>{aviso}</p>
                ))}

                {!calculo.valida_para_emitir && (
                  <p>Corrige los avisos antes de emitir.</p>
                )}

              </div>

            )}

          </section>

          <section className="factura-section">

            <div className="factura-step">04 / UBICACIÓN</div>

            <h2>Ubicación de emisión</h2>

            <button
              className="dgii-button factura-full"
              onClick={localizar}
              disabled={ocupado}
            >
              <MapPin size={20} />
              Obtener ubicación GPS
            </button>

            {ubicacion && (
              <div className="gps-confirmado">

                <CheckCircle2 size={20} />

                <div>
                  <strong>Ubicación obtenida</strong>
                  <small>
                    {ubicacion.latitud.toFixed(5)},
                    {' '}
                    {ubicacion.longitud.toFixed(5)}
                  </small>
                </div>

              </div>
            )}

          </section>

          {bloqueado && (
            <div className="auth-message">
              Si la emisión falló, reintenta esta misma factura.
              Se conservará su identificador para evitar duplicados.
            </div>
          )}

          <button
            className="auth-submit factura-full"
            onClick={emitir}
            disabled={
              ocupado ||
              !calculo?.valida_para_emitir ||
              !ubicacion
            }
          >
            {ocupado
              ? 'Procesando...'
              : bloqueado
                ? 'Reintentar emisión'
                : 'Emitir factura electrónica'}

            {ocupado
              ? <LoaderCircle className="spinner" size={21} />
              : <Send size={21} />}
          </button>

          <p className="factura-disclaimer">
            Emisión en el entorno de certificación DGII TesteCF.
          </p>

        </>

      )}

    </main>
  );
}