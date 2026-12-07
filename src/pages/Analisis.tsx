import { useEffect, useState } from 'react';

import {
  ArrowLeft,
  ChartNoAxesCombined,
  ReceiptText,
  Calculator,
  TrendingUp,
  RefreshCw,
  LoaderCircle,
  UsersRound,
  Package
} from 'lucide-react';

import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

import { api } from '../services/api';

import './Analisis.css';

interface Estadisticas {
  resumen: {
    facturas: number;
    total: number;
    itbis: number;
    promedio: number;
    factura_mayor: number;
    clientes: number;
    productos: number;
  };

  por_estado: Record<string, number>;

  por_dia: {
    periodo: string;
    cantidad: number;
    total: number;
    itbis: number;
  }[];

  top_clientes: {
    nombre: string;
    cantidad: number;
    total: number;
  }[];

  top_productos: {
    descripcion: string;
    cantidad: number;
    total: number;
  }[];
}

const moneda = (valor: number) =>
  new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP'
  }).format(valor);

function fechaLocal(fecha: Date) {

  const anio = fecha.getFullYear();

  const mes = String(
    fecha.getMonth() + 1
  ).padStart(2, '0');

  const dia = String(
    fecha.getDate()
  ).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

const estados = [
  {
    clave: 'aceptado',
    nombre: 'Aceptados',
    color: '#91B83D'
  },
  {
    clave: 'aceptado_obs',
    nombre: 'Con observaciones',
    color: '#5D9EBB'
  },
  {
    clave: 'enviado',
    nombre: 'Enviados',
    color: '#E5B64B'
  },
  {
    clave: 'rechazado',
    nombre: 'Rechazados',
    color: '#D96C6C'
  }
];

export default function Analisis({
  onBack
}: {
  onBack: () => void;
}) {

  const [dias, setDias] = useState(30);

  const [datos, setDatos] =
    useState<Estadisticas | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {

    setCargando(true);
    setError('');
    setDatos(null);

    try {

      const hasta = new Date();
      const desde = new Date();

      desde.setDate(
        hasta.getDate() - dias + 1
      );

      const respuesta = await api<Estadisticas>(
        `/estadisticas?desde=${fechaLocal(desde)}&hasta=${fechaLocal(hasta)}`
      );

      setDatos(respuesta);

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : 'No se pudieron cargar las estadísticas.'
      );

    } finally {

      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, [dias]);

  const totalEstados = Object.values(
    datos?.por_estado || {}
  ).reduce((a, b) => a + b, 0);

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

        <small>FOLIO / INSIGHTS</small>

        <h1>Tu negocio en números.</h1>

        <p>
          Conoce el rendimiento de tu actividad comercial.
        </p>

      </div>

      <div className="analisis-filtros">

        {[7, 30, 90].map(periodo => (

          <button
            key={periodo}
            disabled={cargando}
            className={
              dias === periodo ? 'activo' : ''
            }
            onClick={() => setDias(periodo)}
          >
            {periodo} días
          </button>

        ))}

        <button
          disabled={cargando}
          onClick={cargar}
          aria-label="Actualizar estadísticas"
        >
          <RefreshCw
            size={19}
            className={cargando ? 'spinner' : ''}
          />
        </button>

      </div>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      {cargando ? (

        <div className="analisis-loading">

          <LoaderCircle
            size={32}
            className="spinner"
          />

          <p>Analizando tu actividad...</p>

        </div>

      ) : datos ? (

        <>

          <section className="analisis-balance">

            <div className="analisis-balance-header">

              <small>TOTAL FACTURADO</small>

              <ChartNoAxesCombined size={25} />

            </div>

            <h2>{moneda(datos.resumen.total)}</h2>

            <p>Últimos {dias} días</p>

            <div className="analisis-chart">

              <ResponsiveContainer
                width="100%"
                height={150}
              >

                <BarChart data={datos.por_dia || []}>

                  <XAxis
                    dataKey="periodo"
                    hide
                  />

                  <Tooltip
                    formatter={valor =>
                      moneda(Number(valor))
                    }
                    cursor={{
                      fill: '#FFFFFF10'
                    }}
                    contentStyle={{
                      background: '#292929',
                      border: 'none',
                      borderRadius: 12,
                      color: '#FFFFFF'
                    }}
                    itemStyle={{
                      color: '#C8F45D'
                    }}
                  />

                  <Bar
                    dataKey="total"
                    name="Facturado"
                    fill="#C8F45D"
                    radius={[4, 4, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

            {datos.resumen.facturas === 0 && (

              <div className="analisis-sin-actividad">
                Aún no hay actividad en este período.
              </div>

            )}

          </section>

          <section className="analisis-metricas">

            <div className="analisis-metrica">

              <ReceiptText size={24} />

              <span>Facturas emitidas</span>

              <strong>
                {datos.resumen.facturas}
              </strong>

            </div>

            <div className="analisis-metrica">

              <Calculator size={24} />

              <span>ITBIS acumulado</span>

              <strong>
                {moneda(datos.resumen.itbis)}
              </strong>

            </div>

            <div className="analisis-metrica">

              <TrendingUp size={24} />

              <span>Promedio por factura</span>

              <strong>
                {moneda(datos.resumen.promedio || 0)}
              </strong>

            </div>

            <div className="analisis-metrica">

              <ReceiptText size={24} />

              <span>Factura mayor</span>

              <strong>
                {moneda(datos.resumen.factura_mayor || 0)}
              </strong>

            </div>

          </section>

          <section className="analisis-section">

            <small>DGII / STATUS</small>

            <h2>Estado de comprobantes.</h2>

            {estados.map(estado => {

              const cantidad =
                datos.por_estado?.[estado.clave] || 0;

              const porcentaje = totalEstados
                ? cantidad / totalEstados * 100
                : 0;

              return (

                <div
                  className="analisis-estado"
                  key={estado.clave}
                >

                  <div className="analisis-estado-label">

                    <span>

                      <i style={{
                        background: estado.color
                      }} />

                      {estado.nombre}

                    </span>

                    <strong>{cantidad}</strong>

                  </div>

                  <div className="analisis-progress">

                    <div style={{
                      width: `${porcentaje}%`,
                      background: estado.color
                    }} />

                  </div>

                </div>

              );
            })}

          </section>

          <section className="analisis-section">

            <div className="analisis-section-icon">
              <UsersRound size={24} />
            </div>

            <small>TOP 5 / CLIENTES</small>

            <h2>Tus mejores clientes.</h2>

            {(datos.top_clientes || []).length === 0 && (

              <p className="analisis-empty">
                Todavía no hay clientes con facturación.
              </p>

            )}

            {(datos.top_clientes || []).map((cliente, i) => (

              <div
                className="analisis-ranking"
                key={i}
              >

                <div className="analisis-ranking-num">
                  {String(i + 1).padStart(2, '0')}
                </div>

                <div className="analisis-ranking-info">

                  <strong>{cliente.nombre}</strong>

                  <small>
                    {cliente.cantidad} facturas
                  </small>

                </div>

                <b>{moneda(cliente.total)}</b>

              </div>

            ))}

          </section>

          <section className="analisis-section">

            <div className="analisis-section-icon">
              <Package size={24} />
            </div>

            <small>TOP 5 / PRODUCTOS</small>

            <h2>Productos destacados.</h2>

            {(datos.top_productos || []).length === 0 && (

              <p className="analisis-empty">
                Todavía no hay productos facturados.
              </p>

            )}

            {(datos.top_productos || []).map((producto, i) => (

              <div
                className="analisis-ranking"
                key={i}
              >

                <div className="analisis-ranking-num">
                  {String(i + 1).padStart(2, '0')}
                </div>

                <div className="analisis-ranking-info">

                  <strong>{producto.descripcion}</strong>

                  <small>
                    {producto.cantidad} unidades
                  </small>

                </div>

                <b>{moneda(producto.total)}</b>

              </div>

            ))}

          </section>

          <div className="analisis-footer">
            FOLIO INSIGHTS · DGII TESTECF
          </div>

        </>

      ) : null}

    </main>
  );
}