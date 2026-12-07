import { useEffect, useState } from 'react';

import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  Package,
  LoaderCircle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

import {
  listarClientes,
  listarProductos,
  guardarCliente,
  guardarProducto,
  eliminarCliente,
  eliminarProducto,
  consultarRNC,
  type Cliente,
  type Producto
} from '../services/catalogos';

import './Catalogo.css';

interface Props {
  tipo: 'clientes' | 'productos';
  onBack: () => void;
}

const formularioVacio = {
  nombre: '',
  rnc: '',
  nombre_comercial: '',
  telefono: '',
  correo: '',
  direccion: '',
  codigo: '',
  descripcion: '',
  categoria: '',
  precio: '',
  tasa_itbis: '18',
  bien_servicio: '1'
};

export default function Catalogo({ tipo, onBack }: Props) {

  const esCliente = tipo === 'clientes';
  const singular = esCliente ? 'cliente' : 'producto';

  const [registros, setRegistros] =
    useState<(Cliente | Producto)[]>([]);

  const [form, setForm] = useState(formularioVacio);
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);
  const [total, setTotal] = useState(0);
  const [editando, setEditando] = useState<string | null>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [rncVerificado, setRncVerificado] = useState('');

  function actualizar(campo: keyof typeof formularioVacio, valor: string) {
    setForm(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    if (campo === 'rnc') {
      setRncVerificado('');
    }
  }

  function mostrarError(e: unknown) {
    setError(
      e instanceof Error ? e.message : 'Ocurrió un error.'
    );
  }

  async function cargar(q = busqueda, p = pagina) {
    setCargando(true);
    setError('');

    try {
      if (esCliente) {
        const respuesta = await listarClientes(q, p);
        setRegistros(respuesta.clientes);
        setTotal(respuesta.total);
      } else {
        const respuesta = await listarProductos(q, p);
        setRegistros(respuesta.productos);
        setTotal(respuesta.total);
      }

      setPagina(p);

    } catch (e) {
      mostrarError(e);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar('', 1);
  }, [tipo]);

  function nuevo() {
    setForm({ ...formularioVacio });
    setEditando(null);
    setMostrarForm(true);
    setError('');
    setMensaje('');
    setRncVerificado('');
  }

  function editar(registro: Cliente | Producto) {
    const c = registro as Cliente;
    const p = registro as Producto;

    setForm({
      nombre: registro.nombre,
      rnc: c.rnc || '',
      nombre_comercial: c.nombre_comercial || '',
      telefono: c.telefono || '',
      correo: c.correo || '',
      direccion: c.direccion || '',
      codigo: p.codigo || '',
      descripcion: p.descripcion || '',
      categoria: p.categoria || '',
      precio: String(p.precio ?? ''),
      tasa_itbis: String(p.tasa_itbis ?? 18),
      bien_servicio: String(p.bien_servicio ?? 1)
    });

    setEditando(registro.id);
    setMostrarForm(true);
    setError('');
    setMensaje('');
    setRncVerificado('');
  }

  async function buscarRNC() {
    const rnc = form.rnc.replace(/\D/g, '');

    if (![9, 11].includes(rnc.length)) {
      setError('El RNC o cédula debe tener 9 u 11 dígitos.');
      return;
    }

    setOcupado(true);
    setError('');
    setMensaje('');

    try {
      const respuesta = await consultarRNC(rnc);
      const c = respuesta.contribuyente;

      setForm(anterior => ({
        ...anterior,
        rnc,
        nombre: c.nombre,
        nombre_comercial: c.nombre_comercial || ''
      }));

      setRncVerificado(rnc);
      setMensaje(`Consultado en DGII. Estado: ${c.estado}`);

    } catch (e) {
      mostrarError(e);
    } finally {
      setOcupado(false);
    }
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();

    if (ocupado) return;

    setOcupado(true);
    setError('');
    setMensaje('');

    try {
      if (!form.nombre.trim()) {
        throw new Error('Introduce un nombre válido.');
      }

      if (esCliente) {
        const rnc = form.rnc.replace(/\D/g, '');

        if (rnc && ![9, 11].includes(rnc.length)) {
          throw new Error('El RNC debe tener 9 u 11 dígitos.');
        }

        if (!editando && rnc && rncVerificado !== rnc) {
          throw new Error('Consulta primero el RNC en la DGII.');
        }

        await guardarCliente({
          nombre: form.nombre.trim(),
          ...(rnc ? { rnc } : {}),
          nombre_comercial: form.nombre_comercial,
          telefono: form.telefono,
          correo: form.correo,
          direccion: form.direccion
        }, editando || undefined);

      } else {

        const precio = Number(form.precio);

        if (!form.precio || !Number.isFinite(precio) || precio < 0) {
          throw new Error('Introduce un precio válido.');
        }

        await guardarProducto({
          nombre: form.nombre.trim(),
          ...(form.codigo ? { codigo: form.codigo } : {}),
          descripcion: form.descripcion,
          categoria: form.categoria,
          precio,
          tasa_itbis: Number(form.tasa_itbis),
          bien_servicio: Number(form.bien_servicio)
        }, editando || undefined);
      }

      setMostrarForm(false);
      setMensaje('Registro guardado correctamente.');

      await cargar(busqueda, 1);

    } catch (e) {
      mostrarError(e);
    } finally {
      setOcupado(false);
    }
  }

  async function eliminar(registro: Cliente | Producto) {
    if (ocupado) return;

    if (!window.confirm(`¿Eliminar "${registro.nombre}"?`)) {
      return;
    }

    setOcupado(true);
    setError('');
    setMensaje('');

    try {
      if (esCliente) {
        await eliminarCliente(registro.id);
      } else {
        await eliminarProducto(registro.id);
      }

      setMensaje('Registro eliminado correctamente.');
      await cargar(busqueda, 1);

    } catch (e) {
      mostrarError(e);
    } finally {
      setOcupado(false);
    }
  }

  function campo(
    nombre: string,
    clave: keyof typeof formularioVacio,
    tipoInput = 'text',
    requerido = false
  ) {
    return (
      <label>
        {nombre}
        <input
          type={tipoInput}
          value={form[clave]}
          onChange={e => actualizar(clave, e.target.value)}
          required={requerido}
          disabled={ocupado}
          step={tipoInput === 'number' ? '0.01' : undefined}
          min={tipoInput === 'number' ? '0' : undefined}
        />
      </label>
    );
  }

  return (
    <main className="folio-catalogo">

      <header className="catalogo-header">
        <button
          className="catalogo-back"
          onClick={() => {
            if (mostrarForm) {
              setMostrarForm(false);
              setError('');
              setMensaje('');
            } else {
              onBack();
            }
          }}
          disabled={ocupado}
        >
          <ArrowLeft size={21} />
        </button>

        <div className="folio-logo">
          folio<span>.</span>
        </div>
      </header>

      <div className="catalogo-heading">
        <small>GESTIÓN COMERCIAL</small>

        <h1>
          {mostrarForm
            ? `${editando ? 'Editar' : 'Nuevo'} ${singular}.`
            : esCliente ? 'Clientes.' : 'Productos.'}
        </h1>

        <p>
          {mostrarForm
            ? 'Completa la información del registro.'
            : `${total} registros en tu catálogo`}
        </p>
      </div>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      {mensaje && (
        <div className="auth-message">{mensaje}</div>
      )}

      {mostrarForm ? (

        <form
          className="auth-form catalogo-form"
          onSubmit={guardar}
        >

          {esCliente && (
            <>
              {campo('RNC o cédula (opcional)', 'rnc')}

              <button
                type="button"
                className="dgii-button"
                onClick={buscarRNC}
                disabled={ocupado}
              >
                <ShieldCheck size={20} />
                Consultar en DGII
              </button>
            </>
          )}

          {campo('Nombre', 'nombre', 'text', true)}

          {esCliente ? (
            <>
              {campo('Nombre comercial', 'nombre_comercial')}
              {campo('Teléfono', 'telefono', 'tel')}
              {campo('Correo electrónico', 'correo', 'email')}
              {campo('Dirección', 'direccion')}
            </>
          ) : (
            <>
              {campo('Código', 'codigo')}
              {campo('Descripción', 'descripcion')}
              {campo('Categoría', 'categoria')}
              {campo('Precio sin ITBIS (RD$)', 'precio', 'number', true)}

              <label>
                Tasa de ITBIS
                <select
                  value={form.tasa_itbis}
                  onChange={e => actualizar('tasa_itbis', e.target.value)}
                  disabled={ocupado}
                >
                  <option value="18">18%</option>
                  <option value="16">16%</option>
                  <option value="0">Exento — 0%</option>
                </select>
              </label>

              <label>
                Tipo
                <select
                  value={form.bien_servicio}
                  onChange={e => actualizar('bien_servicio', e.target.value)}
                  disabled={ocupado}
                >
                  <option value="1">Producto</option>
                  <option value="2">Servicio</option>
                </select>
              </label>

              <div className="precio-preview">
                <small>PRECIO CON ITBIS</small>
                <strong>
                  RD$ {(
                    Number(form.precio) *
                    (1 + Number(form.tasa_itbis) / 100)
                  ).toFixed(2)}
                </strong>
              </div>
            </>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={ocupado}
          >
            {ocupado ? 'Procesando...' : 'Guardar registro'}
            {ocupado
              ? <LoaderCircle className="spinner" size={20} />
              : <ShieldCheck size={20} />}
          </button>

        </form>

      ) : (

        <>

          <button
            className="catalogo-new"
            onClick={nuevo}
            disabled={ocupado || cargando}
          >
            <Plus size={23} />
            Nuevo {singular}
          </button>

          <form
            className="catalogo-search"
            onSubmit={e => {
              e.preventDefault();
              cargar(busqueda, 1);
            }}
          >
            <Search size={19} />

            <input
              placeholder={`Buscar ${tipo}...`}
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
            />

            <button disabled={cargando || ocupado}>
              Buscar
            </button>
          </form>

          {cargando ? (

            <div className="catalogo-empty">
              <LoaderCircle className="spinner" size={30} />
              <p>Cargando registros...</p>
            </div>

          ) : registros.length === 0 ? (

            <div className="catalogo-empty">

              {esCliente
                ? <Users size={42} />
                : <Package size={42} />}

              <h2>Sin registros.</h2>

              <p>
                No hay resultados para mostrar.
              </p>

            </div>

          ) : (

            <div className="catalogo-list">

              {registros.map(registro => (

                <article
                  className="catalogo-item"
                  key={registro.id}
                >

                  <div className="catalogo-symbol">
                    {esCliente
                      ? <Users size={22} />
                      : <Package size={22} />}
                  </div>

                  <div className="catalogo-info">

                    <strong>{registro.nombre}</strong>

                    <small>
                      {esCliente
                        ? (registro as Cliente).rnc || 'Sin RNC'
                        : `RD$ ${Number((registro as Producto).precio).toFixed(2)}`}
                    </small>

                  </div>

                  <button
                    className="catalogo-action"
                    onClick={() => editar(registro)}
                    disabled={ocupado}
                    aria-label="Editar"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    className="catalogo-action delete"
                    onClick={() => eliminar(registro)}
                    disabled={ocupado}
                    aria-label="Eliminar"
                  >
                    <Trash2 size={17} />
                  </button>

                </article>

              ))}

            </div>

          )}

          {total > 20 && (
            <div className="catalogo-pagination">

              <button
                disabled={pagina <= 1 || cargando || ocupado}
                onClick={() => cargar(busqueda, pagina - 1)}
              >
                <ChevronLeft size={20} />
              </button>

              <span>
                {pagina} / {Math.ceil(total / 20)}
              </span>

              <button
                disabled={pagina * 20 >= total || cargando || ocupado}
                onClick={() => cargar(busqueda, pagina + 1)}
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