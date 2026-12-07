import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Plus,
  ReceiptText,
  Calculator,
  Users,
  Package,
  MapPin,
  Newspaper,
  PlayCircle,
  MessagesSquare,
  House,
  ChartNoAxesCombined,
  UserRound,
  RefreshCw,
  LoaderCircle
} from 'lucide-react';

import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  Tooltip
} from 'recharts';

import { api } from '../services/api';
import type { Sesion } from '../services/auth';

import './Dashboard.css';

interface Props {
  sesion: Sesion;
  onNavigate: (pagina: string) => void;
}

interface Estadisticas {
  resumen: {
    facturas: number;
    total: number;
    itbis: number;
    clientes: number;
    productos: number;
  };
  por_dia: {
    periodo: string;
    cantidad: number;
    total: number;
    itbis: number;
  }[];
}

const moneda = (valor: number) =>
  new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP'
  }).format(valor);

export default function Dashboard({
  sesion,
  onNavigate
}: Props) {

  const [datos, setDatos] =
    useState<Estadisticas | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    setError('');

    try {
      const respuesta =
        await api<Estadisticas>('/estadisticas');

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
  }, []);

  const accesos = [
    { nombre: 'Clientes', icono: Users, ruta: 'clientes' },
    { nombre: 'Productos', icono: Package, ruta: 'productos' },
    { nombre: 'Mapa', icono: MapPin, ruta: 'mapa' },
    { nombre: 'Noticias', icono: Newspaper, ruta: 'noticias' },
    { nombre: 'Videos', icono: PlayCircle, ruta: 'videos' },
    { nombre: 'Comunidad', icono: MessagesSquare, ruta: 'foro' }
  ];

  const fecha = new Date().toLocaleDateString('es-DO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  return (
    <main className="folio-dashboard">

      <header className="dashboard-header">

        <div className="folio-logo">
          folio<span>.</span>
        </div>

        <div className="dashboard-header-actions">

          <button
            className="refresh-button"
            onClick={cargar}
            disabled={cargando}
            aria-label="Actualizar estadísticas"
          >
            <RefreshCw
              size={19}
              className={cargando ? 'spinner' : ''}
            />
          </button>

          <button
            className="profile-avatar"
            onClick={() => onNavigate('perfil')}
          >
            {sesion.usuario.nombre.charAt(0)}
            {sesion.usuario.apellido.charAt(0)}
          </button>

        </div>
      </header>

      <section className="dashboard-greeting">

        <span className="dashboard-date">{fecha}</span>

        <h1>Hola, {sesion.usuario.nombre}.</h1>

        <p>Tu negocio, bajo control.</p>

      </section>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      <section className="balance-card">

        <div className="balance-heading">
          <span>Total facturado</span>
          <ArrowUpRight size={23} />
        </div>

        <h2>
          {cargando ? (
            <LoaderCircle className="spinner" />
          ) : datos ? (
            moneda(datos.resumen.total)
          ) : '—'}
        </h2>

        <div className="balance-period">
          ACTIVIDAD · ÚLTIMOS 30 DÍAS
        </div>

        <div className="balance-chart">

          <ResponsiveContainer width="100%" height={110}>

            <AreaChart data={datos?.por_dia || []}>

              <XAxis dataKey="periodo" hide />

              <Tooltip
                formatter={valor => moneda(Number(valor))}
                contentStyle={{
                  background: '#292929',
                  border: 'none',
                  borderRadius: 12,
                  color: '#fff'
                }}
                itemStyle={{ color: '#C8F45D' }}
              />

              <Area
                type="monotone"
                dataKey="total"
                stroke="#C8F45D"
                strokeWidth={3}
                fill="#C8F45D"
                fillOpacity={0.08}
              />

            </AreaChart>

          </ResponsiveContainer>

        </div>

      </section>

      <section className="dashboard-metrics">

        <div className="metric-card">

          <ReceiptText size={24} />

          <span>Facturas emitidas</span>

          <strong>
            {datos?.resumen.facturas ?? '—'}
          </strong>

        </div>

        <div className="metric-card">

          <Calculator size={24} />

          <span>ITBIS acumulado</span>

          <strong className="metric-money">
            {datos
              ? moneda(datos.resumen.itbis)
              : '—'}
          </strong>

        </div>

      </section>

      <button
        className="new-invoice-button"
        onClick={() => onNavigate('emitir')}
      >

        <div className="invoice-plus">
          <Plus size={24} />
        </div>

        <div>
          <strong>Emitir nueva factura</strong>
          <small>Crédito fiscal o consumo</small>
        </div>

        <ArrowUpRight size={23} />

      </button>

      <section className="quick-section">

        <div className="section-heading">
          <h2>Tu espacio.</h2>
          <span>HERRAMIENTAS</span>
        </div>

        <div className="quick-grid">

          {accesos.map(({ nombre, icono: Icono, ruta }) => (

            <button
              className="quick-card"
              key={ruta}
              onClick={() => onNavigate(ruta)}
            >

              <Icono size={25} />

              <span>{nombre}</span>

            </button>

          ))}

        </div>

      </section>

      <div className="dashboard-note">

        <span className="status-dot" />

        Entorno de facturación DGII TesteCF

      </div>

      <nav className="folio-navigation">

        <button className="nav-active">
          <House size={22} />
          <span>Inicio</span>
        </button>

        <button onClick={() => onNavigate('facturas')}>
          <ReceiptText size={22} />
          <span>Facturas</span>
        </button>

        <button onClick={() => onNavigate('analisis')}>
          <ChartNoAxesCombined size={22} />
          <span>Análisis</span>
        </button>

        <button onClick={() => onNavigate('perfil')}>
          <UserRound size={22} />
          <span>Perfil</span>
        </button>

      </nav>

    </main>
  );
}