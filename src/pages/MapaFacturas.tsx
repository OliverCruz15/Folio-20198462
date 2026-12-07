import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, MapPin, LoaderCircle } from 'lucide-react';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import {
  obtenerTodasFacturas,
  type Factura
} from '../services/facturas';

import './MapaFacturas.css';

interface Props {
  onBack: () => void;
}

export default function MapaFacturas({ onBack }: Props) {

  const contenedor = useRef<HTMLDivElement>(null);

  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {

    let activo = true;

    obtenerTodasFacturas()
      .then(datos => {
        if (activo) setFacturas(datos);
      })
      .catch(e => {
        if (activo) setError(
          e instanceof Error ? e.message : 'Error al cargar mapa.'
        );
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };

  }, []);

  const ubicadas = facturas.filter(f =>
    f.ubicacion &&
    Number.isFinite(f.ubicacion.latitud) &&
    Number.isFinite(f.ubicacion.longitud)
  );

  useEffect(() => {

    if (cargando || !contenedor.current) return;

    const mapa = L.map(contenedor.current)
      .setView([18.7357, -70.1627], 7);

    L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }
    ).addTo(mapa);

    const puntos: L.LatLngExpression[] = [];

    const icono = L.divIcon({
      className: 'folio-map-icon',
      html: '<div class="folio-map-pin">$</div>',
      iconSize: [34, 34],
      iconAnchor: [17, 34]
    });

    facturas.forEach(f => {

      if (
        !f.ubicacion ||
        !Number.isFinite(f.ubicacion.latitud) ||
        !Number.isFinite(f.ubicacion.longitud)
      ) return;

      const punto: L.LatLngExpression = [
        f.ubicacion.latitud,
        f.ubicacion.longitud
      ];

      puntos.push(punto);

      const popup = document.createElement('div');

      const titulo = document.createElement('strong');
      titulo.textContent = f.ncf;

      const importe = document.createElement('p');
      importe.textContent = `RD$${Number(f.total).toFixed(2)}`;

      const fecha = document.createElement('small');
      fecha.textContent = f.fecha_emision;

      popup.append(titulo, importe, fecha);

      L.marker(punto, { icon: icono })
        .addTo(mapa)
        .bindPopup(popup);

    });

    if (puntos.length > 0) {
      mapa.fitBounds(L.latLngBounds(puntos), {
        padding: [40, 40],
        maxZoom: 15
      });
    }

    const timer = window.setTimeout(() => {
      mapa.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      mapa.remove();
    };

  }, [facturas, cargando]);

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

        <small>GEOGRAFÍA COMERCIAL</small>

        <h1>Tu negocio en el mapa.</h1>

        <p>Ubicación de tus comprobantes electrónicos.</p>

      </div>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      {cargando ? (

        <div className="catalogo-empty">
          <LoaderCircle className="spinner" size={30} />
          <p>Cargando ubicaciones...</p>
        </div>

      ) : (

        <>

          <div className="mapa-resumen">

            <MapPin size={26} />

            <div>
              <strong>{ubicadas.length}</strong>
              <small>Facturas geolocalizadas</small>
            </div>

          </div>

          <div
            ref={contenedor}
            className="folio-map"
          />

          {ubicadas.length === 0 && (

            <div className="mapa-nota">

              Todavía no tienes facturas con ubicación.
              Los marcadores aparecerán cuando emitas
              tus comprobantes.

            </div>

          )}

        </>

      )}

    </main>
  );
}